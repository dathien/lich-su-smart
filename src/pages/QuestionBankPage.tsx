import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  History,
  Info,
  MoreVertical,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  CognitiveLevel,
  DeduplicationAuditRecord,
  ExamDocument,
  GradeLevel,
  HistoricalStimulus,
  QuestionItem,
  QuestionType,
  QuestionVersionRecord,
} from '../types/history';
import { CurriculumRegistry } from '../curriculum/CurriculumRegistry';
import { ExportEngine } from '../engines/exportEngine';
import { db } from '../storage/db';
import { QuestionQualityEngine } from '../questions/questionQualityEngine';
import { QuestionStorageManager, QuestionVersionManager } from '../questions/questionStorageManager';
import { HistoricalStimulusLibrary, STIMULUS_KIND_LABELS } from '../questions/stimulusLibrary';
import { SafeRichHtml } from '../questions/htmlSanitizer';
import {
  COMP_LABELS,
  LEVEL_LABELS,
  shouldUseSingleColumnOptions,
  TYPE_LABELS,
} from '../questions/questionDisplayUtils';
import { QuestionEditorModal } from '../components/question-editor/QuestionEditorModal';
import { QuestionImportModal } from '../components/question-bank/QuestionImportModal';
import { AdvancedManagementModal } from '../components/question-bank/AdvancedManagementModal';

type MainMenuTab = 'questions' | 'stimuli' | 'trash';

export function QuestionBankPage() {
  const [activeTab, setActiveTab] = useState<MainMenuTab>('questions');
  const [allQuestions, setAllQuestions] = useState<QuestionItem[]>([]);
  const [stimuli, setStimuli] = useState<HistoricalStimulus[]>([]);
  const [auditLog, setAuditLog] = useState<DeduplicationAuditRecord[]>([]);

  // Simple, immediate filters (§7)
  const [query, setQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState<GradeLevel | 'all'>('all');
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [levelFilter, setLevelFilter] = useState<string>('all');

  // Show/hide answer per question & global
  const [revealedAnswers, setRevealedAnswers] = useState<Set<string>>(new Set());
  const [allAnswersVisible, setAllAnswersVisible] = useState(false);

  // Menus & Modals
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [openCardMenuId, setOpenCardMenuId] = useState<string | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [advancedModalOpen, setAdvancedModalOpen] = useState(false);
  const [editorTarget, setEditorTarget] = useState<{ open: boolean; question: QuestionItem | null }>({
    open: false,
    question: null,
  });

  // Secondary modals from three-dot menu (§8)
  const [previewQuestion, setPreviewQuestion] = useState<QuestionItem | null>(null);
  const [detailQuestion, setDetailQuestion] = useState<QuestionItem | null>(null);
  const [sourceQuestion, setSourceQuestion] = useState<QuestionItem | null>(null);
  const [reclassifyQuestion, setReclassifyQuestion] = useState<QuestionItem | null>(null);
  const [historyTarget, setHistoryTarget] = useState<{
    question: QuestionItem;
    versions: QuestionVersionRecord[];
  } | null>(null);

  // Stimulus creation form
  const [showNewStimulus, setShowNewStimulus] = useState(false);
  const [stimForm, setStimForm] = useState<Partial<HistoricalStimulus>>({
    title: '',
    kind: 'tu_lieu',
    grade: 12,
    themeTitle: 'Chủ đề 3: Cách mạng tháng Tám năm 1945, chiến tranh giải phóng dân tộc và chiến tranh bảo vệ Tổ quốc trong lịch sử Việt Nam',
    contentText: '',
    sourceAuthor: '',
    sourceTime: '',
    sourcePublication: '',
  });

  const [notice, setNotice] = useState<string | null>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  const reloadAll = async (runAutoDedup = false) => {
    if (runAutoDedup) {
      await QuestionStorageManager.runAutomaticDeduplication();
    }
    const [qs, st, audits] = await Promise.all([
      QuestionStorageManager.getAllQuestions(true),
      HistoricalStimulusLibrary.getAll(),
      QuestionStorageManager.getDedupAuditLog(),
    ]);
    setAllQuestions(qs);
    setStimuli(st);
    setAuditLog(audits);
  };

  useEffect(() => {
    reloadAll(true);
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
      const target = e.target as HTMLElement;
      if (!target.closest('[data-card-menu]')) {
        setOpenCardMenuId(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExportMenuOpen(false);
        setOpenCardMenuId(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Live datasets (§4)
  const activeQuestions = useMemo(
    () => allQuestions.filter((q) => (q.lifecycleStatus ?? 'active') === 'active'),
    [allQuestions],
  );
  const trashedQuestions = useMemo(
    () => allQuestions.filter((q) => q.lifecycleStatus === 'trashed'),
    [allQuestions],
  );

  const gradeCounts = useMemo(
    () => ({
      total: activeQuestions.length,
      g10: activeQuestions.filter((q) => q.grade === 10).length,
      g11: activeQuestions.filter((q) => q.grade === 11).length,
      g12: activeQuestions.filter((q) => q.grade === 12).length,
    }),
    [activeQuestions],
  );

  const availableTopics = useMemo(() => {
    const set = new Set<string>();
    activeQuestions.forEach((q) => {
      if (gradeFilter === 'all' || q.grade === gradeFilter) {
        if (q.themeTitle?.trim()) set.add(q.themeTitle.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [activeQuestions, gradeFilter]);

  const filteredQuestions = useMemo(() => {
    const kw = query.trim().toLowerCase();
    return activeQuestions.filter((q) => {
      if (gradeFilter !== 'all' && q.grade !== gradeFilter) return false;
      if (topicFilter !== 'all' && q.themeTitle !== topicFilter) return false;
      if (typeFilter !== 'all' && q.type !== typeFilter) return false;
      if (levelFilter !== 'all' && q.level !== levelFilter) return false;
      if (kw) {
        const hay = `${q.content} ${q.themeTitle} ${q.knowledgeUnit} ${q.sourcePassage ?? ''} ${q.code}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [activeQuestions, gradeFilter, topicFilter, typeFilter, levelFilter, query]);

  const hasActiveFilters =
    gradeFilter !== 'all' ||
    topicFilter !== 'all' ||
    typeFilter !== 'all' ||
    levelFilter !== 'all' ||
    query.trim().length > 0;

  const clearFilters = () => {
    setQuery('');
    setGradeFilter('all');
    setTopicFilter('all');
    setTypeFilter('all');
    setLevelFilter('all');
  };

  // ==================== HANDLERS ====================
  const handleSaveQuestion = async (saved: QuestionItem) => {
    const isNew = !allQuestions.some((q) => q.id === saved.id);
    await QuestionStorageManager.saveQuestion(
      saved,
      isNew ? 'Tạo mới câu hỏi' : 'Chỉnh sửa câu hỏi',
    );
    await reloadAll(false);
    setNotice(isNew ? 'Đã thêm câu hỏi mới vào ngân hàng.' : 'Đã lưu thay đổi câu hỏi.');
  };

  const handleDuplicate = async (q: QuestionItem) => {
    setOpenCardMenuId(null);
    await QuestionStorageManager.duplicateQuestion(q);
    await reloadAll(false);
    setNotice('Đã tạo bản sao câu hỏi.');
  };

  const handleAddToExam = async (q: QuestionItem) => {
    const exams = await db.exams.toArray();
    let targetExam: ExamDocument | undefined = exams.find((e) => e.grade === q.grade) ?? exams[0];
    const now = new Date().toISOString();

    if (!targetExam) {
      targetExam = {
        id: `exam-${Date.now()}`,
        title: `Đề kiểm tra Lịch sử lớp ${q.grade}`,
        schoolName: 'TRƯỜNG THPT',
        departmentName: 'SỞ GIÁO DỤC VÀ ĐÀO TẠO',
        schoolYear: '2025 – 2026',
        semester: 'HK2',
        grade: q.grade,
        policyId: q.grade === 12 ? 'policy-thpt-2025-2026' : 'policy-cv-7991-dinh-ki',
        durationMinutes: q.grade === 12 ? 50 : 45,
        totalPoints: 10,
        examCode: '101',
        questions: [],
        createdAt: now,
        updatedAt: now,
      };
    }

    if (targetExam.questions.some((item) => item.id === q.id)) {
      setNotice(`Câu hỏi này đã có trong đề "${targetExam.title}".`);
      return;
    }

    targetExam = {
      ...targetExam,
      questions: [...targetExam.questions, structuredClone(q)],
      updatedAt: now,
    };
    await db.exams.put(targetExam);
    setNotice(`Đã thêm câu hỏi vào đề "${targetExam.title}".`);
  };

  const handleOpenHistory = async (q: QuestionItem) => {
    setOpenCardMenuId(null);
    const versions = await QuestionVersionManager.getHistory(q.id);
    setHistoryTarget({ question: q, versions });
  };

  const handleExportFormat = async (format: 'xlsx' | 'docx_no_ans' | 'docx_with_ans' | 'pdf' | 'json') => {
    setExportMenuOpen(false);
    const list = filteredQuestions.length > 0 ? filteredQuestions : activeQuestions;
    if (format === 'xlsx') {
      await ExportEngine.exportQuestionBankExcel(list);
      setNotice(`Đã xuất ${list.length} câu hỏi ra tệp Excel (.xlsx).`);
      return;
    }
    if (format === 'json') {
      const json = await QuestionStorageManager.exportQuestionBankJson();
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `SaoLuu_NganHangCauHoi_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice('Đã tải xuống tệp sao lưu ngân hàng câu hỏi (.json).');
      return;
    }

    const now = new Date().toISOString();
    const grade = gradeFilter === 'all' ? 12 : gradeFilter;
    const bankDoc: ExamDocument = {
      id: `bank-export-${Date.now()}`,
      title:
        gradeFilter === 'all'
          ? 'NGÂN HÀNG CÂU HỎI LỊCH SỬ THPT 10–11–12'
          : `NGÂN HÀNG CÂU HỎI LỊCH SỬ LỚP ${gradeFilter}`,
      schoolName: 'TRƯỜNG THPT',
      departmentName: 'SỞ GIÁO DỤC VÀ ĐÀO TẠO',
      schoolYear: '2025 – 2026',
      semester: 'HK2',
      grade,
      policyId: 'policy-cv-7991-dinh-ki',
      durationMinutes: 45,
      totalPoints: Number(list.reduce((s, q) => s + q.points, 0).toFixed(2)),
      examCode: 'NHCH',
      questions: list,
      createdAt: now,
      updatedAt: now,
    };

    if (format === 'pdf') {
      ExportEngine.exportExamPdf(bankDoc, true);
      setNotice(`Đã mở bản in / xuất PDF cho ${list.length} câu hỏi.`);
    } else {
      await ExportEngine.exportExamWord(bankDoc, format === 'docx_with_ans');
      setNotice(
        `Đã xuất ${list.length} câu hỏi ra tệp Word (${format === 'docx_with_ans' ? 'kèm đáp án' : 'không đáp án'}).`,
      );
    }
  };

  const toggleAnswerForQuestion = (id: string) => {
    setRevealedAnswers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleAllAnswers = () => {
    if (allAnswersVisible) {
      setRevealedAnswers(new Set());
      setAllAnswersVisible(false);
    } else {
      setRevealedAnswers(new Set(filteredQuestions.map((q) => q.id)));
      setAllAnswersVisible(true);
    }
  };

  const handleSaveStimulus = async () => {
    if (!stimForm.title?.trim() || !stimForm.contentText?.trim()) return;
    const now = new Date().toISOString();
    await HistoricalStimulusLibrary.save({
      id: `stim-gv-${Date.now()}`,
      title: stimForm.title.trim(),
      kind: (stimForm.kind as HistoricalStimulus['kind']) ?? 'tu_lieu',
      grade: (stimForm.grade as GradeLevel) ?? 12,
      themeTitle: stimForm.themeTitle ?? 'Chủ đề Lịch sử',
      contentText: stimForm.contentText.trim(),
      sourceAuthor: stimForm.sourceAuthor?.trim() || 'Giáo viên biên soạn',
      sourceTime: stimForm.sourceTime?.trim() || 'Tư liệu lịch sử',
      sourcePublication: stimForm.sourcePublication?.trim() || 'Học liệu Lịch sử THPT',
      verificationStatus: 'pending_review',
      createdAt: now,
      updatedAt: now,
    });
    setShowNewStimulus(false);
    setStimForm({
      title: '',
      kind: 'tu_lieu',
      grade: 12,
      themeTitle: stimForm.themeTitle,
      contentText: '',
      sourceAuthor: '',
      sourceTime: '',
      sourcePublication: '',
    });
    await reloadAll(false);
    setNotice('Đã thêm tư liệu mới vào Kho tư liệu.');
  };

  const selectGradeCard = (g: GradeLevel | 'all') => {
    setGradeFilter(g);
    setTopicFilter('all');
    setActiveTab('questions');
  };

  return (
    <div className="space-y-6">
      {/* §2 & §3: Clean Page Title + 3 Primary Action Buttons */}
      <header className="bg-white rounded-2xl border border-stone-200/90 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <h1 className="text-[26px] sm:text-[30px] font-bold text-[#15294B] tracking-tight leading-tight">
            NGÂN HÀNG CÂU HỎI LỊCH SỬ
          </h1>
          <p className="text-base text-slate-600">
            Biên soạn, quản lý và tạo đề kiểm tra THPT 10–11–12.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setEditorTarget({ open: true, question: null })}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#15294B] text-white text-base font-semibold hover:bg-[#1f3b6b] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-5 h-5 text-[#E8CB91]" />
            Soạn câu hỏi
          </button>

          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-xl border border-stone-300 bg-white text-[#15294B] text-base font-semibold hover:bg-[#FAF8F4] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-5 h-5 text-[#B4883E]" />
            Nhập câu hỏi
          </button>

          <div ref={exportMenuRef} className="relative">
            <button
              type="button"
              aria-expanded={exportMenuOpen}
              onClick={() => setExportMenuOpen((v) => !v)}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-xl border border-stone-300 bg-white text-[#15294B] text-base font-semibold hover:bg-[#FAF8F4] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-5 h-5 text-[#15294B]" />
              Xuất câu hỏi
              <ChevronDown className="w-4 h-4 text-slate-500" />
            </button>

            {exportMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-72 bg-white border border-stone-200 rounded-xl shadow-lg py-1.5 z-30">
                <button
                  type="button"
                  onClick={() => handleExportFormat('xlsx')}
                  className="w-full text-left px-4 py-3 text-[15px] font-medium text-[#15294B] hover:bg-[#FAF8F4] flex items-center gap-2.5 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-700 shrink-0" />
                  Xuất Excel (.xlsx)
                </button>
                <button
                  type="button"
                  onClick={() => handleExportFormat('docx_no_ans')}
                  className="w-full text-left px-4 py-3 text-[15px] font-medium text-[#15294B] hover:bg-[#FAF8F4] flex items-center gap-2.5 cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-[#15294B] shrink-0" />
                  Xuất Word không đáp án (.docx)
                </button>
                <button
                  type="button"
                  onClick={() => handleExportFormat('docx_with_ans')}
                  className="w-full text-left px-4 py-3 text-[15px] font-medium text-[#15294B] hover:bg-[#FAF8F4] flex items-center gap-2.5 cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-[#B4883E] shrink-0" />
                  Xuất Word kèm đáp án (.docx)
                </button>
                <button
                  type="button"
                  onClick={() => handleExportFormat('pdf')}
                  className="w-full text-left px-4 py-3 text-[15px] font-medium text-[#15294B] hover:bg-[#FAF8F4] flex items-center gap-2.5 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-slate-600 shrink-0" />
                  In / Xuất PDF
                </button>
                <div className="my-1 border-t border-stone-100" />
                <button
                  type="button"
                  onClick={() => handleExportFormat('json')}
                  className="w-full text-left px-4 py-3 text-[15px] font-medium text-slate-700 hover:bg-[#FAF8F4] flex items-center gap-2.5 cursor-pointer"
                >
                  <Archive className="w-4 h-4 text-slate-500 shrink-0" />
                  Tệp sao lưu dữ liệu (.json)
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* §4: Exactly 4 Interactive Stat Cards (Live Data + Click to Filter) */}
      <section aria-label="Thống kê câu hỏi theo khối lớp" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {(
          [
            { key: 'all' as const, label: 'Tổng số câu hỏi', value: gradeCounts.total },
            { key: 10 as const, label: 'Câu hỏi lớp 10', value: gradeCounts.g10 },
            { key: 11 as const, label: 'Câu hỏi lớp 11', value: gradeCounts.g11 },
            { key: 12 as const, label: 'Câu hỏi lớp 12', value: gradeCounts.g12 },
          ] as const
        ).map((card) => {
          const isSelected = activeTab === 'questions' && gradeFilter === card.key;
          return (
            <button
              key={String(card.key)}
              type="button"
              onClick={() => selectGradeCard(card.key)}
              className={`text-left rounded-2xl border p-5 transition-colors min-h-[96px] cursor-pointer ${
                isSelected
                  ? 'bg-[#15294B] border-[#15294B] text-white'
                  : 'bg-white border-stone-200/90 text-[#15294B] hover:border-[#B4883E]'
              }`}
            >
              <div className={`text-[15px] font-medium ${isSelected ? 'text-slate-200' : 'text-slate-600'}`}>
                {card.label}
              </div>
              <div className={`text-3xl font-bold tabular-nums mt-1.5 ${isSelected ? 'text-[#E8CB91]' : 'text-[#15294B]'}`}>
                {card.value}
              </div>
            </button>
          );
        })}
      </section>

      {/* Subtle Action Feedback Toast */}
      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 border border-emerald-200 px-5 py-3.5 text-[15px] font-medium text-emerald-950">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="w-9 h-9 rounded-lg hover:bg-emerald-100 flex items-center justify-center cursor-pointer"
            aria-label="Đóng thông báo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* §5: Clean Main Menu (Câu hỏi · Kho tư liệu · Thùng rác) + Quản lý nâng cao */}
      <div className="flex items-center justify-between gap-3 border-b border-stone-200 pb-3 overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          {(
            [
              { id: 'questions', label: 'Câu hỏi' },
              { id: 'stimuli', label: `Kho tư liệu (${stimuli.length})` },
              { id: 'trash', label: trashedQuestions.length > 0 ? `Thùng rác (${trashedQuestions.length})` : 'Thùng rác' },
            ] as const
          ).map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[44px] px-5 rounded-xl text-base font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#15294B] text-white'
                    : 'bg-white text-[#15294B] border border-stone-200 hover:bg-[#FAF8F4]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setAdvancedModalOpen(true)}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-stone-300 bg-white text-[#15294B] text-base font-semibold hover:bg-[#FAF8F4] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Settings2 className="w-5 h-5 text-[#B4883E]" />
          Quản lý nâng cao
        </button>
      </div>

      {/* ==================== TAB 1: CÂU HỎI ==================== */}
      {activeTab === 'questions' && (
        <div className="space-y-5">
          {/* §7: Simple, Instant Filter Bar */}
          <div className="bg-white rounded-2xl border border-stone-200/90 p-5 space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              <div className="relative lg:col-span-4">
                <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm kiếm nội dung câu hỏi..."
                  className="w-full min-h-[46px] pl-11 pr-4 rounded-xl border border-stone-300 bg-white text-base text-slate-900 placeholder:text-slate-400 focus:border-[#15294B] focus:outline-none"
                />
              </div>

              <select
                aria-label="Lọc theo khối lớp"
                value={gradeFilter}
                onChange={(e) => {
                  setGradeFilter(e.target.value === 'all' ? 'all' : (Number(e.target.value) as GradeLevel));
                  setTopicFilter('all');
                }}
                className="lg:col-span-2 min-h-[46px] rounded-xl border border-stone-300 bg-white px-3 text-base text-slate-900"
              >
                <option value="all">Tất cả khối lớp</option>
                <option value={10}>Lớp 10</option>
                <option value={11}>Lớp 11</option>
                <option value={12}>Lớp 12</option>
              </select>

              <select
                aria-label="Lọc theo chủ đề hoặc bài học"
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                className="lg:col-span-2 min-h-[46px] rounded-xl border border-stone-300 bg-white px-3 text-base text-slate-900"
              >
                <option value="all">Tất cả chủ đề</option>
                {availableTopics.map((th) => (
                  <option key={th} value={th}>
                    {th}
                  </option>
                ))}
              </select>

              <select
                aria-label="Lọc theo dạng câu hỏi"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="lg:col-span-2 min-h-[46px] rounded-xl border border-stone-300 bg-white px-3 text-base text-slate-900"
              >
                <option value="all">Tất cả dạng câu</option>
                <option value="mcq">Trắc nghiệm 4 lựa chọn</option>
                <option value="true_false_4">Đúng – Sai</option>
                <option value="essay">Tự luận</option>
                <option value="source_analysis">Khai thác tư liệu</option>
                <option value="map_reading">Đọc lược đồ / bản đồ</option>
                <option value="data_analysis">Phân tích số liệu</option>
              </select>

              <select
                aria-label="Lọc theo mức độ nhận thức"
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value)}
                className="lg:col-span-2 min-h-[46px] rounded-xl border border-stone-300 bg-white px-3 text-base text-slate-900"
              >
                <option value="all">Tất cả mức độ</option>
                <option value="nhan_biet">Nhận biết</option>
                <option value="thong_hieu">Thông hiểu</option>
                <option value="van_dung">Vận dụng</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[15px] text-slate-700">
                Hiển thị <strong className="text-[#15294B] tabular-nums">{filteredQuestions.length}</strong> câu hỏi phù hợp
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleToggleAllAnswers}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-stone-200 bg-[#FAF8F4] text-[15px] font-semibold text-[#15294B] hover:bg-stone-100 whitespace-nowrap cursor-pointer"
                >
                  {allAnswersVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  {allAnswersVisible ? 'Ẩn tất cả đáp án' : 'Hiện tất cả đáp án'}
                </button>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl border border-stone-300 bg-white text-[15px] font-semibold text-[#15294B] hover:bg-stone-50 whitespace-nowrap cursor-pointer"
                  >
                    <X className="w-4 h-4" /> Xóa bộ lọc
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* §8 & §9: Clean, Readable Question Cards */}
          {filteredQuestions.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center space-y-3">
              <p className="text-lg font-semibold text-[#15294B]">
                Không tìm thấy câu hỏi nào phù hợp với bộ lọc hiện tại.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-[44px] px-5 rounded-xl bg-[#15294B] text-white text-base font-semibold hover:bg-[#1f3b6b] cursor-pointer"
              >
                Xóa bộ lọc để xem toàn bộ câu hỏi
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredQuestions.map((q, idx) => {
                const showAns = revealedAnswers.has(q.id);
                const singleCol = shouldUseSingleColumnOptions(q.options);
                const menuOpen = openCardMenuId === q.id;

                return (
                  <article
                    key={q.id}
                    className="bg-white rounded-2xl border border-stone-200/90 p-6 space-y-4"
                  >
                    {/* 1. Số thứ tự, khối lớp, mức độ và điểm (Clean quiet metadata — §8) */}
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px] text-slate-600">
                      <span className="font-bold text-[#15294B] tabular-nums">Câu {idx + 1}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-800">Lớp {q.grade}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#B4883E]">{LEVEL_LABELS[q.level]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{q.points} điểm</span>
                    </div>

                    {/* Tư liệu dẫn (nếu có) — full width (§9) */}
                    {(q.sourcePassage || q.sourcePassageHtml) && (
                      <div className="rounded-xl bg-[#FAF8F4] border border-stone-200/80 px-5 py-4 text-[16px] sm:text-[17px] leading-relaxed text-slate-800 space-y-1.5">
                        <SafeRichHtml html={q.sourcePassageHtml} fallbackText={q.sourcePassage} className="italic" />
                        {q.sourceCitation && (
                          <div className="text-right text-[15px] text-slate-600">({q.sourceCitation})</div>
                        )}
                      </div>
                    )}

                    {/* 2. Nội dung câu hỏi (18–20px — §11) */}
                    <div className="text-[18px] sm:text-[19px] leading-relaxed font-semibold text-[#15294B]">
                      <SafeRichHtml html={q.contentHtml} fallbackText={q.content} />
                    </div>

                    {/* 3. Các phương án trả lời hoặc mệnh đề (§9 adaptive layout, 16–18px) */}
                    {q.options && q.options.length > 0 && (
                      <div
                        className={`grid gap-3 ${
                          singleCol ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
                        }`}
                      >
                        {q.options.map((o) => {
                          const highlightCorrect = showAns && o.key === q.correctOption;
                          return (
                            <div
                              key={o.id || o.key}
                              className={`rounded-xl border px-4 py-3 text-[16px] sm:text-[17px] leading-relaxed flex items-start gap-2.5 transition-colors ${
                                highlightCorrect
                                  ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold'
                                  : 'bg-[#FAF8F4]/50 border-stone-200/80 text-slate-800'
                              }`}
                            >
                              <span className="font-bold text-[#15294B] shrink-0">{o.key}.</span>
                              <SafeRichHtml html={o.html} fallbackText={o.text} className="flex-1 min-w-0" />
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {q.statements && q.statements.length > 0 && (
                      <div className="space-y-2.5">
                        {q.statements.map((st) => (
                          <div
                            key={st.id || st.key}
                            className="rounded-xl border border-stone-200/80 bg-[#FAF8F4]/50 px-4 py-3 text-[16px] sm:text-[17px] leading-relaxed flex items-start justify-between gap-4"
                          >
                            <div className="text-slate-800">
                              <strong className="text-[#15294B] mr-2">{st.key})</strong>
                              {st.text}
                            </div>
                            {showAns && (
                              <span
                                className={`text-[15px] font-bold shrink-0 ${
                                  st.isTrue ? 'text-emerald-700' : 'text-red-700'
                                }`}
                              >
                                {st.isTrue ? 'Đúng' : 'Sai'}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {q.type === 'essay' && (
                      <div className="space-y-2.5">
                        {q.essayItems && q.essayItems.length > 0 && (
                          <div className="space-y-2">
                            {q.essayItems.map((sub) => (
                              <div
                                key={sub.id}
                                className="rounded-xl border border-stone-200/80 bg-[#FAF8F4]/50 px-4 py-3 text-[16px] sm:text-[17px] leading-relaxed"
                              >
                                <div className="font-semibold text-[#15294B]">
                                  {sub.label} ({sub.points} điểm): <span className="font-normal text-slate-800">{sub.prompt}</span>
                                </div>
                                {showAns && sub.rubric && (
                                  <div className="text-[15px] text-slate-700 mt-1.5 pt-1.5 border-t border-stone-200/70">
                                    <strong>Gợi ý chấm:</strong> {sub.rubric}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 4. Đáp án & Lời giải (hiển thị khi giáo viên bật) */}
                    {showAns && (
                      <div className="rounded-xl bg-[#FAF8F4] border border-stone-200 px-5 py-4 space-y-2 text-[16px] text-slate-800">
                        {q.options && q.correctOption && (
                          <div className="font-bold text-emerald-800">
                            Đáp án đúng: {q.correctOption}
                          </div>
                        )}
                        {q.statements && (
                          <div className="space-y-1">
                            <div className="font-bold text-emerald-800">
                              Đáp án:{' '}
                              {q.statements.map((st) => `${st.key}) ${st.isTrue ? 'Đúng' : 'Sai'}`).join(' · ')}
                            </div>
                            {q.statements.some((st) => st.explanation) && (
                              <div className="space-y-1 pt-1 text-[15px] text-slate-700">
                                {q.statements.map(
                                  (st) =>
                                    st.explanation && (
                                      <p key={st.key}>
                                        <strong>{st.key})</strong> {st.explanation}
                                      </p>
                                    ),
                                )}
                              </div>
                            )}
                          </div>
                        )}
                        {q.type === 'essay' && (q.essayRubric || q.essayRubricHtml) && (
                          <div>
                            <div className="font-bold text-[#15294B] mb-1">Hướng dẫn chấm:</div>
                            <SafeRichHtml html={q.essayRubricHtml} fallbackText={q.essayRubric} className="text-[15px]" />
                          </div>
                        )}
                        {(q.explanation || q.explanationHtml) && (
                          <div className="pt-1 text-[15px] text-slate-700">
                            <strong className="text-[#15294B]">Lời giải: </strong>
                            <SafeRichHtml html={q.explanationHtml} fallbackText={q.explanation} className="inline" />
                          </div>
                        )}
                      </div>
                    )}

                    {/* 5. Thanh thao tác (§8: Chỉnh sửa · Thêm vào đề · Ẩn/Hiện đáp án · Menu ⋮) */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-100">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setEditorTarget({ open: true, question: q })}
                          className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#15294B] text-white text-base font-semibold hover:bg-[#1f3b6b] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4 text-[#E8CB91]" />
                          Chỉnh sửa
                        </button>

                        <button
                          type="button"
                          onClick={() => handleAddToExam(q)}
                          className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-stone-300 bg-white text-[#15294B] text-base font-semibold hover:bg-[#FAF8F4] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <FilePlus2 className="w-4 h-4 text-[#B4883E]" />
                          Thêm vào đề
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleAnswerForQuestion(q.id)}
                          className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-stone-200 bg-[#FAF8F4] text-[#15294B] text-[15px] font-semibold hover:bg-stone-100 whitespace-nowrap cursor-pointer"
                        >
                          {showAns ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          {showAns ? 'Ẩn đáp án' : 'Hiện đáp án'}
                        </button>

                        {/* Three-dot Overflow Menu (§8) */}
                        <div className="relative" data-card-menu>
                          <button
                            type="button"
                            aria-label="Thêm thao tác"
                            aria-expanded={menuOpen}
                            onClick={() => setOpenCardMenuId(menuOpen ? null : q.id)}
                            className="inline-flex items-center justify-center w-11 h-11 rounded-xl border border-stone-200 bg-white text-slate-700 hover:bg-[#FAF8F4] hover:text-[#15294B] cursor-pointer"
                          >
                            <MoreVertical className="w-5 h-5" />
                          </button>

                          {menuOpen && (
                            <div className="absolute right-0 bottom-full mb-2 w-60 bg-white border border-stone-200 rounded-xl shadow-xl py-1.5 z-30">
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenCardMenuId(null);
                                  setPreviewQuestion(q);
                                }}
                                className="w-full text-left px-4 py-2.5 text-[15px] font-medium text-[#15294B] hover:bg-[#FAF8F4] flex items-center gap-2.5 cursor-pointer"
                              >
                                <Eye className="w-4 h-4 text-slate-500" /> Xem trước
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenCardMenuId(null);
                                  setDetailQuestion(q);
                                }}
                                className="w-full text-left px-4 py-2.5 text-[15px] font-medium text-[#15294B] hover:bg-[#FAF8F4] flex items-center gap-2.5 cursor-pointer"
                              >
                                <Info className="w-4 h-4 text-slate-500" /> Chi tiết câu hỏi
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDuplicate(q)}
                                className="w-full text-left px-4 py-2.5 text-[15px] font-medium text-[#15294B] hover:bg-[#FAF8F4] flex items-center gap-2.5 cursor-pointer"
                              >
                                <Copy className="w-4 h-4 text-slate-500" /> Sao chép
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenCardMenuId(null);
                                  setReclassifyQuestion(structuredClone(q));
                                }}
                                className="w-full text-left px-4 py-2.5 text-[15px] font-medium text-[#15294B] hover:bg-[#FAF8F4] flex items-center gap-2.5 cursor-pointer"
                              >
                                <SlidersHorizontal className="w-4 h-4 text-slate-500" /> Đổi phân loại
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenCardMenuId(null);
                                  setSourceQuestion(q);
                                }}
                                className="w-full text-left px-4 py-2.5 text-[15px] font-medium text-[#15294B] hover:bg-[#FAF8F4] flex items-center gap-2.5 cursor-pointer"
                              >
                                <BookOpen className="w-4 h-4 text-slate-500" /> Xem nguồn
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenHistory(q)}
                                className="w-full text-left px-4 py-2.5 text-[15px] font-medium text-[#15294B] hover:bg-[#FAF8F4] flex items-center gap-2.5 cursor-pointer"
                              >
                                <History className="w-4 h-4 text-slate-500" /> Lịch sử chỉnh sửa
                              </button>
                              <div className="my-1 border-t border-stone-100" />
                              <button
                                type="button"
                                onClick={async () => {
                                  setOpenCardMenuId(null);
                                  await QuestionStorageManager.setLifecycleStatus(q.id, 'archived', 'Lưu trữ câu hỏi');
                                  await reloadAll(false);
                                  setNotice('Đã chuyển câu hỏi vào mục Lưu trữ (trong Quản lý nâng cao).');
                                }}
                                className="w-full text-left px-4 py-2.5 text-[15px] font-medium text-slate-700 hover:bg-[#FAF8F4] flex items-center gap-2.5 cursor-pointer"
                              >
                                <Archive className="w-4 h-4 text-slate-500" /> Lưu trữ
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  setOpenCardMenuId(null);
                                  await QuestionStorageManager.setLifecycleStatus(q.id, 'trashed', 'Chuyển vào thùng rác');
                                  await reloadAll(false);
                                  setNotice('Đã chuyển câu hỏi vào Thùng rác (có thể khôi phục bất kỳ lúc nào).');
                                }}
                                className="w-full text-left px-4 py-2.5 text-[15px] font-medium text-red-700 hover:bg-red-50 flex items-center gap-2.5 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" /> Xóa câu hỏi
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: KHO TƯ LIỆU ==================== */}
      {activeTab === 'stimuli' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#15294B]">Kho tư liệu lịch sử dùng chung</h2>
              <p className="text-[15px] text-slate-600 mt-0.5">
                Đoạn trích, bản đồ, lược đồ và bảng số liệu có thể gắn trực tiếp vào nhiều câu hỏi.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewStimulus((v) => !v)}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#15294B] text-white text-base font-semibold hover:bg-[#1f3b6b] cursor-pointer"
            >
              <Plus className="w-5 h-5 text-[#E8CB91]" />
              {showNewStimulus ? 'Đóng biểu mẫu' : 'Thêm tư liệu mới'}
            </button>
          </div>

          {showNewStimulus && (
            <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
              <h3 className="text-lg font-bold text-[#15294B]">Thêm tư liệu mới</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[15px] font-semibold text-slate-700 mb-1">Tên tư liệu</label>
                  <input
                    type="text"
                    value={stimForm.title ?? ''}
                    onChange={(e) => setStimForm({ ...stimForm, title: e.target.value })}
                    placeholder="Ví dụ: Trích Tuyên ngôn Độc lập (2/9/1945)..."
                    className="w-full min-h-[44px] rounded-xl border border-stone-300 px-3.5 text-base"
                  />
                </div>
                <div>
                  <label className="block text-[15px] font-semibold text-slate-700 mb-1">Khối lớp</label>
                  <select
                    value={stimForm.grade ?? 12}
                    onChange={(e) => setStimForm({ ...stimForm, grade: Number(e.target.value) as GradeLevel })}
                    className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-base"
                  >
                    <option value={10}>Lớp 10</option>
                    <option value={11}>Lớp 11</option>
                    <option value={12}>Lớp 12</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[15px] font-semibold text-slate-700 mb-1">Nội dung tư liệu</label>
                <textarea
                  rows={4}
                  value={stimForm.contentText ?? ''}
                  onChange={(e) => setStimForm({ ...stimForm, contentText: e.target.value })}
                  placeholder="Nhập nội dung đoạn tư liệu lịch sử..."
                  className="w-full rounded-xl border border-stone-300 p-3.5 text-base leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  type="text"
                  value={stimForm.sourceAuthor ?? ''}
                  onChange={(e) => setStimForm({ ...stimForm, sourceAuthor: e.target.value })}
                  placeholder="Tác giả / Cơ quan ban hành"
                  className="min-h-[44px] rounded-xl border border-stone-300 px-3.5 text-base"
                />
                <input
                  type="text"
                  value={stimForm.sourceTime ?? ''}
                  onChange={(e) => setStimForm({ ...stimForm, sourceTime: e.target.value })}
                  placeholder="Thời điểm lịch sử"
                  className="min-h-[44px] rounded-xl border border-stone-300 px-3.5 text-base"
                />
                <input
                  type="text"
                  value={stimForm.sourcePublication ?? ''}
                  onChange={(e) => setStimForm({ ...stimForm, sourcePublication: e.target.value })}
                  placeholder="Nguồn trích dẫn"
                  className="min-h-[44px] rounded-xl border border-stone-300 px-3.5 text-base"
                />
              </div>

              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowNewStimulus(false)}
                  className="min-h-[44px] px-5 rounded-xl border border-stone-300 bg-white text-base font-semibold text-slate-700 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={!stimForm.title?.trim() || !stimForm.contentText?.trim()}
                  onClick={handleSaveStimulus}
                  className="min-h-[44px] px-6 rounded-xl bg-[#15294B] text-white text-base font-semibold disabled:opacity-45 cursor-pointer"
                >
                  Lưu tư liệu
                </button>
              </div>
            </div>
          )}

          <div className="space-y-4">
            {stimuli.map((st) => (
              <div key={st.id} className="bg-white rounded-2xl border border-stone-200 p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="text-[15px] text-slate-600">
                      <span className="font-semibold text-[#15294B]">Lớp {st.grade}</span> ·{' '}
                      <span>{STIMULUS_KIND_LABELS[st.kind]}</span> · <span>{st.sourceTime}</span>
                    </div>
                    <h3 className="text-lg font-bold text-[#15294B]">{st.title}</h3>
                  </div>
                </div>
                <div className="rounded-xl bg-[#FAF8F4] border border-stone-200/80 p-4 text-[16px] sm:text-[17px] leading-relaxed text-slate-800 italic">
                  <SafeRichHtml html={st.contentHtml} fallbackText={st.contentText} />
                </div>
                <p className="text-[15px] text-slate-600">
                  Nguồn: {st.sourceAuthor} — {st.sourcePublication}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: THÙNG RÁC ==================== */}
      {activeTab === 'trash' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <h2 className="text-xl font-bold text-[#15294B]">Thùng rác</h2>
            <p className="text-[15px] text-slate-600 mt-0.5">
              Câu hỏi đã xóa được giữ an toàn tại đây và có thể khôi phục lại ngân hàng bất kỳ lúc nào.
            </p>
          </div>

          {trashedQuestions.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-base text-slate-600">
              Thùng rác đang trống.
            </div>
          ) : (
            <div className="space-y-3">
              {trashedQuestions.map((q) => (
                <div
                  key={q.id}
                  className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="text-[15px] text-slate-600">
                      <span className="font-semibold text-[#15294B]">Lớp {q.grade}</span> · {TYPE_LABELS[q.type]} ·{' '}
                      {LEVEL_LABELS[q.level]}
                    </div>
                    <p className="text-[17px] font-semibold text-slate-900">{q.content}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await QuestionStorageManager.setLifecycleStatus(q.id, 'active', 'Khôi phục từ thùng rác');
                      await reloadAll(false);
                      setNotice('Đã khôi phục câu hỏi về danh sách hoạt động.');
                    }}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#15294B] text-white text-base font-semibold hover:bg-[#1f3b6b] cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-4 h-4 text-[#E8CB91]" /> Khôi phục
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== MODALS ==================== */}

      {/* Simplified Question Editor (§10) */}
      {editorTarget.open && (
        <QuestionEditorModal
          initialQuestion={editorTarget.question}
          peerBank={activeQuestions}
          stimuli={stimuli}
          defaultGrade={gradeFilter === 'all' ? 12 : gradeFilter}
          onClose={() => setEditorTarget({ open: false, question: null })}
          onSave={handleSaveQuestion}
        />
      )}

      {/* Import Modal (§3) */}
      {importModalOpen && (
        <QuestionImportModal
          defaultGrade={gradeFilter === 'all' ? 12 : gradeFilter}
          onClose={() => setImportModalOpen(false)}
          onImported={async (msg) => {
            await reloadAll(false);
            setNotice(msg);
          }}
        />
      )}

      {/* Advanced Management Modal (§5) */}
      {advancedModalOpen && (
        <AdvancedManagementModal
          allQuestions={allQuestions}
          stimuli={stimuli}
          auditLog={auditLog}
          onClose={() => setAdvancedModalOpen(false)}
          onEditQuestion={(q) => setEditorTarget({ open: true, question: q })}
          onRefresh={async (msg) => {
            await reloadAll(false);
            if (msg) setNotice(msg);
          }}
        />
      )}

      {/* Preview Modal */}
      {previewQuestion && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[88vh] overflow-y-auto shadow-2xl border border-stone-200 p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="text-xl font-bold text-[#15294B]">Xem trước câu hỏi</h3>
              <button
                type="button"
                onClick={() => setPreviewQuestion(null)}
                className="w-11 h-11 rounded-xl hover:bg-stone-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {(previewQuestion.sourcePassage || previewQuestion.sourcePassageHtml) && (
              <div className="rounded-xl bg-[#FAF8F4] border border-stone-200 p-4 text-[17px] italic text-slate-800">
                <SafeRichHtml html={previewQuestion.sourcePassageHtml} fallbackText={previewQuestion.sourcePassage} />
              </div>
            )}
            <div className="text-[19px] font-semibold text-[#15294B] leading-relaxed">
              <SafeRichHtml html={previewQuestion.contentHtml} fallbackText={previewQuestion.content} />
            </div>
            {previewQuestion.options && (
              <div
                className={`grid gap-3 ${
                  shouldUseSingleColumnOptions(previewQuestion.options) ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
                }`}
              >
                {previewQuestion.options.map((o) => (
                  <div
                    key={o.id || o.key}
                    className={`rounded-xl border px-4 py-3 text-[17px] ${
                      o.key === previewQuestion.correctOption
                        ? 'bg-emerald-50 border-emerald-400 font-semibold text-emerald-950'
                        : 'bg-[#FAF8F4]/60 border-stone-200'
                    }`}
                  >
                    <strong>{o.key}.</strong> <SafeRichHtml html={o.html} fallbackText={o.text} className="inline" />
                  </div>
                ))}
              </div>
            )}
            {previewQuestion.statements && (
              <div className="space-y-2 text-[17px]">
                {previewQuestion.statements.map((st) => (
                  <div key={st.id || st.key} className="rounded-xl border border-stone-200 px-4 py-3 flex justify-between gap-3">
                    <span>
                      <strong>{st.key})</strong> {st.text}
                    </span>
                    <span className={`font-bold shrink-0 ${st.isTrue ? 'text-emerald-700' : 'text-red-700'}`}>
                      {st.isTrue ? 'Đúng' : 'Sai'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Detail Modal (Houses code, quality score, version, competency — §8) */}
      {detailQuestion && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-stone-200 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="text-xl font-bold text-[#15294B]">Chi tiết câu hỏi</h3>
              <button
                type="button"
                onClick={() => setDetailQuestion(null)}
                className="w-11 h-11 rounded-xl hover:bg-stone-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {(() => {
              const rep = QuestionQualityEngine.validateQuestion(detailQuestion);
              return (
                <dl className="space-y-3 text-[15px]">
                  <div className="flex justify-between gap-4 border-b border-stone-100 pb-2">
                    <dt className="text-slate-600">Mã câu hỏi</dt>
                    <dd className="font-mono font-semibold text-[#15294B]">{detailQuestion.code}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-stone-100 pb-2">
                    <dt className="text-slate-600">Khối lớp / Dạng câu</dt>
                    <dd className="font-semibold text-[#15294B]">
                      Lớp {detailQuestion.grade} · {TYPE_LABELS[detailQuestion.type]}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-stone-100 pb-2">
                    <dt className="text-slate-600">Mức độ / Điểm</dt>
                    <dd className="font-semibold text-[#15294B]">
                      {LEVEL_LABELS[detailQuestion.level]} · {detailQuestion.points} điểm
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-stone-100 pb-2">
                    <dt className="text-slate-600">Năng lực lịch sử</dt>
                    <dd className="font-medium text-slate-800 text-right">{COMP_LABELS[detailQuestion.competency]}</dd>
                  </div>
                  <div className="border-b border-stone-100 pb-2">
                    <dt className="text-slate-600 mb-1">Chủ đề &amp; Đơn vị kiến thức</dt>
                    <dd className="font-medium text-slate-900">
                      {detailQuestion.themeTitle} — {detailQuestion.knowledgeUnit}
                    </dd>
                  </div>
                  <div className="border-b border-stone-100 pb-2">
                    <dt className="text-slate-600 mb-1">Yêu cầu cần đạt</dt>
                    <dd className="text-slate-800">{detailQuestion.learningOutcome}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-stone-100 pb-2">
                    <dt className="text-slate-600">Điểm kiểm định cấu trúc</dt>
                    <dd className="font-semibold text-[#15294B] tabular-nums">{rep.score}/100</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-600">Phiên bản lưu trữ</dt>
                    <dd className="font-medium text-slate-800 tabular-nums">v{detailQuestion.version ?? 1}</dd>
                  </div>
                </dl>
              );
            })()}
          </div>
        </div>
      )}

      {/* Source Modal (§8) */}
      {sourceQuestion && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-stone-200 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="text-xl font-bold text-[#15294B]">Nguồn học liệu câu hỏi</h3>
              <button
                type="button"
                onClick={() => setSourceQuestion(null)}
                className="w-11 h-11 rounded-xl hover:bg-stone-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-base text-slate-800">
              <div>
                <div className="text-[15px] text-slate-500">Nguồn biên soạn</div>
                <p className="font-semibold text-[#15294B] mt-0.5">{sourceQuestion.source || 'Chưa cập nhật nguồn'}</p>
              </div>
              {sourceQuestion.sourceCitation && (
                <div>
                  <div className="text-[15px] text-slate-500">Trích dẫn tư liệu</div>
                  <p className="mt-0.5">{sourceQuestion.sourceCitation}</p>
                </div>
              )}
              {sourceQuestion.stimulusId && (
                <div>
                  <div className="text-[15px] text-slate-500">Liên kết Kho tư liệu</div>
                  <p className="mt-0.5">
                    {stimuli.find((s) => s.id === sourceQuestion.stimulusId)?.title ?? sourceQuestion.stimulusId}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick Reclassify Modal (§8) */}
      {reclassifyQuestion && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-stone-200 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="text-xl font-bold text-[#15294B]">Đổi phân loại câu hỏi</h3>
              <button
                type="button"
                onClick={() => setReclassifyQuestion(null)}
                className="w-11 h-11 rounded-xl hover:bg-stone-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-[15px] font-semibold text-slate-700 mb-1">Khối lớp</label>
                <select
                  value={reclassifyQuestion.grade}
                  onChange={(e) => {
                    const g = Number(e.target.value) as GradeLevel;
                    const firstLesson = CurriculumRegistry.getLessonsByGrade(g)[0];
                    setReclassifyQuestion({
                      ...reclassifyQuestion,
                      grade: g,
                      lessonId: firstLesson?.id ?? reclassifyQuestion.lessonId,
                      themeTitle: firstLesson?.themeTitle ?? reclassifyQuestion.themeTitle,
                      knowledgeUnit: firstLesson?.title ?? reclassifyQuestion.knowledgeUnit,
                    });
                  }}
                  className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-base"
                >
                  <option value={10}>Lớp 10</option>
                  <option value={11}>Lớp 11</option>
                  <option value={12}>Lớp 12</option>
                </select>
              </div>
              <div>
                <label className="block text-[15px] font-semibold text-slate-700 mb-1">Bài học</label>
                <select
                  value={reclassifyQuestion.lessonId}
                  onChange={(e) => {
                    const found = CurriculumRegistry.getLessonsByGrade(reclassifyQuestion.grade).find(
                      (l) => l.id === e.target.value,
                    );
                    setReclassifyQuestion({
                      ...reclassifyQuestion,
                      lessonId: e.target.value,
                      themeTitle: found?.themeTitle ?? reclassifyQuestion.themeTitle,
                      knowledgeUnit: found?.title ?? reclassifyQuestion.knowledgeUnit,
                    });
                  }}
                  className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-base"
                >
                  {CurriculumRegistry.getLessonsByGrade(reclassifyQuestion.grade).map((l) => (
                    <option key={l.id} value={l.id}>
                      Bài {l.lessonNumber}: {l.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[15px] font-semibold text-slate-700 mb-1">Mức độ</label>
                  <select
                    value={reclassifyQuestion.level}
                    onChange={(e) =>
                      setReclassifyQuestion({ ...reclassifyQuestion, level: e.target.value as CognitiveLevel })
                    }
                    className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-base"
                  >
                    <option value="nhan_biet">Nhận biết</option>
                    <option value="thong_hieu">Thông hiểu</option>
                    <option value="van_dung">Vận dụng</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[15px] font-semibold text-slate-700 mb-1">Điểm</label>
                  <input
                    type="number"
                    step="0.25"
                    min="0.1"
                    max="10"
                    value={reclassifyQuestion.points}
                    onChange={(e) =>
                      setReclassifyQuestion({ ...reclassifyQuestion, points: Number(e.target.value) || 0.25 })
                    }
                    className="w-full min-h-[44px] rounded-xl border border-stone-300 px-3 text-base font-semibold tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[15px] font-semibold text-slate-700 mb-1">Dạng câu hỏi</label>
                <select
                  value={reclassifyQuestion.type}
                  onChange={(e) =>
                    setReclassifyQuestion({ ...reclassifyQuestion, type: e.target.value as QuestionType })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-base"
                >
                  <option value="mcq">Trắc nghiệm 4 lựa chọn</option>
                  <option value="true_false_4">Đúng – Sai</option>
                  <option value="essay">Tự luận</option>
                  <option value="source_analysis">Khai thác tư liệu</option>
                  <option value="map_reading">Đọc lược đồ / bản đồ</option>
                  <option value="data_analysis">Phân tích số liệu</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setReclassifyQuestion(null)}
                className="min-h-[44px] px-5 rounded-xl border border-stone-300 bg-white text-base font-semibold text-slate-700 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={async () => {
                  await QuestionStorageManager.saveQuestion(reclassifyQuestion, 'Đổi phân loại câu hỏi');
                  setReclassifyQuestion(null);
                  await reloadAll(false);
                  setNotice('Đã cập nhật phân loại câu hỏi.');
                }}
                className="min-h-[44px] px-6 rounded-xl bg-[#15294B] text-white text-base font-semibold cursor-pointer"
              >
                Lưu phân loại
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Per-Question Edit History Modal (§8) */}
      {historyTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-stone-200 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="text-xl font-bold text-[#15294B]">Lịch sử chỉnh sửa câu hỏi</h3>
              <button
                type="button"
                onClick={() => setHistoryTarget(null)}
                className="w-11 h-11 rounded-xl hover:bg-stone-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {historyTarget.versions.length === 0 ? (
              <p className="text-base text-slate-600 py-6 text-center">
                Câu hỏi này chưa có lịch sử chỉnh sửa nào.
              </p>
            ) : (
              <div className="space-y-3">
                {historyTarget.versions.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-xl border border-stone-200 bg-[#FAF8F4] p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="text-[15px] font-bold text-[#15294B]">
                        Phiên bản {v.version} ·{' '}
                        <span className="font-normal text-slate-600">
                          {new Date(v.savedAt).toLocaleString('vi-VN')}
                        </span>
                      </div>
                      <p className="text-[15px] text-slate-700">{v.summary}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await QuestionVersionManager.restoreVersion(v);
                        setHistoryTarget(null);
                        await reloadAll(false);
                        setNotice(`Đã khôi phục câu hỏi về phiên bản ${v.version}.`);
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-[#15294B] text-white text-[15px] font-semibold cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" /> Khôi phục
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
