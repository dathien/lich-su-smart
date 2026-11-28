import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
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
import {
  LEVEL_LABELS,
  shouldUseSingleColumnOptions,
  TYPE_LABELS,
} from '../questions/questionDisplayUtils';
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
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const [meta, setMeta] = useState({
    title: 'Đề luyện tập chuẩn Tốt nghiệp THPT môn Lịch sử',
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

  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [inlineEditState, setInlineEditState] = useState<{
    open: boolean;
    index: number | null;
    question: QuestionItem | null;
  }>({ open: false, index: null, question: null });
  const [replaceState, setReplaceState] = useState<{
    open: boolean;
    targetIndex: number | null;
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
          ? 'Đề luyện thi Tốt nghiệp THPT môn Lịch sử'
          : `Đề kiểm tra định kì Lịch sử lớp ${grade}`,
    });
    setActiveExam(exam);
    setMissingReport(missing);
    setExcludedCount(excluded);
    setWorkspaceTab('edit');
    setNotice(`Đã tạo đề gồm ${exam.questions.length} câu hỏi. Thầy cô có thể chỉnh sửa từng câu bên dưới.`);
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
      setNotice(`Đã nhập ${res.questions.length} câu hỏi từ "${file.name}".`);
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
      setNotice(`Đã tạo đề gồm ${res.questions.length} câu từ văn bản dán.`);
    }
  };

  // ==================== INLINE EDITING ====================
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
      await QuestionStorageManager.saveQuestion(saved, `Chỉnh sửa trong đề "${activeExam?.title ?? ''}"`);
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
        ? 'Đã lưu câu hỏi trong đề và cập nhật về Ngân hàng câu hỏi.'
        : 'Đã cập nhật câu hỏi riêng trong đề thi hiện tại.',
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
        ? 'Đã thêm câu hỏi vào đề thi.'
        : `Đã đổi Câu ${replaceState.targetIndex + 1} bằng câu mới từ Ngân hàng.`,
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
    setNotice(`Đã lưu đề "${activeExam.title}" vào Kho đề thi.`);
  };

  const handleExportDossier = async () => {
    if (!activeExam) return;
    setExportMenuOpen(false);
    setExportingDossier(true);
    try {
      await ExportEngine.exportExamDossierZip(activeExam, syncedMatrix ?? undefined);
      setNotice('Đã tải xuống trọn bộ hồ sơ đề thi (.zip).');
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
        const hay = `${q.content} ${q.themeTitle} ${q.knowledgeUnit} ${q.code}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [bank, activeExam, replaceState.query]);

  return (
    <div className="space-y-6">
      {/* Header (§11 & §12) */}
      <header className="bg-white border border-stone-200/90 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-[26px] sm:text-[30px] font-bold text-[#15294B] tracking-tight leading-tight">
            TẠO VÀ SOẠN THẢO ĐỀ KIỂM TRA
          </h1>
          <p className="text-base text-slate-600">
            Tạo đề tự động, lắp ghép thủ công, nhập từ tài liệu và xuất đề thi THPT 10–11–12.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {savedExams.length > 0 && (
            <select
              aria-label="Mở đề trong Kho đề thi"
              value={activeExam?.id ?? ''}
              onChange={(e) => {
                const found = savedExams.find((ex) => ex.id === e.target.value);
                if (found) setActiveExam(structuredClone(found));
              }}
              className="min-h-[46px] rounded-xl border border-stone-300 bg-white px-3.5 text-base font-medium text-[#15294B] max-w-xs"
            >
              <option value="">Kho đề đã lưu ({savedExams.length})</option>
              {savedExams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  [Lớp {ex.grade}] {ex.title} ({ex.questions.length} câu)
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => navigate('exam-shuffle')}
            className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl border border-stone-300 bg-white text-[#15294B] text-base font-semibold hover:bg-[#FAF8F4] whitespace-nowrap cursor-pointer"
          >
            <Shuffle className="w-5 h-5 text-[#B4883E]" /> Trộn đề thi
          </button>
        </div>
      </header>

      {/* 3 Ways to Create Exam */}
      <section className="bg-white border border-stone-200/90 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              { id: 'from_matrix', label: 'Tạo đề từ Ma trận' },
              { id: 'manual', label: 'Tự chọn câu hỏi' },
              { id: 'import_file', label: 'Nhập đề từ tài liệu' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMethod(m.id)}
              className={`min-h-[44px] px-5 rounded-xl text-base font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                method === m.id
                  ? 'bg-[#15294B] text-white border-[#15294B]'
                  : 'bg-[#FAF8F4] text-[#15294B] border-stone-200 hover:bg-stone-100'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {method === 'from_matrix' && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => handleGenerateFromMatrix(12, 'tot_nghiep')}
              className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#15294B] text-white text-base font-semibold hover:bg-[#1f3b6b] cursor-pointer"
            >
              <Sparkles className="w-5 h-5 text-[#E8CB91]" /> Đề Tốt nghiệp lớp 12
            </button>
            <button
              type="button"
              onClick={() => handleGenerateFromMatrix(12, 'dinh_ki')}
              className="min-h-[46px] px-5 rounded-xl border border-stone-300 bg-white text-[#15294B] text-base font-semibold hover:bg-[#FAF8F4] cursor-pointer"
            >
              Đề định kì lớp 12
            </button>
            <button
              type="button"
              onClick={() => handleGenerateFromMatrix(11, 'dinh_ki')}
              className="min-h-[46px] px-5 rounded-xl border border-stone-300 bg-white text-[#15294B] text-base font-semibold hover:bg-[#FAF8F4] cursor-pointer"
            >
              Đề định kì lớp 11
            </button>
            <button
              type="button"
              onClick={() => handleGenerateFromMatrix(10, 'dinh_ki')}
              className="min-h-[46px] px-5 rounded-xl border border-stone-300 bg-white text-[#15294B] text-base font-semibold hover:bg-[#FAF8F4] cursor-pointer"
            >
              Đề định kì lớp 10
            </button>
          </div>
        )}

        {method === 'manual' && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <select
              value={meta.grade}
              onChange={(e) => setMeta({ ...meta, grade: Number(e.target.value) as GradeLevel })}
              className="min-h-[46px] rounded-xl border border-stone-300 bg-white px-4 text-base font-semibold text-[#15294B]"
            >
              <option value={10}>Lớp 10</option>
              <option value={11}>Lớp 11</option>
              <option value={12}>Lớp 12</option>
            </select>
            <button
              type="button"
              onClick={handleCreateManualBlank}
              className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#15294B] text-white text-base font-semibold hover:bg-[#1f3b6b] cursor-pointer"
            >
              <Plus className="w-5 h-5 text-[#E8CB91]" /> Tạo đề mới và chọn câu hỏi
            </button>
          </div>
        )}

        {method === 'import_file' && (
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={meta.grade}
                onChange={(e) => setMeta({ ...meta, grade: Number(e.target.value) as GradeLevel })}
                className="min-h-[46px] rounded-xl border border-stone-300 bg-white px-4 text-base font-semibold text-[#15294B]"
              >
                <option value={10}>Lớp 10</option>
                <option value={11}>Lớp 11</option>
                <option value={12}>Lớp 12</option>
              </select>
              <label className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#15294B] text-white text-base font-semibold cursor-pointer">
                <Upload className="w-4 h-4 text-[#E8CB91]" /> Nhập Word (.docx)
                <input type="file" accept=".docx" onChange={(e) => handleImportExamFile(e, 'docx')} className="hidden" />
              </label>
              <label className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl border border-stone-300 bg-white text-[#15294B] text-base font-semibold cursor-pointer">
                <Upload className="w-4 h-4 text-[#B4883E]" /> Nhập PDF (.pdf)
                <input type="file" accept=".pdf" onChange={(e) => handleImportExamFile(e, 'pdf')} className="hidden" />
              </label>
              <label className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl border border-stone-300 bg-white text-[#15294B] text-base font-semibold cursor-pointer">
                <FileSpreadsheet className="w-4 h-4 text-emerald-700" /> Nhập Excel (.xlsx)
                <input type="file" accept=".xlsx" onChange={(e) => handleImportExamFile(e, 'xlsx')} className="hidden" />
              </label>
            </div>
            <textarea
              rows={3}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Hoặc dán nội dung đề thi vào đây rồi nhấn Chuyển thành đề thi..."
              className="w-full rounded-xl border border-stone-300 p-3.5 text-base"
            />
            <button
              type="button"
              onClick={handleParsePaste}
              disabled={!pasteText.trim()}
              className="min-h-[44px] px-5 rounded-xl bg-[#15294B] text-white text-base font-semibold disabled:opacity-40 cursor-pointer"
            >
              Chuyển thành đề thi
            </button>
          </div>
        )}
      </section>

      {notice && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-5 py-3.5 text-[15px] font-medium text-emerald-950">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
            <span>{notice}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)} className="w-9 h-9 rounded-lg hover:bg-emerald-100 flex items-center justify-center cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {(missingReport.length > 0 || importWarnings.length > 0 || excludedCount > 0) && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-1.5 text-[15px] text-amber-950">
          {excludedCount > 0 && (
            <div className="font-medium">
              Hệ thống đã tự động bỏ qua {excludedCount} câu hỏi chưa đủ đáp án hoặc đang chờ kiểm tra.
            </div>
          )}
          {missingReport.map((m, i) => (
            <div key={`m-${i}`} className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" /> {m}
            </div>
          ))}
          {importWarnings.map((w, i) => (
            <div key={`w-${i}`} className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" /> {w}
            </div>
          ))}
        </div>
      )}

      {/* ==================== ACTIVE EXAM WORKSPACE ==================== */}
      {activeExam && (
        <div className="space-y-5">
          {/* Exam Metadata & Actions */}
          <div className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[15px] font-semibold text-slate-700 mb-1">Tên đề kiểm tra</label>
                <input
                  type="text"
                  value={activeExam.title}
                  onChange={(e) => updateActiveExam((p) => ({ ...p, title: e.target.value }))}
                  className="w-full min-h-[46px] rounded-xl border border-stone-300 px-3.5 text-base font-bold text-[#15294B]"
                />
              </div>
              <div>
                <label className="block text-[15px] font-semibold text-slate-700 mb-1">Đơn vị / Sở GD&amp;ĐT</label>
                <input
                  type="text"
                  value={activeExam.departmentName}
                  onChange={(e) => updateActiveExam((p) => ({ ...p, departmentName: e.target.value }))}
                  className="w-full min-h-[46px] rounded-xl border border-stone-300 px-3.5 text-base"
                />
              </div>
              <div>
                <label className="block text-[15px] font-semibold text-slate-700 mb-1">Tên trường</label>
                <input
                  type="text"
                  value={activeExam.schoolName}
                  onChange={(e) => updateActiveExam((p) => ({ ...p, schoolName: e.target.value }))}
                  className="w-full min-h-[46px] rounded-xl border border-stone-300 px-3.5 text-base"
                />
              </div>
              <div>
                <label className="block text-[15px] font-semibold text-slate-700 mb-1">Năm học</label>
                <input
                  type="text"
                  value={activeExam.schoolYear}
                  onChange={(e) => updateActiveExam((p) => ({ ...p, schoolYear: e.target.value }))}
                  className="w-full min-h-[44px] rounded-xl border border-stone-300 px-3.5 text-base"
                />
              </div>
              <div>
                <label className="block text-[15px] font-semibold text-slate-700 mb-1">Thời gian (phút)</label>
                <input
                  type="number"
                  min={10}
                  max={180}
                  value={activeExam.durationMinutes}
                  onChange={(e) => updateActiveExam((p) => ({ ...p, durationMinutes: Number(e.target.value) || 45 }))}
                  className="w-full min-h-[44px] rounded-xl border border-stone-300 px-3.5 text-base font-semibold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[15px] font-semibold text-slate-700 mb-1">Mã đề gốc</label>
                <input
                  type="text"
                  value={activeExam.examCode}
                  onChange={(e) => updateActiveExam((p) => ({ ...p, examCode: e.target.value }))}
                  className="w-full min-h-[44px] rounded-xl border border-stone-300 px-3.5 text-base font-mono font-bold"
                />
              </div>
              <div className="flex flex-col justify-end">
                <div className="min-h-[44px] rounded-xl bg-[#FAF8F4] border border-stone-200 px-4 flex items-center justify-between text-[15px]">
                  <span className="text-slate-600">Tổng điểm:</span>
                  <strong className="text-[#15294B] tabular-nums">
                    {syncedSummary?.totalPoints ?? 0} điểm ({activeExam.questions.length} câu)
                  </strong>
                </div>
              </div>
            </div>

            {/* Clean Save / Add / Export Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-stone-100">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSaveExamToDb}
                  className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#15294B] text-white text-base font-semibold hover:bg-[#1f3b6b] cursor-pointer"
                >
                  <Save className="w-5 h-5 text-[#E8CB91]" /> Lưu đề thi
                </button>
                <button
                  type="button"
                  onClick={() => setReplaceState({ open: true, targetIndex: null, query: '' })}
                  className="inline-flex items-center gap-2 min-h-[46px] px-4 rounded-xl border border-stone-300 bg-white text-[#15294B] text-base font-semibold hover:bg-[#FAF8F4] cursor-pointer"
                >
                  <Plus className="w-5 h-5 text-[#B4883E]" /> Thêm từ Ngân hàng
                </button>
                <button
                  type="button"
                  onClick={() => setInlineEditState({ open: true, index: null, question: null })}
                  className="inline-flex items-center gap-2 min-h-[46px] px-4 rounded-xl border border-stone-300 bg-white text-[#15294B] text-base font-semibold hover:bg-[#FAF8F4] cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" /> Soạn câu mới
                </button>
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setExportMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#B4883E] text-white text-base font-semibold hover:bg-[#9c7330] cursor-pointer"
                >
                  <Download className="w-5 h-5" />
                  {exportingDossier ? 'Đang xuất...' : 'Xuất đề thi'}
                  <ChevronDown className="w-4 h-4" />
                </button>

                {exportMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-72 bg-white border border-stone-200 rounded-xl shadow-xl py-1.5 z-30">
                    <button
                      type="button"
                      onClick={() => {
                        setExportMenuOpen(false);
                        ExportEngine.exportExamWord(activeExam, false);
                      }}
                      className="w-full text-left px-4 py-3 text-[15px] font-medium text-[#15294B] hover:bg-[#FAF8F4] flex items-center gap-2.5 cursor-pointer"
                    >
                      <FileText className="w-4 h-4 text-[#15294B]" /> Xuất đề thi Word (.docx)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setExportMenuOpen(false);
                        ExportEngine.exportAnswerKeyWord(activeExam);
                      }}
                      className="w-full text-left px-4 py-3 text-[15px] font-medium text-[#15294B] hover:bg-[#FAF8F4] flex items-center gap-2.5 cursor-pointer"
                    >
                      <FileText className="w-4 h-4 text-emerald-700" /> Xuất đáp án Word (.docx)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setExportMenuOpen(false);
                        ExportEngine.exportExamPdf(activeExam, false);
                      }}
                      className="w-full text-left px-4 py-3 text-[15px] font-medium text-[#15294B] hover:bg-[#FAF8F4] flex items-center gap-2.5 cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-slate-600" /> In / Xuất PDF
                    </button>
                    <div className="my-1 border-t border-stone-100" />
                    <button
                      type="button"
                      disabled={exportingDossier}
                      onClick={handleExportDossier}
                      className="w-full text-left px-4 py-3 text-[15px] font-semibold text-[#B4883E] hover:bg-[#FAF8F4] flex items-center gap-2.5 cursor-pointer"
                    >
                      <Archive className="w-4 h-4" /> Trọn bộ hồ sơ đề (.zip)
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4 Single-line Workspace Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {(
              [
                { id: 'edit', label: `Danh sách câu hỏi (${activeExam.questions.length})`, icon: Edit3 },
                { id: 'preview_exam', label: 'Xem trước đề thi', icon: Eye },
                { id: 'preview_answers', label: 'Xem đáp án', icon: CheckCircle2 },
                { id: 'live_matrix', label: 'Ma trận & Bản đặc tả', icon: Table2 },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setWorkspaceTab(t.id)}
                  className={`inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl text-base font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    workspaceTab === t.id
                      ? 'bg-[#15294B] text-white border-[#15294B]'
                      : 'bg-white text-[#15294B] border-stone-200 hover:bg-[#FAF8F4]'
                  }`}
                >
                  <Icon className="w-4 h-4" /> {t.label}
                </button>
              );
            })}
          </div>

          {/* SUB-TAB 1: EDIT QUESTIONS */}
          {workspaceTab === 'edit' && (
            <div className="space-y-4">
              {activeExam.questions.map((q, idx) => {
                const singleCol = shouldUseSingleColumnOptions(q.options);
                return (
                  <div
                    key={`${q.id}-${idx}`}
                    draggable
                    onDragStart={() => setDragIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragIdx !== null && dragIdx !== idx) moveQuestion(dragIdx, idx);
                      setDragIdx(null);
                    }}
                    className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5 text-[15px] text-slate-600">
                        <GripVertical className="w-5 h-5 text-slate-400 cursor-grab active:cursor-grabbing" />
                        <span className="font-bold text-[#15294B] tabular-nums">Câu {idx + 1}</span>
                        <span aria-hidden="true">·</span>
                        <span>{TYPE_LABELS[q.type]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#B4883E]">{LEVEL_LABELS[q.level]}</span>
                        <span aria-hidden="true">·</span>
                        <label className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                          Điểm:
                          <input
                            type="number"
                            step="0.25"
                            min="0.1"
                            max="10"
                            value={q.points}
                            onChange={(e) => updateQuestionPoints(idx, Number(e.target.value) || 0.25)}
                            className="w-20 min-h-[38px] rounded-lg border border-stone-300 px-2 text-center font-bold text-[#15294B] tabular-nums"
                          />
                        </label>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => moveQuestion(idx, idx - 1)}
                          disabled={idx === 0}
                          title="Chuyển lên"
                          className="w-11 h-11 rounded-xl border border-stone-200 flex items-center justify-center text-slate-700 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveQuestion(idx, idx + 1)}
                          disabled={idx === activeExam.questions.length - 1}
                          title="Chuyển xuống"
                          className="w-11 h-11 rounded-xl border border-stone-200 flex items-center justify-center text-slate-700 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {(q.sourcePassage || q.sourcePassageHtml) && (
                      <div className="rounded-xl bg-[#FAF8F4] border border-stone-200/80 px-5 py-4 text-[16px] sm:text-[17px] italic text-slate-800">
                        <SafeRichHtml html={q.sourcePassageHtml} fallbackText={q.sourcePassage} />
                      </div>
                    )}

                    <div className="text-[18px] sm:text-[19px] font-semibold text-[#15294B] leading-relaxed">
                      <SafeRichHtml html={q.contentHtml} fallbackText={q.content} />
                    </div>

                    {q.options && (
                      <div className={`grid gap-3 text-[16px] sm:text-[17px] ${singleCol ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
                        {q.options.map((o) => (
                          <div
                            key={o.id || o.key}
                            className={`rounded-xl border px-4 py-3 ${
                              o.key === q.correctOption
                                ? 'bg-emerald-50 border-emerald-400 font-semibold text-emerald-950'
                                : 'bg-[#FAF8F4]/50 border-stone-200/80 text-slate-800'
                            }`}
                          >
                            <strong className="mr-1.5">{o.key}.</strong>{' '}
                            <SafeRichHtml html={o.html} fallbackText={o.text} className="inline" />
                          </div>
                        ))}
                      </div>
                    )}

                    {q.statements && (
                      <div className="space-y-2 text-[16px] sm:text-[17px]">
                        {q.statements.map((st) => (
                          <div
                            key={st.id || st.key}
                            className="flex justify-between gap-3 rounded-xl border border-stone-200/80 bg-[#FAF8F4]/50 px-4 py-3"
                          >
                            <span>
                              <strong className="mr-2">{st.key})</strong> {st.text}
                            </span>
                            <span className={`text-[15px] font-bold shrink-0 ${st.isTrue ? 'text-emerald-700' : 'text-red-700'}`}>
                              {st.isTrue ? 'Đúng' : 'Sai'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-stone-100">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setInlineEditState({ open: true, index: idx, question: q })}
                          className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#15294B] text-white text-base font-semibold hover:bg-[#1f3b6b] cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4 text-[#E8CB91]" /> Chỉnh sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => setReplaceState({ open: true, targetIndex: idx, query: '' })}
                          className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-stone-300 bg-white text-[#15294B] text-base font-semibold hover:bg-[#FAF8F4] cursor-pointer"
                        >
                          <RefreshCw className="w-4 h-4 text-[#B4883E]" /> Đổi câu khác
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeQuestionAt(idx)}
                        className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl border border-stone-200 text-red-700 text-[15px] font-semibold hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" /> Xóa khỏi đề
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* SUB-TAB 2 & 3: PREVIEW EXAM / ANSWER KEY */}
          {(workspaceTab === 'preview_exam' || workspaceTab === 'preview_answers') && (
            <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-10 max-w-4xl mx-auto space-y-6">
              <div className="text-center border-b border-stone-200 pb-5 space-y-1.5">
                <div className="text-[15px] font-bold uppercase text-slate-700">
                  {activeExam.departmentName} — {activeExam.schoolName}
                </div>
                <h2 className="text-2xl font-bold uppercase text-[#15294B]">
                  {workspaceTab === 'preview_answers' ? `ĐÁP ÁN – ${activeExam.title}` : activeExam.title}
                </h2>
                <div className="text-[15px] text-slate-600">
                  Môn: Lịch sử lớp {activeExam.grade} · Năm học: {activeExam.schoolYear} · Thời gian: {activeExam.durationMinutes} phút · Mã đề: {activeExam.examCode}
                </div>
              </div>

              {activeExam.questions.map((q, idx) => {
                const singleCol = shouldUseSingleColumnOptions(q.options);
                return (
                  <div key={`prev-${q.id}-${idx}`} className="space-y-2.5 text-[17px] leading-relaxed text-slate-900">
                    {(q.sourcePassage || q.sourcePassageHtml) && (
                      <div className="italic bg-[#FAF8F4] border border-stone-200 rounded-xl p-4 text-[16px]">
                        <SafeRichHtml html={q.sourcePassageHtml} fallbackText={q.sourcePassage} />
                        {q.sourceCitation && <div className="text-right text-[15px] text-slate-600 mt-1">({q.sourceCitation})</div>}
                      </div>
                    )}
                    <div className="text-[18px] font-semibold text-[#15294B]">
                      <span className="mr-1.5">Câu {idx + 1}.</span>
                      <SafeRichHtml html={q.contentHtml} fallbackText={q.content} className="inline" />
                    </div>
                    {q.options && (
                      <div className={`grid gap-2 pl-4 text-[16px] sm:text-[17px] ${singleCol ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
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
                      <div className="space-y-1.5 pl-4 text-[16px] sm:text-[17px]">
                        {q.statements.map((st) => (
                          <div key={st.id || st.key}>
                            <strong>{st.key})</strong> {st.text}{' '}
                            {workspaceTab === 'preview_answers' && (
                              <span className={`font-bold ${st.isTrue ? 'text-emerald-700' : 'text-red-700'}`}>
                                [{st.isTrue ? 'Đúng' : 'Sai'}]
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    {workspaceTab === 'preview_answers' && q.type === 'essay' && (q.essayRubric || q.essayRubricHtml) && (
                      <div className="pl-4 text-[15px] text-slate-700 bg-[#FAF8F4] p-3.5 rounded-xl">
                        <strong>Hướng dẫn chấm ({q.points} điểm): </strong>
                        <SafeRichHtml html={q.essayRubricHtml} fallbackText={q.essayRubric} />
                      </div>
                    )}
                    {workspaceTab === 'preview_answers' && q.explanation && (
                      <div className="pl-4 text-[15px] italic text-slate-700">Lời giải: {q.explanation}</div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* SUB-TAB 4: LIVE MATRIX & SPECIFICATION */}
          {workspaceTab === 'live_matrix' && syncedMatrix && syncedSummary && (
            <div className="space-y-4">
              <div className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#15294B]">Ma trận và Bản đặc tả đồng bộ từ đề thi</h2>
                  <p className="text-[15px] text-slate-600 mt-0.5 tabular-nums">
                    Tổng điểm: <strong>{syncedSummary.totalPoints}</strong> · Trắc nghiệm: <strong>{syncedSummary.totalMcq}</strong> · Đúng – Sai: <strong>{syncedSummary.tfQuestions} câu</strong> · Tự luận: <strong>{syncedSummary.essayCount}</strong>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => ExportEngine.exportMatrixWord(syncedMatrix)}
                    className="min-h-[44px] px-4 rounded-xl border border-stone-300 bg-white text-[15px] font-semibold text-[#15294B] cursor-pointer"
                  >
                    Xuất Ma trận Word
                  </button>
                  <button
                    type="button"
                    onClick={() => ExportEngine.exportSpecificationWord(syncedMatrix, activeExam)}
                    className="min-h-[44px] px-4 rounded-xl border border-stone-300 bg-white text-[15px] font-semibold text-[#15294B] cursor-pointer"
                  >
                    Xuất Bản đặc tả Word
                  </button>
                  <button
                    type="button"
                    onClick={() => ExportEngine.exportMatrixExcel(syncedMatrix, activeExam)}
                    className="min-h-[44px] px-4 rounded-xl bg-[#15294B] text-white text-[15px] font-semibold cursor-pointer"
                  >
                    Xuất Excel
                  </button>
                </div>
              </div>

              <div className="bg-white border border-stone-200 rounded-2xl overflow-x-auto">
                <table className="w-full border-collapse text-[15px]">
                  <thead>
                    <tr className="bg-[#15294B] text-white text-sm">
                      <th className="p-3.5 text-left">Chủ đề &amp; Nội dung</th>
                      <th className="p-3.5 text-left">Yêu cầu cần đạt</th>
                      <th className="p-3 text-center">Trắc nghiệm</th>
                      <th className="p-3 text-center">Đúng – Sai</th>
                      <th className="p-3 text-center">Tự luận</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {syncedSpecs.map((s) => (
                      <tr key={s.rowId} className="hover:bg-[#FAF8F4]/70">
                        <td className="p-3.5">
                          <div className="font-semibold text-[#15294B]">{s.themeTitle}</div>
                          <div className="text-sm text-slate-600">{s.knowledgeUnit}</div>
                        </td>
                        <td className="p-3.5 text-sm text-slate-700 max-w-sm">{s.learningOutcome}</td>
                        <td className="p-3 text-center font-semibold tabular-nums">
                          {s.mcqNB} / {s.mcqTH} / {s.mcqVD}
                        </td>
                        <td className="p-3 text-center tabular-nums">
                          <strong>{s.tfQuestionCount} câu</strong>
                          <div className="text-sm text-slate-500">{s.tfStmtBreakdown}</div>
                        </td>
                        <td className="p-3 text-center tabular-nums">
                          {s.essayCount} ({s.essayPoints}đ)
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* INLINE QUESTION EDITOR MODAL */}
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

      {/* PICK / REPLACE QUESTION MODAL */}
      {replaceState.open && activeExam && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-stone-200">
            <div className="flex items-center justify-between px-6 py-4 bg-[#15294B] text-white">
              <h3 className="text-xl font-bold">
                {replaceState.targetIndex === null
                  ? `Chọn câu hỏi lớp ${activeExam.grade} thêm vào đề`
                  : `Đổi Câu ${replaceState.targetIndex + 1}`}
              </h3>
              <button
                type="button"
                onClick={() => setReplaceState({ open: false, targetIndex: null, query: '' })}
                className="w-11 h-11 rounded-xl hover:bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 border-b border-stone-200">
              <div className="relative">
                <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={replaceState.query}
                  onChange={(e) => setReplaceState({ ...replaceState, query: e.target.value })}
                  placeholder="Tìm kiếm câu hỏi theo nội dung hoặc chủ đề..."
                  className="w-full min-h-[46px] pl-11 pr-4 rounded-xl border border-stone-300 text-base"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {pickerCandidates.map((cand) => (
                <div
                  key={cand.id}
                  className="rounded-xl border border-stone-200 p-4 flex items-start justify-between gap-4 hover:border-[#15294B]"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-[15px] text-slate-600">
                      <strong className="text-[#15294B]">Lớp {cand.grade}</strong> · {TYPE_LABELS[cand.type]} ·{' '}
                      <span className="text-[#B4883E] font-semibold">{LEVEL_LABELS[cand.level]}</span> · {cand.points} điểm
                    </div>
                    <div className="text-base font-semibold text-slate-900">{cand.content}</div>
                    <div className="text-sm text-slate-500">{cand.themeTitle}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePickFromBank(cand)}
                    className="min-h-[44px] px-4 rounded-xl bg-[#15294B] text-white text-[15px] font-semibold shrink-0 cursor-pointer"
                  >
                    Chọn câu này
                  </button>
                </div>
              ))}
              {pickerCandidates.length === 0 && (
                <p className="text-center text-base text-slate-500 py-8">
                  Không có câu hỏi lớp {activeExam.grade} nào phù hợp.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
