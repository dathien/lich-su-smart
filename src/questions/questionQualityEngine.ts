import type { QuestionItem } from '../types/history';
import { stripHtmlToPlainText } from './htmlSanitizer';
import { normalizeOptionText, normalizeVietnameseText } from './questionDeduplicationEngine';

export type QualitySeverity = 'error' | 'warning' | 'info';

export interface QualityIssue {
  code: string;
  severity: QualitySeverity;
  field: string;
  message: string;
  autoFixable?: boolean;
}

export interface QuestionQualityReport {
  questionId: string;
  score: number; // 0..100
  eligibleForAutoExam: boolean;
  issues: QualityIssue[];
}

// Matches genuine UTF-8-decoded-as-Latin1 mojibake (e.g. "Ã¡", "Ä‘", "Æ°", "áº£", "á»™", "ï»¿") or U+FFFD,
// without false-flagging valid Vietnamese uppercase letters like "Â" (Châu Âu, Âu Lạc) or "Ã" (XÃ HỘI).
const MOJIBAKE_RE = /(?:ï»¿|\uFFFD|á[º»][\u0080-\u00BF¡-¿]|Ä[\u0080-\u00BF‘’“”]|Æ[\u0080-\u00BF°¡¢£¤¥¦§¨©ª«¬®¯]|(?:Ã|Â)[\u0080-\u00BF¡-¿])/;
const MULTI_SPACE_RE = /\s{2,}/;
const SPACE_BEFORE_PUNCT_RE = /\s+[,.;:?!]/;

export const QuestionQualityEngine = {
  /**
   * Inspects a question for structural, formatting, scoring, answer, taxonomy, and duplicate issues.
   */
  validateQuestion(q: QuestionItem, peerBank: QuestionItem[] = []): QuestionQualityReport {
    const issues: QualityIssue[] = [];
    const plainContent = stripHtmlToPlainText(q.contentHtml || q.content);

    // 1. Missing content
    if (!plainContent || plainContent.length < 8) {
      issues.push({
        code: 'MISSING_CONTENT',
        severity: 'error',
        field: 'content',
        message: 'Thiếu nội dung câu hỏi hoặc nội dung quá ngắn (tối thiểu 8 kí tự).',
      });
    }

    // 2. Encoding / Vietnamese mojibake & spacing anomalies
    const combinedText = [
      plainContent,
      q.sourcePassage ?? '',
      q.explanation ?? '',
      ...(q.options?.map((o) => o.text) ?? []),
      ...(q.statements?.map((s) => s.text) ?? []),
    ].join(' ');

    if (MOJIBAKE_RE.test(combinedText)) {
      issues.push({
        code: 'ENCODING_ERROR',
        severity: 'error',
        field: 'encoding',
        message: 'Phát hiện kí tự lỗi mã hóa tiếng Việt (mojibake / kí tự thay thế).',
        autoFixable: true,
      });
    }
    if (MULTI_SPACE_RE.test(q.content) || SPACE_BEFORE_PUNCT_RE.test(q.content)) {
      issues.push({
        code: 'SPACING_FORMAT',
        severity: 'info',
        field: 'content',
        message: 'Có khoảng trắng thừa hoặc khoảng trắng trước dấu câu (có thể tự động chuẩn hóa).',
        autoFixable: true,
      });
    }

    // 3. Taxonomy check
    if (!q.grade || !q.themeTitle?.trim() || !q.lessonId?.trim()) {
      issues.push({
        code: 'MISSING_TAXONOMY',
        severity: 'warning',
        field: 'taxonomy',
        message: 'Thiếu thông tin phân loại (khối lớp, chủ đề hoặc bài học).',
      });
    }
    if (!q.learningOutcome?.trim() || q.learningOutcome.trim().length < 10) {
      issues.push({
        code: 'MISSING_OUTCOME',
        severity: 'warning',
        field: 'learningOutcome',
        message: 'Thiếu Yêu cầu cần đạt (GDPT 2018) để đồng bộ Bản đặc tả.',
      });
    }

    // 4. Answer unverified check
    if (q.answerUnverified) {
      issues.push({
        code: 'ANSWER_UNVERIFIED',
        severity: 'error',
        field: 'answer',
        message: 'Câu hỏi chưa được xác nhận đáp án — không đưa vào tập sinh đề tự động.',
      });
    }

    // 5. Type-specific checks
    const isMcqLike =
      q.type === 'mcq' ||
      q.type === 'map_reading' ||
      q.type === 'source_analysis' ||
      q.type === 'data_analysis';

    if (isMcqLike) {
      const opts = q.options ?? [];
      if (opts.length < 4) {
        issues.push({
          code: 'MISSING_OPTIONS',
          severity: 'error',
          field: 'options',
          message: `Câu trắc nghiệm cần đủ 4 phương án A, B, C, D (hiện có ${opts.length}).`,
        });
      }
      const emptyOpts = opts.filter((o) => !stripHtmlToPlainText(o.html || o.text));
      if (emptyOpts.length > 0) {
        issues.push({
          code: 'EMPTY_OPTION',
          severity: 'error',
          field: 'options',
          message: `Còn ${emptyOpts.length} phương án đang bỏ trống nội dung.`,
        });
      }

      // Duplicate options check
      const seenOpt = new Set<string>();
      let hasDupOpt = false;
      for (const o of opts) {
        const norm = normalizeOptionText(o.text);
        if (norm && seenOpt.has(norm)) hasDupOpt = true;
        if (norm) seenOpt.add(norm);
      }
      if (hasDupOpt) {
        issues.push({
          code: 'DUPLICATE_OPTION',
          severity: 'error',
          field: 'options',
          message: 'Có hai phương án trả lời trùng lặp nội dung trong cùng một câu hỏi.',
        });
      }

      // Correct answer presence & single-answer verification
      const validKeys = new Set(opts.map((o) => o.key));
      if (!q.correctOption || !validKeys.has(q.correctOption)) {
        issues.push({
          code: 'MISSING_ANSWER',
          severity: 'error',
          field: 'correctOption',
          message: 'Chưa chọn đáp án đúng hợp lệ (A, B, C hoặc D).',
        });
      }

      // Check contradiction between explanation ("Đáp án đúng là X") and correctOption
      if (q.correctOption && q.explanation) {
        const expMatch = q.explanation.match(/đáp án(?:\s+đúng)?\s*(?:là|:)\s*([ABCD])\b/i);
        if (expMatch && expMatch[1].toUpperCase() !== q.correctOption) {
          issues.push({
            code: 'ANSWER_EXPLANATION_CONFLICT',
            severity: 'error',
            field: 'explanation',
            message: `Lời giải ghi đáp án "${expMatch[1].toUpperCase()}" mâu thuẫn với đáp án đang chọn "${q.correctOption}".`,
          });
        }
      }
    }

    if (q.type === 'true_false_4') {
      const stmts = q.statements ?? [];
      if (stmts.length !== 4) {
        issues.push({
          code: 'MISSING_TF_STATEMENTS',
          severity: 'error',
          field: 'statements',
          message: `Câu Đúng/Sai chuẩn THPT phải có đủ 4 mệnh đề a, b, c, d (hiện có ${stmts.length}).`,
        });
      }
      const emptyStmts = stmts.filter((s) => !stripHtmlToPlainText(s.html || s.text));
      if (emptyStmts.length > 0) {
        issues.push({
          code: 'EMPTY_TF_STATEMENT',
          severity: 'error',
          field: 'statements',
          message: `Còn ${emptyStmts.length} mệnh đề Đúng/Sai chưa nhập nội dung.`,
        });
      }
      if (!q.sourcePassage?.trim() && !q.stimulusId) {
        issues.push({
          code: 'MISSING_TF_STIMULUS',
          severity: 'warning',
          field: 'sourcePassage',
          message: 'Câu Đúng/Sai nên có đoạn tư liệu dẫn hoặc liên kết Tư liệu dùng chung.',
        });
      }
      if ((q.sourcePassage?.trim() || q.stimulusId) && !q.sourceCitation?.trim() && !q.source?.trim()) {
        issues.push({
          code: 'MISSING_CITATION',
          severity: 'warning',
          field: 'sourceCitation',
          message: 'Tư liệu dẫn cần ghi rõ nguồn trích dẫn để đảm bảo tính khoa học sử học.',
        });
      }
    }

    if (q.type === 'essay') {
      if (!q.essayRubric?.trim() && (!q.essayItems || q.essayItems.length === 0)) {
        issues.push({
          code: 'MISSING_RUBRIC',
          severity: 'warning',
          field: 'essayRubric',
          message: 'Câu tự luận cần có hướng dẫn chấm / thang điểm (Rubric).',
        });
      }
      if (q.essayItems && q.essayItems.length > 0) {
        const subSum = Number(q.essayItems.reduce((acc, it) => acc + (Number(it.points) || 0), 0).toFixed(2));
        if (Math.abs(subSum - Number(q.points)) > 0.01) {
          issues.push({
            code: 'ESSAY_POINTS_MISMATCH',
            severity: 'error',
            field: 'points',
            message: `Tổng điểm các ý nhỏ (${subSum}đ) chưa bằng điểm toàn câu (${q.points}đ).`,
          });
        }
      }
    }

    // 6. Points sanity check
    if (!Number.isFinite(q.points) || q.points <= 0 || q.points > 10) {
      issues.push({
        code: 'INVALID_POINTS',
        severity: 'error',
        field: 'points',
        message: 'Điểm số câu hỏi phải lớn hơn 0 và không vượt quá 10 điểm.',
      });
    }

    // 7. Quick peer duplicate check on save
    if (peerBank.length > 0 && plainContent.length >= 16) {
      const myStem = normalizeVietnameseText(plainContent);
      const myPassage = normalizeVietnameseText(q.sourcePassage ?? '');
      for (const peer of peerBank) {
        if (peer.id === q.id) continue;
        if ((peer.lifecycleStatus ?? 'active') !== 'active') continue;
        const pStem = normalizeVietnameseText(peer.content);
        const pPassage = normalizeVietnameseText(peer.sourcePassage ?? '');
        if (q.type === 'true_false_4' && peer.type === 'true_false_4') {
          if (myPassage && pPassage && myPassage === pPassage) {
            issues.push({
              code: 'POSSIBLE_DUPLICATE',
              severity: 'warning',
              field: 'sourcePassage',
              message: `Tư liệu dẫn trùng với câu ${peer.code}. Hãy dùng Kho tư liệu chung hoặc kiểm tra trùng lặp.`,
            });
            break;
          }
        } else if (myStem && pStem && myStem === pStem) {
          issues.push({
            code: 'POSSIBLE_DUPLICATE',
            severity: 'warning',
            field: 'content',
            message: `Nội dung câu hỏi trùng với câu ${peer.code}. Hãy chạy công cụ xử lý trùng lặp.`,
          });
          break;
        }
      }
    }

    const errors = issues.filter((i) => i.severity === 'error').length;
    const warnings = issues.filter((i) => i.severity === 'warning').length;
    const score = Math.max(0, 100 - errors * 28 - warnings * 10);
    const eligibleForAutoExam =
      errors === 0 &&
      (q.lifecycleStatus ?? 'active') === 'active' &&
      !q.answerUnverified;

    return {
      questionId: q.id,
      score,
      eligibleForAutoExam,
      issues,
    };
  },

  /**
   * Automatically fixes safe, unambiguous formatting issues (Unicode NFC, whitespace, punctuation spacing, option keys/IDs).
   * NEVER alters historical facts or assigns "verified / Chuẩn SGK" without teacher confirmation.
   */
  autoFixFormatting(q: QuestionItem): QuestionItem {
    const cleanText = (s: string) =>
      s
        .normalize('NFC')
        .replace(/\uFEFF/g, '')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/\s+([,.;:?!])/g, '$1')
        .trim();

    const keys: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
    const fixedOptions = q.options?.map((o, idx) => ({
      ...o,
      id: o.id || `${q.id}-opt-${idx}`,
      key: keys[idx] ?? o.key,
      text: cleanText(o.text),
    }));

    // Keep correctOption synced with correctOptionId if present
    let nextCorrectOption = q.correctOption;
    let nextCorrectOptionId = q.correctOptionId;
    if (fixedOptions && fixedOptions.length > 0) {
      if (nextCorrectOptionId) {
        const matched = fixedOptions.find((o) => o.id === nextCorrectOptionId);
        if (matched) nextCorrectOption = matched.key;
      } else if (nextCorrectOption) {
        const matched = fixedOptions.find((o) => o.key === nextCorrectOption);
        if (matched) nextCorrectOptionId = matched.id;
      }
    }

    const tfKeys: Array<'a' | 'b' | 'c' | 'd'> = ['a', 'b', 'c', 'd'];
    const fixedStatements = q.statements?.map((s, idx) => ({
      ...s,
      id: s.id || `${q.id}-tf-${idx}`,
      key: tfKeys[idx] ?? s.key,
      text: cleanText(s.text),
      explanation: s.explanation ? cleanText(s.explanation) : s.explanation,
    }));

    return {
      ...q,
      content: cleanText(q.content),
      sourcePassage: q.sourcePassage ? cleanText(q.sourcePassage) : q.sourcePassage,
      sourceCitation: q.sourceCitation ? cleanText(q.sourceCitation) : q.sourceCitation,
      explanation: cleanText(q.explanation),
      themeTitle: cleanText(q.themeTitle),
      knowledgeUnit: cleanText(q.knowledgeUnit),
      learningOutcome: cleanText(q.learningOutcome),
      options: fixedOptions,
      correctOption: nextCorrectOption,
      correctOptionId: nextCorrectOptionId,
      statements: fixedStatements,
    };
  },
};
