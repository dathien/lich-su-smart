import mammoth from 'mammoth';
import ExcelJS from 'exceljs';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type {
  CognitiveLevel,
  GradeLevel,
  QuestionItem,
  QuestionOption,
  TrueFalseStatement,
} from '../types/history';
import { sanitizeRichHtml, stripHtmlToPlainText } from './htmlSanitizer';
import { QuestionQualityEngine, type QuestionQualityReport } from './questionQualityEngine';
import { normalizeVietnameseText } from '../utils/vietnameseText';

// Configure local bundled PDF.js worker (works offline / PWA without CDN)
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ImportedQuestionDraft {
  question: QuestionItem;
  quality: QuestionQualityReport;
  importWarnings: string[];
  detectedFormat: 'docx' | 'pdf' | 'xlsx' | 'text';
}

export interface QuestionImportResult {
  drafts: ImportedQuestionDraft[];
  warnings: string[];
  extractedImagesCount: number;
  sourceFileName: string;
}

function parseLevel(raw: string): CognitiveLevel {
  const norm = raw.toLowerCase().normalize('NFC');
  if (norm.includes('vận') || norm === 'vd' || norm === 'van_dung') return 'van_dung';
  if (norm.includes('hiểu') || norm === 'th' || norm === 'thong_hieu') return 'thong_hieu';
  return 'nhan_biet';
}

function parseTrueFalseAnswerMap(line: string): Partial<Record<'a' | 'b' | 'c' | 'd', boolean>> {
  const map: Partial<Record<'a' | 'b' | 'c' | 'd', boolean>> = {};
  const regex = /\b([abcd])\s*[:.)-]\s*(đúng|sai|đ|s|true|false)\b/gi;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(line)) !== null) {
    const k = m[1].toLowerCase() as 'a' | 'b' | 'c' | 'd';
    const val = m[2].toLowerCase();
    map[k] = val === 'đúng' || val === 'đ' || val === 'true';
  }
  return map;
}

interface ParsedBlock {
  stemLines: string[];
  stemHtmlParts: string[];
  passageLines: string[];
  options: Array<{ key: 'A' | 'B' | 'C' | 'D'; text: string; html?: string; markedCorrect?: boolean }>;
  tfStatements: Array<{ key: 'a' | 'b' | 'c' | 'd'; text: string; html?: string; detectedBool?: boolean }>;
  explicitCorrectOption?: 'A' | 'B' | 'C' | 'D';
  explicitTfMap: Partial<Record<'a' | 'b' | 'c' | 'd', boolean>>;
  explanationLines: string[];
}

function buildQuestionFromBlock(
  block: ParsedBlock,
  idx: number,
  grade: GradeLevel,
  sourceFileName: string,
  detectedFormat: ImportedQuestionDraft['detectedFormat'],
): ImportedQuestionDraft | null {
  const content = block.stemLines.join(' ').replace(/\s+/g, ' ').trim();
  const contentHtml = block.stemHtmlParts.length > 0 ? sanitizeRichHtml(block.stemHtmlParts.join('')) : undefined;
  if (!content && !contentHtml) return null;

  const now = new Date().toISOString();
  const qId = `imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
  const importWarnings: string[] = [];
  const sourcePassage = block.passageLines.join('\n').trim() || undefined;
  const explanation = block.explanationLines.join(' ').trim();

  // Case 1: True/False 4 statements
  if (block.tfStatements.length >= 2) {
    let missingAnyBool = false;
    const statements: TrueFalseStatement[] = (['a', 'b', 'c', 'd'] as const).map((k, sIdx) => {
      const found = block.tfStatements.find((s) => s.key === k);
      const explicit = block.explicitTfMap[k] ?? found?.detectedBool;
      if (explicit === undefined) missingAnyBool = true;
      if (!found) {
        importWarnings.push(`Thiếu mệnh đề ${k}) — cần bổ sung trước khi đưa vào tập sinh đề.`);
      }
      return {
        id: `${qId}-tf-${sIdx}`,
        key: k,
        text: found?.text ?? '',
        html: found?.html ? sanitizeRichHtml(found.html) : undefined,
        isTrue: explicit ?? true, // Placeholder only; blocked by answerUnverified=true until confirmed
        level: 'thong_hieu',
      };
    });

    if (missingAnyBool) {
      importWarnings.push(
        'Không phát hiện đủ đáp án Đúng/Sai cho cả 4 ý. Hệ thống KHÔNG tự đoán — câu được cách ly cho đến khi giáo viên xác nhận.',
      );
    }

    const q: QuestionItem = {
      id: qId,
      code: `IMP${grade}-TF-${String(idx).padStart(3, '0')}`,
      grade,
      themeTitle: 'Câu hỏi nhập từ học liệu',
      lessonId: `ls${grade}-b1`,
      knowledgeUnit: 'Chờ phân loại đơn vị kiến thức',
      learningOutcome: 'Giáo viên rà soát và gắn Yêu cầu cần đạt theo Chương trình GDPT 2018.',
      competency: 'nhan_thuc_tu_duy_lich_su',
      level: 'thong_hieu',
      type: 'true_false_4',
      content: content || stripHtmlToPlainText(contentHtml || ''),
      contentHtml,
      sourcePassage,
      statements,
      explanation: explanation || 'Chưa có lời giải chi tiết — giáo viên bổ sung sau khi xác nhận đáp án.',
      points: 1.0,
      source: `Nhập từ tệp: ${sourceFileName}`,
      verificationStatus: missingAnyBool ? 'pending_review' : 'verified',
      lifecycleStatus: missingAnyBool ? 'quarantined' : 'active',
      answerUnverified: missingAnyBool,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };
    return {
      question: q,
      quality: QuestionQualityEngine.validateQuestion(q),
      importWarnings,
      detectedFormat,
    };
  }

  // Case 2: Multiple choice
  if (block.options.length >= 2) {
    const markedOpts = block.options.filter((o) => o.markedCorrect);
    const detectedCorrect: 'A' | 'B' | 'C' | 'D' | undefined =
      block.explicitCorrectOption ?? (markedOpts.length === 1 ? markedOpts[0].key : undefined);
    const answerUnverified = !detectedCorrect;

    if (answerUnverified) {
      importWarnings.push(
        'Chưa xác định được đáp án đúng từ tệp gốc. Hệ thống KHÔNG tự đoán đáp án A — câu bị cách ly cho tới khi giáo viên xác nhận.',
      );
    }

    const options: QuestionOption[] = (['A', 'B', 'C', 'D'] as const).map((k, oIdx) => {
      const found = block.options.find((o) => o.key === k);
      return {
        id: `${qId}-opt-${oIdx}`,
        key: k,
        text: found?.text ?? '',
        html: found?.html ? sanitizeRichHtml(found.html) : undefined,
      };
    });

    const correctOptObj = detectedCorrect ? options.find((o) => o.key === detectedCorrect) : undefined;

    const q: QuestionItem = {
      id: qId,
      code: `IMP${grade}-MCQ-${String(idx).padStart(3, '0')}`,
      grade,
      themeTitle: 'Câu hỏi nhập từ học liệu',
      lessonId: `ls${grade}-b1`,
      knowledgeUnit: 'Chờ phân loại đơn vị kiến thức',
      learningOutcome: 'Giáo viên rà soát và gắn Yêu cầu cần đạt theo Chương trình GDPT 2018.',
      competency: 'tim_hieu_lich_su',
      level: 'nhan_biet',
      type: 'mcq',
      content: content || stripHtmlToPlainText(contentHtml || ''),
      contentHtml,
      sourcePassage,
      options,
      correctOption: detectedCorrect,
      correctOptionId: correctOptObj?.id,
      explanation: explanation || (answerUnverified ? 'Chờ giáo viên xác nhận đáp án đúng và lời giải.' : 'Đã nhận diện đáp án từ tệp gốc.'),
      points: 0.25,
      source: `Nhập từ tệp: ${sourceFileName}`,
      verificationStatus: answerUnverified ? 'pending_review' : 'verified',
      lifecycleStatus: answerUnverified ? 'quarantined' : 'active',
      answerUnverified,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    return {
      question: q,
      quality: QuestionQualityEngine.validateQuestion(q),
      importWarnings,
      detectedFormat,
    };
  }

  // Case 3: Essay
  const q: QuestionItem = {
    id: qId,
    code: `IMP${grade}-TL-${String(idx).padStart(3, '0')}`,
    grade,
    themeTitle: 'Câu hỏi nhập từ học liệu',
    lessonId: `ls${grade}-b1`,
    knowledgeUnit: 'Chờ phân loại đơn vị kiến thức',
    learningOutcome: 'Giáo viên rà soát và gắn Yêu cầu cần đạt theo Chương trình GDPT 2018.',
    competency: 'van_dung_kien_thuc_ki_nang',
    level: 'van_dung',
    type: 'essay',
    content: content || stripHtmlToPlainText(contentHtml || ''),
    contentHtml,
    sourcePassage,
    essayRubric: explanation || 'Chờ giáo viên nhập hướng dẫn chấm và biểu điểm chi tiết.',
    explanation: explanation || 'Câu tự luận nhập từ học liệu.',
    points: 2.0,
    source: `Nhập từ tệp: ${sourceFileName}`,
    verificationStatus: 'pending_review',
    lifecycleStatus: 'quarantined',
    answerUnverified: false,
    version: 1,
    createdAt: now,
    updatedAt: now,
  };
  importWarnings.push('Câu tự luận cần giáo viên bổ sung biểu điểm (Rubric) trước khi đưa vào đề thi.');

  return {
    question: q,
    quality: QuestionQualityEngine.validateQuestion(q),
    importWarnings,
    detectedFormat,
  };
}

function parseLinesToDrafts(
  lines: Array<{ text: string; html?: string; hasUnderlineOrRed?: boolean }>,
  grade: GradeLevel,
  sourceFileName: string,
  detectedFormat: ImportedQuestionDraft['detectedFormat'],
): { drafts: ImportedQuestionDraft[]; warnings: string[] } {
  const drafts: ImportedQuestionDraft[] = [];
  const warnings: string[] = [];
  let current: ParsedBlock | null = null;
  let inPassage = false;

  const flush = () => {
    if (!current) return;
    const built = buildQuestionFromBlock(current, drafts.length + 1, grade, sourceFileName, detectedFormat);
    if (built) drafts.push(built);
    current = null;
    inPassage = false;
  };

  for (const item of lines) {
    const line = item.text.trim();
    const html = item.html;
    if (!line && !html?.includes('<img')) continue;

    // Skip section headers like "PHẦN I."
    if (/^(?:PHẦN|PART)\s+[IVX0-9]+/i.test(line)) {
      flush();
      continue;
    }

    const qMatch = line.match(/^(?:Câu|Bài)\s*\d+\s*[:.)-]?\s*(.*)$/i);
    if (qMatch) {
      flush();
      const firstText = qMatch[1].trim();
      current = {
        stemLines: firstText ? [firstText] : [],
        stemHtmlParts: html ? [html.replace(/^(?:<[^>]+>)*\s*(?:Câu|Bài)\s*\d+\s*[:.)-]?\s*/i, '<p>')] : [],
        passageLines: [],
        options: [],
        tfStatements: [],
        explicitTfMap: {},
        explanationLines: [],
      };
      continue;
    }

    if (!current) continue;

    // Explicit Answer line for MCQ or TF
    const mcqAnsMatch = line.match(/^(?:Đáp án|ĐA|Answer|Chọn)\s*[:.-]?\s*([ABCD])\b/i);
    if (mcqAnsMatch) {
      current.explicitCorrectOption = mcqAnsMatch[1].toUpperCase() as 'A' | 'B' | 'C' | 'D';
      continue;
    }

    const tfAnsMap = parseTrueFalseAnswerMap(line);
    if (/^(?:Đáp án|ĐA)/i.test(line) && Object.keys(tfAnsMap).length > 0) {
      current.explicitTfMap = { ...current.explicitTfMap, ...tfAnsMap };
      continue;
    }

    // Explanation line
    const expMatch = line.match(/^(?:Giải thích|Hướng dẫn chấm|Lời giải|HD)\s*[:.-]?\s*(.+)$/i);
    if (expMatch) {
      current.explanationLines.push(expMatch[1].trim());
      continue;
    }

    // Inline options on same line: "A. ... B. ... C. ... D. ..."
    const inlineOptMatches = [...line.matchAll(/(?:^|\s)([ABCD])\s*[.)]\s+([^]*?)(?=(?:\s+[ABCD]\s*[.)]\s+)|$)/g)];
    if (inlineOptMatches.length >= 2) {
      for (const m of inlineOptMatches) {
        const key = m[1] as 'A' | 'B' | 'C' | 'D';
        const optText = m[2].trim();
        const isStarred = /^\*/.test(optText) || /\[\s*đúng\s*\]/i.test(optText);
        current.options.push({
          key,
          text: optText.replace(/^\*\s*/, '').replace(/\[\s*đúng\s*\]/gi, '').trim(),
          markedCorrect: isStarred,
        });
      }
      continue;
    }

    // Single option line: "A. ..." or "*A. ..."
    const singleOpt = line.match(/^(\*?)\s*([ABCD])\s*[.)]\s*(.+)$/);
    if (singleOpt) {
      const key = singleOpt[2] as 'A' | 'B' | 'C' | 'D';
      const rawText = singleOpt[3].trim();
      const markedCorrect =
        singleOpt[1] === '*' ||
        Boolean(item.hasUnderlineOrRed) ||
        /\[\s*(?:đúng|đáp án)\s*\]/i.test(rawText);
      current.options.push({
        key,
        text: rawText.replace(/\[\s*(?:đúng|đáp án)\s*\]/gi, '').trim(),
        html: html ? sanitizeRichHtml(html) : undefined,
        markedCorrect,
      });
      continue;
    }

    // Single True/False statement line: "a) ..."
    const tfMatch = line.match(/^([abcd])\s*[.)]\s*(.+)$/);
    if (tfMatch) {
      const key = tfMatch[1] as 'a' | 'b' | 'c' | 'd';
      const rawText = tfMatch[2].trim();
      let detectedBool: boolean | undefined;
      if (/\[\s*(?:đúng|đ)\s*\]|\(\s*(?:đúng|đ)\s*\)$/i.test(rawText)) detectedBool = true;
      else if (/\[\s*(?:sai|s)\s*\]|\(\s*(?:sai|s)\s*\)$/i.test(rawText)) detectedBool = false;
      current.tfStatements.push({
        key,
        text: rawText.replace(/\[\s*(?:đúng|sai|đ|s)\s*\]|\(\s*(?:đúng|sai|đ|s)\s*\)$/gi, '').trim(),
        html: html ? sanitizeRichHtml(html) : undefined,
        detectedBool,
      });
      continue;
    }

    // Quoted passage or Tư liệu block
    if (/^(?:Tư liệu|Đoạn trích|“|")/i.test(line) || inPassage) {
      if (current.options.length === 0 && current.tfStatements.length === 0) {
        inPassage = true;
        current.passageLines.push(line.replace(/^Tư liệu\s*[:.-]?\s*/i, ''));
        if (/[”"]$/.test(line)) inPassage = false;
        continue;
      }
    }

    // Default: append to stem (including embedded images)
    if (line) current.stemLines.push(line);
    if (html) current.stemHtmlParts.push(html);
  }

  flush();

  if (drafts.length === 0) {
    warnings.push(
      'Không nhận diện được câu hỏi nào. Đảm bảo mỗi câu bắt đầu bằng "Câu 1:", "Câu 2:" và các phương án "A.", "B.", "C.", "D." hoặc "a)", "b)", "c)", "d)".',
    );
  }

  return { drafts, warnings };
}

export const QuestionImportEngine = {
  /** Import from Word (.docx) preserving bold/italic/underline/tables/images via mammoth.convertToHtml */
  async importFromDocx(file: File, grade: GradeLevel): Promise<QuestionImportResult> {
    const buffer = await file.arrayBuffer();
    let extractedImagesCount = 0;

    const result = await mammoth.convertToHtml(
      { arrayBuffer: buffer },
      {
        convertImage: mammoth.images.imgElement(async (image) => {
          const base64 = await image.read('base64');
          const contentType = image.contentType || 'image/png';
          extractedImagesCount++;
          return { src: `data:${contentType};base64,${base64}` };
        }),
      },
    );

    const safeHtml = normalizeVietnameseText(sanitizeRichHtml(result.value));
    const parser = new DOMParser();
    const doc = parser.parseFromString(safeHtml, 'text/html');
    const blocks = Array.from(doc.body.children);

    const parsedLines: Array<{ text: string; html?: string; hasUnderlineOrRed?: boolean }> = [];
    for (const el of blocks) {
      const text = normalizeVietnameseText((el.textContent ?? '').replace(/\u00a0/g, ' ')).trim();
      const outer = normalizeVietnameseText(el.outerHTML);
      const hasUnderlineOrRed =
        Boolean(el.querySelector('u')) || /color:\s*(?:#(?:dc2626|ef4444|b91c1c|ff0000)|red)/i.test(outer);
      if (text || el.querySelector('img') || el.tagName === 'TABLE') {
        parsedLines.push({ text, html: outer, hasUnderlineOrRed });
      }
    }

    const { drafts, warnings } = parseLinesToDrafts(parsedLines, grade, file.name, 'docx');
    if (result.messages.length > 0) {
      warnings.push(`Word lưu ý: ${result.messages.length} chi tiết định dạng đã được chuẩn hóa tự động.`);
    }

    return {
      drafts,
      warnings,
      extractedImagesCount,
      sourceFileName: file.name,
    };
  },

  /** Import from PDF (.pdf) using pdfjs-dist locally bundled worker */
  async importFromPdf(file: File, grade: GradeLevel): Promise<QuestionImportResult> {
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;
    const allLines: Array<{ text: string }> = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      let currentLine = '';
      let lastY: number | null = null;

      for (const item of textContent.items) {
        if (!('str' in item)) continue;
        const piece = normalizeVietnameseText(item.str);
        const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          if (currentLine.trim()) allLines.push({ text: normalizeVietnameseText(currentLine).trim() });
          currentLine = piece;
        } else {
          currentLine += (currentLine && !currentLine.endsWith(' ') && !piece.startsWith(' ') ? ' ' : '') + piece;
        }
        if (y !== null) lastY = y;
      }
      if (currentLine.trim()) allLines.push({ text: normalizeVietnameseText(currentLine).trim() });
    }

    const { drafts, warnings } = parseLinesToDrafts(allLines, grade, file.name, 'pdf');
    if (drafts.length === 0) {
      warnings.push('Tệp PDF có thể là ảnh scan (không có lớp văn bản). Vui lòng dùng tệp PDF có chữ chọn được hoặc tệp Word .docx.');
    }

    return {
      drafts,
      warnings,
      extractedImagesCount: 0,
      sourceFileName: file.name,
    };
  },

  /** Import from Excel (.xlsx) with strict answer verification (never guesses missing answer) */
  async importFromExcel(file: File, grade: GradeLevel): Promise<QuestionImportResult> {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await file.arrayBuffer());
    const ws = wb.worksheets[0];
    const drafts: ImportedQuestionDraft[] = [];
    const warnings: string[] = [];

    if (!ws) {
      return { drafts, warnings: ['Tệp Excel không có trang tính nào.'], extractedImagesCount: 0, sourceFileName: file.name };
    }

    const now = new Date().toISOString();

    ws.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const content = normalizeVietnameseText(String(row.getCell(1).value ?? '')).trim();
      if (!content) return;

      const optA = normalizeVietnameseText(String(row.getCell(2).value ?? '')).trim();
      const optB = normalizeVietnameseText(String(row.getCell(3).value ?? '')).trim();
      const optC = normalizeVietnameseText(String(row.getCell(4).value ?? '')).trim();
      const optD = normalizeVietnameseText(String(row.getCell(5).value ?? '')).trim();
      const rawAns = normalizeVietnameseText(String(row.getCell(6).value ?? '')).trim().toUpperCase();
      const level = parseLevel(normalizeVietnameseText(String(row.getCell(7).value ?? 'nhan_biet')));
      const themeTitle = normalizeVietnameseText(String(row.getCell(8).value ?? 'Nhập từ Excel')).trim() || 'Nhập từ Excel';
      const explanation = normalizeVietnameseText(String(row.getCell(9).value ?? '')).trim();
      const rawType = normalizeVietnameseText(String(row.getCell(12).value ?? '')).trim().toLowerCase();

      const qId = `xls-${Date.now()}-${rowNumber}`;
      const importWarnings: string[] = [];

      if (rawType === 'true_false_4' || /^[a-d]:[đs]/i.test(rawAns)) {
        const tfMap = parseTrueFalseAnswerMap(rawAns);
        const missingBool = (['a', 'b', 'c', 'd'] as const).some((k) => tfMap[k] === undefined);
        if (missingBool) {
          importWarnings.push('Thiếu đáp án Đúng/Sai trong cột 6 — câu bị cách ly chờ giáo viên xác nhận.');
        }
        const stTexts = [optA, optB, optC, optD];
        const statements: TrueFalseStatement[] = (['a', 'b', 'c', 'd'] as const).map((k, idx) => ({
          id: `${qId}-tf-${idx}`,
          key: k,
          text: stTexts[idx] || '',
          isTrue: tfMap[k] ?? true,
          level,
        }));
        const q: QuestionItem = {
          id: qId,
          code: String(row.getCell(10).value ?? `XLS${grade}-TF-${String(rowNumber - 1).padStart(3, '0')}`).trim(),
          grade,
          themeTitle,
          lessonId: `ls${grade}-b1`,
          knowledgeUnit: 'Nhập từ bảng tính Excel',
          learningOutcome: 'Giáo viên rà soát yêu cầu cần đạt.',
          competency: 'nhan_thuc_tu_duy_lich_su',
          level,
          type: 'true_false_4',
          content,
          statements,
          explanation: explanation || 'Nhập từ tệp Excel.',
          points: 1.0,
          source: `Excel: ${file.name}`,
          verificationStatus: missingBool ? 'pending_review' : 'verified',
          lifecycleStatus: missingBool ? 'quarantined' : 'active',
          answerUnverified: missingBool,
          version: 1,
          createdAt: now,
          updatedAt: now,
        };
        drafts.push({ question: q, quality: QuestionQualityEngine.validateQuestion(q), importWarnings, detectedFormat: 'xlsx' });
        return;
      }

      const validAns = (['A', 'B', 'C', 'D'] as const).includes(rawAns as 'A' | 'B' | 'C' | 'D')
        ? (rawAns as 'A' | 'B' | 'C' | 'D')
        : undefined;
      const answerUnverified = !validAns;
      if (answerUnverified) {
        importWarnings.push('Cột Đáp án (cột 6) trống hoặc không hợp lệ — KHÔNG tự đoán đáp án A; cần giáo viên xác nhận.');
      }

      const options: QuestionOption[] = [
        { id: `${qId}-opt-0`, key: 'A', text: optA },
        { id: `${qId}-opt-1`, key: 'B', text: optB },
        { id: `${qId}-opt-2`, key: 'C', text: optC },
        { id: `${qId}-opt-3`, key: 'D', text: optD },
      ];

      const q: QuestionItem = {
        id: qId,
        code: String(row.getCell(10).value ?? `XLS${grade}-${String(rowNumber - 1).padStart(3, '0')}`).trim(),
        grade,
        themeTitle,
        lessonId: `ls${grade}-b1`,
        knowledgeUnit: 'Nhập từ bảng tính Excel',
        learningOutcome: 'Giáo viên rà soát yêu cầu cần đạt.',
        competency: 'tim_hieu_lich_su',
        level,
        type: 'mcq',
        content,
        options,
        correctOption: validAns,
        correctOptionId: validAns ? options.find((o) => o.key === validAns)?.id : undefined,
        explanation: explanation || 'Nhập từ tệp Excel.',
        points: 0.25,
        source: `Excel: ${file.name}`,
        verificationStatus: answerUnverified ? 'pending_review' : 'verified',
        lifecycleStatus: answerUnverified ? 'quarantined' : 'active',
        answerUnverified,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      drafts.push({ question: q, quality: QuestionQualityEngine.validateQuestion(q), importWarnings, detectedFormat: 'xlsx' });
    });

    if (drafts.length === 0) {
      warnings.push(
        'Không đọc được dòng câu hỏi nào. Định dạng cột chuẩn: Nội dung | A | B | C | D | Đáp án | Mức độ | Chủ đề | Giải thích.',
      );
    }

    return { drafts, warnings, extractedImagesCount: 0, sourceFileName: file.name };
  },

  /** Import from direct pasted plain text */
  importFromPastedText(rawText: string, grade: GradeLevel): QuestionImportResult {
    const lines = rawText
      .split(/\r?\n/)
      .map((t) => ({ text: t.trim() }))
      .filter((x) => x.text.length > 0);
    const { drafts, warnings } = parseLinesToDrafts(lines, grade, 'Dán trực tiếp', 'text');
    return {
      drafts,
      warnings,
      extractedImagesCount: 0,
      sourceFileName: 'Văn bản dán trực tiếp',
    };
  },
};
