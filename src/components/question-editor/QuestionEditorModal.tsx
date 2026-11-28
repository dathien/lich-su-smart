import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  ChevronUp,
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
import { LEVEL_LABELS, shouldUseSingleColumnOptions, TYPE_LABELS } from '../../questions/questionDisplayUtils';
import { RichTextEditor } from './RichTextEditor';
import { MultipleChoiceEditor } from './MultipleChoiceEditor';
import { TrueFalseEditor } from './TrueFalseEditor';
import { EssayEditor } from './EssayEditor';

interface QuestionEditorModalProps {
  initialQuestion?: QuestionItem | null;
  peerBank: QuestionItem[];
  stimuli: HistoricalStimulus[];
  defaultGrade?: GradeLevel;
  examContextLabel?: string;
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
    verificationStatus: 'pending_review',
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
  const [showAdvancedInfo, setShowAdvancedInfo] = useState(false);
  const [showStimulusBox, setShowStimulusBox] = useState(() =>
    Boolean(initialQuestion?.sourcePassage?.trim() || initialQuestion?.sourcePassageHtml?.trim() || initialQuestion?.stimulusId),
  );
  const [showHistory, setShowHistory] = useState(false);
  const [versions, setVersions] = useState<QuestionVersionRecord[]>([]);
  const [draftNotice, setDraftNotice] = useState<string>('');
  const [recoverableDraft, setRecoverableDraft] = useState<Partial<QuestionItem> | null>(null);
  const [syncToBank, setSyncToBank] = useState(true);
  const [saving, setSaving] = useState(false);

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

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (form.content.trim().length > 0) {
        QuestionStorageManager.saveDraft(draftKey, form, initialQuestion?.id)
          .then(() => setDraftNotice(`Tự lưu nháp lúc ${new Date().toLocaleTimeString('vi-VN')}`))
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
  const blockingErrors = qualityReport.issues.filter((i) => i.severity === 'error');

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

  const singleColOptions = shouldUseSingleColumnOptions(form.options);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div
        className={`bg-[#FAF8F4] flex flex-col shadow-2xl border border-stone-200 overflow-hidden transition-all ${
          isFullscreen ? 'w-full h-full rounded-none' : 'w-full max-w-[1120px] h-[94vh] rounded-2xl'
        }`}
      >
        {/* Clean Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[#15294B] text-white shrink-0">
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight truncate">
              {initialQuestion ? 'Chỉnh sửa câu hỏi' : 'Soạn câu hỏi mới'}
            </h2>
            {(examContextLabel || draftNotice) && (
              <div className="flex flex-wrap items-center gap-3 text-sm text-slate-200 mt-0.5">
                {examContextLabel && <span className="text-[#E8CB91] font-medium">Trong đề: {examContextLabel}</span>}
                {draftNotice && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4" /> {draftNotice}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {initialQuestion && (
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl text-[15px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                  showHistory
                    ? 'bg-[#B4883E] text-white border-[#B4883E]'
                    : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                }`}
              >
                <History className="w-4 h-4" /> Lịch sử ({versions.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              title={isFullscreen ? 'Thu gọn cửa sổ' : 'Mở rộng toàn màn hình'}
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Đóng"
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/10 text-white hover:bg-red-600/80 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Recoverable Draft Notice */}
        {recoverableDraft && (
          <div className="px-6 py-3 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2 text-[15px] text-amber-950 shrink-0">
            <span>Có bản nháp chưa lưu từ lần soạn trước. Bạn có muốn khôi phục không?</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setForm((prev) => ({ ...prev, ...recoverableDraft }));
                  setRecoverableDraft(null);
                }}
                className="min-h-[40px] px-4 rounded-xl bg-[#15294B] text-white text-sm font-semibold cursor-pointer"
              >
                Khôi phục nháp
              </button>
              <button
                type="button"
                onClick={() => {
                  setRecoverableDraft(null);
                  QuestionStorageManager.clearDraft(draftKey);
                }}
                className="min-h-[40px] px-4 rounded-xl border border-amber-300 bg-white text-sm font-semibold text-amber-900 cursor-pointer"
              >
                Bỏ qua
              </button>
            </div>
          </div>
        )}

        {/* Main Scrollable Workspace */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7">
          {showHistory ? (
            <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <h3 className="text-xl font-bold text-[#15294B]">Lịch sử chỉnh sửa câu hỏi</h3>
                <button
                  type="button"
                  onClick={() => setShowHistory(false)}
                  className="min-h-[44px] px-4 rounded-xl border border-stone-300 text-base font-semibold text-[#15294B] hover:bg-stone-50 cursor-pointer"
                >
                  Quay lại soạn thảo
                </button>
              </div>
              {versions.length === 0 ? (
                <p className="text-base text-slate-600 py-6 text-center">
                  Chưa có bản lưu trước đó. Mọi thay đổi sẽ tự động lưu vào lịch sử khi bạn nhấn Lưu câu hỏi.
                </p>
              ) : (
                <div className="space-y-3">
                  {versions.map((v) => (
                    <div key={v.id} className="rounded-xl border border-stone-200 bg-[#FAF8F4] p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-base font-bold text-[#15294B]">
                          Phiên bản {v.version} ·{' '}
                          <span className="font-normal text-slate-600">
                            {new Date(v.savedAt).toLocaleString('vi-VN')}
                          </span>
                        </div>
                        <p className="text-[15px] text-slate-700">{v.summary}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setForm(structuredClone(v.snapshot));
                          setShowHistory(false);
                        }}
                        className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#15294B] text-white text-[15px] font-semibold hover:bg-[#1f3b6b] cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" /> Nạp lại phiên bản này
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : previewMode ? (
            <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center gap-2 text-[15px] text-slate-600 pb-3 border-b border-stone-100">
                <span className="font-bold text-[#15294B]">Lớp {form.grade}</span>
                <span aria-hidden="true">·</span>
                <span>{TYPE_LABELS[form.type]}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#B4883E]">{LEVEL_LABELS[form.level]}</span>
                <span aria-hidden="true">·</span>
                <span>{form.points} điểm</span>
              </div>

              {(form.sourcePassage || form.sourcePassageHtml) && (
                <div className="rounded-xl bg-[#FAF8F4] border border-stone-200 p-4 space-y-1.5">
                  <SafeRichHtml html={form.sourcePassageHtml} fallbackText={form.sourcePassage} className="text-[17px] leading-relaxed text-slate-800 italic" />
                  {form.sourceCitation && <div className="text-right text-[15px] text-slate-600">({form.sourceCitation})</div>}
                </div>
              )}

              <div className="text-[19px] leading-relaxed font-semibold text-[#15294B]">
                <SafeRichHtml html={form.contentHtml} fallbackText={form.content} />
              </div>

              {isMcqLike && form.options && (
                <div className={`grid gap-3 ${singleColOptions ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
                  {form.options.map((o) => (
                    <div
                      key={o.id || o.key}
                      className={`rounded-xl border px-4 py-3 text-[17px] leading-relaxed flex items-start gap-2.5 ${
                        o.key === form.correctOption
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold'
                          : 'bg-white border-stone-200 text-slate-800'
                      }`}
                    >
                      <span className="font-bold shrink-0">{o.key}.</span>
                      <SafeRichHtml html={o.html} fallbackText={o.text} className="flex-1" />
                    </div>
                  ))}
                </div>
              )}

              {form.type === 'true_false_4' && form.statements && (
                <div className="space-y-2.5">
                  {form.statements.map((s) => (
                    <div key={s.id || s.key} className="rounded-xl border border-stone-200 p-4 bg-white space-y-1">
                      <div className="flex items-start justify-between gap-3 text-[17px] leading-relaxed">
                        <div>
                          <strong className="mr-2">{s.key})</strong>
                          {s.text}
                        </div>
                        <span className={`text-[15px] font-bold shrink-0 ${s.isTrue ? 'text-emerald-700' : 'text-red-700'}`}>
                          {s.isTrue ? 'Đúng' : 'Sai'}
                        </span>
                      </div>
                      {s.explanation && <div className="text-[15px] text-slate-600 pl-6">{s.explanation}</div>}
                    </div>
                  ))}
                </div>
              )}

              {form.type === 'essay' && (
                <div className="space-y-3">
                  {form.essayItems?.map((sub) => (
                    <div key={sub.id} className="rounded-xl border border-stone-200 p-4 bg-[#FAF8F4]">
                      <div className="font-semibold text-[#15294B] text-[17px]">
                        {sub.label} ({sub.points} điểm): {sub.prompt}
                      </div>
                      <div className="text-[15px] text-slate-700 mt-1">Gợi ý chấm: {sub.rubric}</div>
                    </div>
                  ))}
                  {(form.essayRubric || form.essayRubricHtml) && (
                    <div className="rounded-xl bg-[#FAF8F4] border border-stone-200 p-4">
                      <div className="text-[15px] font-bold text-[#15294B] mb-1">Hướng dẫn chấm</div>
                      <SafeRichHtml html={form.essayRubricHtml} fallbackText={form.essayRubric} className="text-[16px]" />
                    </div>
                  )}
                </div>
              )}

              {(form.explanation || form.explanationHtml) && (
                <div className="rounded-xl bg-[#FAF8F4] border border-stone-200 p-4">
                  <div className="text-[15px] font-bold text-[#15294B] mb-1">Lời giải</div>
                  <SafeRichHtml html={form.explanationHtml} fallbackText={form.explanation} className="text-[16px] text-slate-800" />
                </div>
              )}
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-6">
              {/* KHU VỰC 1 – THÔNG TIN CÂU HỎI */}
              <section className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
                <h3 className="text-lg font-bold text-[#15294B]">1. Thông tin câu hỏi</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div>
                    <label className="block text-[15px] font-semibold text-slate-700 mb-1.5">Khối lớp</label>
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
                          knowledgeUnit: gLesson?.title ?? form.knowledgeUnit,
                        });
                      }}
                      className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-base text-slate-900"
                    >
                      <option value={10}>Lớp 10</option>
                      <option value={11}>Lớp 11</option>
                      <option value={12}>Lớp 12</option>
                    </select>
                  </div>

                  <div className="lg:col-span-2">
                    <label className="block text-[15px] font-semibold text-slate-700 mb-1.5">Bài học</label>
                    <select
                      value={form.lessonId}
                      onChange={(e) => {
                        const found = lessons.find((l) => l.id === e.target.value);
                        setForm({
                          ...form,
                          lessonId: e.target.value,
                          themeTitle: found?.themeTitle ?? form.themeTitle,
                          knowledgeUnit: found?.title ?? form.knowledgeUnit,
                          learningOutcome: found?.learningOutcomes[0] ?? form.learningOutcome,
                        });
                      }}
                      className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-base text-slate-900"
                    >
                      {lessons.map((l) => (
                        <option key={l.id} value={l.id}>
                          Bài {l.lessonNumber}: {l.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[15px] font-semibold text-slate-700 mb-1.5">Dạng câu hỏi</label>
                    <select
                      value={form.type}
                      onChange={(e) => handleChangeType(e.target.value as QuestionType)}
                      className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-base text-slate-900"
                    >
                      <option value="mcq">Trắc nghiệm 4 lựa chọn</option>
                      <option value="true_false_4">Đúng – Sai</option>
                      <option value="essay">Tự luận</option>
                      <option value="source_analysis">Khai thác tư liệu</option>
                      <option value="map_reading">Đọc lược đồ / bản đồ</option>
                      <option value="data_analysis">Phân tích số liệu</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:col-span-2 lg:col-span-1">
                    <div>
                      <label className="block text-[15px] font-semibold text-slate-700 mb-1.5">Mức độ</label>
                      <select
                        value={form.level}
                        onChange={(e) => setForm({ ...form, level: e.target.value as CognitiveLevel })}
                        className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-2.5 text-base text-slate-900"
                      >
                        <option value="nhan_biet">Nhận biết</option>
                        <option value="thong_hieu">Thông hiểu</option>
                        <option value="van_dung">Vận dụng</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[15px] font-semibold text-slate-700 mb-1.5">Điểm</label>
                      <input
                        type="number"
                        step="0.25"
                        min="0.1"
                        max="10"
                        value={form.points}
                        onChange={(e) => setForm({ ...form, points: Number(e.target.value) || 0.25 })}
                        className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-2.5 text-base font-semibold tabular-nums text-slate-900"
                      />
                    </div>
                  </div>
                </div>

                {/* Collapsible Advanced Metadata (Collapsed by default — §10) */}
                <div className="pt-2 border-t border-stone-100">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedInfo((v) => !v)}
                    className="inline-flex items-center gap-2 min-h-[44px] px-2 text-[15px] font-semibold text-[#15294B] hover:text-[#B4883E] cursor-pointer"
                  >
                    {showAdvancedInfo ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    Thông tin nâng cao (mã câu hỏi, chủ đề, yêu cầu cần đạt, nguồn)
                  </button>

                  {showAdvancedInfo && (
                    <div className="mt-4 space-y-4 pt-4 border-t border-stone-100">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-[15px] font-medium text-slate-700 mb-1">Mã câu hỏi</label>
                          <input
                            type="text"
                            value={form.code}
                            onChange={(e) => setForm({ ...form, code: e.target.value })}
                            className="w-full min-h-[44px] rounded-xl border border-stone-300 px-3 text-base font-mono"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[15px] font-medium text-slate-700 mb-1">Chủ đề</label>
                          <select
                            value={form.themeTitle}
                            onChange={(e) => setForm({ ...form, themeTitle: e.target.value })}
                            className="w-full min-h-[44px] rounded-xl border border-stone-300 px-3 text-base bg-white"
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
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-[15px] font-medium text-slate-700 mb-1">Đơn vị kiến thức</label>
                          <input
                            type="text"
                            value={form.knowledgeUnit}
                            onChange={(e) => setForm({ ...form, knowledgeUnit: e.target.value })}
                            className="w-full min-h-[44px] rounded-xl border border-stone-300 px-3 text-base"
                          />
                        </div>
                        <div>
                          <label className="block text-[15px] font-medium text-slate-700 mb-1">Năng lực lịch sử</label>
                          <select
                            value={form.competency}
                            onChange={(e) => setForm({ ...form, competency: e.target.value as HistoryCompetency })}
                            className="w-full min-h-[44px] rounded-xl border border-stone-300 px-3 text-base bg-white"
                          >
                            <option value="tim_hieu_lich_su">Tìm hiểu lịch sử</option>
                            <option value="nhan_thuc_tu_duy_lich_su">Nhận thức và tư duy lịch sử</option>
                            <option value="van_dung_kien_thuc_ki_nang">Vận dụng kiến thức, kĩ năng</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[15px] font-medium text-slate-700 mb-1">Trạng thái rà soát</label>
                          <select
                            value={form.verificationStatus}
                            onChange={(e) => setForm({ ...form, verificationStatus: e.target.value as VerificationStatus })}
                            className="w-full min-h-[44px] rounded-xl border border-stone-300 px-3 text-base bg-white"
                          >
                            <option value="verified">Đã kiểm tra nội dung</option>
                            <option value="pending_review">Chờ rà soát</option>
                            <option value="illustrative_reconstruction">Tư liệu minh họa</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[15px] font-medium text-slate-700 mb-1">Yêu cầu cần đạt</label>
                          <input
                            type="text"
                            value={form.learningOutcome}
                            onChange={(e) => setForm({ ...form, learningOutcome: e.target.value })}
                            className="w-full min-h-[44px] rounded-xl border border-stone-300 px-3 text-base"
                          />
                        </div>
                        <div>
                          <label className="block text-[15px] font-medium text-slate-700 mb-1">Nguồn học liệu</label>
                          <input
                            type="text"
                            value={form.source}
                            onChange={(e) => setForm({ ...form, source: e.target.value })}
                            className="w-full min-h-[44px] rounded-xl border border-stone-300 px-3 text-base"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setForm((prev) => QuestionQualityEngine.autoFixFormatting(prev))}
                          className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-stone-300 bg-[#FAF8F4] text-[15px] font-semibold text-[#15294B] hover:bg-stone-100 cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4 text-[#B4883E]" /> Tự động chuẩn hóa chữ và khoảng trắng
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* KHU VỰC 2 – NỘI DUNG VÀ ĐÁP ÁN */}
              <section className="bg-white rounded-2xl border border-stone-200 p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#15294B]">2. Nội dung và đáp án</h3>
                  {form.type !== 'true_false_4' && (
                    <button
                      type="button"
                      onClick={() => setShowStimulusBox((v) => !v)}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl border border-stone-200 bg-[#FAF8F4] text-[15px] font-semibold text-[#15294B] hover:bg-stone-100 cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4 text-[#B4883E]" />
                      {showStimulusBox ? 'Ẩn phần tư liệu dẫn' : 'Thêm đoạn tư liệu / bảng / lược đồ dẫn'}
                    </button>
                  )}
                </div>

                {/* Optional Stimulus Section for non-TF questions */}
                {form.type !== 'true_false_4' && showStimulusBox && (
                  <div className="rounded-xl bg-[#FAF8F4] border border-stone-200 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-[15px] font-semibold text-[#15294B]">Tư liệu dẫn (chọn từ Kho hoặc nhập mới)</label>
                      <select
                        value={form.stimulusId ?? ''}
                        onChange={(e) => {
                          const found = stimuli.find((s) => s.id === e.target.value);
                          if (found) {
                            setForm((prev) => ({
                              ...prev,
                              stimulusId: found.id,
                              sourcePassage: found.contentText,
                              sourcePassageHtml: found.contentHtml,
                              sourceCitation: `${found.sourceAuthor} – ${found.sourcePublication}`,
                            }));
                          } else {
                            setForm((prev) => ({ ...prev, stimulusId: undefined }));
                          }
                        }}
                        className="min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-[15px] max-w-sm"
                      >
                        <option value="">-- Nhập tư liệu trực tiếp --</option>
                        {stimuli.map((s) => (
                          <option key={s.id} value={s.id}>
                            [Lớp {s.grade}] {s.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <RichTextEditor
                      compact
                      minHeightClass="min-h-[90px]"
                      valueHtml={form.sourcePassageHtml}
                      valueText={form.sourcePassage ?? ''}
                      onChange={(html, plain) =>
                        setForm((prev) => ({ ...prev, sourcePassageHtml: html, sourcePassage: plain }))
                      }
                      placeholder="Nhập đoạn tư liệu, trích dẫn hoặc chèn hình ảnh bản đồ, lược đồ..."
                    />
                    <input
                      type="text"
                      value={form.sourceCitation ?? ''}
                      onChange={(e) => setForm((prev) => ({ ...prev, sourceCitation: e.target.value }))}
                      placeholder="Nguồn trích dẫn (ví dụ: SGK Lịch sử 12, trang...)"
                      className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-[15px]"
                    />
                  </div>
                )}

                {/* Question Body WYSIWYG */}
                <div className="space-y-2">
                  <label className="block text-base font-semibold text-slate-800">
                    Nội dung câu hỏi
                  </label>
                  <RichTextEditor
                    valueHtml={form.contentHtml}
                    valueText={form.content}
                    onChange={(html, plain) => setForm((prev) => ({ ...prev, contentHtml: html, content: plain }))}
                    placeholder="Nhập câu hỏi tại đây (có thể in đậm, in nghiêng, chèn ảnh, bảng biểu hoặc dán trực tiếp từ Word)..."
                  />
                </div>

                {/* Type-specific Answer Section */}
                <div className="pt-2">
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

                {/* Explanation */}
                <div className="space-y-2 pt-2 border-t border-stone-100">
                  <label className="block text-base font-semibold text-slate-800">
                    Lời giải / Giải thích đáp án (không bắt buộc)
                  </label>
                  <RichTextEditor
                    compact
                    minHeightClass="min-h-[90px]"
                    valueHtml={form.explanationHtml}
                    valueText={form.explanation}
                    onChange={(html, plain) => setForm((prev) => ({ ...prev, explanationHtml: html, explanation: plain }))}
                    placeholder="Giải thích ngắn gọn vì sao đáp án đúng..."
                  />
                </div>

                {/* Plain-language warning ONLY when an actual required field is missing */}
                {blockingErrors.length > 0 && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-1.5 text-[15px] text-amber-950">
                    <div className="font-semibold flex items-center gap-2">
                      <AlertCircle className="w-5 h-5 text-amber-700 shrink-0" />
                      Lưu ý trước khi đưa vào đề thi:
                    </div>
                    <ul className="list-disc pl-6 space-y-1">
                      {blockingErrors.map((err, i) => (
                        <li key={`${err.code}-${i}`}>{err.message}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>

        {/* KHU VỰC 3 – THAO TÁC (Save / Preview / Cancel) */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-white border-t border-stone-200 shrink-0">
          <div className="flex flex-wrap items-center gap-3">
            {examContextLabel ? (
              <label className="inline-flex items-center gap-2.5 text-[15px] font-medium text-slate-800 cursor-pointer min-h-[44px]">
                <input
                  type="checkbox"
                  checked={syncToBank}
                  onChange={(e) => setSyncToBank(e.target.checked)}
                  className="w-5 h-5 rounded accent-[#15294B]"
                />
                Cập nhật cả câu hỏi gốc trong Ngân hàng
              </label>
            ) : (form.answerUnverified || form.lifecycleStatus === 'quarantined') ? (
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
                className="min-h-[44px] px-4 rounded-xl bg-emerald-700 text-white text-[15px] font-semibold hover:bg-emerald-800 cursor-pointer"
              >
                Xác nhận đáp án và kích hoạt lại
              </button>
            ) : (
              <span className="text-[15px] text-slate-500">
                Thay đổi được lưu trực tiếp trên thiết bị của bạn.
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 rounded-xl border border-stone-300 bg-white text-base font-semibold text-slate-700 hover:bg-stone-50 whitespace-nowrap cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => {
                setShowHistory(false);
                setPreviewMode((v) => !v);
              }}
              className={`inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl border text-base font-semibold whitespace-nowrap cursor-pointer ${
                previewMode
                  ? 'bg-[#B4883E] text-white border-[#B4883E]'
                  : 'bg-[#FAF8F4] text-[#15294B] border-stone-300 hover:bg-stone-100'
              }`}
            >
              <Eye className="w-5 h-5" />
              {previewMode ? 'Tiếp tục sửa' : 'Xem trước'}
            </button>
            <button
              type="button"
              disabled={saving || !form.content.trim()}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 min-h-[44px] px-6 rounded-xl bg-[#15294B] text-white text-base font-semibold hover:bg-[#1f3b6b] disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <Save className="w-5 h-5 text-[#E8CB91]" />
              {saving ? 'Đang lưu...' : 'Lưu câu hỏi'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
