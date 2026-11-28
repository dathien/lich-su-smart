import type {
  DeduplicationAuditRecord,
  DuplicateGroupClass,
  QuestionItem,
  QuestionOption,
} from '../types/history';
import { stripHtmlToPlainText } from './htmlSanitizer';

export interface DuplicateCandidate {
  id: string;
  primary: QuestionItem;
  related: QuestionItem;
  groupClass: DuplicateGroupClass;
  overallSimilarity: number; // 0..1
  stemSimilarity: number;
  passageSimilarity: number;
  optionsSimilarity: number;
  statementsSimilarity: number;
  answersAgree: boolean;
  samePedagogicalGoal: boolean;
  reason: string;
  recommendedAction: string;
}

export const DUPLICATE_GROUP_META: Record<
  DuplicateGroupClass,
  { label: string; shortLabel: string; description: string; tone: 'danger' | 'warning' | 'info' }
> = {
  A_exact: {
    label: 'Nhóm A – Trùng hoàn toàn',
    shortLabel: 'Nhóm A (Trùng hoàn toàn)',
    description: 'Giữ bản đầy đủ nguồn hơn, hợp nhất phân loại, lưu trữ bản trùng và giữ nguyên liên kết đề cũ.',
    tone: 'danger',
  },
  B_shuffled_options: {
    label: 'Nhóm B – Trùng nội dung nhưng đảo phương án',
    shortLabel: 'Nhóm B (Đảo phương án)',
    description: 'Chuẩn hóa, hợp nhất thành câu hỏi gốc, kiểm tra lại đáp án đúng và không chọn cả hai vào cùng đề.',
    tone: 'danger',
  },
  C_near_duplicate: {
    label: 'Nhóm C – Gần trùng nội dung',
    shortLabel: 'Nhóm C (Gần trùng)',
    description: 'Đối chiếu yêu cầu cần đạt, mức độ nhận thức và phạm vi kiến thức; cách ly khỏi tập sinh đề tự động nếu chưa đủ căn cứ.',
    tone: 'warning',
  },
  D_same_topic_diff_goal: {
    label: 'Nhóm D – Cùng nội dung/tư liệu nhưng khác mục tiêu đánh giá',
    shortLabel: 'Nhóm D (Khác mục tiêu)',
    description: 'Giữ lại cả hai vì có giá trị sư phạm độc lập, gắn mã nhóm kiến thức liên quan để tránh lặp trong cùng một đề.',
    tone: 'info',
  },
  E_conflicting_answer: {
    label: 'Nhóm E – Nội dung giống nhau nhưng đáp án mâu thuẫn',
    shortLabel: 'Nhóm E (Mâu thuẫn đáp án)',
    description: 'Không suy đoán đáp án; cách ly khỏi tập sinh đề tự động cho tới khi giáo viên đối chiếu SGK và xác minh.',
    tone: 'danger',
  },
};

// ==================== VIETNAMESE NORMALIZATION & TEXT METRICS ====================

const STOPWORDS_VI = new Set([
  'của',
  'và',
  'là',
  'các',
  'những',
  'được',
  'trong',
  'cho',
  'với',
  'theo',
  'sau',
  'đây',
  'nào',
  'mỗi',
  'ý',
  'câu',
  'đọc',
  'đoạn',
  'tư',
  'liệu',
  'chọn',
  'đúng',
  'hoặc',
  'sai',
  'nhận',
  'định',
]);

export function normalizeVietnameseText(input: string): string {
  return stripHtmlToPlainText(input)
    .normalize('NFC')
    .toLowerCase()
    .replace(/^(?:câu|bài)\s*\d+\s*[:.)-]?\s*/i, '')
    .replace(/^[a-d]\s*[.):-]\s*/i, '')
    .replace(/[“”"'`«»()[\]{}<>:;,.!?…–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeOptionText(input: string): string {
  return normalizeVietnameseText(input).replace(/^(?:phương án|đáp án)\s*[a-d]\s*/i, '').trim();
}

/** Deterministic 64-bit-style hex content hash (FNV-1a double lane, zero external deps) */
export function computeContentHash(text: string): string {
  const norm = normalizeVietnameseText(text);
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < norm.length; i++) {
    const ch = norm.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + (i & 255);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

function tokenize(text: string, removeStopwords = false): string[] {
  const norm = normalizeVietnameseText(text);
  if (!norm) return [];
  const words = norm.split(' ').filter((w) => w.length > 0);
  if (!removeStopwords) return words;
  const filtered = words.filter((w) => !STOPWORDS_VI.has(w));
  return filtered.length > 0 ? filtered : words;
}

export function jaccardSimilarity(aText: string, bText: string, removeStopwords = false): number {
  const aSet = new Set(tokenize(aText, removeStopwords));
  const bSet = new Set(tokenize(bText, removeStopwords));
  if (aSet.size === 0 && bSet.size === 0) return 1;
  if (aSet.size === 0 || bSet.size === 0) return 0;
  let inter = 0;
  for (const t of aSet) {
    if (bSet.has(t)) inter++;
  }
  const union = aSet.size + bSet.size - inter;
  return union === 0 ? 0 : inter / union;
}

export function charNGramSimilarity(aText: string, bText: string, n = 3): number {
  const a = normalizeVietnameseText(aText).replace(/\s+/g, ' ');
  const b = normalizeVietnameseText(bText).replace(/\s+/g, ' ');
  if (!a && !b) return 1;
  if (a.length < n || b.length < n) return a === b ? 1 : 0;
  const aGrams = new Set<string>();
  const bGrams = new Set<string>();
  for (let i = 0; i <= a.length - n; i++) aGrams.add(a.slice(i, i + n));
  for (let i = 0; i <= b.length - n; i++) bGrams.add(b.slice(i, i + n));
  let inter = 0;
  for (const g of aGrams) if (bGrams.has(g)) inter++;
  return (2 * inter) / (aGrams.size + bGrams.size);
}

export function levenshteinSimilarity(aText: string, bText: string): number {
  const a = normalizeVietnameseText(aText).slice(0, 320);
  const b = normalizeVietnameseText(bText).slice(0, 320);
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (Math.abs(a.length - b.length) / maxLen > 0.65) return 0;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return Math.max(0, 1 - prev[b.length] / maxLen);
}

export function blendedTextSimilarity(a: string, b: string): number {
  const na = normalizeVietnameseText(a);
  const nb = normalizeVietnameseText(b);
  if (!na && !nb) return 1;
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const jac = jaccardSimilarity(na, nb, true);
  const ngram = charNGramSimilarity(na, nb, 3);
  const lev = levenshteinSimilarity(na, nb);
  return Number((jac * 0.4 + ngram * 0.35 + lev * 0.25).toFixed(4));
}

function getCorrectOptionNormalizedText(q: QuestionItem): string {
  if (!q.options || q.options.length === 0) return '';
  const found =
    (q.correctOptionId && q.options.find((o) => o.id === q.correctOptionId)) ||
    (q.correctOption && q.options.find((o) => o.key === q.correctOption));
  return found ? normalizeOptionText(found.text) : '';
}

function compareOptionsOrderIndependent(
  aOpts?: QuestionOption[],
  bOpts?: QuestionOption[],
): { setSimilarity: number; isReorderedExact: boolean; isExactOrder: boolean } {
  if (!aOpts?.length || !bOpts?.length) {
    return { setSimilarity: 0, isReorderedExact: false, isExactOrder: false };
  }
  const aNorm = aOpts.map((o) => normalizeOptionText(o.text));
  const bNorm = bOpts.map((o) => normalizeOptionText(o.text));
  const isExactOrder =
    aNorm.length === bNorm.length && aNorm.every((v, i) => v === bNorm[i]);

  const aSorted = [...aNorm].sort();
  const bSorted = [...bNorm].sort();
  const isSameSet =
    aSorted.length === bSorted.length && aSorted.every((v, i) => v === bSorted[i]);

  if (isSameSet) {
    return { setSimilarity: 1, isReorderedExact: !isExactOrder, isExactOrder };
  }

  // Average best pairwise match across options
  let totalBest = 0;
  for (const oa of aNorm) {
    let best = 0;
    for (const ob of bNorm) {
      const sim = blendedTextSimilarity(oa, ob);
      if (sim > best) best = sim;
    }
    totalBest += best;
  }
  return {
    setSimilarity: Number((totalBest / Math.max(aNorm.length, bNorm.length)).toFixed(4)),
    isReorderedExact: false,
    isExactOrder: false,
  };
}

function compareTrueFalseStatements(
  a: QuestionItem,
  b: QuestionItem,
): { similarity: number; answersAgree: boolean } {
  const aSt = a.statements ?? [];
  const bSt = b.statements ?? [];
  if (aSt.length === 0 || bSt.length === 0) return { similarity: 0, answersAgree: true };

  let matchedSimSum = 0;
  let conflictCount = 0;

  for (const sa of aSt) {
    let bestSim = 0;
    let bestMatch = bSt[0];
    for (const sb of bSt) {
      const sim = blendedTextSimilarity(sa.text, sb.text);
      if (sim > bestSim) {
        bestSim = sim;
        bestMatch = sb;
      }
    }
    matchedSimSum += bestSim;
    if (bestSim >= 0.8 && bestMatch.isTrue !== sa.isTrue) {
      conflictCount++;
    }
  }

  return {
    similarity: Number((matchedSimSum / Math.max(aSt.length, bSt.length)).toFixed(4)),
    answersAgree: conflictCount === 0,
  };
}

function scoreQuestionCompleteness(q: QuestionItem): number {
  let score = 0;
  if (q.verificationStatus === 'verified') score += 30;
  if (!q.answerUnverified) score += 20;
  if (q.source && !q.source.includes('Nhập từ tệp')) score += 15;
  if (q.explanation && q.explanation.length > 30) score += 15;
  if (q.sourcePassage && q.sourceCitation) score += 10;
  if (q.learningOutcome && q.learningOutcome.length > 20) score += 10;
  if (q.contentHtml) score += 5;
  return score;
}

export function buildQuestionFingerprint(q: QuestionItem): string {
  const parts = [
    q.type,
    normalizeVietnameseText(q.content),
    normalizeVietnameseText(q.sourcePassage ?? ''),
    ...(q.options?.map((o) => normalizeOptionText(o.text)).sort() ?? []),
    ...(q.statements?.map((s) => `${normalizeVietnameseText(s.text)}=${s.isTrue ? '1' : '0'}`).sort() ?? []),
  ];
  return computeContentHash(parts.join(' | '));
}

export const QuestionDeduplicationEngine = {
  /**
   * Deep multi-signal scan across the active question bank.
   * Never uses a single naive threshold — evaluates stem, stimulus passage,
   * order-independent options, true/false statements, answer agreement, and assessment goals.
   */
  analyzeBank(questions: QuestionItem[]): DuplicateCandidate[] {
    const active = questions.filter(
      (q) => (q.lifecycleStatus ?? 'active') !== 'archived' && (q.lifecycleStatus ?? 'active') !== 'trashed',
    );
    const candidates: DuplicateCandidate[] = [];

    for (let i = 0; i < active.length; i++) {
      for (let j = i + 1; j < active.length; j++) {
        const qa = active[i];
        const qb = active[j];

        // Different question types rarely count as exact/shuffled duplicates, unless both test same knowledge with very high stem+passage match
        const stemSim = blendedTextSimilarity(qa.content, qb.content);
        const hasPassages = Boolean(qa.sourcePassage?.trim() || qb.sourcePassage?.trim());
        const passageSim = hasPassages
          ? blendedTextSimilarity(qa.sourcePassage ?? '', qb.sourcePassage ?? '')
          : 0;

        let optRes = { setSimilarity: 0, isReorderedExact: false, isExactOrder: false };
        let tfRes = { similarity: 0, answersAgree: true };
        let answersAgree = true;

        if (qa.type === 'true_false_4' && qb.type === 'true_false_4') {
          tfRes = compareTrueFalseStatements(qa, qb);
          answersAgree = tfRes.answersAgree;
        } else if (qa.options?.length && qb.options?.length) {
          optRes = compareOptionsOrderIndependent(qa.options, qb.options);
          const ansA = getCorrectOptionNormalizedText(qa);
          const ansB = getCorrectOptionNormalizedText(qb);
          if (ansA && ansB) {
            answersAgree = blendedTextSimilarity(ansA, ansB) >= 0.85;
          }
        }

        // Compute weighted overall similarity appropriate to question structure
        let overall = 0;
        if (qa.type === 'true_false_4' && qb.type === 'true_false_4') {
          // For True/False 4-statement questions, the historical passage and 4 statements carry the true semantic identity!
          overall = Number(
            (stemSim * 0.15 + passageSim * 0.45 + tfRes.similarity * 0.4).toFixed(4),
          );
        } else if (qa.options?.length && qb.options?.length) {
          overall = hasPassages
            ? Number((stemSim * 0.45 + passageSim * 0.25 + optRes.setSimilarity * 0.3).toFixed(4))
            : Number((stemSim * 0.62 + optRes.setSimilarity * 0.38).toFixed(4));
        } else {
          overall = hasPassages
            ? Number((stemSim * 0.65 + passageSim * 0.35).toFixed(4))
            : stemSim;
        }

        // Ignore unrelated pairs (such as True/False items sharing a generic header but completely different historical passages & statements)
        if (overall < 0.68) continue;

        const sameTopic =
          qa.grade === qb.grade &&
          (qa.lessonId === qb.lessonId ||
            blendedTextSimilarity(qa.knowledgeUnit, qb.knowledgeUnit) >= 0.72);
        const sameGoal =
          sameTopic &&
          qa.level === qb.level &&
          qa.competency === qb.competency &&
          blendedTextSimilarity(qa.learningOutcome, qb.learningOutcome) >= 0.7;

        // Order primary = fuller / more authoritative record
        const [primary, related] =
          scoreQuestionCompleteness(qa) >= scoreQuestionCompleteness(qb) ? [qa, qb] : [qb, qa];

        let groupClass: DuplicateGroupClass;
        let reason = '';
        let recommendedAction = '';

        // GROUP E: Same/very similar question content & choices, but conflicting answer!
        if (
          !answersAgree &&
          ((qa.type === 'true_false_4' && passageSim >= 0.8 && tfRes.similarity >= 0.75) ||
            (qa.type !== 'true_false_4' && stemSim >= 0.84 && optRes.setSimilarity >= 0.75))
        ) {
          groupClass = 'E_conflicting_answer';
          reason = `Nội dung và dữ kiện rất giống nhau (${Math.round(overall * 100)}%) nhưng đáp án đúng mâu thuẫn giữa ${primary.code} và ${related.code}.`;
          recommendedAction =
            'Cách ly cả hai câu khỏi tập sinh đề tự động; yêu cầu giáo viên đối chiếu SGK để xác minh trước khi kích hoạt lại.';
        }
        // GROUP B: Same stem & same set of options, only option order shuffled (answers agree)
        else if (
          qa.type === qb.type &&
          qa.options?.length &&
          qb.options?.length &&
          stemSim >= 0.92 &&
          optRes.isReorderedExact &&
          answersAgree
        ) {
          groupClass = 'B_shuffled_options';
          reason = `Trùng câu dẫn (${Math.round(stemSim * 100)}%) và trùng toàn bộ 4 phương án, chỉ đảo vị trí A/B/C/D.`;
          recommendedAction = `Hợp nhất vào câu gốc ${primary.code}, xác nhận lại đáp án chuẩn và lưu trữ bản đảo phương án ${related.code}.`;
        }
        // GROUP A: Exact duplicate
        else if (
          qa.type === qb.type &&
          overall >= 0.95 &&
          answersAgree &&
          (qa.type !== 'true_false_4' || (passageSim >= 0.92 && tfRes.similarity >= 0.92))
        ) {
          groupClass = 'A_exact';
          reason = `Trùng hoàn toàn nội dung, tư liệu và đáp án (${Math.round(overall * 100)}%, cùng dấu vân tay nội dung).`;
          recommendedAction = `Giữ bản đầy đủ hơn (${primary.code}), hợp nhất nguồn/phân loại và chuyển ${related.code} vào kho lưu trữ (không xóa vĩnh viễn).`;
        }
        // GROUP D: Same historical content/stimulus/topic, but distinct cognitive level / assessment goal / question type
        else if (
          (qa.type !== qb.type || !sameGoal) &&
          (overall < 0.88 || qa.level !== qb.level || qa.type !== qb.type)
        ) {
          groupClass = 'D_same_topic_diff_goal';
          reason = `Cùng mảng kiến thức/tư liệu (${Math.round(overall * 100)}%) nhưng khác dạng câu hỏi hoặc mục tiêu đánh giá (${primary.level} vs ${related.level}).`;
          recommendedAction =
            'Giữ lại cả hai câu để đa dạng hóa kiểm tra; gắn chung mã nhóm kiến thức liên quan để bộ sinh đề không chọn đồng thời trong một đề.';
        }
        // GROUP C: Near duplicate testing the same pedagogical goal
        else {
          groupClass = 'C_near_duplicate';
          reason = `Diễn đạt gần trùng (${Math.round(overall * 100)}%) cùng phạm vi kiến thức và mục tiêu đánh giá.`;
          recommendedAction =
            overall >= 0.88 && sameGoal
              ? `Đủ căn cứ hợp nhất tự động vào ${primary.code} và lưu trữ ${related.code}.`
              : `Chưa đủ căn cứ hợp nhất tự động — cách ly ${related.code} khỏi tập sinh đề tự động để giáo viên rà soát.`;
        }

        candidates.push({
          id: `dup-${primary.id}-${related.id}`,
          primary,
          related,
          groupClass,
          overallSimilarity: overall,
          stemSimilarity: stemSim,
          passageSimilarity: passageSim,
          optionsSimilarity: optRes.setSimilarity,
          statementsSimilarity: tfRes.similarity,
          answersAgree,
          samePedagogicalGoal: sameGoal,
          reason,
          recommendedAction,
        });
      }
    }

    return candidates.sort((a, b) => b.overallSimilarity - a.overallSimilarity);
  },

  /**
   * Automatically resolves a duplicate candidate safely according to Group A–E policy.
   * NEVER permanently deletes any question; produces a full restorable audit record.
   */
  resolveCandidate(candidate: DuplicateCandidate): {
    updatedPrimary: QuestionItem;
    updatedRelated: QuestionItem;
    auditRecord: DeduplicationAuditRecord;
  } {
    const now = new Date().toISOString();
    const beforePrimary = structuredClone(candidate.primary);
    const beforeRelated = structuredClone(candidate.related);

    let afterPrimary: QuestionItem = { ...beforePrimary, updatedAt: now };
    let afterRelated: QuestionItem = { ...beforeRelated, updatedAt: now };
    let resolutionAction = '';
    let verificationStatus: 'verified' | 'pending_review' = 'verified';

    switch (candidate.groupClass) {
      case 'A_exact': {
        // Merge taxonomy/source notes into primary, archive related
        const mergedSource =
          afterPrimary.source.includes(afterRelated.source) || !afterRelated.source
            ? afterPrimary.source
            : `${afterPrimary.source}; ${afterRelated.source}`;
        afterPrimary = {
          ...afterPrimary,
          source: mergedSource,
          explanation:
            afterPrimary.explanation.length >= afterRelated.explanation.length
              ? afterPrimary.explanation
              : afterRelated.explanation,
          lifecycleStatus: 'active',
        };
        afterRelated = {
          ...afterRelated,
          lifecycleStatus: 'archived',
          relatedKnowledgeGroupId: afterPrimary.relatedKnowledgeGroupId ?? `grp-${afterPrimary.id}`,
        };
        resolutionAction = `Nhóm A: Giữ ${afterPrimary.code}, hợp nhất nguồn/lời giải và chuyển ${afterRelated.code} vào kho lưu trữ (bảo toàn liên kết đề cũ).`;
        break;
      }

      case 'B_shuffled_options': {
        // Keep canonical primary with verified option IDs, archive shuffled clone
        const canonicalOptions = afterPrimary.options?.map((o, idx) => ({
          ...o,
          id: o.id ?? `${afterPrimary.id}-opt-${idx}`,
        }));
        const correctOptObj = canonicalOptions?.find((o) => o.key === afterPrimary.correctOption);
        afterPrimary = {
          ...afterPrimary,
          options: canonicalOptions,
          correctOptionId: correctOptObj?.id,
          lifecycleStatus: 'active',
        };
        afterRelated = {
          ...afterRelated,
          lifecycleStatus: 'archived',
          relatedKnowledgeGroupId: afterPrimary.relatedKnowledgeGroupId ?? `grp-${afterPrimary.id}`,
        };
        resolutionAction = `Nhóm B: Chuẩn hóa câu gốc ${afterPrimary.code} (khóa đáp án theo ID phương án) và lưu trữ bản đảo phương án ${afterRelated.code}.`;
        break;
      }

      case 'C_near_duplicate': {
        if (candidate.overallSimilarity >= 0.88 && candidate.samePedagogicalGoal && candidate.answersAgree) {
          afterPrimary = { ...afterPrimary, lifecycleStatus: 'active' };
          afterRelated = {
            ...afterRelated,
            lifecycleStatus: 'archived',
            relatedKnowledgeGroupId: afterPrimary.relatedKnowledgeGroupId ?? `grp-${afterPrimary.id}`,
          };
          resolutionAction = `Nhóm C (đủ căn cứ): Hợp nhất theo cùng mục tiêu đánh giá vào ${afterPrimary.code} và lưu trữ ${afterRelated.code}.`;
        } else {
          const grpId = afterPrimary.relatedKnowledgeGroupId ?? `grp-near-${afterPrimary.id}`;
          afterPrimary = { ...afterPrimary, relatedKnowledgeGroupId: grpId };
          afterRelated = {
            ...afterRelated,
            lifecycleStatus: 'quarantined',
            verificationStatus: 'pending_review',
            relatedKnowledgeGroupId: grpId,
          };
          verificationStatus = 'pending_review';
          resolutionAction = `Nhóm C (chưa đủ căn cứ gộp): Cách ly ${afterRelated.code} khỏi tập sinh đề tự động và chuyển vào hàng đợi kiểm định chất lượng.`;
        }
        break;
      }

      case 'D_same_topic_diff_goal': {
        const grpId = afterPrimary.relatedKnowledgeGroupId ?? `grp-topic-${afterPrimary.lessonId}-${afterPrimary.id}`;
        afterPrimary = { ...afterPrimary, relatedKnowledgeGroupId: grpId, lifecycleStatus: 'active' };
        afterRelated = { ...afterRelated, relatedKnowledgeGroupId: grpId, lifecycleStatus: 'active' };
        resolutionAction = `Nhóm D: Giữ cả ${afterPrimary.code} và ${afterRelated.code} vì khác mục tiêu đánh giá; gắn mã nhóm ${grpId} để không xuất hiện đồng thời trong cùng một đề.`;
        break;
      }

      case 'E_conflicting_answer': {
        const grpId = `grp-conflict-${afterPrimary.id}`;
        afterPrimary = {
          ...afterPrimary,
          lifecycleStatus: 'quarantined',
          verificationStatus: 'pending_review',
          relatedKnowledgeGroupId: grpId,
        };
        afterRelated = {
          ...afterRelated,
          lifecycleStatus: 'quarantined',
          verificationStatus: 'pending_review',
          relatedKnowledgeGroupId: grpId,
        };
        verificationStatus = 'pending_review';
        resolutionAction = `Nhóm E: Không suy đoán đáp án — đã cách ly cả ${afterPrimary.code} và ${afterRelated.code} khỏi tập sinh đề để đối chiếu SGK.`;
        break;
      }
    }

    const auditRecord: DeduplicationAuditRecord = {
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      primaryQuestionId: afterPrimary.id,
      primaryCode: afterPrimary.code,
      relatedQuestionId: afterRelated.id,
      relatedCode: afterRelated.code,
      groupClass: candidate.groupClass,
      similarityScore: candidate.overallSimilarity,
      reason: candidate.reason,
      resolutionAction,
      verificationStatus,
      beforePrimary,
      beforeRelated,
      afterPrimary,
      afterRelated,
      restorable: true,
      restored: false,
      processedAt: now,
    };

    return { updatedPrimary: afterPrimary, updatedRelated: afterRelated, auditRecord };
  },
};
