import mammoth from 'mammoth';
import ExcelJS from 'exceljs';
import type {
  CognitiveLevel,
  ExamDocument,
  ExamMatrix,
  GradeLevel,
  MatrixRow,
  QuestionItem,
  ShuffledExamVariant,
  TrueFalseStatement,
} from '../types/history';
import { DEFAULT_QUESTION_BANK } from '../questions/questionBankData';
import { CurriculumRegistry } from '../curriculum/CurriculumRegistry';
import { db } from '../storage/db';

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
  async getAllQuestions(): Promise<QuestionItem[]> {
    const custom = await db.customQuestions.toArray();
    const map = new Map<string, QuestionItem>();
    for (const q of DEFAULT_QUESTION_BANK) map.set(q.id, q);
    for (const q of custom) map.set(q.id, q);
    return Array.from(map.values());
  },

  async saveQuestion(item: QuestionItem): Promise<void> {
    await db.customQuestions.put(item);
  },

  async deleteCustomQuestion(id: string): Promise<void> {
    await db.customQuestions.delete(id);
  },

  findPossibleDuplicates(all: QuestionItem[]): Array<[QuestionItem, QuestionItem]> {
    const pairs: Array<[QuestionItem, QuestionItem]> = [];
    const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const a = norm(all[i].content);
        const b = norm(all[j].content);
        if (a.length > 20 && (a === b || a.includes(b) || b.includes(a))) {
          pairs.push([all[i], all[j]]);
        }
      }
    }
    return pairs;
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
};

// ==================== 5. EXAM GENERATOR (3 PHƯƠNG THỨC) ====================
export const ExamGenerator = {
  /**
   * Cách 1: Sinh đề từ Ma trận & Ngân hàng câu hỏi (báo rõ ô thiếu câu hỏi thay vì bịa dữ liệu)
   */
  generateFromMatrix(
    matrix: ExamMatrix,
    bank: QuestionItem[],
    meta: { title: string; schoolName: string; departmentName: string; schoolYear: string; examCode: string },
  ): { exam: ExamDocument; missingReport: string[] } {
    const usedIds = new Set<string>();
    const pickedMcq: QuestionItem[] = [];
    const pickedTf: QuestionItem[] = [];
    const pickedEssay: QuestionItem[] = [];
    const missingReport: string[] = [];

    const gradeBank = bank.filter((q) => q.grade === matrix.grade);

    const pickBy = (
      type: QuestionItem['type'],
      themeTitle: string,
      level: CognitiveLevel | 'any',
      count: number,
      targetArr: QuestionItem[],
      label: string,
    ) => {
      if (count <= 0) return;
      // Ưu tiên đúng chủ đề + đúng mức độ
      const strict = gradeBank.filter(
        (q) =>
          !usedIds.has(q.id) &&
          q.type === type &&
          q.themeTitle === themeTitle &&
          (level === 'any' || q.level === level),
      );
      let taken = 0;
      for (const q of strict) {
        if (taken >= count) break;
        usedIds.add(q.id);
        targetArr.push(q);
        taken++;
      }
      // Nếu thiếu trong chủ đề, lấy tiếp cùng lớp & cùng loại (và ghi chú báo cáo rõ ràng)
      if (taken < count) {
        const sameGrade = gradeBank.filter(
          (q) => !usedIds.has(q.id) && q.type === type && (level === 'any' || q.level === level),
        );
        for (const q of sameGrade) {
          if (taken >= count) break;
          usedIds.add(q.id);
          targetArr.push(q);
          taken++;
        }
      }
      if (taken < count) {
        const fallbackType = gradeBank.filter((q) => !usedIds.has(q.id) && q.type === type);
        for (const q of fallbackType) {
          if (taken >= count) break;
          usedIds.add(q.id);
          targetArr.push(q);
          taken++;
        }
      }
      if (taken < count) {
        missingReport.push(
          `Chủ đề "${themeTitle}" thiếu ${count - taken} câu ${label} trong Ngân hàng câu hỏi lớp ${matrix.grade}. Giáo viên vui lòng bổ sung thêm câu hỏi.`,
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

    return { exam, missingReport };
  },

  /**
   * Cách 3: Phân tích văn bản đề thi (từ Word .docx qua Mammoth, dán trực tiếp) -> rà soát trước khi lưu
   */
  parsePlainTextExam(rawText: string, grade: GradeLevel): { questions: QuestionItem[]; warnings: string[] } {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const questions: QuestionItem[] = [];
    const warnings: string[] = [];

    let current: {
      stem: string[];
      options: Array<{ key: 'A' | 'B' | 'C' | 'D'; text: string }>;
      tfStatements: Array<{ key: 'a' | 'b' | 'c' | 'd'; text: string }>;
      correctHint?: 'A' | 'B' | 'C' | 'D';
    } | null = null;

    const flush = () => {
      if (!current) return;
      const content = current.stem.join(' ').trim();
      if (!content) return;
      const idx = questions.length + 1;
      if (current.tfStatements.length >= 2) {
        const padded: TrueFalseStatement[] = (['a', 'b', 'c', 'd'] as const).map((k) => {
          const found = current!.tfStatements.find((s) => s.key === k);
          return {
            key: k,
            text: found?.text ?? `(Chưa nhận diện ý ${k} – giáo viên kiểm tra lại)`,
            isTrue: true,
            level: 'thong_hieu',
          };
        });
        questions.push({
          id: `imp-${Date.now()}-${idx}`,
          code: `IMP-TF-${String(idx).padStart(3, '0')}`,
          grade,
          themeTitle: 'Đề nhập từ tệp / văn bản',
          lessonId: `ls${grade}-b1`,
          knowledgeUnit: 'Chờ phân loại bài học',
          learningOutcome: 'Giáo viên rà soát yêu cầu cần đạt.',
          competency: 'nhan_thuc_tu_duy_lich_su',
          level: 'thong_hieu',
          type: 'true_false_4',
          content,
          statements: padded,
          explanation: 'Giáo viên kiểm tra và cập nhật đáp án Đúng/Sai cho từng ý.',
          points: 1.0,
          source: 'Nhập từ tệp giáo viên',
          verificationStatus: 'pending_review',
        });
        warnings.push(`Câu ${idx} (Đúng/Sai): Hệ thống không tự đoán đáp án; vui lòng đánh dấu Đúng/Sai trước khi lưu.`);
      } else if (current.options.length >= 2) {
        questions.push({
          id: `imp-${Date.now()}-${idx}`,
          code: `IMP-MCQ-${String(idx).padStart(3, '0')}`,
          grade,
          themeTitle: 'Đề nhập từ tệp / văn bản',
          lessonId: `ls${grade}-b1`,
          knowledgeUnit: 'Chờ phân loại bài học',
          learningOutcome: 'Giáo viên rà soát yêu cầu cần đạt.',
          competency: 'tim_hieu_lich_su',
          level: 'nhan_biet',
          type: 'mcq',
          content,
          options: current.options,
          correctOption: current.correctHint ?? 'A',
          explanation: current.correctHint
            ? 'Đã nhận diện gợi ý đáp án từ văn bản gốc.'
            : 'Chưa thấy dòng đáp án — tạm đặt A, vui lòng kiểm tra lại.',
          points: 0.25,
          source: 'Nhập từ tệp giáo viên',
          verificationStatus: current.correctHint ? 'verified' : 'pending_review',
        });
        if (!current.correctHint) {
          warnings.push(`Câu ${idx}: Chưa phát hiện đáp án trong tệp, cần giáo viên xác nhận đáp án đúng.`);
        }
      } else {
        questions.push({
          id: `imp-${Date.now()}-${idx}`,
          code: `IMP-ES-${String(idx).padStart(3, '0')}`,
          grade,
          themeTitle: 'Đề nhập từ tệp / văn bản',
          lessonId: `ls${grade}-b1`,
          knowledgeUnit: 'Chờ phân loại bài học',
          learningOutcome: 'Giáo viên rà soát yêu cầu cần đạt.',
          competency: 'van_dung_kien_thuc_ki_nang',
          level: 'van_dung',
          type: 'essay',
          content,
          essayRubric: 'Giáo viên nhập hướng dẫn chấm chi tiết.',
          explanation: 'Câu hỏi tự luận nhập từ văn bản.',
          points: 2.0,
          source: 'Nhập từ tệp giáo viên',
          verificationStatus: 'pending_review',
        });
      }
      current = null;
    };

    for (const line of lines) {
      const qMatch = line.match(/^(?:Câu|Bài)\s*\d+\s*[:.)-]?\s*(.*)$/i);
      if (qMatch) {
        flush();
        current = { stem: [qMatch[1] || line], options: [], tfStatements: [] };
        continue;
      }
      if (!current) continue;

      const ansMatch = line.match(/^(?:Đáp án|ĐA|Answer)\s*[:.-]?\s*([ABCD])\b/i);
      if (ansMatch) {
        current.correctHint = ansMatch[1].toUpperCase() as 'A' | 'B' | 'C' | 'D';
        continue;
      }

      const optMatch = line.match(/^([ABCD])\s*[.)]\s*(.+)$/);
      if (optMatch) {
        const key = optMatch[1] as 'A' | 'B' | 'C' | 'D';
        current.options.push({ key, text: optMatch[2].trim() });
        continue;
      }

      const tfMatch = line.match(/^([abcd])\s*[.)]\s*(.+)$/);
      if (tfMatch) {
        const key = tfMatch[1] as 'a' | 'b' | 'c' | 'd';
        current.tfStatements.push({ key, text: tfMatch[2].trim() });
        continue;
      }

      current.stem.push(line);
    }
    flush();

    if (questions.length === 0) {
      warnings.push('Không nhận diện được câu hỏi nào. Hãy đảm bảo mỗi câu bắt đầu bằng "Câu 1:", "Câu 2:" và các phương án "A.", "B.", "C.", "D." hoặc "a)", "b)", "c)", "d)".');
    }

    return { questions, warnings };
  },

  async importFromDocx(file: File, grade: GradeLevel) {
    const buffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    return this.parsePlainTextExam(result.value, grade);
  },

  async importFromExcel(file: File, grade: GradeLevel): Promise<{ questions: QuestionItem[]; warnings: string[] }> {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await file.arrayBuffer());
    const ws = wb.worksheets[0];
    const questions: QuestionItem[] = [];
    const warnings: string[] = [];
    if (!ws) return { questions, warnings: ['Tệp Excel không có trang tính nào.'] };

    ws.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // header
      const content = String(row.getCell(1).value ?? '').trim();
      if (!content) return;
      const optA = String(row.getCell(2).value ?? '').trim();
      const optB = String(row.getCell(3).value ?? '').trim();
      const optC = String(row.getCell(4).value ?? '').trim();
      const optD = String(row.getCell(5).value ?? '').trim();
      const correct = String(row.getCell(6).value ?? 'A').trim().toUpperCase() as 'A' | 'B' | 'C' | 'D';
      const levelRaw = String(row.getCell(7).value ?? 'nhan_biet').trim().toLowerCase();
      const level: CognitiveLevel =
        levelRaw.includes('vận') || levelRaw === 'van_dung'
          ? 'van_dung'
          : levelRaw.includes('hiểu') || levelRaw === 'thong_hieu'
            ? 'thong_hieu'
            : 'nhan_biet';

      questions.push({
        id: `xls-${Date.now()}-${rowNumber}`,
        code: `XLS-${grade}-${String(rowNumber - 1).padStart(3, '0')}`,
        grade,
        themeTitle: String(row.getCell(8).value ?? 'Nhập từ Excel').trim(),
        lessonId: `ls${grade}-b1`,
        knowledgeUnit: 'Nhập từ bảng tính Excel',
        learningOutcome: 'Giáo viên rà soát yêu cầu cần đạt.',
        competency: 'tim_hieu_lich_su',
        level,
        type: 'mcq',
        content,
        options: [
          { key: 'A', text: optA || 'Phương án A' },
          { key: 'B', text: optB || 'Phương án B' },
          { key: 'C', text: optC || 'Phương án C' },
          { key: 'D', text: optD || 'Phương án D' },
        ],
        correctOption: ['A', 'B', 'C', 'D'].includes(correct) ? correct : 'A',
        explanation: String(row.getCell(9).value ?? 'Nhập từ tệp Excel.').trim(),
        points: 0.25,
        source: 'Excel giáo viên nhập',
        verificationStatus: 'pending_review',
      });
    });

    if (questions.length === 0) {
      warnings.push('Không đọc được dòng câu hỏi nào. Định dạng cột: Nội dung | A | B | C | D | Đáp án | Mức độ | Chủ đề | Giải thích.');
    }
    return { questions, warnings };
  },
};

// ==================== 6. EXAM SHUFFLE ENGINE (TRỘN 2–100 MÃ ĐỀ AN TOÀN NGỮ LIỆU) ====================
export interface ShuffleOptions {
  variantCount: number; // 2..100
  startCode: number; // e.g., 101
  seed: number;
  shuffleQuestionOrder: boolean;
  shuffleMcqOptions: boolean;
  shuffleTfStatements: boolean;
}

export const ExamShuffleEngine = {
  generateVariants(exam: ExamDocument, options: ShuffleOptions): ShuffledExamVariant[] {
    const count = Math.max(2, Math.min(100, Math.floor(options.variantCount)));
    const variants: ShuffledExamVariant[] = [];

    const mcqList = exam.questions.filter((q) => q.type !== 'true_false_4' && q.type !== 'essay');
    const tfList = exam.questions.filter((q) => q.type === 'true_false_4');
    const essayList = exam.questions.filter((q) => q.type === 'essay');

    const groupPreserveShuffle = (items: QuestionItem[], rand: () => number): QuestionItem[] => {
      if (!options.shuffleQuestionOrder) return [...items];
      // Tách các câu khóa vị trí hoặc nhóm ngữ liệu chung (groupId)
      const blocks: Array<{ locked: boolean; index: number; items: QuestionItem[] }> = [];
      const seenGroups = new Set<string>();

      items.forEach((q, idx) => {
        if (q.groupId) {
          if (seenGroups.has(q.groupId)) return;
          seenGroups.add(q.groupId);
          const groupItems = items.filter((item) => item.groupId === q.groupId);
          blocks.push({ locked: Boolean(q.lockOrder), index: idx, items: groupItems });
        } else {
          blocks.push({ locked: Boolean(q.lockOrder), index: idx, items: [q] });
        }
      });

      const unlocked = seededShuffle(
        blocks.filter((b) => !b.locked),
        rand,
      );
      const result: QuestionItem[] = [];
      let uPtr = 0;
      for (const b of blocks) {
        if (b.locked) {
          result.push(...b.items);
        } else {
          result.push(...unlocked[uPtr++].items);
        }
      }
      return result;
    };

    for (let v = 0; v < count; v++) {
      const code = String(options.startCode + v);
      const variantSeed = options.seed + v * 7919;
      const rand = createPRNG(variantSeed);

      const orderedMcq = groupPreserveShuffle(mcqList, rand).map((q) => {
        if (!options.shuffleMcqOptions || !q.options || q.options.length < 2) {
          return { ...q };
        }
        const hasPositionLocked = q.options.some((o) => o.lockPosition || /tất cả.*đáp án|cả\s+[abc]\s+và/i.test(o.text));
        const originalCorrectText = q.options.find((o) => o.key === q.correctOption)?.text;

        const movable = q.options.filter((o) => !(hasPositionLocked && (o.lockPosition || /tất cả.*đáp án|cả\s+[abc]\s+và/i.test(o.text))));
        const shuffledMovable = seededShuffle(movable, rand);
        let mPtr = 0;
        const keys: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
        const newOptions = q.options.map((o, idx) => {
          const locked = hasPositionLocked && (o.lockPosition || /tất cả.*đáp án|cả\s+[abc]\s+và/i.test(o.text));
          const chosen = locked ? o : shuffledMovable[mPtr++];
          return { key: keys[idx], text: chosen.text, lockPosition: chosen.lockPosition };
        });

        const newCorrect = newOptions.find((o) => o.text === originalCorrectText)?.key ?? q.correctOption;
        return {
          ...q,
          options: newOptions,
          correctOption: newCorrect,
        };
      });

      const orderedTf = groupPreserveShuffle(tfList, rand).map((q) => {
        if (!options.shuffleTfStatements || !q.statements) return { ...q };
        const shuffledStmts = seededShuffle(q.statements, rand);
        const keys: Array<'a' | 'b' | 'c' | 'd'> = ['a', 'b', 'c', 'd'];
        return {
          ...q,
          statements: shuffledStmts.map((st, idx) => ({ ...st, key: keys[idx] })),
        };
      });

      const finalQuestions = [...orderedMcq, ...orderedTf, ...essayList];
      const answerKey = finalQuestions.map((q, idx) => {
        let correctAnswer = '';
        if (q.type === 'true_false_4' && q.statements) {
          correctAnswer = q.statements.map((s) => `${s.key}) ${s.isTrue ? 'Đ' : 'S'}`).join(' | ');
        } else if (q.type === 'essay') {
          correctAnswer = `Tự luận (${q.points}đ)`;
        } else {
          correctAnswer = q.correctOption ?? '—';
        }
        return {
          questionNumber: idx + 1,
          originalCode: q.code,
          type: q.type,
          correctAnswer,
        };
      });

      variants.push({
        examCode: code,
        seed: variantSeed,
        questions: finalQuestions,
        answerKey,
      });
    }

    return variants;
  },
};
