import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  History,
  Maximize2,
  Minimize2,
  RotateCcw,
  Save,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  CognitiveLevel,
  GradeLevel,
  HistoricalStimulus,
  HistoryCompetency,
  QuestionItem,
  QuestionType,
  QuestionVersionRecord,
  VerificationStatus,
} from '../../types/history';
import { CurriculumRegistry } from '../../curriculum/CurriculumRegistry';
import { QuestionQualityEngine } from '../../questions/questionQualityEngine';
import { QuestionStorageManager, QuestionVersionManager } from '../../questions/questionStorageManager';
import { SafeRichHtml } from '../../questions/htmlSanitizer';
import { RichTextEditor } from './RichTextEditor';
import { MultipleChoiceEditor } from './MultipleChoiceEditor';
import { TrueFalseEditor } from './TrueFalseEditor';
import { EssayEditor } from './EssayEditor';

interface QuestionEditorModalProps {
  initialQuestion?: QuestionItem | null;
  peerBank: QuestionItem[];
  stimuli: HistoricalStimulus[];
  defaultGrade?: GradeLevel;
  examContextLabel?: string; // Shown when editing inline inside an Exam
  onClose: () => void;
  onSave: (saved: QuestionItem, syncToBank?: boolean) => Promise<void> | void;
}

function createBlankQuestion(grade: GradeLevel): QuestionItem {
  const themes = CurriculumRegistry.getThemesByGrade(grade);
  const firstTheme = themes[0];
  const firstLesson = firstTheme?.lessons[0];
  const id = `q-custom-${Date.now()}`;
  return {
    id,
    code: `LS${grade}-GV-${String(Math.floor(Math.random() * 900) + 100)}`,
    grade,
    themeTitle: firstTheme?.themeTitle ?? `Chủ đề lớp ${grade}`,
    lessonId: firstLesson?.id ?? `ls${grade}-b1`,
    knowledgeUnit: firstLesson?.title ?? 'Đơn vị kiến thức',
    learningOutcome: firstLesson?.learningOutcomes[0] ?? 'Trình bày và phân tích sự kiện lịch sử tiêu biểu.',
    competency: 'nhan_thuc_tu_duy_lich_su',
    level: 'thong_hieu',
    type: 'mcq',
    content: '',
    options: [
      { id: `${id}-opt-0`, key: 'A', text: '' },
      { id: `${id}-opt-1`, key: 'B', text: '' },
      { id: `${id}-opt-2`, key: 'C', text: '' },
      { id: `${id}-opt-3`, key: 'D', text: '' },
    ],
    correctOption: 'A',
    correctOptionId: `${id}-opt-0`,
    explanation: '',
    points: 0.25,
    source: `Giáo viên biên soạn – Chương trình GDPT 2018 lớp ${grade}`,
    verificationStatus: 'verified',
    lifecycleStatus: 'active',
    answerUnverified: false,
    version: 1,
  };
}

export const QuestionEditorModal: React.FC<QuestionEditorModalProps> = ({
  initialQuestion,
  peerBank,
  stimuli,
  defaultGrade = 12,
  examContextLabel,
  onClose,
  onSave,
}) => {
  const draftKey = initialQuestion ? `edit-${initialQuestion.id}` : `new-${defaultGrade}`;
  const [form, setForm] = useState<QuestionItem>(() =>
    initialQuestion ? structuredClone(initialQuestion) : createBlankQuestion(defaultGrade),
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [versions, setVersions] = useState<QuestionVersionRecord[]>([]);
  const [draftNotice, setDraftNotice] = useState<string>('');
  const [recoverableDraft, setRecoverableDraft] = useState<Partial<QuestionItem> | null>(null);
  const [syncToBank, setSyncToBank] = useState(true);
  const [saving, setSaving] = useState(false);

  // Load version history & check existing unsaved draft
  useEffect(() => {
    let active = true;
    (async () => {
      if (initialQuestion?.id) {
        const hist = await QuestionVersionManager.getHistory(initialQuestion.id);
        if (active) setVersions(hist);
      }
      const existingDraft = await QuestionStorageManager.getDraft(draftKey);
      if (active && existingDraft?.data?.content && existingDraft.data.content !== initialQuestion?.content) {
        setRecoverableDraft(existingDraft.data);
      }
    })();
    return () => {
      active = false;
    };
  }, [initialQuestion, draftKey]);

  // Auto-save draft every 1.2s after changes
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (form.content.trim().length > 0) {
        QuestionStorageManager.saveDraft(draftKey, form, initialQuestion?.id)
          .then(() => setDraftNotice(`Đã tự lưu bản nháp lúc ${new Date().toLocaleTimeString('vi-VN')}`))
          .catch(() => {});
      }
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [form, draftKey, initialQuestion?.id]);

  const themes = useMemo(() => CurriculumRegistry.getThemesByGrade(form.grade), [form.grade]);
  const lessons = useMemo(() => CurriculumRegistry.getLessonsByGrade(form.grade), [form.grade]);

  const qualityReport = useMemo(
    () => QuestionQualityEngine.validateQuestion(form, peerBank),
    [form, peerBank],
  );

  const errorCount = qualityReport.issues.filter((i) => i.severity === 'error').length;

  const handleChangeType = (nextType: QuestionType) => {
    setForm((prev) => {
      const next: QuestionItem = { ...prev, type: nextType };
      if (nextType === 'true_false_4') {
        next.points = 1.0;
        if (!next.statements || next.statements.length !== 4) {
          next.statements = (['a', 'b', 'c', 'd'] as const).map((k, idx) => ({
            id: `${prev.id}-tf-${idx}`,
            key: k,
            text: prev.statements?.[idx]?.text ?? '',
            isTrue: prev.statements?.[idx]?.isTrue ?? true,
            level: prev.statements?.[idx]?.level ?? 'thong_hieu',
            explanation: prev.statements?.[idx]?.explanation ?? '',
          }));
        }
      } else if (nextType === 'essay') {
        next.points = prev.points >= 1 ? prev.points : 3.0;
      } else {
        next.points = 0.25;
        if (!next.options || next.options.length < 4) {
          next.options = (['A', 'B', 'C', 'D'] as const).map((k, idx) => ({
            id: `${prev.id}-opt-${idx}`,
            key: k,
            text: prev.options?.[idx]?.text ?? '',
          }));
          next.correctOption = next.correctOption ?? 'A';
          next.correctOptionId = next.options[0].id;
        }
      }
      return next;
    });
  };

  const handleAutoFormat = () => {
    setForm((prev) => QuestionQualityEngine.autoFixFormatting(prev));
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const cleaned = QuestionQualityEngine.autoFixFormatting(form);
      await onSave(cleaned, examContextLabel ? syncToBank : true);
      await QuestionStorageManager.clearDraft(draftKey);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const isMcqLike =
    form.type === 'mcq' ||
    form.type === 'map_reading' ||
    form.type === 'source_analysis' ||
    form.type === 'data_analysis';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div
        className={`bg-white flex flex-col shadow-2xl border border-slate-200 overflow-hidden transition-all ${
          isFullscreen ? 'w-full h-full rounded-none' : 'w-full max-w-[1280px] h-[94vh] rounded-2xl'
        }`}
      >
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-[#142644] text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight truncate">
                {initialQuestion ? `Chỉnh sửa câu hỏi ${form.code}` : 'Soạn câu hỏi Lịch sử mới'}
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-200 mt-0.5">
                {examContextLabel && <span className="text-[#E8CB91] font-semibold">Ngữ cảnh: {examContextLabel}</span>}
                {draftNotice && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {draftNotice}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 h-11 px-3.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                previewMode
                  ? 'bg-[#B28A43] text-white border-[#B28A43]'
                  : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
              }`}
            >
              <Eye className="w-4 h-4" /> {previewMode ? 'Quay lại soạn thảo' : 'Xem trước'}
            </button>

            {initialQuestion && (
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                className="inline-flex items-center gap-1.5 h-11 px-3.5 rounded-xl text-sm font-semibold bg-white/10 text-white border border-white/20 hover:bg-white/20 cursor-pointer"
              >
                <History className="w-4 h-4" /> Lịch sử ({versions.length})
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              title={isFullscreen ? 'Thu gọn cửa sổ' : 'Toàn màn hình'}
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/10 text-white hover:bg-red-500/80 cursor-pointer"
              title="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Recoverable Draft Banner */}
        {recoverableDraft && (
          <div className="px-5 py-2.5 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2 text-sm text-amber-950 shrink-0">
            <span>Phát hiện bản nháp tự lưu trước đó cho câu hỏi này.</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setForm((prev) => ({ ...prev, ...recoverableDraft }));
                  setRecoverableDraft(null);
                }}
                className="px-3 py-1 rounded-lg bg-amber-700 text-white text-xs font-semibold hover:bg-amber-800 cursor-pointer"
              >
                Khôi phục bản nháp
              </button>
              <button
                type="button"
                onClick={() => {
                  setRecoverableDraft(null);
                  QuestionStorageManager.clearDraft(draftKey);
                }}
                className="px-3 py-1 rounded-lg border border-amber-300 text-xs font-semibold text-amber-900 cursor-pointer"
              >
                Bỏ qua
              </button>
            </div>
          </div>
        )}

        {/* Main Scrollable Split Workspace */}
        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
          {/* Primary Editing / Preview Column */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 bg-[#F8FAFC]">
            {previewMode ? (
              <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                  <span className="font-mono text-sm font-bold text-[#142644]">{form.code}</span>
                  <span className="text-sm text-slate-600">
                    Lớp {form.grade} • {form.points} điểm • {form.themeTitle}
                  </span>
                </div>

                {(form.sourcePassage || form.sourcePassageHtml) && (
                  <div className="rounded-xl bg-amber-50/60 border border-amber-200 p-4 space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-amber-900">Tư liệu dẫn</div>
                    <SafeRichHtml html={form.sourcePassageHtml} fallbackText={form.sourcePassage} className="text-[17px] leading-relaxed text-slate-800 italic" />
                    {form.sourceCitation && <div className="text-right text-sm text-slate-600">({form.sourceCitation})</div>}
                  </div>
                )}

                <div className="text-[18px] leading-relaxed font-medium text-slate-900">
                  <SafeRichHtml html={form.contentHtml} fallbackText={form.content} />
                </div>

                {isMcqLike && form.options && (
                  <div className="space-y-2.5">
                    {form.options.map((o) => (
                      <div
                        key={o.id || o.key}
                        className={`rounded-xl border px-4 py-3 text-[17px] flex items-start gap-2.5 ${
                          o.key === form.correctOption
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold'
                            : 'bg-white border-slate-200 text-slate-800'
                        }`}
                      >
                        <span className="font-bold">{o.key}.</span>
                        <SafeRichHtml html={o.html} fallbackText={o.text} className="flex-1" />
                      </div>
                    ))}
                  </div>
                )}

                {form.type === 'true_false_4' && form.statements && (
                  <div className="space-y-2.5">
                    {form.statements.map((s) => (
                      <div key={s.id || s.key} className="rounded-xl border border-slate-200 p-3.5 bg-white space-y-1">
                        <div className="flex items-start justify-between gap-3 text-[17px]">
                          <div>
                            <strong className="mr-1.5">{s.key})</strong>
                            {s.text}
                          </div>
                          <span className={`text-sm font-bold shrink-0 ${s.isTrue ? 'text-emerald-700' : 'text-red-700'}`}>
                            [{s.isTrue ? 'ĐÚNG' : 'SAI'}]
                          </span>
                        </div>
                        {s.explanation && <div className="text-sm text-slate-600 pl-5">→ {s.explanation}</div>}
                      </div>
                    ))}
                  </div>
                )}

                {form.type === 'essay' && (
                  <div className="space-y-3">
                    {form.essayItems?.map((sub) => (
                      <div key={sub.id} className="rounded-xl border border-slate-200 p-3.5 bg-slate-50">
                        <div className="font-semibold text-slate-900 text-[16px]">
                          {sub.label} ({sub.points} điểm): {sub.prompt}
                        </div>
                        <div className="text-sm text-slate-700 mt-1">Biểu điểm: {sub.rubric}</div>
                      </div>
                    ))}
                    {(form.essayRubric || form.essayRubricHtml) && (
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                        <div className="text-xs font-bold uppercase text-slate-600 mb-1">Hướng dẫn chấm</div>
                        <SafeRichHtml html={form.essayRubricHtml} fallbackText={form.essayRubric} className="text-[16px]" />
                      </div>
                    )}
                  </div>
                )}

                {(form.explanation || form.explanationHtml) && (
                  <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-4">
                    <div className="text-xs font-bold uppercase text-blue-900 mb-1">Giải thích đáp án</div>
                    <SafeRichHtml html={form.explanationHtml} fallbackText={form.explanation} className="text-[16px] text-slate-800" />
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {/* 1. Taxonomy & Metadata Card */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                  <h3 className="text-base font-bold text-[#142644]">1. Thông tin phân loại chuẩn GDPT 2018</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Mã câu hỏi</label>
                      <input
                        type="text"
                        value={form.code}
                        onChange={(e) => setForm({ ...form, code: e.target.value })}
                        className="w-full h-11 rounded-lg border border-slate-300 px-3 text-sm font-mono font-semibold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Khối lớp</label>
                      <select
                        value={form.grade}
                        onChange={(e) => {
                          const g = Number(e.target.value) as GradeLevel;
                          const gThemes = CurriculumRegistry.getThemesByGrade(g);
                          const gLesson = gThemes[0]?.lessons[0];
                          setForm({
                            ...form,
                            grade: g,
                            themeTitle: gThemes[0]?.themeTitle ?? form.themeTitle,
                            lessonId: gLesson?.id ?? `ls${g}-b1`,
                          });
                        }}
                        className="w-full h-11 rounded-lg border border-slate-300 px-3 text-sm"
                      >
                        <option value={10}>Lớp 10</option>
                        <option value={11}>Lớp 11</option>
                        <option value={12}>Lớp 12</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Dạng câu hỏi</label>
                      <select
                        value={form.type}
                        onChange={(e) => handleChangeType(e.target.value as QuestionType)}
                        className="w-full h-11 rounded-lg border border-slate-300 px-3 text-sm font-medium"
                      >
                        <option value="mcq">Trắc nghiệm nhiều lựa chọn</option>
                        <option value="true_false_4">Trắc nghiệm Đúng/Sai (4 ý)</option>
                        <option value="essay">Tự luận</option>
                        <option value="source_analysis">Khai thác tư liệu</option>
                        <option value="map_reading">Đọc lược đồ / bản đồ</option>
                        <option value="data_analysis">Phân tích bảng số liệu</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Mức độ nhận thức</label>
                      <select
                        value={form.level}
                        onChange={(e) => setForm({ ...form, level: e.target.value as CognitiveLevel })}
                        className="w-full h-11 rounded-lg border border-slate-300 px-3 text-sm"
                      >
                        <option value="nhan_biet">Nhận biết</option>
                        <option value="thong_hieu">Thông hiểu</option>
                        <option value="van_dung">Vận dụng</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Chủ đề / Chương</label>
                      <select
                        value={form.themeTitle}
                        onChange={(e) => setForm({ ...form, themeTitle: e.target.value })}
                        className="w-full h-11 rounded-lg border border-slate-300 px-3 text-sm"
                      >
                        {!themes.some((t) => t.themeTitle === form.themeTitle) && (
                          <option value={form.themeTitle}>{form.themeTitle}</option>
                        )}
                        {themes.map((t) => (
                          <option key={t.themeTitle} value={t.themeTitle}>
                            {t.themeTitle}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Bài học liên kết</label>
                      <select
                        value={form.lessonId}
                        onChange={(e) => {
                          const found = lessons.find((l) => l.id === e.target.value);
                          setForm({
                            ...form,
                            lessonId: e.target.value,
                            themeTitle: found?.themeTitle ?? form.themeTitle,
                            knowledgeUnit: found?.title ?? form.knowledgeUnit,
                          });
                        }}
                        className="w-full h-11 rounded-lg border border-slate-300 px-3 text-sm"
                      >
                        {lessons.map((l) => (
                          <option key={l.id} value={l.id}>
                            Bài {l.lessonNumber}: {l.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Năng lực lịch sử</label>
                      <select
                        value={form.competency}
                        onChange={(e) => setForm({ ...form, competency: e.target.value as HistoryCompetency })}
                        className="w-full h-11 rounded-lg border border-slate-300 px-3 text-sm"
                      >
                        <option value="tim_hieu_lich_su">Tìm hiểu lịch sử</option>
                        <option value="nhan_thuc_tu_duy_lich_su">Nhận thức & tư duy lịch sử</option>
                        <option value="van_dung_kien_thuc_ki_nang">Vận dụng kiến thức, kĩ năng</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Đơn vị kiến thức</label>
                      <input
                        type="text"
                        value={form.knowledgeUnit}
                        onChange={(e) => setForm({ ...form, knowledgeUnit: e.target.value })}
                        className="w-full h-11 rounded-lg border border-slate-300 px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Điểm số</label>
                      <input
                        type="number"
                        step="0.25"
                        min="0.1"
                        max="10"
                        value={form.points}
                        onChange={(e) => setForm({ ...form, points: Number(e.target.value) || 0.25 })}
                        className="w-full h-11 rounded-lg border border-slate-300 px-3 text-sm font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Trạng thái kiểm định</label>
                      <select
                        value={form.verificationStatus}
                        onChange={(e) =>
                          setForm({ ...form, verificationStatus: e.target.value as VerificationStatus })
                        }
                        className="w-full h-11 rounded-lg border border-slate-300 px-3 text-sm"
                      >
                        <option value="verified">Đã kiểm định (Chuẩn)</option>
                        <option value="pending_review">Chờ rà soát</option>
                        <option value="illustrative_reconstruction">Tư liệu minh họa</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Yêu cầu cần đạt (Đồng bộ Bản đặc tả)</label>
                      <input
                        type="text"
                        value={form.learningOutcome}
                        onChange={(e) => setForm({ ...form, learningOutcome: e.target.value })}
                        className="w-full h-11 rounded-lg border border-slate-300 px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Nguồn học liệu / Tài liệu tham khảo</label>
                      <input
                        type="text"
                        value={form.source}
                        onChange={(e) => setForm({ ...form, source: e.target.value })}
                        className="w-full h-11 rounded-lg border border-slate-300 px-3 text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Question Body WYSIWYG */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[#142644]">2. Nội dung câu hỏi (Trình soạn thảo trực quan)</h3>
                    <span className="text-xs text-slate-500">Hỗ trợ chữ đậm, nghiêng, bảng số liệu, ảnh, bản đồ & dán từ Word</span>
                  </div>
                  <RichTextEditor
                    valueHtml={form.contentHtml}
                    valueText={form.content}
                    onChange={(html, plain) => setForm((prev) => ({ ...prev, contentHtml: html, content: plain }))}
                    placeholder="Nhập câu dẫn hoặc yêu cầu câu hỏi Lịch sử..."
                  />
                </div>

                {/* 3. Type-specific Section */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  {isMcqLike && (
                    <MultipleChoiceEditor
                      questionId={form.id}
                      options={form.options ?? []}
                      correctOption={form.correctOption}
                      correctOptionId={form.correctOptionId}
                      onChange={(opts, correctOpt, correctOptId) =>
                        setForm((prev) => ({
                          ...prev,
                          options: opts,
                          correctOption: correctOpt,
                          correctOptionId: correctOptId,
                          answerUnverified: !correctOpt,
                        }))
                      }
                    />
                  )}

                  {form.type === 'true_false_4' && (
                    <TrueFalseEditor
                      questionId={form.id}
                      sourcePassage={form.sourcePassage}
                      sourcePassageHtml={form.sourcePassageHtml}
                      sourceCitation={form.sourceCitation}
                      stimulusId={form.stimulusId}
                      stimuli={stimuli}
                      statements={form.statements ?? []}
                      onChangePassage={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
                      onChangeStatements={(nextStmts) => setForm((prev) => ({ ...prev, statements: nextStmts }))}
                    />
                  )}

                  {form.type === 'essay' && (
                    <EssayEditor
                      questionId={form.id}
                      totalPoints={form.points}
                      essayRubric={form.essayRubric}
                      essayRubricHtml={form.essayRubricHtml}
                      essayItems={form.essayItems}
                      onChangeTotalPoints={(pts) => setForm((prev) => ({ ...prev, points: pts }))}
                      onChangeRubric={(plain, html) =>
                        setForm((prev) => ({ ...prev, essayRubric: plain, essayRubricHtml: html }))
                      }
                      onChangeItems={(items) => setForm((prev) => ({ ...prev, essayItems: items }))}
                    />
                  )}
                </div>

                {/* 4. Explanation & Notes */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                  <h3 className="text-base font-bold text-[#142644]">4. Giải thích đáp án & Ghi chú sư phạm</h3>
                  <RichTextEditor
                    compact
                    minHeightClass="min-h-[100px]"
                    valueHtml={form.explanationHtml}
                    valueText={form.explanation}
                    onChange={(html, plain) => setForm((prev) => ({ ...prev, explanationHtml: html, explanation: plain }))}
                    placeholder="Giải thích căn cứ lịch sử vì sao đáp án đúng..."
                  />
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar: Live Quality Engine OR Version History */}
          <aside className="w-full lg:w-[330px] border-t lg:border-t-0 lg:border-l border-slate-200 bg-white overflow-y-auto p-5 space-y-4 shrink-0">
            {showHistory ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-[#142644]">Lịch sử phiên bản</h3>
                  <button
                    type="button"
                    onClick={() => setShowHistory(false)}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Đóng
                  </button>
                </div>
                {versions.length === 0 ? (
                  <p className="text-sm text-slate-500">Chưa có bản lưu trước đó. Khi bạn nhấn Lưu, phiên bản mới sẽ được ghi nhận.</p>
                ) : (
                  <div className="space-y-2.5">
                    {versions.map((v) => (
                      <div key={v.id} className="rounded-xl border border-slate-200 p-3 space-y-1.5 bg-slate-50">
                        <div className="flex items-center justify-between text-xs font-bold text-[#142644]">
                          <span>Phiên bản v{v.version}</span>
                          <span className="font-normal text-slate-500">
                            {new Date(v.savedAt).toLocaleString('vi-VN')}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700">{v.summary}</p>
                        <button
                          type="button"
                          onClick={() => {
                            setForm(structuredClone(v.snapshot));
                            setShowHistory(false);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#142644] hover:text-[#B28A43] cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Nạp lại phiên bản này
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#142644]">Kiểm định chất lượng</span>
                    <span
                      className={`text-lg font-extrabold ${
                        qualityReport.score >= 85
                          ? 'text-emerald-700'
                          : qualityReport.score >= 60
                            ? 'text-amber-700'
                            : 'text-red-700'
                      }`}
                    >
                      {qualityReport.score}/100
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        qualityReport.score >= 85
                          ? 'bg-emerald-600'
                          : qualityReport.score >= 60
                            ? 'bg-amber-500'
                            : 'bg-red-600'
                      }`}
                      style={{ width: `${qualityReport.score}%` }}
                    />
                  </div>
                  <div className="text-xs font-medium text-slate-600">
                    {qualityReport.eligibleForAutoExam
                      ? 'Đạt điều kiện đưa vào bộ sinh đề tự động.'
                      : 'Chưa đủ điều kiện sinh đề tự động — cần xử lý lỗi đỏ bên dưới.'}
                  </div>
                </div>

                {/* Confirm answer toggle for quarantined / unverified imported items */}
                {(form.answerUnverified || form.lifecycleStatus === 'quarantined') && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 space-y-2">
                    <div className="text-xs font-bold text-amber-900">Câu hỏi đang cách ly / chờ xác nhận đáp án</div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          answerUnverified: false,
                          lifecycleStatus: 'active',
                          verificationStatus: 'verified',
                        }))
                      }
                      className="w-full h-10 rounded-lg bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 cursor-pointer"
                    >
                      Xác nhận đáp án chuẩn & Kích hoạt lại
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleAutoFormat}
                  className="w-full inline-flex items-center justify-center gap-1.5 h-10 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#142644] hover:bg-slate-50 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#B28A43]" /> Tự động chuẩn hóa định dạng
                </button>

                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Chi tiết rà soát ({qualityReport.issues.length})
                  </div>
                  {qualityReport.issues.length === 0 ? (
                    <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-800">
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                      Câu hỏi hoàn chỉnh, không phát hiện lỗi cấu trúc hay định dạng.
                    </div>
                  ) : (
                    qualityReport.issues.map((iss, idx) => (
                      <div
                        key={`${iss.code}-${idx}`}
                        className={`flex items-start gap-2 rounded-xl border p-3 text-xs leading-relaxed ${
                          iss.severity === 'error'
                            ? 'bg-red-50 border-red-200 text-red-900'
                            : iss.severity === 'warning'
                              ? 'bg-amber-50 border-amber-200 text-amber-900'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        {iss.severity === 'error' ? (
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                        )}
                        <span>{iss.message}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </aside>
        </div>

        {/* Sticky Bottom Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-white border-t border-slate-200 shrink-0">
          <div className="flex items-center gap-3">
            {examContextLabel ? (
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncToBank}
                  onChange={(e) => setSyncToBank(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#142644]"
                />
                Đồng bộ thay đổi này về Ngân hàng câu hỏi gốc (bỏ chọn nếu chỉ sửa riêng trong đề hiện tại)
              </label>
            ) : (
              <span className="text-sm text-slate-600">
                {errorCount > 0
                  ? `Đang có ${errorCount} lỗi cần khắc phục trước khi sinh đề tự động.`
                  : 'Sẵn sàng lưu vào Ngân hàng câu hỏi.'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-5 rounded-xl border border-slate-300 bg-white text-base font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={saving || !form.content.trim()}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#142644] text-white text-base font-semibold hover:bg-[#1e3a66] disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" /> {saving ? 'Đang lưu...' : 'Lưu câu hỏi'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
