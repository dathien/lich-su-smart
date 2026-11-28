import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  GripVertical,
  Plus,
  RefreshCw,
  Save,
  Search,
  Shuffle,
  Sparkles,
  Table2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ExamGenerator,
  MatrixEngine,
  SpecificationEngine,
} from '../engines/assessmentEngines';
import { ExportEngine } from '../engines/exportEngine';
import { db } from '../storage/db';
import { useAppStore } from '../store/useAppStore';
import { QuestionStorageManager } from '../questions/questionStorageManager';
import { HistoricalStimulusLibrary } from '../questions/stimulusLibrary';
import { SafeRichHtml } from '../questions/htmlSanitizer';
import { QuestionEditorModal } from '../components/question-editor/QuestionEditorModal';
import type {
  ExamDocument,
  ExamMatrix,
  GradeLevel,
  HistoricalStimulus,
  QuestionItem,
} from '../types/history';

type CreationMethod = 'from_matrix' | 'manual' | 'import_file';
type EditorWorkspaceTab = 'edit' | 'preview_exam' | 'preview_answers' | 'live_matrix';

export function ExamBuilderPage() {
  const { navigate } = useAppStore();
  const [method, setMethod] = useState<CreationMethod>('from_matrix');
  const [workspaceTab, setWorkspaceTab] = useState<EditorWorkspaceTab>('edit');
  const [bank, setBank] = useState<QuestionItem[]>([]);
  const [stimuli, setStimuli] = useState<HistoricalStimulus[]>([]);
  const [savedMatrices, setSavedMatrices] = useState<ExamMatrix[]>([]);
  const [savedExams, setSavedExams] = useState<ExamDocument[]>([]);

  const [meta, setMeta] = useState({
    title: 'Đề luyện tập chuẩn Tốt nghiệp THPT môn Lịch sử (2025 – 2026)',
    schoolName: 'TRƯỜNG THPT',
    departmentName: 'SỞ GIÁO DỤC VÀ ĐÀO TẠO',
    schoolYear: '2025 – 2026',
    grade: 12 as GradeLevel,
    durationMinutes: 50,
    examCode: '101',
  });

  const [activeExam, setActiveExam] = useState<ExamDocument | null>(null);
  const [missingReport, setMissingReport] = useState<string[]>([]);
  const [excludedCount, setExcludedCount] = useState(0);
  const [pasteText, setPasteText] = useState('');
  const [importWarnings, setImportWarnings] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [exportingDossier, setExportingDossier] = useState(false);

  // Drag-and-drop & Inline Edit / Replace modals
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [inlineEditState, setInlineEditState] = useState<{
    open: boolean;
    index: number | null;
    question: QuestionItem | null;
  }>({ open: false, index: null, question: null });
  const [replaceState, setReplaceState] = useState<{
    open: boolean;
    targetIndex: number | null; // null = append new from bank
    query: string;
  }>({ open: false, targetIndex: null, query: '' });

  const loadData = async () => {
    const [qs, st, matrices, exams] = await Promise.all([
      QuestionStorageManager.getActiveQuestions(),
      HistoricalStimulusLibrary.getAll(),
      db.matrices.toArray(),
      db.exams.toArray(),
    ]);
    setBank(qs);
    setStimuli(st);
    setSavedMatrices(matrices);
    setSavedExams(exams.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    if (exams.length > 0 && !activeExam) {
      setActiveExam(exams[0]);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live two-way synced Matrix & Specification whenever activeExam changes
  const syncedMatrix = useMemo(
    () => (activeExam ? MatrixEngine.syncMatrixFromExam(activeExam) : null),
    [activeExam],
  );
  const syncedSummary = useMemo(
    () => (syncedMatrix ? MatrixEngine.summarizeMatrix(syncedMatrix) : null),
    [syncedMatrix],
  );
  const syncedSpecs = useMemo(
    () => (activeExam && syncedMatrix ? SpecificationEngine.buildFromMatrix(syncedMatrix, activeExam) : []),
    [activeExam, syncedMatrix],
  );

  // ==================== EXAM GENERATION & IMPORT ====================
  const handleGenerateFromMatrix = (grade: GradeLevel, mode: 'tot_nghiep' | 'dinh_ki') => {
    const matrix =
      savedMatrices.find((m) => m.grade === grade) ?? MatrixEngine.createDefaultMatrix(grade, mode);
    const { exam, missingReport: missing, excludedCount: excluded } = ExamGenerator.generateFromMatrix(matrix, bank, {
      schoolName: meta.schoolName,
      departmentName: meta.departmentName,
      schoolYear: meta.schoolYear,
      examCode: meta.examCode,
      title:
        mode === 'tot_nghiep'
          ? 'Đề luyện thi Tốt nghiệp THPT môn Lịch sử (Chuẩn 2025 – 2026)'
          : `Đề kiểm tra định kì Lịch sử lớp ${grade} (Chuẩn CV 7991)`,
    });
    setActiveExam(exam);
    setMissingReport(missing);
    setExcludedCount(excluded);
    setWorkspaceTab('edit');
    setNotice(
      `Đã sinh đề gồm ${exam.questions.length} câu đạt chuẩn${excluded > 0 ? ` (đã tự động loại trừ ${excluded} câu chưa đạt kiểm định chất lượng)` : ''}. Bạn có thể chỉnh sửa trực tiếp từng câu bên dưới.`,
    );
  };

  const handleCreateManualBlank = () => {
    const now = new Date().toISOString();
    const blank: ExamDocument = {
      id: `exam-${Date.now()}`,
      title: meta.title || `Đề kiểm tra Lịch sử lớp ${meta.grade}`,
      schoolName: meta.schoolName,
      departmentName: meta.departmentName,
      schoolYear: meta.schoolYear,
      semester: 'HK2',
      grade: meta.grade,
      policyId: meta.grade === 12 ? 'policy-thpt-2025-2026' : 'policy-cv-7991-dinh-ki',
      durationMinutes: meta.durationMinutes,
      totalPoints: 10,
      examCode: meta.examCode || '101',
      questions: [],
      createdAt: now,
      updatedAt: now,
    };
    setActiveExam(blank);
    setWorkspaceTab('edit');
    setReplaceState({ open: true, targetIndex: null, query: '' });
  };

  const handleImportExamFile = async (e: React.ChangeEvent<HTMLInputElement>, fmt: 'docx' | 'pdf' | 'xlsx') => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res =
      fmt === 'docx'
        ? await ExamGenerator.importFromDocx(file, meta.grade)
        : fmt === 'pdf'
          ? await ExamGenerator.importFromPdf(file, meta.grade)
          : await ExamGenerator.importFromExcel(file, meta.grade);
    setImportWarnings(res.warnings);
    if (res.questions.length > 0) {
      const now = new Date().toISOString();
      setActiveExam({
        id: `exam-imp-${Date.now()}`,
        title: `${file.name.replace(/\.[^.]+$/, '')} – Lớp ${meta.grade}`,
        schoolName: meta.schoolName,
        departmentName: meta.departmentName,
        schoolYear: meta.schoolYear,
        semester: 'HK2',
        grade: meta.grade,
        policyId: 'policy-cv-7991-dinh-ki',
        durationMinutes: meta.durationMinutes,
        totalPoints: 10,
        examCode: meta.examCode,
        questions: res.questions,
        createdAt: now,
        updatedAt: now,
      });
      setWorkspaceTab('edit');
      setNotice(`Đã nhập ${res.questions.length} câu từ tệp ${file.name}. Vui lòng kiểm tra các câu chưa có đáp án trước khi lưu.`);
    }
    e.target.value = '';
  };

  const handleParsePaste = () => {
    const res = ExamGenerator.parsePlainTextExam(pasteText, meta.grade);
    setImportWarnings(res.warnings);
    if (res.questions.length > 0) {
      const now = new Date().toISOString();
      setActiveExam({
        id: `exam-paste-${Date.now()}`,
        title: meta.title,
        schoolName: meta.schoolName,
        departmentName: meta.departmentName,
        schoolYear: meta.schoolYear,
        semester: 'HK2',
        grade: meta.grade,
        policyId: 'policy-cv-7991-dinh-ki',
        durationMinutes: meta.durationMinutes,
        totalPoints: 10,
        examCode: meta.examCode,
        questions: res.questions,
        createdAt: now,
        updatedAt: now,
      });
      setWorkspaceTab('edit');
      setNotice(`Đã tạo đề với ${res.questions.length} câu từ văn bản dán trực tiếp.`);
    }
  };

  // ==================== INLINE EXAM EDITING HANDLERS ====================
  const updateActiveExam = (updater: (prev: ExamDocument) => ExamDocument) => {
    setActiveExam((prev) => (prev ? { ...updater(prev), updatedAt: new Date().toISOString() } : prev));
  };

  const moveQuestion = (from: number, to: number) => {
    if (!activeExam || to < 0 || to >= activeExam.questions.length || from === to) return;
    updateActiveExam((prev) => {
      const list = [...prev.questions];
      const [moved] = list.splice(from, 1);
      list.splice(to, 0, moved);
      return { ...prev, questions: list };
    });
  };

  const removeQuestionAt = (idx: number) => {
    updateActiveExam((prev) => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== idx),
    }));
  };

  const updateQuestionPoints = (idx: number, pts: number) => {
    updateActiveExam((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => (i === idx ? { ...q, points: pts } : q)),
    }));
  };

  const handleSaveInlineQuestion = async (saved: QuestionItem, syncToBank = true) => {
    if (syncToBank) {
      await QuestionStorageManager.saveQuestion(saved, `Chỉnh sửa trực tiếp từ đề "${activeExam?.title ?? ''}"`);
      const fresh = await QuestionStorageManager.getActiveQuestions();
      setBank(fresh);
    }

    updateActiveExam((prev) => {
      if (inlineEditState.index === null) {
        return { ...prev, questions: [...prev.questions, saved] };
      }
      return {
        ...prev,
        questions: prev.questions.map((q, i) => (i === inlineEditState.index ? saved : q)),
      };
    });

    setNotice(
      syncToBank
        ? `Đã cập nhật câu ${saved.code} trong đề thi và đồng bộ về Ngân hàng câu hỏi + Ma trận.`
        : `Đã cập nhật câu ${saved.code} riêng trong đề hiện tại (giữ nguyên bản gốc trong Ngân hàng).`,
    );
  };

  const handlePickFromBank = (picked: QuestionItem) => {
    updateActiveExam((prev) => {
      if (replaceState.targetIndex === null) {
        return { ...prev, questions: [...prev.questions, structuredClone(picked)] };
      }
      return {
        ...prev,
        questions: prev.questions.map((q, i) => (i === replaceState.targetIndex ? structuredClone(picked) : q)),
      };
    });
    setReplaceState({ open: false, targetIndex: null, query: '' });
    setNotice(
      replaceState.targetIndex === null
        ? `Đã thêm câu ${picked.code} vào đề và tự động cập nhật Ma trận & Bản đặc tả.`
        : `Đã thay thế câu #${replaceState.targetIndex + 1} bằng câu ${picked.code} và đồng bộ lại Ma trận.`,
    );
  };

  const handleSaveExamToDb = async () => {
    if (!activeExam) return;
    await db.exams.put(activeExam);
    if (syncedMatrix) {
      await db.matrices.put(syncedMatrix);
    }
    const exams = await db.exams.toArray();
    setSavedExams(exams.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    setNotice(`Đã lưu đề "${activeExam.title}" cùng Ma trận đồng bộ vào thư viện trình duyệt.`);
  };

  const handleExportDossier = async () => {
    if (!activeExam) return;
    setExportingDossier(true);
    try {
      await ExportEngine.exportExamDossierZip(activeExam, syncedMatrix ?? undefined);
      setNotice('Đã xuất Trọn bộ hồ sơ đề thi (.zip) gồm Đề Word, Đáp án Word, Ma trận Word, Bản đặc tả Word và Excel.');
    } finally {
      setExportingDossier(false);
    }
  };

  const pickerCandidates = useMemo(() => {
    const kw = replaceState.query.trim().toLowerCase();
    const existingIds = new Set(activeExam?.questions.map((q) => q.id) ?? []);
    return bank.filter((q) => {
      if (activeExam && q.grade !== activeExam.grade) return false;
      if (existingIds.has(q.id)) return false;
      if (kw) {
        const hay = `${q.code} ${q.content} ${q.themeTitle} ${q.knowledgeUnit}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [bank, activeExam, replaceState.query]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#B28A43]">
            Exam Editor Pro · Đồng bộ trực tiếp Ma trận & Bản đặc tả
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#142644] mt-1">
            Trình soạn thảo & Tạo đề kiểm tra Lịch sử THPT
          </h1>
          <p className="text-[15px] text-slate-600 mt-1">
            Sinh đề tự động từ ma trận đã kiểm định chất lượng, chỉnh sửa trực tiếp mọi câu hỏi, kéo thả đổi thứ tự, thay câu từ ngân hàng và xuất trọn bộ hồ sơ đề chuẩn Times New Roman.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedExams.length > 0 && (
            <select
              aria-label="Mở đề đã lưu"
              value={activeExam?.id ?? ''}
              onChange={(e) => {
                const found = savedExams.find((ex) => ex.id === e.target.value);
                if (found) setActiveExam(structuredClone(found));
              }}
              className="h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium max-w-xs"
            >
              <option value="">-- Chọn đề đã lưu ({savedExams.length}) --</option>
              {savedExams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  [L{ex.grade}] {ex.title} ({ex.questions.length} câu)
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => navigate('exam-shuffle')}
            className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border border-slate-300 bg-white text-[#142644] text-sm font-semibold hover:bg-slate-50 cursor-pointer"
          >
            <Shuffle className="w-4 h-4 text-[#B28A43]" /> Trộn 2–100 mã đề
          </button>
        </div>
      </div>

      {/* Creation Method Panel */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'from_matrix', label: '1. Sinh đề tự động từ Ma trận (§16)' },
              { id: 'manual', label: '2. Tự lắp ghép đề thủ công' },
              { id: 'import_file', label: '3. Nhập đề từ Word / PDF / Excel' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMethod(m.id)}
              className={`h-11 px-4 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                method === m.id
                  ? 'bg-[#142644] text-white border-[#142644]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {method === 'from_matrix' && (
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => handleGenerateFromMatrix(12, 'tot_nghiep')}
              className="inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-[#142644] text-white text-sm font-semibold hover:bg-[#1e3761] cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#E8CB91]" /> Sinh đề TN THPT Lớp 12 (24 MCQ + 4 Đ/S)
            </button>
            <button
              type="button"
              onClick={() => handleGenerateFromMatrix(12, 'dinh_ki')}
              className="h-11 px-4 rounded-xl border border-slate-300 bg-white text-[#142644] text-sm font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Định kì Lớp 12 (CV 7991)
            </button>
            <button
              type="button"
              onClick={() => handleGenerateFromMatrix(11, 'dinh_ki')}
              className="h-11 px-4 rounded-xl border border-slate-300 bg-white text-[#142644] text-sm font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Định kì Lớp 11 (45p)
            </button>
            <button
              type="button"
              onClick={() => handleGenerateFromMatrix(10, 'dinh_ki')}
              className="h-11 px-4 rounded-xl border border-slate-300 bg-white text-[#142644] text-sm font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Định kì Lớp 10 (45p)
            </button>
          </div>
        )}

        {method === 'manual' && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <select
              value={meta.grade}
              onChange={(e) => setMeta({ ...meta, grade: Number(e.target.value) as GradeLevel })}
              className="h-11 rounded-xl border border-slate-300 px-3 text-sm font-semibold"
            >
              <option value={10}>Lớp 10</option>
              <option value={11}>Lớp 11</option>
              <option value={12}>Lớp 12</option>
            </select>
            <button
              type="button"
              onClick={handleCreateManualBlank}
              className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#142644] text-white text-sm font-semibold hover:bg-[#1e3761] cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#E8CB91]" /> Tạo đề mới & Chọn câu hỏi từ Ngân hàng
            </button>
          </div>
        )}

        {method === 'import_file' && (
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={meta.grade}
                onChange={(e) => setMeta({ ...meta, grade: Number(e.target.value) as GradeLevel })}
                className="h-11 rounded-xl border border-slate-300 px-3 text-sm font-semibold"
              >
                <option value={10}>Lớp 10</option>
                <option value={11}>Lớp 11</option>
                <option value={12}>Lớp 12</option>
              </select>
              <label className="inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-[#142644] text-white text-sm font-semibold cursor-pointer">
                <Upload className="w-4 h-4 text-[#E8CB91]" /> Nhập Word (.docx)
                <input type="file" accept=".docx" onChange={(e) => handleImportExamFile(e, 'docx')} className="hidden" />
              </label>
              <label className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border border-slate-300 bg-white text-[#142644] text-sm font-semibold cursor-pointer">
                <Upload className="w-4 h-4 text-red-700" /> Nhập PDF (.pdf)
                <input type="file" accept=".pdf" onChange={(e) => handleImportExamFile(e, 'pdf')} className="hidden" />
              </label>
              <label className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border border-slate-300 bg-white text-[#142644] text-sm font-semibold cursor-pointer">
                <FileSpreadsheet className="w-4 h-4 text-emerald-700" /> Nhập Excel (.xlsx)
                <input type="file" accept=".xlsx" onChange={(e) => handleImportExamFile(e, 'xlsx')} className="hidden" />
              </label>
            </div>
            <textarea
              rows={3}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Hoặc dán trực tiếp nội dung đề thi tại đây rồi nhấn Tạo đề..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
            <button
              type="button"
              onClick={handleParsePaste}
              disabled={!pasteText.trim()}
              className="h-10 px-4 rounded-xl bg-slate-800 text-white text-sm font-semibold disabled:opacity-40 cursor-pointer"
            >
              Chuyển văn bản thành đề thi
            </button>
          </div>
        )}
      </div>

      {/* Notices & Missing / Exclusion Reports */}
      {notice && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-950">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
            <span>{notice}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)} className="p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {(missingReport.length > 0 || importWarnings.length > 0 || excludedCount > 0) && (
        <div className="rounded-xl bg-amber-50 border border-amber-300 p-4 space-y-1 text-sm text-amber-950">
          {excludedCount > 0 && (
            <div className="font-semibold">
              • Bộ lọc §16 đã tự động loại trừ {excludedCount} câu hỏi chưa đạt chuẩn / đang cách ly khỏi quá trình sinh đề.
            </div>
          )}
          {missingReport.map((m, i) => (
            <div key={`m-${i}`} className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" /> {m}
            </div>
          ))}
          {importWarnings.map((w, i) => (
            <div key={`w-${i}`} className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" /> {w}
            </div>
          ))}
        </div>
      )}

      {/* ==================== ACTIVE EXAM EDITOR PRO WORKSPACE ==================== */}
      {activeExam && (
        <div className="space-y-5">
          {/* Exam Header Metadata & Export Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-500 mb-1">Tiêu đề đề kiểm tra</label>
                <input
                  type="text"
                  value={activeExam.title}
                  onChange={(e) => updateActiveExam((p) => ({ ...p, title: e.target.value }))}
                  className="w-full h-11 rounded-lg border border-slate-300 px-3 text-base font-bold text-[#142644]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Sở GD&ĐT / Đơn vị</label>
                <input
                  type="text"
                  value={activeExam.departmentName}
                  onChange={(e) => updateActiveExam((p) => ({ ...p, departmentName: e.target.value }))}
                  className="w-full h-11 rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Tên trường</label>
                <input
                  type="text"
                  value={activeExam.schoolName}
                  onChange={(e) => updateActiveExam((p) => ({ ...p, schoolName: e.target.value }))}
                  className="w-full h-11 rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Năm học</label>
                <input
                  type="text"
                  value={activeExam.schoolYear}
                  onChange={(e) => updateActiveExam((p) => ({ ...p, schoolYear: e.target.value }))}
                  className="w-full h-10 rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Thời gian (phút)</label>
                <input
                  type="number"
                  min={10}
                  max={180}
                  value={activeExam.durationMinutes}
                  onChange={(e) => updateActiveExam((p) => ({ ...p, durationMinutes: Number(e.target.value) || 45 }))}
                  className="w-full h-10 rounded-lg border border-slate-300 px-3 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Mã đề gốc</label>
                <input
                  type="text"
                  value={activeExam.examCode}
                  onChange={(e) => updateActiveExam((p) => ({ ...p, examCode: e.target.value }))}
                  className="w-full h-10 rounded-lg border border-slate-300 px-3 text-sm font-mono font-bold"
                />
              </div>
              <div className="flex flex-col justify-end">
                <div className="h-10 rounded-lg bg-slate-50 border border-slate-200 px-3 flex items-center justify-between text-sm">
                  <span className="text-slate-600">Tổng điểm hiện tại:</span>
                  <strong className={syncedSummary && Math.abs(syncedSummary.totalPoints - 10) < 0.01 ? 'text-emerald-700' : 'text-[#142644]'}>
                    {syncedSummary?.totalPoints ?? 0} đ ({activeExam.questions.length} câu)
                  </strong>
                </div>
              </div>
            </div>

            {/* Primary Save & Export Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveExamToDb}
                  className="inline-flex items-center gap-1.5 h-11 px-4 rounded-xl bg-[#142644] text-white text-sm font-semibold hover:bg-[#1e3761] cursor-pointer"
                >
                  <Save className="w-4 h-4 text-[#E8CB91]" /> Lưu đề & Ma trận
                </button>
                <button
                  type="button"
                  onClick={() => setReplaceState({ open: true, targetIndex: null, query: '' })}
                  className="inline-flex items-center gap-1.5 h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-[#142644] text-sm font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#B28A43]" /> Thêm câu từ Ngân hàng
                </button>
                <button
                  type="button"
                  onClick={() => setInlineEditState({ open: true, index: null, question: null })}
                  className="inline-flex items-center gap-1.5 h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-[#142644] text-sm font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" /> Soạn câu mới vào đề
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => ExportEngine.exportExamWord(activeExam, false)}
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#142644] hover:bg-slate-50 cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-blue-700" /> Đề Word
                </button>
                <button
                  type="button"
                  onClick={() => ExportEngine.exportAnswerKeyWord(activeExam)}
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#142644] hover:bg-slate-50 cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-emerald-700" /> Đáp án Word
                </button>
                <button
                  type="button"
                  onClick={() => ExportEngine.exportExamPdf(activeExam, false)}
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#142644] hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-red-700" /> PDF
                </button>
                <button
                  type="button"
                  disabled={exportingDossier}
                  onClick={handleExportDossier}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#B28A43] text-white text-sm font-bold hover:bg-[#9b7636] disabled:opacity-60 cursor-pointer"
                >
                  <Archive className="w-4 h-4" /> {exportingDossier ? 'Đang xuất...' : 'Trọn bộ hồ sơ đề (.zip)'}
                </button>
              </div>
            </div>
          </div>

          {/* 4 Sub-tabs of Exam Editor Pro */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'edit', label: `Soạn thảo từng câu (${activeExam.questions.length})`, icon: Edit3 },
                { id: 'preview_exam', label: 'Xem trước bản Đề thi', icon: Eye },
                { id: 'preview_answers', label: 'Xem trước Đáp án & HDC', icon: CheckCircle2 },
                { id: 'live_matrix', label: 'Ma trận & Bản đặc tả (Đồng bộ tức thì)', icon: Table2 },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setWorkspaceTab(t.id)}
                  className={`inline-flex items-center gap-2 h-11 px-4 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                    workspaceTab === t.id
                      ? 'bg-[#142644] text-white border-[#142644]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4" /> {t.label}
                </button>
              );
            })}
          </div>

          {/* SUB-TAB 1: INLINE QUESTION EDITOR LIST WITH DRAG-DROP REORDER */}
          {workspaceTab === 'edit' && (
            <div className="space-y-3">
              {activeExam.questions.map((q, idx) => (
                <div
                  key={`${q.id}-${idx}`}
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx !== null && dragIdx !== idx) moveQuestion(dragIdx, idx);
                    setDragIdx(null);
                  }}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 hover:border-slate-300 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <GripVertical className="w-5 h-5 text-slate-400 cursor-grab active:cursor-grabbing" />
                      <span className="font-bold text-base text-[#142644]">Câu {idx + 1}</span>
                      <span className="font-mono text-xs text-slate-500">{q.code}</span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs font-semibold text-[#B28A43]">
                        {q.type === 'true_false_4' ? 'Đúng/Sai 4 ý' : q.type === 'essay' ? 'Tự luận' : 'Trắc nghiệm MCQ'}
                      </span>
                      <label className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 ml-2">
                        Điểm:
                        <input
                          type="number"
                          step="0.25"
                          min="0.1"
                          max="10"
                          value={q.points}
                          onChange={(e) => updateQuestionPoints(idx, Number(e.target.value) || 0.25)}
                          className="w-16 h-8 rounded border border-slate-300 px-2 text-center font-bold"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => moveQuestion(idx, idx - 1)}
                        disabled={idx === 0}
                        title="Đưa lên"
                        className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveQuestion(idx, idx + 1)}
                        disabled={idx === activeExam.questions.length - 1}
                        title="Đưa xuống"
                        className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setInlineEditState({ open: true, index: idx, question: q })}
                        className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-[#142644] text-white text-xs font-semibold hover:bg-[#1e3761] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Sửa câu này
                      </button>
                      <button
                        type="button"
                        onClick={() => setReplaceState({ open: true, targetIndex: idx, query: '' })}
                        className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Đổi câu khác
                      </button>
                      <button
                        type="button"
                        onClick={() => removeQuestionAt(idx)}
                        className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-red-600 hover:bg-red-50 cursor-pointer"
                        title="Xóa khỏi đề"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {(q.sourcePassage || q.sourcePassageHtml) && (
                    <div className="rounded-xl bg-amber-50/50 border border-amber-200 px-3.5 py-2.5 text-[15px] italic text-slate-800">
                      <SafeRichHtml html={q.sourcePassageHtml} fallbackText={q.sourcePassage} />
                    </div>
                  )}

                  <div className="text-[17px] font-semibold text-slate-900 leading-relaxed">
                    <SafeRichHtml html={q.contentHtml} fallbackText={q.content} />
                  </div>

                  {q.options && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[16px]">
                      {q.options.map((o) => (
                        <div
                          key={o.id || o.key}
                          className={`rounded-lg border px-3 py-2 ${
                            o.key === q.correctOption
                              ? 'bg-emerald-50 border-emerald-400 font-semibold text-emerald-950'
                              : 'bg-slate-50/60 border-slate-200 text-slate-800'
                          }`}
                        >
                          <strong>{o.key}.</strong> <SafeRichHtml html={o.html} fallbackText={o.text} className="inline" />
                        </div>
                      ))}
                    </div>
                  )}

                  {q.statements && (
                    <div className="space-y-1.5 text-[16px]">
                      {q.statements.map((st) => (
                        <div key={st.id || st.key} className="flex justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2">
                          <span>
                            <strong>{st.key})</strong> {st.text}
                          </span>
                          <span className={`text-xs font-bold shrink-0 ${st.isTrue ? 'text-emerald-700' : 'text-red-700'}`}>
                            [{st.isTrue ? 'ĐÚNG' : 'SAI'}]
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* SUB-TAB 2 & 3: PREVIEW EXAM / ANSWER KEY */}
          {(workspaceTab === 'preview_exam' || workspaceTab === 'preview_answers') && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 max-w-4xl mx-auto shadow-sm space-y-6 font-serif">
              <div className="text-center border-b border-slate-300 pb-4 space-y-1">
                <div className="text-sm font-bold uppercase tracking-wide text-slate-700">
                  {activeExam.departmentName} — {activeExam.schoolName}
                </div>
                <h2 className="text-2xl font-bold uppercase text-[#142644]">
                  {workspaceTab === 'preview_answers' ? `ĐÁP ÁN & HƯỚNG DẪN CHẤM – ${activeExam.title}` : activeExam.title}
                </h2>
                <div className="text-sm italic text-slate-600">
                  Môn: Lịch sử lớp {activeExam.grade} • Năm học: {activeExam.schoolYear} • Thời gian: {activeExam.durationMinutes} phút • Mã đề: {activeExam.examCode}
                </div>
              </div>

              {activeExam.questions.map((q, idx) => (
                <div key={`prev-${q.id}-${idx}`} className="space-y-2 text-[17px] leading-relaxed text-slate-900">
                  {(q.sourcePassage || q.sourcePassageHtml) && (
                    <div className="italic bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-[16px]">
                      <SafeRichHtml html={q.sourcePassageHtml} fallbackText={q.sourcePassage} />
                      {q.sourceCitation && <div className="text-right text-sm text-slate-600 mt-1">({q.sourceCitation})</div>}
                    </div>
                  )}
                  <div>
                    <strong className="mr-1.5">Câu {idx + 1}.</strong>
                    <SafeRichHtml html={q.contentHtml} fallbackText={q.content} className="inline" />
                  </div>
                  {q.options && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-4 text-[16px]">
                      {q.options.map((o) => {
                        const showAns = workspaceTab === 'preview_answers' && o.key === q.correctOption;
                        return (
                          <div key={o.id || o.key} className={showAns ? 'font-bold text-emerald-800 underline' : ''}>
                            <strong>{o.key}.</strong> <SafeRichHtml html={o.html} fallbackText={o.text} className="inline" />
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {q.statements && (
                    <div className="space-y-1 pl-4 text-[16px]">
                      {q.statements.map((st) => (
                        <div key={st.id || st.key}>
                          <strong>{st.key})</strong> {st.text}{' '}
                          {workspaceTab === 'preview_answers' && (
                            <span className={`font-bold ${st.isTrue ? 'text-emerald-700' : 'text-red-700'}`}>
                              [{st.isTrue ? 'ĐÚNG' : 'SAI'}]
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {workspaceTab === 'preview_answers' && q.type === 'essay' && (q.essayRubric || q.essayRubricHtml) && (
                    <div className="pl-4 text-sm text-slate-700 bg-slate-50 p-3 rounded-lg">
                      <strong>Hướng dẫn chấm ({q.points}đ): </strong>
                      <SafeRichHtml html={q.essayRubricHtml} fallbackText={q.essayRubric} />
                    </div>
                  )}
                  {workspaceTab === 'preview_answers' && q.explanation && (
                    <div className="pl-4 text-sm italic text-blue-900">Giải thích: {q.explanation}</div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* SUB-TAB 4: LIVE SYNCED MATRIX & SPECIFICATION */}
          {workspaceTab === 'live_matrix' && syncedMatrix && syncedSummary && (
            <div className="space-y-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#142644]">Ma trận & Bản đặc tả đồng bộ trực tiếp từ Đề thi hiện tại</h2>
                  <p className="text-sm text-slate-600">
                    Tổng điểm: <strong>{syncedSummary.totalPoints}đ</strong> • MCQ: <strong>{syncedSummary.totalMcq}</strong> • Đúng/Sai: <strong>{syncedSummary.tfQuestions} câu ({syncedSummary.totalTfStmts} ý)</strong> • Tự luận: <strong>{syncedSummary.essayCount}</strong> • Tỉ lệ: <strong>{syncedSummary.nbPercent}% NB – {syncedSummary.thPercent}% TH – {syncedSummary.vdPercent}% VD</strong>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => ExportEngine.exportMatrixWord(syncedMatrix)}
                    className="h-10 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#142644] cursor-pointer"
                  >
                    Xuất Ma trận Word
                  </button>
                  <button
                    type="button"
                    onClick={() => ExportEngine.exportSpecificationWord(syncedMatrix, activeExam)}
                    className="h-10 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#142644] cursor-pointer"
                  >
                    Xuất Bản đặc tả Word
                  </button>
                  <button
                    type="button"
                    onClick={() => ExportEngine.exportMatrixExcel(syncedMatrix, activeExam)}
                    className="h-10 px-3.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
                  >
                    Xuất Excel (2 sheet)
                  </button>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#142644] text-white text-xs">
                      <th className="p-3 text-left">Chủ đề & Nội dung</th>
                      <th className="p-3 text-left">Yêu cầu cần đạt</th>
                      <th className="p-2 text-center">MCQ (NB/TH/VD)</th>
                      <th className="p-2 text-center">Đúng/Sai (Ý)</th>
                      <th className="p-2 text-center">Tự luận</th>
                      <th className="p-3 text-left">Mã câu trong đề</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {syncedSpecs.map((s) => (
                      <tr key={s.rowId} className="hover:bg-slate-50">
                        <td className="p-3">
                          <div className="font-bold text-[#142644]">{s.themeTitle}</div>
                          <div className="text-xs text-slate-500">{s.knowledgeUnit}</div>
                        </td>
                        <td className="p-3 text-xs text-slate-700 max-w-xs">{s.learningOutcome}</td>
                        <td className="p-2 text-center font-semibold tabular-nums">
                          {s.mcqNB} / {s.mcqTH} / {s.mcqVD}
                        </td>
                        <td className="p-2 text-center tabular-nums">
                          <strong>{s.tfQuestionCount} câu</strong>
                          <div className="text-xs text-slate-500">{s.tfStmtBreakdown}</div>
                        </td>
                        <td className="p-2 text-center tabular-nums">
                          {s.essayCount} ({s.essayPoints}đ)
                        </td>
                        <td className="p-3 font-mono text-xs text-slate-700">{s.mappedQuestionCodes.join(', ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== INLINE WYSIWYG QUESTION EDITOR MODAL ==================== */}
      {inlineEditState.open && activeExam && (
        <QuestionEditorModal
          initialQuestion={inlineEditState.question}
          peerBank={bank}
          stimuli={stimuli}
          defaultGrade={activeExam.grade}
          examContextLabel={activeExam.title}
          onClose={() => setInlineEditState({ open: false, index: null, question: null })}
          onSave={handleSaveInlineQuestion}
        />
      )}

      {/* ==================== PICK / REPLACE QUESTION FROM BANK MODAL ==================== */}
      {replaceState.open && activeExam && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 bg-[#142644] text-white">
              <h3 className="text-lg font-bold">
                {replaceState.targetIndex === null
                  ? `Chọn câu hỏi lớp ${activeExam.grade} để thêm vào đề`
                  : `Thay thế Câu ${replaceState.targetIndex + 1} bằng câu khác trong Ngân hàng`}
              </h3>
              <button
                type="button"
                onClick={() => setReplaceState({ open: false, targetIndex: null, query: '' })}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 border-b border-slate-200">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={replaceState.query}
                  onChange={(e) => setReplaceState({ ...replaceState, query: e.target.value })}
                  placeholder="Tìm câu hỏi theo mã, chủ đề hoặc từ khóa..."
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {pickerCandidates.map((cand) => (
                <div key={cand.id} className="rounded-xl border border-slate-200 p-3.5 flex items-start justify-between gap-3 hover:border-[#142644]">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#142644]">
                      {cand.code} • {cand.type === 'true_false_4' ? 'Đúng/Sai 4 ý' : cand.type === 'essay' ? 'Tự luận' : 'MCQ'} • {cand.points}đ
                    </div>
                    <div className="text-sm font-medium text-slate-900 mt-0.5">{cand.content}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{cand.themeTitle}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePickFromBank(cand)}
                    className="h-9 px-3.5 rounded-lg bg-[#142644] text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Chọn câu này
                  </button>
                </div>
              ))}
              {pickerCandidates.length === 0 && (
                <p className="text-center text-sm text-slate-500 py-8">
                  Không còn câu hỏi lớp {activeExam.grade} nào ngoài đề khớp với từ khóa.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
