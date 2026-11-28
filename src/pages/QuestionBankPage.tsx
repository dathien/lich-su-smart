import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  BookOpen,
  CheckCircle2,
  Copy,
  Database,
  Download,
  Edit3,
  Eye,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  FileUp,
  History,
  LayoutGrid,
  List,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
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
  HistoryCompetency,
  QuestionItem,
  QuestionType,
  VerificationStatus,
} from '../types/history';
import { CurriculumRegistry } from '../curriculum/CurriculumRegistry';
import { ExportEngine } from '../engines/exportEngine';
import { db } from '../storage/db';
import { QuestionStorageManager } from '../questions/questionStorageManager';
import {
  DUPLICATE_GROUP_META,
  QuestionDeduplicationEngine,
  type DuplicateCandidate,
} from '../questions/questionDeduplicationEngine';
import { QuestionQualityEngine } from '../questions/questionQualityEngine';
import { HistoricalStimulusLibrary, STIMULUS_KIND_LABELS } from '../questions/stimulusLibrary';
import { QuestionImportEngine, type ImportedQuestionDraft } from '../questions/questionImportEngine';
import { SafeRichHtml } from '../questions/htmlSanitizer';
import { QuestionEditorModal } from '../components/question-editor/QuestionEditorModal';

type BankTab = 'bank' | 'dedup' | 'stimuli' | 'import' | 'archive';

const LEVEL_LABELS: Record<CognitiveLevel, string> = {
  nhan_biet: 'Nhận biết',
  thong_hieu: 'Thông hiểu',
  van_dung: 'Vận dụng',
};

const TYPE_LABELS: Record<QuestionType, string> = {
  mcq: 'Trắc nghiệm 4 lựa chọn',
  true_false_4: 'Đúng/Sai 4 ý',
  essay: 'Tự luận',
  source_analysis: 'Khai thác tư liệu',
  map_reading: 'Đọc lược đồ/bản đồ',
  data_analysis: 'Phân tích số liệu',
};

const COMP_LABELS: Record<HistoryCompetency, string> = {
  tim_hieu_lich_su: 'Tìm hiểu lịch sử',
  nhan_thuc_tu_duy_lich_su: 'Nhận thức & tư duy LS',
  van_dung_kien_thuc_ki_nang: 'Vận dụng kiến thức, kĩ năng',
};

const VERIFY_LABELS: Record<VerificationStatus, string> = {
  verified: 'Đã kiểm định',
  pending_review: 'Chờ rà soát',
  illustrative_reconstruction: 'Minh họa',
};

export function QuestionBankPage() {
  const [activeTab, setActiveTab] = useState<BankTab>('bank');
  const [allQuestions, setAllQuestions] = useState<QuestionItem[]>([]);
  const [stimuli, setStimuli] = useState<HistoricalStimulus[]>([]);
  const [auditLog, setAuditLog] = useState<DeduplicationAuditRecord[]>([]);
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');

  // 9 Filters
  const [gradeFilter, setGradeFilter] = useState<GradeLevel | 'all'>('all');
  const [themeFilter, setThemeFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [compFilter, setCompFilter] = useState<string>('all');
  const [verifyFilter, setVerifyFilter] = useState<string>('all');
  const [hasStimulusFilter, setHasStimulusFilter] = useState<'all' | 'yes' | 'no'>('all');
  const [qualityFilter, setQualityFilter] = useState<'all' | 'eligible' | 'needs_fix'>('all');
  const [query, setQuery] = useState('');

  // Multi-select & bulk actions
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkLevel, setBulkLevel] = useState<CognitiveLevel>('thong_hieu');

  // Modals & notifications
  const [editorTarget, setEditorTarget] = useState<{ open: boolean; question: QuestionItem | null }>({
    open: false,
    question: null,
  });
  const [previewQuestion, setPreviewQuestion] = useState<QuestionItem | null>(null);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'warn'; text: string } | null>(null);

  // Import state
  const [importGrade, setImportGrade] = useState<GradeLevel>(12);
  const [importPasteText, setImportPasteText] = useState('');
  const [importDrafts, setImportDrafts] = useState<ImportedQuestionDraft[]>([]);
  const [importSelected, setImportSelected] = useState<Set<string>>(new Set());
  const [importWarnings, setImportWarnings] = useState<string[]>([]);
  const [importBusy, setImportBusy] = useState(false);

  // Stimulus editor state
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
    verificationStatus: 'verified',
  });

  const showToast = (text: string, tone: 'ok' | 'warn' = 'ok') => {
    setNotice({ tone, text });
  };

  const reloadAll = async () => {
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
    reloadAll();
  }, []);

  const activeQuestions = useMemo(
    () => allQuestions.filter((q) => (q.lifecycleStatus ?? 'active') === 'active'),
    [allQuestions],
  );

  const inactiveQuestions = useMemo(
    () => allQuestions.filter((q) => (q.lifecycleStatus ?? 'active') !== 'active'),
    [allQuestions],
  );

  const quarantinedQuestions = useMemo(
    () => allQuestions.filter((q) => q.lifecycleStatus === 'quarantined' || q.answerUnverified),
    [allQuestions],
  );

  // Real-time quality map for all active questions
  const qualityMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof QuestionQualityEngine.validateQuestion>>();
    for (const q of allQuestions) {
      map.set(q.id, QuestionQualityEngine.validateQuestion(q));
    }
    return map;
  }, [allQuestions]);

  // Multi-signal Deduplication Scan
  const duplicateCandidates = useMemo(
    () => QuestionDeduplicationEngine.analyzeBank(activeQuestions),
    [activeQuestions],
  );

  const availableThemes = useMemo(() => {
    const set = new Set<string>();
    activeQuestions.forEach((q) => {
      if (gradeFilter === 'all' || q.grade === gradeFilter) set.add(q.themeTitle);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [activeQuestions, gradeFilter]);

  const filteredQuestions = useMemo(() => {
    const kw = query.trim().toLowerCase();
    return activeQuestions.filter((q) => {
      if (gradeFilter !== 'all' && q.grade !== gradeFilter) return false;
      if (themeFilter !== 'all' && q.themeTitle !== themeFilter) return false;
      if (typeFilter !== 'all' && q.type !== typeFilter) return false;
      if (levelFilter !== 'all' && q.level !== levelFilter) return false;
      if (compFilter !== 'all' && q.competency !== compFilter) return false;
      if (verifyFilter !== 'all' && q.verificationStatus !== verifyFilter) return false;
      const hasStim = Boolean(q.sourcePassage?.trim() || q.stimulusId);
      if (hasStimulusFilter === 'yes' && !hasStim) return false;
      if (hasStimulusFilter === 'no' && hasStim) return false;
      const rep = qualityMap.get(q.id);
      if (qualityFilter === 'eligible' && !rep?.eligibleForAutoExam) return false;
      if (qualityFilter === 'needs_fix' && rep?.eligibleForAutoExam) return false;
      if (kw) {
        const hay = `${q.code} ${q.content} ${q.themeTitle} ${q.knowledgeUnit} ${q.sourcePassage ?? ''}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [
    activeQuestions,
    gradeFilter,
    themeFilter,
    typeFilter,
    levelFilter,
    compFilter,
    verifyFilter,
    hasStimulusFilter,
    qualityFilter,
    query,
    qualityMap,
  ]);

  const eligibleCount = useMemo(
    () => activeQuestions.filter((q) => qualityMap.get(q.id)?.eligibleForAutoExam).length,
    [activeQuestions, qualityMap],
  );

  // ==================== HANDLERS ====================
  const handleSaveQuestion = async (saved: QuestionItem) => {
    const isNew = !allQuestions.some((q) => q.id === saved.id);
    await QuestionStorageManager.saveQuestion(saved, isNew ? 'Tạo mới câu hỏi' : 'Chỉnh sửa bằng trình soạn thảo WYSIWYG');
    await reloadAll();
    showToast(`Đã lưu câu hỏi ${saved.code} (phiên bản mới đã được ghi vào lịch sử).`);
  };

  const handleDuplicate = async (q: QuestionItem) => {
    const copy = await QuestionStorageManager.duplicateQuestion(q);
    await reloadAll();
    showToast(`Đã tạo bản sao ${copy.code}. Bạn có thể chỉnh sửa ngay hoặc so sánh trong mục Xử lý trùng lặp.`);
  };

  const handleAddToExam = async (items: QuestionItem[]) => {
    if (items.length === 0) return;
    const exams = await db.exams.toArray();
    const targetGrade = items[0].grade;
    let targetExam: ExamDocument | undefined = exams.find((e) => e.grade === targetGrade) ?? exams[0];
    const now = new Date().toISOString();

    if (!targetExam) {
      targetExam = {
        id: `exam-${Date.now()}`,
        title: `Đề kiểm tra Lịch sử lớp ${targetGrade} (Chọn từ Ngân hàng)`,
        schoolName: 'TRƯỜNG THPT',
        departmentName: 'SỞ GIÁO DỤC VÀ ĐÀO TẠO',
        schoolYear: '2025 – 2026',
        semester: 'HK2',
        grade: targetGrade,
        policyId: targetGrade === 12 ? 'policy-thpt-2025-2026' : 'policy-cv-7991-dinh-ki',
        durationMinutes: targetGrade === 12 ? 50 : 45,
        totalPoints: 10,
        examCode: '101',
        questions: [],
        createdAt: now,
        updatedAt: now,
      };
    }

    const existingIds = new Set(targetExam.questions.map((x) => x.id));
    const toAdd = items.filter((x) => !existingIds.has(x.id)).map((x) => structuredClone(x));
    targetExam = {
      ...targetExam,
      questions: [...targetExam.questions, ...toAdd],
      updatedAt: now,
    };
    await db.exams.put(targetExam);
    showToast(`Đã thêm ${toAdd.length} câu vào đề "${targetExam.title}". Mở mục Tạo đề để chỉnh sửa & xuất hồ sơ.`);
  };

  const handleBulkArchive = async (status: 'archived' | 'trashed') => {
    const ids = Array.from(selectedIds);
    for (const id of ids) {
      await QuestionStorageManager.setLifecycleStatus(
        id,
        status,
        status === 'archived' ? 'Chuyển hàng loạt vào kho lưu trữ' : 'Chuyển hàng loạt vào thùng rác',
      );
    }
    setSelectedIds(new Set());
    await reloadAll();
    showToast(`Đã chuyển ${ids.length} câu vào ${status === 'archived' ? 'Kho lưu trữ' : 'Thùng rác'} (có thể khôi phục bất kì lúc nào).`);
  };

  const handleBulkLevelChange = async () => {
    const ids = Array.from(selectedIds);
    for (const id of ids) {
      const q = allQuestions.find((item) => item.id === id);
      if (q) {
        await QuestionStorageManager.saveQuestion({ ...q, level: bulkLevel }, `Đổi mức độ hàng loạt sang ${LEVEL_LABELS[bulkLevel]}`);
      }
    }
    setSelectedIds(new Set());
    await reloadAll();
    showToast(`Đã cập nhật mức độ "${LEVEL_LABELS[bulkLevel]}" cho ${ids.length} câu hỏi.`);
  };

  const handleBulkAutoFormat = async () => {
    const targets = selectedIds.size > 0
      ? activeQuestions.filter((q) => selectedIds.has(q.id))
      : activeQuestions;
    for (const q of targets) {
      await QuestionStorageManager.saveQuestion(q, 'Chuẩn hóa định dạng & Unicode tiếng Việt tự động');
    }
    setSelectedIds(new Set());
    await reloadAll();
    showToast(`Đã chuẩn hóa định dạng tiếng Việt, dấu câu và mã phương án cho ${targets.length} câu hỏi.`);
  };

  const handleResolveDuplicate = async (cand: DuplicateCandidate) => {
    const rec = await QuestionStorageManager.applyDuplicateResolution(cand);
    await reloadAll();
    showToast(`Đã xử lý cặp ${rec.primaryCode} & ${rec.relatedCode}: ${rec.resolutionAction}`);
  };

  const handleResolveAllDuplicates = async () => {
    let count = 0;
    for (const cand of duplicateCandidates) {
      await QuestionStorageManager.applyDuplicateResolution(cand);
      count++;
    }
    await reloadAll();
    showToast(`Đã tự động xử lý an toàn ${count} cặp trùng lặp và ghi đầy đủ vào Nhật kí kiểm định.`);
  };

  const handleRestoreAudit = async (rec: DeduplicationAuditRecord) => {
    await QuestionStorageManager.restoreFromAuditRecord(rec);
    await reloadAll();
    showToast(`Đã khôi phục cặp ${rec.primaryCode} & ${rec.relatedCode} về trạng thái trước xử lý.`);
  };

  // Multi-format Import Handlers
  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>, format: 'docx' | 'pdf' | 'xlsx') => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportBusy(true);
    try {
      const res =
        format === 'docx'
          ? await QuestionImportEngine.importFromDocx(file, importGrade)
          : format === 'pdf'
            ? await QuestionImportEngine.importFromPdf(file, importGrade)
            : await QuestionImportEngine.importFromExcel(file, importGrade);
      setImportDrafts(res.drafts);
      setImportSelected(new Set(res.drafts.map((d) => d.question.id)));
      setImportWarnings(res.warnings);
      showToast(
        `Đã đọc ${res.drafts.length} câu từ ${res.sourceFileName}${res.extractedImagesCount > 0 ? ` (giữ nguyên ${res.extractedImagesCount} hình ảnh)` : ''}. Vui lòng rà soát trước khi lưu.`,
      );
    } catch (err) {
      showToast(`Không thể đọc tệp: ${err instanceof Error ? err.message : 'Lỗi định dạng tệp.'}`, 'warn');
    } finally {
      setImportBusy(false);
      e.target.value = '';
    }
  };

  const handlePasteImport = () => {
    if (!importPasteText.trim()) return;
    const res = QuestionImportEngine.importFromPastedText(importPasteText, importGrade);
    setImportDrafts(res.drafts);
    setImportSelected(new Set(res.drafts.map((d) => d.question.id)));
    setImportWarnings(res.warnings);
    showToast(`Đã phân tích ${res.drafts.length} câu hỏi từ văn bản dán trực tiếp.`);
  };

  const handleConfirmDraftMcqAnswer = (draftId: string, ans: 'A' | 'B' | 'C' | 'D') => {
    setImportDrafts((prev) =>
      prev.map((d) => {
        if (d.question.id !== draftId) return d;
        const optId = d.question.options?.find((o) => o.key === ans)?.id;
        const updated: QuestionItem = {
          ...d.question,
          correctOption: ans,
          correctOptionId: optId,
          answerUnverified: false,
          lifecycleStatus: 'active',
          verificationStatus: 'verified',
        };
        return {
          ...d,
          question: updated,
          quality: QuestionQualityEngine.validateQuestion(updated),
          importWarnings: d.importWarnings.filter((w) => !w.includes('đáp án')),
        };
      }),
    );
  };

  const handleCommitImportedDrafts = async () => {
    const chosen = importDrafts.filter((d) => importSelected.has(d.question.id)).map((d) => d.question);
    if (chosen.length === 0) return;
    await QuestionStorageManager.saveMany(chosen, 'Nhập từ học liệu đa định dạng');
    setImportDrafts([]);
    setImportSelected(new Set());
    setImportPasteText('');
    await reloadAll();
    const quarantinedCount = chosen.filter((q) => q.lifecycleStatus === 'quarantined').length;
    showToast(
      `Đã lưu ${chosen.length} câu vào Ngân hàng${quarantinedCount > 0 ? ` (${quarantinedCount} câu thiếu đáp án được cách ly an toàn để giáo viên duyệt sau)` : ''}.`,
    );
    setActiveTab('bank');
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
      verificationStatus: 'verified',
      createdAt: now,
      updatedAt: now,
    });
    setShowNewStimulus(false);
    setStimForm({ title: '', kind: 'tu_lieu', grade: 12, themeTitle: stimForm.themeTitle, contentText: '', sourceAuthor: '', sourceTime: '', sourcePublication: '' });
    await reloadAll();
    showToast('Đã lưu tư liệu mới vào Kho tư liệu dùng chung.');
  };

  const handleExportJsonBackup = async () => {
    const json = await QuestionStorageManager.exportQuestionBankJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SaoLuu_NganHangCauHoi_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Đã xuất tệp sao lưu toàn bộ Ngân hàng câu hỏi (.json).');
  };

  const handleImportJsonBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const { importedCount } = await QuestionStorageManager.importQuestionBankJson(text);
      await reloadAll();
      showToast(`Đã phục hồi thành công ${importedCount} câu hỏi từ tệp sao lưu JSON.`);
    } catch (err) {
      showToast(`Lỗi phục hồi JSON: ${err instanceof Error ? err.message : 'Định dạng không hợp lệ.'}`, 'warn');
    }
    e.target.value = '';
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allFilteredSelected =
    filteredQuestions.length > 0 && filteredQuestions.every((q) => selectedIds.has(q.id));

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-[#B28A43]">
            Smart Question Bank Pro · Chương trình GDPT 2018 (Lớp 10 – 11 – 12)
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#142644]">
            Ngân hàng câu hỏi & Kiểm định chất lượng Lịch sử
          </h1>
          <p className="text-[15px] text-slate-600">
            Soạn thảo trực quan như Word, quản lí kho tư liệu dùng chung, kiểm định chất lượng và xử lý trùng lặp theo 5 nhóm A–E.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setEditorTarget({ open: true, question: null })}
            className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#142644] text-white text-base font-semibold hover:bg-[#1e3761] cursor-pointer"
          >
            <Plus className="w-5 h-5 text-[#E8CB91]" /> Soạn câu hỏi mới
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('import')}
            className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border border-slate-300 bg-white text-[#142644] text-base font-semibold hover:bg-slate-50 cursor-pointer"
          >
            <FileUp className="w-5 h-5 text-[#B28A43]" /> Nhập Word / PDF / Excel
          </button>
          <button
            type="button"
            onClick={() => ExportEngine.exportQuestionBankExcel(filteredQuestions)}
            className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border border-slate-300 bg-white text-[#142644] text-base font-semibold hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-4 h-4 text-emerald-700" /> Xuất Excel
          </button>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500">Đang hoạt động</div>
          <div className="text-2xl font-extrabold text-[#142644] tabular-nums mt-1">{activeQuestions.length} câu</div>
          <div className="text-xs text-slate-500 mt-0.5">
            L10: {activeQuestions.filter((q) => q.grade === 10).length} • L11: {activeQuestions.filter((q) => q.grade === 11).length} • L12: {activeQuestions.filter((q) => q.grade === 12).length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500">Đạt chuẩn sinh đề tự động</div>
          <div className="text-2xl font-extrabold text-emerald-700 tabular-nums mt-1">{eligibleCount} câu</div>
          <div className="text-xs text-slate-500 mt-0.5">Đủ 4 phương án/ý, có đáp án xác thực</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500">Trùng lặp cần xử lý</div>
          <div className={`text-2xl font-extrabold tabular-nums mt-1 ${duplicateCandidates.length === 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
            {duplicateCandidates.length} cặp
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Đã kiểm định & lưu nhật kí {auditLog.length} cặp</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500">Kho tư liệu dùng chung</div>
          <div className="text-2xl font-extrabold text-[#142644] tabular-nums mt-1">{stimuli.length} mục</div>
          <div className="text-xs text-slate-500 mt-0.5">Văn kiện, bản đồ, lược đồ, hiện vật</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500">Cách ly / Lưu trữ / Thùng rác</div>
          <div className="text-2xl font-extrabold text-slate-700 tabular-nums mt-1">{inactiveQuestions.length} câu</div>
          <div className="text-xs text-slate-500 mt-0.5">Không xóa vĩnh viễn – khôi phục 1 chạm</div>
        </div>
      </div>

      {/* Status Toast */}
      {notice && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
            notice.tone === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.tone === 'ok' ? <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" /> : <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />}
            <span>{notice.text}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)} className="p-1 hover:bg-black/5 rounded cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 5-Tab Workspace Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            { id: 'bank', label: `Ngân hàng câu hỏi (${activeQuestions.length})`, icon: Database },
            { id: 'dedup', label: `Trùng lặp & Chất lượng (${duplicateCandidates.length + quarantinedQuestions.length})`, icon: ShieldCheck },
            { id: 'stimuli', label: `Kho tư liệu dùng chung (${stimuli.length})`, icon: BookOpen },
            { id: 'import', label: 'Nhập Word / PDF / Excel', icon: Upload },
            { id: 'archive', label: `Lưu trữ, Thùng rác & Sao lưu (${inactiveQuestions.length})`, icon: Archive },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 h-11 px-4 rounded-xl text-sm sm:text-base font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#142644] text-white border-[#142644]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-[#142644]'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: ACTIVE QUESTION BANK ==================== */}
      {activeTab === 'bank' && (
        <div className="space-y-4">
          {/* 9-Filter Panel */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[240px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm theo mã câu, từ khóa nội dung, đoạn tư liệu, đơn vị kiến thức..."
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 text-sm focus:border-[#142644] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1 border border-slate-200 rounded-xl p-1 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setViewMode('card')}
                  className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm font-semibold cursor-pointer ${
                    viewMode === 'card' ? 'bg-[#142644] text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" /> Thẻ
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm font-semibold cursor-pointer ${
                    viewMode === 'table' ? 'bg-[#142644] text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <List className="w-4 h-4" /> Bảng
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
              <select
                value={gradeFilter}
                onChange={(e) => {
                  setGradeFilter(e.target.value === 'all' ? 'all' : (Number(e.target.value) as GradeLevel));
                  setThemeFilter('all');
                }}
                className="h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
              >
                <option value="all">Tất cả khối lớp</option>
                <option value={10}>Lớp 10</option>
                <option value={11}>Lớp 11</option>
                <option value={12}>Lớp 12</option>
              </select>

              <select
                value={themeFilter}
                onChange={(e) => setThemeFilter(e.target.value)}
                className="h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
              >
                <option value="all">Tất cả chủ đề</option>
                {availableThemes.map((th) => (
                  <option key={th} value={th}>
                    {th}
                  </option>
                ))}
              </select>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
              >
                <option value="all">Tất cả dạng câu</option>
                <option value="mcq">Trắc nghiệm MCQ</option>
                <option value="true_false_4">Đúng/Sai 4 ý</option>
                <option value="essay">Tự luận</option>
                <option value="source_analysis">Khai thác tư liệu</option>
                <option value="map_reading">Đọc lược đồ</option>
                <option value="data_analysis">Bảng số liệu</option>
              </select>

              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value)}
                className="h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
              >
                <option value="all">Tất cả mức độ</option>
                <option value="nhan_biet">Nhận biết</option>
                <option value="thong_hieu">Thông hiểu</option>
                <option value="van_dung">Vận dụng</option>
              </select>

              <select
                value={compFilter}
                onChange={(e) => setCompFilter(e.target.value)}
                className="h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
              >
                <option value="all">Tất cả năng lực</option>
                <option value="tim_hieu_lich_su">Tìm hiểu LS</option>
                <option value="nhan_thuc_tu_duy_lich_su">Nhận thức & Tư duy</option>
                <option value="van_dung_kien_thuc_ki_nang">Vận dụng KT-KN</option>
              </select>

              <select
                value={verifyFilter}
                onChange={(e) => setVerifyFilter(e.target.value)}
                className="h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
              >
                <option value="all">Trạng thái kiểm định</option>
                <option value="verified">Đã kiểm định</option>
                <option value="pending_review">Chờ rà soát</option>
                <option value="illustrative_reconstruction">Minh họa</option>
              </select>

              <select
                value={hasStimulusFilter}
                onChange={(e) => setHasStimulusFilter(e.target.value as 'all' | 'yes' | 'no')}
                className="h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
              >
                <option value="all">Tư liệu dẫn</option>
                <option value="yes">Có tư liệu dẫn</option>
                <option value="no">Không tư liệu dẫn</option>
              </select>

              <select
                value={qualityFilter}
                onChange={(e) => setQualityFilter(e.target.value as 'all' | 'eligible' | 'needs_fix')}
                className="h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
              >
                <option value="all">Chất lượng</option>
                <option value="eligible">Đạt chuẩn sinh đề</option>
                <option value="needs_fix">Cần bổ sung/sửa</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600 pt-1">
              <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={allFilteredSelected}
                  onChange={(e) => {
                    if (e.target.checked) setSelectedIds(new Set(filteredQuestions.map((q) => q.id)));
                    else setSelectedIds(new Set());
                  }}
                  className="w-4 h-4 accent-[#142644]"
                />
                Chọn tất cả ({filteredQuestions.length} câu phù hợp bộ lọc)
              </label>
              <button
                type="button"
                onClick={() => {
                  setGradeFilter('all');
                  setThemeFilter('all');
                  setTypeFilter('all');
                  setLevelFilter('all');
                  setCompFilter('all');
                  setVerifyFilter('all');
                  setHasStimulusFilter('all');
                  setQualityFilter('all');
                  setQuery('');
                }}
                className="text-xs font-semibold text-[#142644] hover:underline cursor-pointer"
              >
                Đặt lại 9 bộ lọc
              </button>
            </div>
          </div>

          {/* Multi-select Bulk Actions Bar */}
          {selectedIds.size > 0 && (
            <div className="rounded-2xl bg-[#142644] text-white p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="font-semibold text-base">Đã chọn {selectedIds.size} câu hỏi</div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={bulkLevel}
                  onChange={(e) => setBulkLevel(e.target.value as CognitiveLevel)}
                  className="h-10 rounded-lg bg-white text-slate-900 px-2.5 text-sm font-medium"
                >
                  <option value="nhan_biet">Nhận biết</option>
                  <option value="thong_hieu">Thông hiểu</option>
                  <option value="van_dung">Vận dụng</option>
                </select>
                <button
                  type="button"
                  onClick={handleBulkLevelChange}
                  className="h-10 px-3.5 rounded-lg bg-white/15 hover:bg-white/25 text-sm font-semibold cursor-pointer"
                >
                  Đổi mức độ
                </button>
                <button
                  type="button"
                  onClick={handleBulkAutoFormat}
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg bg-white/15 hover:bg-white/25 text-sm font-semibold cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#E8CB91]" /> Chuẩn hóa định dạng
                </button>
                <button
                  type="button"
                  onClick={() => handleAddToExam(activeQuestions.filter((q) => selectedIds.has(q.id)))}
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg bg-[#B28A43] hover:bg-[#9c7737] text-sm font-semibold cursor-pointer"
                >
                  <FilePlus2 className="w-4 h-4" /> Thêm vào đề
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkArchive('archived')}
                  className="h-10 px-3.5 rounded-lg bg-white/15 hover:bg-white/25 text-sm font-semibold cursor-pointer"
                >
                  Lưu trữ
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkArchive('trashed')}
                  className="h-10 px-3.5 rounded-lg bg-red-600 hover:bg-red-700 text-sm font-semibold cursor-pointer"
                >
                  Chuyển thùng rác
                </button>
              </div>
            </div>
          )}

          {/* Question List: Card View OR Table View */}
          {viewMode === 'card' ? (
            <div className="space-y-4">
              {filteredQuestions.map((q) => {
                const rep = qualityMap.get(q.id);
                const checked = selectedIds.has(q.id);
                return (
                  <div
                    key={q.id}
                    className={`bg-white rounded-2xl border p-5 sm:p-6 space-y-4 transition-colors ${
                      checked ? 'border-[#142644] ring-2 ring-[#142644]/10' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {/* Header Metadata Row (Clean typographic separators — no pill spam) */}
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelect(q.id)}
                          className="w-5 h-5 mt-0.5 accent-[#142644] cursor-pointer"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                            <span className="font-mono font-bold text-[#142644]">{q.code}</span>
                            <span className="text-slate-300">•</span>
                            <span className="font-semibold text-slate-800">Lớp {q.grade}</span>
                            <span className="text-slate-300">•</span>
                            <span className="text-slate-700">{TYPE_LABELS[q.type]}</span>
                            <span className="text-slate-300">•</span>
                            <span className="font-semibold text-[#B28A43]">{LEVEL_LABELS[q.level]}</span>
                            <span className="text-slate-300">•</span>
                            <span className="text-slate-600">{q.points} điểm</span>
                            <span className="text-slate-300">•</span>
                            <span className={rep?.eligibleForAutoExam ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                              {rep?.eligibleForAutoExam ? `Đạt chuẩn (${rep.score}đ)` : `Cần rà soát (${rep?.score ?? 0}đ)`}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 mt-1">
                            {q.themeTitle} — {q.knowledgeUnit} ({COMP_LABELS[q.competency]})
                          </div>
                        </div>
                      </div>

                      {/* Per-question Action Toolbar */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditorTarget({ open: true, question: q })}
                          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#142644] text-white text-xs font-semibold hover:bg-[#1e3761] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Chỉnh sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewQuestion(q)}
                          className="inline-flex items-center gap-1 h-9 px-2.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> Xem trước
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(q)}
                          className="inline-flex items-center gap-1 h-9 px-2.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" /> Sao chép
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddToExam([q])}
                          className="inline-flex items-center gap-1 h-9 px-2.5 rounded-lg border border-slate-200 text-[#142644] text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                        >
                          <FilePlus2 className="w-3.5 h-3.5 text-[#B28A43]" /> Thêm vào đề
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await QuestionStorageManager.setLifecycleStatus(q.id, 'archived', 'Lưu trữ câu hỏi');
                            await reloadAll();
                            showToast(`Đã chuyển câu ${q.code} vào Kho lưu trữ.`);
                          }}
                          title="Chuyển vào Kho lưu trữ"
                          className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          <Archive className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await QuestionStorageManager.setLifecycleStatus(q.id, 'trashed', 'Chuyển vào thùng rác');
                            await reloadAll();
                            showToast(`Đã chuyển câu ${q.code} vào Thùng rác (có thể khôi phục).`);
                          }}
                          title="Chuyển vào Thùng rác"
                          className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Stimulus Passage */}
                    {(q.sourcePassage || q.sourcePassageHtml) && (
                      <div className="rounded-xl bg-amber-50/50 border border-amber-200/80 px-4 py-3 text-[16px] leading-relaxed text-slate-800">
                        <SafeRichHtml html={q.sourcePassageHtml} fallbackText={q.sourcePassage} className="italic" />
                        {q.sourceCitation && <div className="text-right text-xs text-slate-500 mt-1">({q.sourceCitation})</div>}
                      </div>
                    )}

                    {/* Question Stem (17-18px readable typography) */}
                    <div className="text-[17px] sm:text-[18px] leading-relaxed font-semibold text-slate-900">
                      <SafeRichHtml html={q.contentHtml} fallbackText={q.content} />
                    </div>

                    {/* MCQ Options (16-17px) */}
                    {q.options && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {q.options.map((o) => {
                          const isAns = o.key === q.correctOption;
                          return (
                            <div
                              key={o.id || o.key}
                              className={`rounded-xl border px-4 py-2.5 text-[16px] leading-relaxed flex items-start gap-2 ${
                                isAns
                                  ? 'bg-emerald-50/70 border-emerald-400 text-emerald-950 font-semibold'
                                  : 'bg-slate-50/60 border-slate-200 text-slate-800'
                              }`}
                            >
                              <span className="font-bold shrink-0">{o.key}.</span>
                              <SafeRichHtml html={o.html} fallbackText={o.text} className="flex-1" />
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* True/False 4 Statements */}
                    {q.statements && (
                      <div className="space-y-2">
                        {q.statements.map((st) => (
                          <div
                            key={st.id || st.key}
                            className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-[16px]"
                          >
                            <div>
                              <strong className="mr-1.5 text-[#142644]">{st.key})</strong>
                              {st.text}
                            </div>
                            <span
                              className={`text-xs font-bold shrink-0 mt-0.5 ${
                                st.isTrue ? 'text-emerald-700' : 'text-red-700'
                              }`}
                            >
                              {st.isTrue ? 'ĐÚNG' : 'SAI'} • {LEVEL_LABELS[st.level]}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Essay Sub-items / Rubric */}
                    {q.type === 'essay' && (q.essayItems?.length || q.essayRubric) && (
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-sm text-slate-700 space-y-1">
                        <div className="font-bold text-[#142644]">Hướng dẫn chấm / Biểu điểm ({q.points} điểm):</div>
                        {q.essayItems && q.essayItems.length > 0 ? (
                          q.essayItems.map((it) => (
                            <div key={it.id}>
                              <strong>{it.label} ({it.points}đ):</strong> {it.prompt}
                            </div>
                          ))
                        ) : (
                          <p className="whitespace-pre-line">{q.essayRubric}</p>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1">
                      <span>Nguồn: {q.source}</span>
                      <span>
                        {VERIFY_LABELS[q.verificationStatus]} • Phiên bản v{q.version ?? 1}
                      </span>
                    </div>
                  </div>
                );
              })}

              {filteredQuestions.length === 0 && (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500">
                  Không có câu hỏi nào khớp với bộ lọc hiện tại. Hãy điều chỉnh bộ lọc hoặc nhấn "Soạn câu hỏi mới".
                </div>
              )}
            </div>
          ) : (
            /* Management Table View */
            <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-[#142644] text-white text-left">
                    <th className="p-3 w-10">
                      <input
                        type="checkbox"
                        checked={allFilteredSelected}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedIds(new Set(filteredQuestions.map((q) => q.id)));
                          else setSelectedIds(new Set());
                        }}
                      />
                    </th>
                    <th className="p-3">Mã câu</th>
                    <th className="p-3">Khối / Dạng</th>
                    <th className="p-3">Nội dung câu hỏi</th>
                    <th className="p-3">Mức độ</th>
                    <th className="p-3">Chất lượng</th>
                    <th className="p-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredQuestions.map((q) => {
                    const rep = qualityMap.get(q.id);
                    return (
                      <tr key={q.id} className="hover:bg-slate-50">
                        <td className="p-3">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(q.id)}
                            onChange={() => toggleSelect(q.id)}
                            className="w-4 h-4 accent-[#142644]"
                          />
                        </td>
                        <td className="p-3 font-mono font-bold text-[#142644] whitespace-nowrap">{q.code}</td>
                        <td className="p-3 whitespace-nowrap">
                          <div className="font-semibold">Lớp {q.grade}</div>
                          <div className="text-xs text-slate-500">{TYPE_LABELS[q.type]}</div>
                        </td>
                        <td className="p-3 max-w-md">
                          <div className="font-medium text-slate-900 line-clamp-2">{q.content}</div>
                          <div className="text-xs text-slate-500 mt-0.5 line-clamp-1">{q.themeTitle}</div>
                        </td>
                        <td className="p-3 whitespace-nowrap font-semibold text-[#B28A43]">{LEVEL_LABELS[q.level]}</td>
                        <td className="p-3 whitespace-nowrap">
                          <span className={rep?.eligibleForAutoExam ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>
                            {rep?.score ?? 0}/100
                          </span>
                        </td>
                        <td className="p-3 whitespace-nowrap text-right space-x-1">
                          <button
                            type="button"
                            onClick={() => setEditorTarget({ open: true, question: q })}
                            className="px-2.5 py-1.5 rounded-lg bg-[#142644] text-white text-xs font-semibold cursor-pointer"
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => setPreviewQuestion(q)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer"
                          >
                            Xem
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAddToExam([q])}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#142644] cursor-pointer"
                          >
                            +Đề
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: DEDUPLICATION & QUALITY ENGINE ==================== */}
      {activeTab === 'dedup' && (
        <div className="space-y-6">
          {/* Active Duplicate Scan Results */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[#142644]">
                  Bộ máy phân tích trùng lặp đa tín hiệu (QuestionDeduplicationEngine)
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  Chuẩn hóa Unicode tiếng Việt, băm nội dung, đo Jaccard + n-gram + Levenshtein trên câu dẫn, đoạn tư liệu, tập phương án (độc lập thứ tự) và 4 mệnh đề Đúng/Sai.
                </p>
              </div>
              {duplicateCandidates.length > 0 && (
                <button
                  type="button"
                  onClick={handleResolveAllDuplicates}
                  className="inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-[#142644] text-white text-sm font-semibold hover:bg-[#1e3761] cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#E8CB91]" /> Xử lý an toàn tất cả ({duplicateCandidates.length} cặp)
                </button>
              )}
            </div>

            {duplicateCandidates.length === 0 ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3 text-emerald-950">
                <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-base">
                    Ngân hàng câu hỏi sạch trùng lặp (0 cặp trùng lặp chưa xử lý trên {activeQuestions.length} câu hoạt động)
                  </div>
                  <p className="text-sm text-emerald-900 mt-1">
                    Toàn bộ 11 cặp từng bị bộ quét cũ cảnh báo nhầm (LS10-TF-001 & LS11-TF-001 cùng 10 cặp Đúng/Sai lớp 12) đã được kiểm định trực tiếp, chuẩn hóa câu dẫn đặc thù theo chủ đề và ghi nhận đầy đủ trong Nhật kí bên dưới.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {duplicateCandidates.map((cand) => {
                  const meta = DUPLICATE_GROUP_META[cand.groupClass];
                  return (
                    <div key={cand.id} className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/70">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span
                            className={`text-sm font-bold ${
                              meta.tone === 'danger'
                                ? 'text-red-700'
                                : meta.tone === 'warning'
                                  ? 'text-amber-700'
                                  : 'text-blue-800'
                            }`}
                          >
                            {meta.label}
                          </span>
                          <span className="text-xs text-slate-500 ml-2">
                            Tương đồng tổng hợp: {Math.round(cand.overallSimilarity * 100)}% (Câu dẫn {Math.round(cand.stemSimilarity * 100)}% • Tư liệu {Math.round(cand.passageSimilarity * 100)}%)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleResolveDuplicate(cand)}
                          className="h-9 px-3.5 rounded-lg bg-[#142644] text-white text-xs font-semibold hover:bg-[#1e3761] cursor-pointer"
                        >
                          Áp dụng xử lý chuẩn nhóm
                        </button>
                      </div>
                      <p className="text-sm text-slate-700">{cand.reason}</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        <div className="rounded-lg bg-white border border-slate-200 p-3">
                          <div className="font-mono font-bold text-xs text-[#142644] mb-1">
                            Bản giữ chính: {cand.primary.code} (Lớp {cand.primary.grade})
                          </div>
                          <div className="text-slate-800">{cand.primary.content}</div>
                        </div>
                        <div className="rounded-lg bg-white border border-slate-200 p-3">
                          <div className="font-mono font-bold text-xs text-slate-600 mb-1">
                            Bản đối chiếu: {cand.related.code} (Lớp {cand.related.grade})
                          </div>
                          <div className="text-slate-800">{cand.related.content}</div>
                        </div>
                      </div>
                      <div className="text-xs text-slate-600">
                        <strong>Phương án xử lý:</strong> {cand.recommendedAction}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quarantined / Unverified Quality Queue */}
          {quarantinedQuestions.length > 0 && (
            <div className="bg-white border border-amber-200 rounded-2xl p-6 space-y-3">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-lg">
                <ShieldAlert className="w-5 h-5 text-amber-700" />
                Hàng đợi câu hỏi đang cách ly / chờ xác nhận đáp án ({quarantinedQuestions.length})
              </div>
              <p className="text-sm text-slate-600">
                Các câu hỏi này được loại khỏi tập sinh đề tự động cho tới khi giáo viên mở chỉnh sửa và xác nhận đáp án chuẩn.
              </p>
              <div className="space-y-2.5">
                {quarantinedQuestions.map((q) => (
                  <div key={q.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-xs font-bold text-amber-950">{q.code} • Lớp {q.grade}</div>
                      <div className="text-sm font-medium text-slate-900 truncate">{q.content}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditorTarget({ open: true, question: q })}
                      className="h-9 px-3.5 rounded-lg bg-[#142644] text-white text-xs font-semibold cursor-pointer"
                    >
                      Mở soạn thảo & Xác nhận
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Full 11-Pair & Ongoing Deduplication Audit Log */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="text-xl font-bold text-[#142644]">
                Nhật kí xử lý & Kiểm định trùng lặp ({auditLog.length} bản ghi)
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Ghi nhận đầy đủ trạng thái trước – sau của từng cặp đã kiểm định (gồm trọn bộ 11 cặp cũ) với tùy chọn khôi phục an toàn.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 text-left">
                    <th className="p-3">Cặp câu hỏi</th>
                    <th className="p-3">Phân nhóm</th>
                    <th className="p-3">Lý do & Kết quả xử lý</th>
                    <th className="p-3 text-right">Khôi phục</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {auditLog.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50">
                      <td className="p-3 font-mono font-bold text-[#142644] whitespace-nowrap">
                        {rec.primaryCode} ↔ {rec.relatedCode}
                      </td>
                      <td className="p-3 whitespace-nowrap text-xs font-semibold text-slate-700">
                        {DUPLICATE_GROUP_META[rec.groupClass]?.shortLabel}
                      </td>
                      <td className="p-3">
                        <div className="text-slate-800">{rec.reason}</div>
                        <div className="text-xs text-emerald-800 font-medium mt-0.5">{rec.resolutionAction}</div>
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        {rec.restorable && !rec.restored ? (
                          <button
                            type="button"
                            onClick={() => handleRestoreAudit(rec)}
                            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Khôi phục
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">Đã khôi phục</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: SHARED HISTORICAL STIMULUS LIBRARY ==================== */}
      {activeTab === 'stimuli' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-5">
            <div>
              <h2 className="text-xl font-bold text-[#142644]">Kho tư liệu lịch sử dùng chung</h2>
              <p className="text-sm text-slate-600">
                Gắn một đoạn tư liệu, bản đồ, lược đồ hoặc hiện vật cho nhiều câu hỏi; khi trộn đề hệ thống tự động giữ liền mạch không tách rời.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewStimulus((v) => !v)}
              className="inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-[#142644] text-white text-sm font-semibold hover:bg-[#1e3761] cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#E8CB91]" /> Thêm tư liệu mới
            </button>
          </div>

          {showNewStimulus && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <h3 className="text-base font-bold text-[#142644]">Biên soạn tư liệu dùng chung mới</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Tiêu đề tư liệu..."
                  value={stimForm.title ?? ''}
                  onChange={(e) => setStimForm({ ...stimForm, title: e.target.value })}
                  className="h-11 rounded-lg border border-slate-300 px-3 text-sm sm:col-span-2"
                />
                <div className="flex gap-2">
                  <select
                    value={stimForm.grade ?? 12}
                    onChange={(e) => setStimForm({ ...stimForm, grade: Number(e.target.value) as GradeLevel })}
                    className="h-11 rounded-lg border border-slate-300 px-2.5 text-sm flex-1"
                  >
                    <option value={10}>Lớp 10</option>
                    <option value={11}>Lớp 11</option>
                    <option value={12}>Lớp 12</option>
                  </select>
                  <select
                    value={stimForm.kind ?? 'tu_lieu'}
                    onChange={(e) => setStimForm({ ...stimForm, kind: e.target.value as HistoricalStimulus['kind'] })}
                    className="h-11 rounded-lg border border-slate-300 px-2.5 text-sm flex-1"
                  >
                    {Object.entries(STIMULUS_KIND_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <textarea
                rows={4}
                placeholder="Nhập nội dung tóm lược tư liệu, số liệu hoặc chú giải lược đồ..."
                value={stimForm.contentText ?? ''}
                onChange={(e) => setStimForm({ ...stimForm, contentText: e.target.value })}
                className="w-full rounded-lg border border-slate-300 p-3 text-[16px]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Tác giả / Cơ quan ban hành"
                  value={stimForm.sourceAuthor ?? ''}
                  onChange={(e) => setStimForm({ ...stimForm, sourceAuthor: e.target.value })}
                  className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
                />
                <input
                  type="text"
                  placeholder="Thời điểm lịch sử"
                  value={stimForm.sourceTime ?? ''}
                  onChange={(e) => setStimForm({ ...stimForm, sourceTime: e.target.value })}
                  className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
                />
                <input
                  type="text"
                  placeholder="Nguồn xuất bản / SGK"
                  value={stimForm.sourcePublication ?? ''}
                  onChange={(e) => setStimForm({ ...stimForm, sourcePublication: e.target.value })}
                  className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewStimulus(false)}
                  className="h-10 px-4 rounded-lg border border-slate-300 text-sm font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleSaveStimulus}
                  className="h-10 px-5 rounded-lg bg-[#142644] text-white text-sm font-semibold cursor-pointer"
                >
                  Lưu vào Kho tư liệu
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {stimuli.map((st) => {
              const linkedCount = activeQuestions.filter((q) => q.stimulusId === st.id).length;
              return (
                <div key={st.id} className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-3">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-[#B28A43]">
                          Lớp {st.grade} • {STIMULUS_KIND_LABELS[st.kind]} • Đang liên kết {linkedCount} câu hỏi
                        </div>
                        <h3 className="text-base font-bold text-[#142644] mt-0.5">{st.title}</h3>
                      </div>
                    </div>
                    {st.imageUrl && (
                      <img src={st.imageUrl} alt={st.title} className="w-full h-36 object-cover rounded-xl border border-slate-200" />
                    )}
                    <p className="text-[15px] leading-relaxed text-slate-700">{st.contentText}</p>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {st.sourceAuthor} ({st.sourceTime})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const blank: QuestionItem = {
                          id: `q-stim-${Date.now()}`,
                          code: `LS${st.grade}-TL-${String(Math.floor(Math.random() * 900) + 100)}`,
                          grade: st.grade,
                          themeTitle: st.themeTitle,
                          lessonId: st.lessonId ?? `ls${st.grade}-b1`,
                          knowledgeUnit: st.title,
                          learningOutcome: 'Khai thác và phân tích tư liệu lịch sử.',
                          competency: 'nhan_thuc_tu_duy_lich_su',
                          level: 'thong_hieu',
                          type: 'true_false_4',
                          stimulusId: st.id,
                          content: `Dựa vào tư liệu "${st.title}", xác định Đúng/Sai cho các nhận định sau:`,
                          sourcePassage: st.contentText,
                          sourceCitation: `${st.sourceAuthor} (${st.sourceTime}) – ${st.sourcePublication}`,
                          statements: (['a', 'b', 'c', 'd'] as const).map((k, idx) => ({
                            id: `st-${Date.now()}-${idx}`,
                            key: k,
                            text: '',
                            isTrue: true,
                            level: 'thong_hieu',
                          })),
                          explanation: '',
                          points: 1.0,
                          source: st.sourcePublication,
                          verificationStatus: 'verified',
                          lifecycleStatus: 'active',
                        };
                        setEditorTarget({ open: true, question: blank });
                      }}
                      className="text-xs font-bold text-[#142644] hover:text-[#B28A43] cursor-pointer"
                    >
                      + Soạn câu hỏi từ tư liệu này
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 4: MULTI-FORMAT IMPORT ==================== */}
      {activeTab === 'import' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[#142644]">Nhập câu hỏi từ Word (.docx), PDF (.pdf), Excel (.xlsx) hoặc Dán văn bản</h2>
                <p className="text-sm text-slate-600">
                  Giữ nguyên chữ đậm, nghiêng, bảng biểu và hình ảnh trong Word. Nếu thiếu đáp án, hệ thống KHÔNG tự đoán mà cách ly để giáo viên xác nhận ngay tại bảng xem trước.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-700">Gắn cho khối:</span>
                <select
                  value={importGrade}
                  onChange={(e) => setImportGrade(Number(e.target.value) as GradeLevel)}
                  className="h-10 rounded-lg border border-slate-300 px-3 text-sm font-semibold"
                >
                  <option value={10}>Lớp 10</option>
                  <option value={11}>Lớp 11</option>
                  <option value={12}>Lớp 12</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:border-[#142644] hover:bg-slate-100/70 p-5 cursor-pointer transition-colors">
                <FileText className="w-8 h-8 text-[#142644]" />
                <span className="font-bold text-sm text-[#142644]">Tải tệp Word (.docx)</span>
                <span className="text-xs text-slate-500 text-center">Giữ định dạng đậm/nghiêng, bảng & ảnh</span>
                <input type="file" accept=".docx" onChange={(e) => handleFileImport(e, 'docx')} className="hidden" disabled={importBusy} />
              </label>

              <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:border-[#142644] hover:bg-slate-100/70 p-5 cursor-pointer transition-colors">
                <FileUp className="w-8 h-8 text-red-700" />
                <span className="font-bold text-sm text-[#142644]">Tải tệp PDF (.pdf)</span>
                <span className="text-xs text-slate-500 text-center">Trích xuất văn bản offline bằng PDF.js</span>
                <input type="file" accept=".pdf" onChange={(e) => handleFileImport(e, 'pdf')} className="hidden" disabled={importBusy} />
              </label>

              <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:border-[#142644] hover:bg-slate-100/70 p-5 cursor-pointer transition-colors">
                <FileSpreadsheet className="w-8 h-8 text-emerald-700" />
                <span className="font-bold text-sm text-[#142644]">Tải bảng tính Excel (.xlsx)</span>
                <span className="text-xs text-slate-500 text-center">Cột: Nội dung | A | B | C | D | Đáp án</span>
                <input type="file" accept=".xlsx" onChange={(e) => handleFileImport(e, 'xlsx')} className="hidden" disabled={importBusy} />
              </label>
            </div>

            <div className="space-y-2 pt-2">
              <label className="block text-sm font-bold text-[#142644]">Hoặc dán trực tiếp văn bản câu hỏi:</label>
              <textarea
                rows={5}
                value={importPasteText}
                onChange={(e) => setImportPasteText(e.target.value)}
                placeholder={'Ví dụ:\nCâu 1: Hội nghị I-an-ta (2/1945) diễn ra tại quốc gia nào?\nA. Liên Xô.\nB. Anh.\nC. Mỹ.\nD. Pháp.\nĐáp án: A'}
                className="w-full rounded-xl border border-slate-300 p-3.5 text-sm font-mono focus:border-[#142644] focus:outline-none"
              />
              <button
                type="button"
                onClick={handlePasteImport}
                disabled={!importPasteText.trim() || importBusy}
                className="h-11 px-5 rounded-xl bg-[#142644] text-white text-sm font-semibold hover:bg-[#1e3761] disabled:opacity-50 cursor-pointer"
              >
                Phân tích & Xem trước câu hỏi
              </button>
            </div>
          </div>

          {importWarnings.length > 0 && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 p-4 space-y-1 text-sm text-amber-950">
              {importWarnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Interactive Import Preview Table */}
          {importDrafts.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-lg font-bold text-[#142644]">
                  Xem trước câu hỏi nhập vào ({importSelected.size}/{importDrafts.length} câu được chọn)
                </h3>
                <button
                  type="button"
                  onClick={handleCommitImportedDrafts}
                  disabled={importSelected.size === 0}
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-emerald-700 text-white text-sm font-bold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" /> Lưu {importSelected.size} câu vào Ngân hàng
                </button>
              </div>

              <div className="space-y-3">
                {importDrafts.map((d, idx) => {
                  const q = d.question;
                  const checked = importSelected.has(q.id);
                  return (
                    <div key={q.id} className="rounded-xl border border-slate-200 p-4 space-y-2.5 bg-slate-50/50">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-2 font-bold text-sm text-[#142644] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setImportSelected((prev) => {
                                const next = new Set(prev);
                                if (e.target.checked) next.add(q.id);
                                else next.delete(q.id);
                                return next;
                              });
                            }}
                            className="w-4 h-4 accent-[#142644]"
                          />
                          Câu {idx + 1} • {q.code} • {TYPE_LABELS[q.type]}
                        </label>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-bold ${q.answerUnverified ? 'text-red-700' : 'text-emerald-700'}`}>
                            {q.answerUnverified ? 'Chưa xác nhận đáp án (sẽ cách ly)' : `Đạt chuẩn (${d.quality.score}/100)`}
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditorTarget({ open: true, question: q })}
                            className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#142644] cursor-pointer"
                          >
                            Sửa chi tiết
                          </button>
                        </div>
                      </div>

                      <div className="text-[16px] font-medium text-slate-900">
                        <SafeRichHtml html={q.contentHtml} fallbackText={q.content} />
                      </div>

                      {q.options && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                          {q.options.map((o) => (
                            <button
                              key={o.id || o.key}
                              type="button"
                              onClick={() => handleConfirmDraftMcqAnswer(q.id, o.key)}
                              className={`text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                                q.correctOption === o.key
                                  ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold'
                                  : 'bg-white border-slate-200 hover:border-[#142644]'
                              }`}
                            >
                              <strong>{o.key}.</strong> {o.text || '(Trống)'}
                            </button>
                          ))}
                        </div>
                      )}

                      {d.importWarnings.length > 0 && (
                        <div className="text-xs text-amber-800 space-y-0.5">
                          {d.importWarnings.map((w, i) => (
                            <div key={i}>• {w}</div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 5: ARCHIVE, TRASH & JSON BACKUP ==================== */}
      {activeTab === 'archive' && (
        <div className="space-y-6">
          {/* Backup & Restore Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#142644]">Sao lưu & Phục hồi Ngân hàng câu hỏi (.json)</h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Xuất toàn bộ câu hỏi, lịch sử phiên bản và nhật kí kiểm định trùng lặp ra tệp JSON để lưu trữ lâu dài hoặc chuyển máy.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleExportJsonBackup}
                className="inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-[#142644] text-white text-sm font-semibold hover:bg-[#1e3761] cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#E8CB91]" /> Sao lưu Ngân hàng (.json)
              </button>
              <label className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border border-slate-300 bg-white text-[#142644] text-sm font-semibold hover:bg-slate-50 cursor-pointer">
                <Upload className="w-4 h-4 text-[#B28A43]" /> Phục hồi từ JSON
                <input type="file" accept=".json" onChange={handleImportJsonBackup} className="hidden" />
              </label>
            </div>
          </div>

          {/* Archived / Quarantined / Trashed Items */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-[#142644]">
              Kho lưu trữ, Cách ly & Thùng rác ({inactiveQuestions.length} câu)
            </h2>
            {inactiveQuestions.length === 0 ? (
              <p className="text-sm text-slate-500">Hiện không có câu hỏi nào trong kho lưu trữ hoặc thùng rác.</p>
            ) : (
              <div className="space-y-3">
                {inactiveQuestions.map((q) => (
                  <div key={q.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 bg-slate-50">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-600">
                        {q.code} • Lớp {q.grade} • Trạng thái:{' '}
                        <span className="text-[#142644] uppercase">{q.lifecycleStatus}</span>
                      </div>
                      <div className="text-sm font-medium text-slate-900 mt-0.5">{q.content}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await QuestionStorageManager.setLifecycleStatus(q.id, 'active', 'Khôi phục về Ngân hàng hoạt động');
                          await reloadAll();
                          showToast(`Đã khôi phục câu ${q.code} về Ngân hàng hoạt động.`);
                        }}
                        className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" /> Khôi phục
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditorTarget({ open: true, question: q })}
                        className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        Mở sửa
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== WYSIWYG QUESTION EDITOR MODAL ==================== */}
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

      {/* ==================== QUICK PREVIEW MODAL ==================== */}
      {previewQuestion && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="font-mono text-sm font-bold text-[#142644]">{previewQuestion.code}</div>
                <div className="text-xs text-slate-500">
                  Lớp {previewQuestion.grade} • {TYPE_LABELS[previewQuestion.type]} • {LEVEL_LABELS[previewQuestion.level]}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewQuestion(null)}
                className="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(previewQuestion.sourcePassage || previewQuestion.sourcePassageHtml) && (
              <div className="rounded-xl bg-amber-50/60 border border-amber-200 p-4 text-[16px] italic">
                <SafeRichHtml html={previewQuestion.sourcePassageHtml} fallbackText={previewQuestion.sourcePassage} />
                {previewQuestion.sourceCitation && (
                  <div className="text-right text-xs text-slate-600 mt-1 not-italic">({previewQuestion.sourceCitation})</div>
                )}
              </div>
            )}

            <div className="text-[18px] font-semibold text-slate-900 leading-relaxed">
              <SafeRichHtml html={previewQuestion.contentHtml} fallbackText={previewQuestion.content} />
            </div>

            {previewQuestion.options && (
              <div className="space-y-2">
                {previewQuestion.options.map((o) => (
                  <div
                    key={o.id || o.key}
                    className={`rounded-xl border px-4 py-2.5 text-[16px] ${
                      o.key === previewQuestion.correctOption
                        ? 'bg-emerald-50 border-emerald-400 font-semibold text-emerald-950'
                        : 'border-slate-200'
                    }`}
                  >
                    <strong>{o.key}.</strong> <SafeRichHtml html={o.html} fallbackText={o.text} className="inline" />
                  </div>
                ))}
              </div>
            )}

            {previewQuestion.statements && (
              <div className="space-y-2">
                {previewQuestion.statements.map((st) => (
                  <div key={st.id || st.key} className="rounded-xl border border-slate-200 p-3 text-[16px]">
                    <div className="flex justify-between gap-2">
                      <span>
                        <strong>{st.key})</strong> {st.text}
                      </span>
                      <span className={`font-bold text-sm ${st.isTrue ? 'text-emerald-700' : 'text-red-700'}`}>
                        [{st.isTrue ? 'ĐÚNG' : 'SAI'}]
                      </span>
                    </div>
                    {st.explanation && <div className="text-sm text-slate-600 mt-1">→ {st.explanation}</div>}
                  </div>
                ))}
              </div>
            )}

            {(previewQuestion.explanation || previewQuestion.explanationHtml) && (
              <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-4 text-sm text-slate-800">
                <strong className="block text-blue-950 mb-1">Giải thích:</strong>
                <SafeRichHtml html={previewQuestion.explanationHtml} fallbackText={previewQuestion.explanation} />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const target = previewQuestion;
                  setPreviewQuestion(null);
                  setEditorTarget({ open: true, question: target });
                }}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#142644] text-white text-sm font-semibold cursor-pointer"
              >
                <Edit3 className="w-4 h-4" /> Mở trình soạn thảo
              </button>
              <button
                type="button"
                onClick={() => setPreviewQuestion(null)}
                className="h-10 px-4 rounded-xl border border-slate-300 text-sm font-semibold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
