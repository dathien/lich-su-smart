import type {
  CognitiveLevel,
  ExamDocument,
  ExamMatrix,
  GradeLevel,
  MatrixRow,
  QuestionItem,
  ShuffledExamVariant,
  ShuffleVerificationRow,
} from '../types/history';
import { CurriculumRegistry } from '../curriculum/CurriculumRegistry';
import { QuestionBankManager } from '../questions/questionStorageManager';
import { QuestionDeduplicationEngine } from '../questions/questionDeduplicationEngine';
import { QuestionQualityEngine } from '../questions/questionQualityEngine';
import { QuestionImportEngine } from '../questions/questionImportEngine';

// ==================== DETERMINISTIC SEEDED PRNG (Mulberry32) ====================
function createPRNG(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(arr: T[], rand: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ==================== 1. SCORING ENGINE (CHUẨN BỘ GD&ĐT 2025/2026) ====================
export const ScoringEngine = {
  /**
   * Thang điểm phi tuyến trắc nghiệm Đúng/Sai 4 ý:
   * 0 ý đúng = 0.00 | 1 ý = 0.10 | 2 ý = 0.25 | 3 ý = 0.50 | 4 ý = 1.00
   */
  scoreTrueFalse4(correctCount: number, maxPoints = 1.0): number {
    const clamped = Math.max(0, Math.min(4, Math.floor(correctCount)));
    const table: Record<number, number> = {
      0: 0,
      1: 0.1,
      2: 0.25,
      3: 0.5,
      4: 1.0,
    };
    return Number((table[clamped] * maxPoints).toFixed(2));
  },

  gradeSubmission(
    questions: QuestionItem[],
    mcqAnswers: Record<string, string>,
    tfAnswers: Record<string, Record<'a' | 'b' | 'c' | 'd', boolean | null>>,
    essayScores: Record<string, number> = {},
  ) {
    let mcqScore = 0;
    let tfScore = 0;
    let essayScore = 0;
    let mcqCorrectCount = 0;
    const perQuestion: Array<{
      questionId: string;
      code: string;
      type: QuestionItem['type'];
      earned: number;
      max: number;
      correctDetail: string;
      isFullCorrect: boolean;
    }> = [];

    for (const q of questions) {
      if (q.type === 'mcq' || q.type === 'map_reading' || q.type === 'source_analysis' || q.type === 'data_analysis') {
        if (q.options && q.correctOption) {
          const picked = mcqAnswers[q.id];
          const ok = picked === q.correctOption;
          const pts = ok ? q.points : 0;
          mcqScore += pts;
          if (ok) mcqCorrectCount++;
          perQuestion.push({
            questionId: q.id,
            code: q.code,
            type: q.type,
            earned: pts,
            max: q.points,
            correctDetail: q.correctOption,
            isFullCorrect: ok,
          });
        }
      } else if (q.type === 'true_false_4' && q.statements) {
        const userMap = tfAnswers[q.id] ?? { a: null, b: null, c: null, d: null };
        let correctStmt = 0;
        for (const st of q.statements) {
          if (userMap[st.key] !== null && userMap[st.key] !== undefined && userMap[st.key] === st.isTrue) {
            correctStmt++;
          }
        }
        const pts = this.scoreTrueFalse4(correctStmt, q.points || 1.0);
        tfScore += pts;
        perQuestion.push({
          questionId: q.id,
          code: q.code,
          type: q.type,
          earned: pts,
          max: q.points || 1.0,
          correctDetail: `${correctStmt}/4 ý đúng`,
          isFullCorrect: correctStmt === 4,
        });
      } else if (q.type === 'essay') {
        const earned = Math.min(q.points, Math.max(0, Number(essayScores[q.id] ?? 0)));
        essayScore += earned;
        perQuestion.push({
          questionId: q.id,
          code: q.code,
          type: q.type,
          earned,
          max: q.points,
          correctDetail: 'Chấm tự luận theo rubric',
          isFullCorrect: earned >= q.points * 0.8,
        });
      }
    }

    const autoScore = Number((mcqScore + tfScore).toFixed(2));
    const totalScore = Number((autoScore + essayScore).toFixed(2));
    return {
      mcqScore: Number(mcqScore.toFixed(2)),
      tfScore: Number(tfScore.toFixed(2)),
      essayScore: Number(essayScore.toFixed(2)),
      autoScore,
      totalScore,
      mcqCorrectCount,
      perQuestion,
    };
  },
};

// ==================== 2. QUESTION BANK ENGINE ====================
export const QuestionBankEngine = {
  async getAllQuestions(includeInactive = false): Promise<QuestionItem[]> {
    return QuestionBankManager.getAllQuestions(includeInactive);
  },

  async getEligibleForExam(grade?: GradeLevel): Promise<QuestionItem[]> {
    return QuestionBankManager.getEligibleForExamGeneration(grade);
  },

  async saveQuestion(item: QuestionItem, summary = 'Lưu câu hỏi'): Promise<QuestionItem> {
    return QuestionBankManager.saveQuestion(item, summary);
  },

  async deleteCustomQuestion(id: string): Promise<void> {
    await QuestionBankManager.setLifecycleStatus(id, 'trashed', 'Chuyển vào thùng rác');
  },

  /** Delegates to multi-signal QuestionDeduplicationEngine (replaces naive legacy substring check) */
  findPossibleDuplicates(all: QuestionItem[]): Array<[QuestionItem, QuestionItem]> {
    return QuestionDeduplicationEngine.analyzeBank(all).map((c) => [c.primary, c.related]);
  },
};

// ==================== 3. MATRIX ENGINE ====================
export const MatrixEngine = {
  createDefaultMatrix(grade: GradeLevel, mode: 'tot_nghiep' | 'dinh_ki' = 'tot_nghiep'): ExamMatrix {
    const now = new Date().toISOString();
    const themes = CurriculumRegistry.getThemesByGrade(grade);

    if (mode === 'tot_nghiep' && grade === 12) {
      const rows: MatrixRow[] = themes.slice(0, 6).map((t, idx) => {
        const mcqDist = [
          { nb: 3, th: 1, vd: 0, tfQ: 1, tfNB: 2, tfTH: 1, tfVD: 1 },
          { nb: 2, th: 1, vd: 0, tfQ: 1, tfNB: 2, tfTH: 1, tfVD: 1 },
          { nb: 5, th: 3, vd: 0, tfQ: 1, tfNB: 1, tfTH: 2, tfVD: 1 },
          { nb: 1, th: 2, vd: 1, tfQ: 1, tfNB: 1, tfTH: 2, tfVD: 1 },
          { nb: 1, th: 1, vd: 1, tfQ: 0, tfNB: 0, tfTH: 0, tfVD: 0 },
          { nb: 1, th: 1, vd: 0, tfQ: 0, tfNB: 0, tfTH: 0, tfVD: 0 },
        ][idx] ?? { nb: 1, th: 1, vd: 0, tfQ: 0, tfNB: 0, tfTH: 0, tfVD: 0 };

        const firstLesson = t.lessons[0];
        return {
          id: `mr-${grade}-${idx + 1}`,
          themeTitle: t.themeTitle,
          lessonId: firstLesson?.id ?? `ls${grade}-b1`,
          knowledgeUnit: t.lessons.map((l) => l.title).slice(0, 2).join('; '),
          mcqNB: mcqDist.nb,
          mcqTH: mcqDist.th,
          mcqVD: mcqDist.vd,
          tfQuestionCount: mcqDist.tfQ,
          tfStmtNB: mcqDist.tfNB,
          tfStmtTH: mcqDist.tfTH,
          tfStmtVD: mcqDist.tfVD,
          essayNB: 0,
          essayTH: 0,
          essayVD: 0,
          essayPoints: 0,
          learningOutcome: firstLesson?.learningOutcomes[0] ?? 'Trình bày và phân tích được các sự kiện lịch sử tiêu biểu.',
          competency: idx % 2 === 0 ? 'tim_hieu_lich_su' : 'nhan_thuc_tu_duy_lich_su',
        };
      });

      return {
        id: `matrix-tn-12-${Date.now()}`,
        title: 'Ma trận Đề luyện thi Tốt nghiệp THPT môn Lịch sử (Chuẩn 2025–2026)',
        grade: 12,
        semester: 'ON_THI_TN',
        policyId: 'policy-thpt-2025-2026',
        durationMinutes: 50,
        totalPoints: 10,
        mcqPointEach: 0.25,
        tfMaxPointEach: 1.0,
        scoringConventionNote:
          'Phần II (Đúng/Sai): Mỗi câu gồm 4 ý (a, b, c, d), tính điểm phi tuyến chuẩn Bộ GD&ĐT: Đúng 1 ý = 0,10đ; 2 ý = 0,25đ; 3 ý = 0,50đ; 4 ý = 1,00đ. Tỉ lệ mức độ nhận thức trong ma trận được quy đổi theo số lệnh hỏi (24 lệnh MCQ + 16 lệnh ý Đúng/Sai = 40 lệnh hỏi).',
        rows,
        createdAt: now,
        updatedAt: now,
      };
    }

    // Định kì 45 phút (Công văn 7991)
    const sliceThemes = themes.slice(0, 4);
    const rows: MatrixRow[] = sliceThemes.map((t, idx) => {
      const firstLesson = t.lessons[0];
      return {
        id: `mr-${grade}-dk-${idx + 1}`,
        themeTitle: t.themeTitle,
        lessonId: firstLesson?.id ?? `ls${grade}-b1`,
        knowledgeUnit: t.lessons.map((l) => l.title).slice(0, 2).join('; '),
        mcqNB: 2,
        mcqTH: 1,
        mcqVD: 0,
        tfQuestionCount: idx === 0 ? 1 : 0,
        tfStmtNB: idx === 0 ? 1 : 0,
        tfStmtTH: idx === 0 ? 2 : 0,
        tfStmtVD: idx === 0 ? 1 : 0,
        essayNB: 0,
        essayTH: 0,
        essayVD: idx === sliceThemes.length - 1 ? 1 : 0,
        essayPoints: idx === sliceThemes.length - 1 ? 3.0 : 0,
        learningOutcome: firstLesson?.learningOutcomes[0] ?? 'Nêu và giải thích được nội dung trọng tâm bài học.',
        competency: idx === sliceThemes.length - 1 ? 'van_dung_kien_thuc_ki_nang' : 'nhan_thuc_tu_duy_lich_su',
      };
    });

    return {
      id: `matrix-dk-${grade}-${Date.now()}`,
      title: `Ma trận Đề kiểm tra định kì Lịch sử lớp ${grade} (Công văn 7991)`,
      grade,
      semester: 'HK2',
      policyId: 'policy-cv-7991-dinh-ki',
      durationMinutes: 45,
      totalPoints: 10,
      mcqPointEach: 0.25,
      tfMaxPointEach: 1.0,
      scoringConventionNote:
        'Tách bạch số câu Đúng/Sai và số ý (mỗi câu 4 ý). Điểm câu Đúng/Sai tính theo thang lũy tiến 0,10 – 0,25 – 0,50 – 1,00 điểm.',
      rows,
      createdAt: now,
      updatedAt: now,
    };
  },

  /**
   * Live two-way sync: recomputes an ExamMatrix directly from an ExamDocument's actual questions
   * so any edit/add/delete/replace/point change in the Exam Editor immediately updates the Matrix.
   */
  syncMatrixFromExam(exam: ExamDocument, baseMatrix?: ExamMatrix): ExamMatrix {
    const now = new Date().toISOString();
    const rowMap = new Map<string, MatrixRow>();
    const unitSets = new Map<string, Set<string>>();

    for (const q of exam.questions) {
      const key = q.themeTitle || 'Chủ đề chung';
      if (!rowMap.has(key)) {
        rowMap.set(key, {
          id: `sync-${key.slice(0, 12)}-${rowMap.size + 1}`,
          themeTitle: key,
          lessonId: q.lessonId,
          knowledgeUnit: q.knowledgeUnit,
          mcqNB: 0,
          mcqTH: 0,
          mcqVD: 0,
          tfQuestionCount: 0,
          tfStmtNB: 0,
          tfStmtTH: 0,
          tfStmtVD: 0,
          essayNB: 0,
          essayTH: 0,
          essayVD: 0,
          essayPoints: 0,
          learningOutcome: q.learningOutcome,
          competency: q.competency,
        });
        unitSets.set(key, new Set([q.knowledgeUnit]));
      } else {
        unitSets.get(key)?.add(q.knowledgeUnit);
      }

      const row = rowMap.get(key)!;
      if (q.type === 'true_false_4') {
        row.tfQuestionCount += 1;
        for (const st of q.statements ?? []) {
          if (st.level === 'nhan_biet') row.tfStmtNB += 1;
          else if (st.level === 'thong_hieu') row.tfStmtTH += 1;
          else row.tfStmtVD += 1;
        }
      } else if (q.type === 'essay') {
        if (q.level === 'nhan_biet') row.essayNB += 1;
        else if (q.level === 'thong_hieu') row.essayTH += 1;
        else row.essayVD += 1;
        row.essayPoints = Number((row.essayPoints + (Number(q.points) || 0)).toFixed(2));
      } else {
        if (q.level === 'nhan_biet') row.mcqNB += 1;
        else if (q.level === 'thong_hieu') row.mcqTH += 1;
        else row.mcqVD += 1;
      }
    }

    const rows = Array.from(rowMap.entries()).map(([k, r]) => ({
      ...r,
      knowledgeUnit: Array.from(unitSets.get(k) ?? [r.knowledgeUnit])
        .filter(Boolean)
        .slice(0, 3)
        .join('; '),
    }));

    const firstMcq = exam.questions.find((q) => q.type !== 'true_false_4' && q.type !== 'essay');
    const firstTf = exam.questions.find((q) => q.type === 'true_false_4');
    const mcqPointEach = firstMcq?.points ?? baseMatrix?.mcqPointEach ?? 0.25;
    const tfMaxPointEach = firstTf?.points ?? baseMatrix?.tfMaxPointEach ?? 1.0;

    return {
      id: baseMatrix?.id ?? `matrix-sync-${exam.id}`,
      title: `Ma trận đồng bộ – ${exam.title}`,
      grade: exam.grade,
      semester: (['HK1', 'HK2', 'CA_NAM', 'ON_THI_TN'].includes(exam.semester)
        ? exam.semester
        : 'HK2') as ExamMatrix['semester'],
      policyId: exam.policyId,
      durationMinutes: exam.durationMinutes,
      totalPoints: exam.totalPoints || 10,
      mcqPointEach,
      tfMaxPointEach,
      scoringConventionNote:
        baseMatrix?.scoringConventionNote ??
        'Ma trận tự động đồng bộ 2 chiều từ Đề thi hiện tại. Điểm Đúng/Sai tính theo thang lũy tiến 0,10 – 0,25 – 0,50 – 1,00 điểm.',
      rows,
      createdAt: baseMatrix?.createdAt ?? now,
      updatedAt: now,
    };
  },

  summarizeMatrix(matrix: ExamMatrix) {
    let mcqNB = 0;
    let mcqTH = 0;
    let mcqVD = 0;
    let tfQuestions = 0;
    let tfStmtNB = 0;
    let tfStmtTH = 0;
    let tfStmtVD = 0;
    let essayCount = 0;
    let essayPoints = 0;

    for (const r of matrix.rows) {
      mcqNB += r.mcqNB;
      mcqTH += r.mcqTH;
      mcqVD += r.mcqVD;
      tfQuestions += r.tfQuestionCount;
      tfStmtNB += r.tfStmtNB;
      tfStmtTH += r.tfStmtTH;
      tfStmtVD += r.tfStmtVD;
      essayCount += r.essayNB + r.essayTH + r.essayVD;
      essayPoints += r.essayPoints;
    }

    const totalMcq = mcqNB + mcqTH + mcqVD;
    const totalTfStmts = tfStmtNB + tfStmtTH + tfStmtVD;
    const totalMcqPoints = Number((totalMcq * matrix.mcqPointEach).toFixed(2));
    const totalTfPoints = Number((tfQuestions * matrix.tfMaxPointEach).toFixed(2));
    const totalPoints = Number((totalMcqPoints + totalTfPoints + essayPoints).toFixed(2));

    const totalNBUnits = mcqNB + tfStmtNB + matrix.rows.reduce((s, r) => s + r.essayNB, 0);
    const totalTHUnits = mcqTH + tfStmtTH + matrix.rows.reduce((s, r) => s + r.essayTH, 0);
    const totalVDUnits = mcqVD + tfStmtVD + matrix.rows.reduce((s, r) => s + r.essayVD, 0);
    const totalUnits = Math.max(1, totalNBUnits + totalTHUnits + totalVDUnits);

    const warnings: string[] = [];
    if (Math.abs(totalPoints - matrix.totalPoints) > 0.01) {
      warnings.push(`Tổng điểm hiện tại là ${totalPoints} điểm, chưa khớp mục tiêu ${matrix.totalPoints} điểm.`);
    }
    if (totalTfStmts !== tfQuestions * 4) {
      warnings.push(`Tổng số ý Đúng/Sai (${totalTfStmts}) cần bằng 4 × số câu Đúng/Sai (${tfQuestions * 4}).`);
    }

    return {
      mcqNB,
      mcqTH,
      mcqVD,
      totalMcq,
      tfQuestions,
      tfStmtNB,
      tfStmtTH,
      tfStmtVD,
      totalTfStmts,
      essayCount,
      essayPoints: Number(essayPoints.toFixed(2)),
      totalMcqPoints,
      totalTfPoints,
      totalPoints,
      nbPercent: Math.round((totalNBUnits / totalUnits) * 100),
      thPercent: Math.round((totalTHUnits / totalUnits) * 100),
      vdPercent: Math.round((totalVDUnits / totalUnits) * 100),
      warnings,
    };
  },
};

// ==================== 4. SPECIFICATION ENGINE (BẢN ĐẶC TẢ ĐỒNG BỘ 2 CHIỀU) ====================
export interface SpecificationRow {
  rowId: string;
  themeTitle: string;
  knowledgeUnit: string;
  learningOutcome: string;
  competencyLabel: string;
  mcqNB: number;
  mcqTH: number;
  mcqVD: number;
  tfQuestionCount: number;
  tfStmtBreakdown: string;
  essayCount: number;
  essayPoints: number;
  mappedQuestionCodes: string[];
}

export const SpecificationEngine = {
  buildFromMatrix(matrix: ExamMatrix, exam?: ExamDocument): SpecificationRow[] {
    const competencyNames: Record<string, string> = {
      tim_hieu_lich_su: 'Tìm hiểu lịch sử',
      nhan_thuc_tu_duy_lich_su: 'Nhận thức và tư duy lịch sử',
      van_dung_kien_thuc_ki_nang: 'Vận dụng kiến thức, kĩ năng đã học',
    };

    return matrix.rows.map((r) => {
      const mapped = exam
        ? exam.questions
            .filter((q) => q.themeTitle === r.themeTitle || q.lessonId === r.lessonId)
            .map((q) => q.code)
        : [];
      return {
        rowId: r.id,
        themeTitle: r.themeTitle,
        knowledgeUnit: r.knowledgeUnit,
        learningOutcome: r.learningOutcome,
        competencyLabel: competencyNames[r.competency] ?? 'Nhận thức và tư duy lịch sử',
        mcqNB: r.mcqNB,
        mcqTH: r.mcqTH,
        mcqVD: r.mcqVD,
        tfQuestionCount: r.tfQuestionCount,
        tfStmtBreakdown: `${r.tfStmtNB} NB – ${r.tfStmtTH} TH – ${r.tfStmtVD} VD`,
        essayCount: r.essayNB + r.essayTH + r.essayVD,
        essayPoints: r.essayPoints,
        mappedQuestionCodes: mapped,
      };
    });
  },

  buildFromExam(exam: ExamDocument, baseMatrix?: ExamMatrix): SpecificationRow[] {
    const syncedMatrix = MatrixEngine.syncMatrixFromExam(exam, baseMatrix);
    return this.buildFromMatrix(syncedMatrix, exam);
  },
};

// ==================== 5. EXAM GENERATOR (CHẶT CHẼ §16) ====================
export const ExamGenerator = {
  /**
   * Sinh đề từ Ma trận & Ngân hàng câu hỏi.
   * Áp dụng quy tắc kiểm định chất lượng §16:
   * - Chỉ chọn câu active, không bị cách ly/lưu trữ/thùng rác, đã xác nhận đáp án, không có lỗi chất lượng nghiêm trọng.
   * - Không chọn 2 câu cùng relatedKnowledgeGroupId vào chung một đề.
   * - Báo cáo minh bạch số câu bị loại trừ và số ô còn thiếu.
   */
  generateFromMatrix(
    matrix: ExamMatrix,
    bank: QuestionItem[],
    meta: { title: string; schoolName: string; departmentName: string; schoolYear: string; examCode: string },
  ): { exam: ExamDocument; missingReport: string[]; excludedCount: number } {
    const usedIds = new Set<string>();
    const usedRelatedGroups = new Set<string>();
    const pickedMcq: QuestionItem[] = [];
    const pickedTf: QuestionItem[] = [];
    const pickedEssay: QuestionItem[] = [];
    const missingReport: string[] = [];

    const gradeRaw = bank.filter((q) => q.grade === matrix.grade);
    const gradeBank = gradeRaw.filter((q) => {
      if ((q.lifecycleStatus ?? 'active') !== 'active') return false;
      if (q.answerUnverified) return false;
      return QuestionQualityEngine.validateQuestion(q).eligibleForAutoExam;
    });
    const excludedCount = gradeRaw.length - gradeBank.length;

    const canPick = (q: QuestionItem) => {
      if (usedIds.has(q.id)) return false;
      if (q.relatedKnowledgeGroupId && usedRelatedGroups.has(q.relatedKnowledgeGroupId)) return false;
      return true;
    };

    const registerPick = (q: QuestionItem, targetArr: QuestionItem[]) => {
      usedIds.add(q.id);
      if (q.relatedKnowledgeGroupId) usedRelatedGroups.add(q.relatedKnowledgeGroupId);
      targetArr.push(structuredClone(q));
    };

    const pickBy = (
      type: QuestionItem['type'],
      themeTitle: string,
      level: CognitiveLevel | 'any',
      count: number,
      targetArr: QuestionItem[],
      label: string,
    ) => {
      if (count <= 0) return;
      const matchesType = (q: QuestionItem) =>
        type === 'mcq'
          ? q.type === 'mcq' || q.type === 'map_reading' || q.type === 'source_analysis' || q.type === 'data_analysis'
          : q.type === type;

      let taken = 0;
      // 1. Strict: same theme + same level
      for (const q of gradeBank) {
        if (taken >= count) break;
        if (canPick(q) && matchesType(q) && q.themeTitle === themeTitle && (level === 'any' || q.level === level)) {
          registerPick(q, targetArr);
          taken++;
        }
      }
      // 2. Fallback: same grade + same level
      if (taken < count) {
        for (const q of gradeBank) {
          if (taken >= count) break;
          if (canPick(q) && matchesType(q) && (level === 'any' || q.level === level)) {
            registerPick(q, targetArr);
            taken++;
          }
        }
      }
      // 3. Fallback: same grade + same type
      if (taken < count) {
        for (const q of gradeBank) {
          if (taken >= count) break;
          if (canPick(q) && matchesType(q)) {
            registerPick(q, targetArr);
            taken++;
          }
        }
      }
      if (taken < count) {
        missingReport.push(
          `Chủ đề "${themeTitle}" thiếu ${count - taken} câu ${label} đạt chuẩn trong Ngân hàng lớp ${matrix.grade}. Vui lòng bổ sung hoặc duyệt câu đang cách ly.`,
        );
      }
    };

    for (const row of matrix.rows) {
      pickBy('mcq', row.themeTitle, 'nhan_biet', row.mcqNB, pickedMcq, 'Trắc nghiệm (Nhận biết)');
      pickBy('mcq', row.themeTitle, 'thong_hieu', row.mcqTH, pickedMcq, 'Trắc nghiệm (Thông hiểu)');
      pickBy('mcq', row.themeTitle, 'van_dung', row.mcqVD, pickedMcq, 'Trắc nghiệm (Vận dụng)');
      pickBy('true_false_4', row.themeTitle, 'any', row.tfQuestionCount, pickedTf, 'Đúng/Sai 4 ý');
      const totalEs = row.essayNB + row.essayTH + row.essayVD;
      pickBy('essay', row.themeTitle, 'any', totalEs, pickedEssay, 'Tự luận');
    }

    const now = new Date().toISOString();
    const exam: ExamDocument = {
      id: `exam-${Date.now()}`,
      title: meta.title || matrix.title.replace('Ma trận', 'Đề'),
      schoolName: meta.schoolName || 'TRƯỜNG THPT',
      departmentName: meta.departmentName || 'SỞ GIÁO DỤC VÀ ĐÀO TẠO',
      schoolYear: meta.schoolYear || '2025 – 2026',
      semester: matrix.semester,
      grade: matrix.grade,
      policyId: matrix.policyId,
      matrixId: matrix.id,
      durationMinutes: matrix.durationMinutes,
      totalPoints: matrix.totalPoints,
      examCode: meta.examCode || '101',
      questions: [...pickedMcq, ...pickedTf, ...pickedEssay],
      createdAt: now,
      updatedAt: now,
    };

    return { exam, missingReport, excludedCount };
  },

  parsePlainTextExam(rawText: string, grade: GradeLevel): { questions: QuestionItem[]; warnings: string[] } {
    const res = QuestionImportEngine.importFromPastedText(rawText, grade);
    return {
      questions: res.drafts.map((d) => d.question),
      warnings: [...res.warnings, ...res.drafts.flatMap((d) => d.importWarnings)],
    };
  },

  async importFromDocx(file: File, grade: GradeLevel) {
    const res = await QuestionImportEngine.importFromDocx(file, grade);
    return {
      questions: res.drafts.map((d) => d.question),
      warnings: [...res.warnings, ...res.drafts.flatMap((d) => d.importWarnings)],
    };
  },

  async importFromPdf(file: File, grade: GradeLevel) {
    const res = await QuestionImportEngine.importFromPdf(file, grade);
    return {
      questions: res.drafts.map((d) => d.question),
      warnings: [...res.warnings, ...res.drafts.flatMap((d) => d.importWarnings)],
    };
  },

  async importFromExcel(file: File, grade: GradeLevel): Promise<{ questions: QuestionItem[]; warnings: string[] }> {
    const res = await QuestionImportEngine.importFromExcel(file, grade);
    return {
      questions: res.drafts.map((d) => d.question),
      warnings: [...res.warnings, ...res.drafts.flatMap((d) => d.importWarnings)],
    };
  },
};

// ==================== 6. EXAM SHUFFLE ENGINE (TRỘN 2–100 MÃ ĐỀ AN TOÀN + BẢNG ĐỐI CHIẾU KIỂM CHỨNG) ====================
export interface ShuffleOptions {
  variantCount: number; // 2..100
  startCode: number; // e.g., 101
  seed: number;
  shuffleQuestionOrder: boolean;
  shuffleMcqOptions: boolean;
  shuffleTfStatements: boolean;
}

function formatAnswerLabel(q: QuestionItem): string {
  if (q.type === 'true_false_4' && q.statements) {
    return q.statements.map((s) => `${s.key}) ${s.isTrue ? 'Đ' : 'S'}`).join(' | ');
  }
  if (q.type === 'essay') return `Tự luận (${q.points}đ)`;
  return q.correctOption ?? '—';
}

export const ExamShuffleEngine = {
  generateVariants(exam: ExamDocument, options: ShuffleOptions): ShuffledExamVariant[] {
    const count = Math.max(2, Math.min(100, Math.floor(options.variantCount)));
    const variants: ShuffledExamVariant[] = [];

    const mcqList = exam.questions.filter((q) => q.type !== 'true_false_4' && q.type !== 'essay');
    const tfList = exam.questions.filter((q) => q.type === 'true_false_4');
    const essayList = exam.questions.filter((q) => q.type === 'essay');

    // Original ordered reference for verification table
    const originalOrdered = [...mcqList, ...tfList, ...essayList];
    const originalIndexMap = new Map<string, { num: number; q: QuestionItem }>();
    originalOrdered.forEach((q, idx) => originalIndexMap.set(q.id, { num: idx + 1, q }));

    const groupPreserveShuffle = (items: QuestionItem[], rand: () => number): QuestionItem[] => {
      if (!options.shuffleQuestionOrder) return items.map((x) => structuredClone(x));
      const blocks: Array<{ locked: boolean; items: QuestionItem[] }> = [];
      const seenGroups = new Set<string>();

      items.forEach((q) => {
        // Keep shared stimulusId or groupId questions strictly together
        const grpKey = q.groupId || (q.stimulusId ? `stim::${q.stimulusId}` : undefined);
        if (grpKey) {
          if (seenGroups.has(grpKey)) return;
          seenGroups.add(grpKey);
          const groupItems = items
            .filter((item) => (item.groupId || (item.stimulusId ? `stim::${item.stimulusId}` : undefined)) === grpKey)
            .map((x) => structuredClone(x));
          blocks.push({ locked: Boolean(q.lockOrder), items: groupItems });
        } else {
          blocks.push({ locked: Boolean(q.lockOrder), items: [structuredClone(q)] });
        }
      });

      const unlocked = seededShuffle(
        blocks.filter((b) => !b.locked),
        rand,
      );
      const result: QuestionItem[] = [];
      let uPtr = 0;
      for (const b of blocks) {
        if (b.locked) result.push(...b.items);
        else result.push(...unlocked[uPtr++].items);
      }
      return result;
    };

    for (let v = 0; v < count; v++) {
      const code = String(options.startCode + v);
      const variantSeed = options.seed + v * 7919;
      const rand = createPRNG(variantSeed);

      const orderedMcq = groupPreserveShuffle(mcqList, rand).map((q) => {
        if (!options.shuffleMcqOptions || !q.options || q.options.length < 2) {
          return q;
        }

        // Ensure stable IDs for every option before shuffling
        const withIds = q.options.map((o, idx) => ({
          ...o,
          id: o.id || `${q.id}-opt-${idx}`,
        }));
        const correctId =
          q.correctOptionId ??
          withIds.find((o) => o.key === q.correctOption)?.id;

        const isPosLocked = (text: string, lockFlag?: boolean) =>
          Boolean(lockFlag) || /tất cả.*(?:đáp án|phương án)|cả\s+[abc]\s+và/i.test(text);

        const movable = withIds.filter((o) => !isPosLocked(o.text, o.lockPosition));
        const shuffledMovable = seededShuffle(movable, rand);
        let mPtr = 0;
        const keys: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];

        const newOptions = withIds.map((o, idx) => {
          const chosen = isPosLocked(o.text, o.lockPosition) ? o : shuffledMovable[mPtr++];
          return {
            ...chosen,
            key: keys[idx] ?? chosen.key,
          };
        });

        const matchedCorrect = newOptions.find((o) => o.id === correctId);
        return {
          ...q,
          options: newOptions,
          correctOption: matchedCorrect?.key ?? q.correctOption,
          correctOptionId: matchedCorrect?.id ?? correctId,
        };
      });

      const orderedTf = groupPreserveShuffle(tfList, rand).map((q) => {
        if (!options.shuffleTfStatements || !q.statements) return q;
        const shuffledStmts = seededShuffle(q.statements, rand);
        const keys: Array<'a' | 'b' | 'c' | 'd'> = ['a', 'b', 'c', 'd'];
        return {
          ...q,
          statements: shuffledStmts.map((st, idx) => ({ ...st, key: keys[idx] })),
        };
      });

      const finalQuestions = [...orderedMcq, ...orderedTf, ...essayList.map((e) => structuredClone(e))];

      const answerKey = finalQuestions.map((q, idx) => ({
        questionNumber: idx + 1,
        originalCode: q.code,
        type: q.type,
        correctAnswer: formatAnswerLabel(q),
      }));

      const verificationRows: ShuffleVerificationRow[] = finalQuestions.map((q, idx) => {
        const orig = originalIndexMap.get(q.id);
        const origQ = orig?.q ?? q;

        // Verify answer integrity: correct option text/id still matches original correct option text
        let answerIntegrityOk = true;
        if (q.type === 'true_false_4' && q.statements && origQ.statements) {
          answerIntegrityOk =
            q.statements.length === origQ.statements.length &&
            q.statements.every((st) => origQ.statements!.some((o) => o.text === st.text && o.isTrue === st.isTrue));
        } else if (q.options && origQ.options && q.correctOption && origQ.correctOption) {
          const newAnsText = q.options.find((o) => o.key === q.correctOption)?.text;
          const origAnsText = origQ.options.find((o) => o.key === origQ.correctOption)?.text;
          answerIntegrityOk = Boolean(newAnsText && origAnsText && newAnsText === origAnsText);
        }

        const stimulusIntact =
          (q.sourcePassage ?? '') === (origQ.sourcePassage ?? '') &&
          (q.stimulusId ?? '') === (origQ.stimulusId ?? '');

        return {
          questionNumber: idx + 1,
          originalQuestionNumber: orig?.num ?? idx + 1,
          originalCode: q.code,
          type: q.type,
          originalAnswer: formatAnswerLabel(origQ),
          shuffledAnswer: formatAnswerLabel(q),
          stimulusIntact,
          answerIntegrityOk,
        };
      });

      variants.push({
        examCode: code,
        seed: variantSeed,
        questions: finalQuestions,
        answerKey,
        verificationRows,
      });
    }

    return variants;
  },
};
