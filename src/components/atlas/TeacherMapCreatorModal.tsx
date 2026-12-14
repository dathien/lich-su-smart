import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Play, Plus, Save, Trash2, X } from 'lucide-react';
import { ALL_LESSONS } from '../../curriculum/CurriculumRegistry';
import { DEFAULT_ACTIVE_LAYERS, MAP_CATEGORY_OPTIONS } from '../../data/historicalMapsData';
import type {
  GradeLevel,
  HistoricalMapLandmark,
  HistoricalMapLegendItem,
  HistoricalMapStage,
  HistoricalMapStory,
  MapRegionScope,
} from '../../types/history';
import { HistoricalMap2DCanvas, SCOPE_PROJECTION_CONFIG } from './HistoricalMap2DCanvas';

interface TeacherMapCreatorModalProps {
  initialStory?: HistoricalMapStory | null;
  onClose: () => void;
  onSave: (story: HistoricalMapStory) => Promise<void>;
}

function createBlankStory(): HistoricalMapStory {
  const firstLesson = ALL_LESSONS[0];
  const lm1: HistoricalMapLandmark = {
    id: `lm-${Date.now()}-1`,
    codeNumber: 1,
    name: 'Hà Nội – Điểm mốc lịch sử 1',
    coordinates: [105.84, 21.03],
    layerType: 'events',
    yearLabel: 'Giai đoạn 1',
    summary: 'Mô tả ngắn gọn sự kiện diễn ra tại địa danh này.',
    detail: 'Giáo viên nhập thông tin chi tiết, bối cảnh và ý nghĩa của địa danh tại đây.',
    narrationText: 'Thuyết minh cho địa danh lịch sử số 1.',
  };
  return {
    id: `custom-map-${Date.now()}`,
    grade: 12,
    themeTitle: firstLesson?.themeTitle ?? 'Chủ đề Lịch sử THPT',
    lessonId: firstLesson?.id ?? 'l12-b1',
    lessonTitle: firstLesson?.title ?? 'Bài học Lịch sử tự chọn',
    mapCategory: 'event_progression',
    mapCategoryLabel: 'Bản đồ diễn biến sự kiện',
    title: 'Bản đồ diễn biến lịch sử (Giáo viên biên soạn)',
    subtitle: 'Bản đồ tương tác phục vụ giảng dạy trên lớp',
    scope: 'vietnam',
    recommendedView: '2d',
    showVietnamIslands: true,
    timeRange: '1945 – 1975',
    context: 'Nhập bối cảnh lịch sử chung của sự kiện.',
    figures: ['Nhân vật lịch sử tiêu biểu'],
    result: 'Nhập kết quả chính của sự kiện lịch sử.',
    significance: 'Nhập ý nghĩa lịch sử của sự kiện.',
    sourceRef: 'SGK Lịch sử THPT – Kết nối tri thức với cuộc sống',
    historicalSourceQuote: {
      quote: 'Trích dẫn tư liệu lịch sử ngắn phục vụ phân tích trên lớp.',
      author: 'Nguồn tư liệu',
      origin: 'SGK Lịch sử THPT',
    },
    historicalBoundaryNote: 'Bản đồ giáo dục do giáo viên thiết kế trên nền địa lí đối chiếu.',
    isCustomTeacherMap: true,
    landmarks: [lm1],
    routes: [],
    zones: [],
    stages: [
      {
        id: `st-${Date.now()}-1`,
        order: 1,
        yearLabel: 'Giai đoạn 1',
        title: 'Giai đoạn 1: Khởi đầu sự kiện',
        summary: 'Tóm tắt diễn biến chính trong giai đoạn 1.',
        narrationText: 'Lời dẫn thuyết minh khi trình chiếu giai đoạn 1.',
        focusCenter: [105.84, 21.03],
        visibleLandmarkIds: [lm1.id],
        highlightLandmarkId: lm1.id,
        activeRouteIds: [],
        activeZoneIds: [],
        keyTakeaway: 'Ghi nhớ trọng tâm của giai đoạn 1.',
      },
    ],
    legend: [
      { id: 'lg-c1', symbol: 'dot', color: '#B83227', label: 'Địa danh sự kiện lịch sử' },
      { id: 'lg-c2', symbol: 'line', color: '#15294B', label: 'Tiến trình kết nối các mốc sự kiện' },
    ],
    tasks: [
      {
        id: `tk-${Date.now()}-1`,
        title: 'Khám phá địa danh số 1',
        instruction: 'Nhấn vào địa danh số 1 trên bản đồ và nêu ý nghĩa lịch sử.',
        targetLandmarkId: lm1.id,
        hint: 'Tìm điểm số 1 trên bản đồ.',
      },
    ],
    challenges: [],
  };
}

export function TeacherMapCreatorModal({
  initialStory,
  onClose,
  onSave,
}: TeacherMapCreatorModalProps) {
  const [draft, setDraft] = useState<HistoricalMapStory>(() =>
    initialStory ? JSON.parse(JSON.stringify(initialStory)) : createBlankStory(),
  );
  const [activeTab, setActiveTab] = useState<'info' | 'landmarks' | 'stages' | 'legend' | 'tasks'>('info');
  const [selectedLandmarkId, setSelectedLandmarkId] = useState<string | null>(
    draft.landmarks[0]?.id ?? null,
  );
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [saving, setSaving] = useState(false);

  const lessonsForGrade = useMemo(
    () => ALL_LESSONS.filter((l) => l.grade === draft.grade),
    [draft.grade],
  );

  const currentStage: HistoricalMapStage = draft.stages[activeStageIdx] ?? draft.stages[0];
  const selectedLandmark = draft.landmarks.find((l) => l.id === selectedLandmarkId) ?? draft.landmarks[0];

  const handleUploadBg = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, customBackgroundImage: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadLandmarkImage = (landmarkId: string, file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({
          ...prev,
          landmarks: prev.landmarks.map((l) =>
            l.id === landmarkId ? { ...l, imageUrl: reader.result as string } : l,
          ),
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleMoveStageOrder = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= draft.stages.length) return;
    setDraft((prev) => {
      const next = [...prev.stages];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, stages: next.map((s, i) => ({ ...s, order: i + 1 })) };
    });
    setActiveStageIdx(target);
  };

  const handleRemoveStage = (idx: number) => {
    if (draft.stages.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      stages: prev.stages.filter((_, i) => i !== idx).map((s, i) => ({ ...s, order: i + 1 })),
    }));
    setActiveStageIdx((prev) => Math.max(0, Math.min(prev, draft.stages.length - 2)));
  };

  const handleAddLandmarkAt = (coords: [number, number]) => {
    const nextNum = draft.landmarks.length + 1;
    const newLm: HistoricalMapLandmark = {
      id: `lm-${Date.now()}-${nextNum}`,
      codeNumber: nextNum,
      name: `Địa danh số ${nextNum}`,
      coordinates: coords,
      layerType: 'events',
      yearLabel: currentStage?.yearLabel ?? `Mốc ${nextNum}`,
      summary: 'Tóm tắt sự kiện tại địa danh này.',
      detail: 'Nội dung chi tiết và tư liệu lịch sử gắn với địa danh.',
      narrationText: `Thuyết minh địa danh số ${nextNum}.`,
    };
    setDraft((prev) => {
      const landmarks = [...prev.landmarks, newLm];
      const stages = prev.stages.map((st, i) =>
        i >= activeStageIdx
          ? { ...st, visibleLandmarkIds: Array.from(new Set([...st.visibleLandmarkIds, newLm.id])) }
          : st,
      );
      return { ...prev, landmarks, stages };
    });
    setSelectedLandmarkId(newLm.id);
    setActiveTab('landmarks');
  };

  const handleMoveLandmark = (id: string, coords: [number, number]) => {
    setDraft((prev) => ({
      ...prev,
      landmarks: prev.landmarks.map((l) => (l.id === id ? { ...l, coordinates: coords } : l)),
    }));
  };

  const handleRemoveLandmark = (id: string) => {
    if (draft.landmarks.length <= 1) return;
    setDraft((prev) => {
      const remaining = prev.landmarks
        .filter((l) => l.id !== id)
        .map((l, idx) => ({ ...l, codeNumber: idx + 1 }));
      const stages = prev.stages.map((st) => ({
        ...st,
        visibleLandmarkIds: st.visibleLandmarkIds.filter((lid) => lid !== id),
        highlightLandmarkId: st.highlightLandmarkId === id ? remaining[0]?.id : st.highlightLandmarkId,
      }));
      return { ...prev, landmarks: remaining, stages };
    });
    setSelectedLandmarkId(null);
  };

  const handleAddStage = () => {
    const order = draft.stages.length + 1;
    const newStage: HistoricalMapStage = {
      id: `st-${Date.now()}-${order}`,
      order,
      yearLabel: `Giai đoạn ${order}`,
      title: `Giai đoạn ${order}: Diễn biến tiếp theo`,
      summary: 'Nhập tóm tắt diễn biến chính của giai đoạn này.',
      narrationText: `Lời dẫn trình chiếu cho giai đoạn ${order}.`,
      focusCenter: draft.landmarks[draft.landmarks.length - 1]?.coordinates ?? [106, 16],
      visibleLandmarkIds: draft.landmarks.map((l) => l.id),
      highlightLandmarkId: draft.landmarks[draft.landmarks.length - 1]?.id,
      activeRouteIds: [],
      activeZoneIds: [],
      keyTakeaway: 'Ghi nhớ trọng tâm của giai đoạn.',
    };
    setDraft((prev) => ({ ...prev, stages: [...prev.stages, newStage] }));
    setActiveStageIdx(draft.stages.length);
  };

  const handlePreviewAnimation = () => {
    if (previewPlaying || draft.stages.length < 2) return;
    setPreviewPlaying(true);
    let step = 0;
    setActiveStageIdx(0);
    const id = window.setInterval(() => {
      step++;
      if (step >= draft.stages.length) {
        window.clearInterval(id);
        setPreviewPlaying(false);
      } else {
        setActiveStageIdx(step);
      }
    }, 1800);
  };

  const handleSaveNow = async () => {
    setSaving(true);
    try {
      // Auto-build progression routes connecting sequential landmarks if none manually exist
      const autoRoutes =
        draft.landmarks.length >= 2
          ? draft.landmarks.slice(0, -1).map((lm, i) => ({
              id: `rt-auto-${i}`,
              label: `${lm.name} → ${draft.landmarks[i + 1].name}`,
              from: lm.coordinates,
              to: draft.landmarks[i + 1].coordinates,
              kind: 'progression' as const,
              color: '#15294B',
              dashed: i % 2 === 1,
              description: `Kết nối diễn biến từ ${lm.name} đến ${draft.landmarks[i + 1].name}.`,
            }))
          : [];

      const enriched: HistoricalMapStory = {
        ...draft,
        routes: autoRoutes,
        stages: draft.stages.map((st, idx) => ({
          ...st,
          order: idx + 1,
          activeRouteIds: autoRoutes.slice(0, idx + 1).map((r) => r.id),
        })),
        challenges:
          draft.landmarks.length >= 1
            ? [
                {
                  id: `ch-custom-${Date.now()}`,
                  kind: 'pinpoint_landmark',
                  prompt: `Nhấn chọn đúng vị trí của "${draft.landmarks[0].name}" trên bản đồ.`,
                  targetLandmarkId: draft.landmarks[0].id,
                  explanation: draft.landmarks[0].summary,
                  points: 10,
                },
              ]
            : [],
      };
      await onSave(enriched);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-[#FAF8F4] border border-stone-200 rounded-2xl w-full max-w-[1280px] max-h-[94vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Modal Header */}
        <div className="bg-white border-b border-stone-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase text-[#A67C37]">Công cụ giáo viên · Thiết kế trực quan</p>
            <h2 className="text-[20px] font-bold text-[#15294B]">
              Tạo bản đồ diễn biến sự kiện lịch sử tương tác
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePreviewAnimation}
              disabled={previewPlaying || draft.stages.length < 2}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 bg-[#FAF8F4] text-[#15294B] text-[15px] font-semibold flex items-center gap-1.5 disabled:opacity-45"
            >
              <Play className="w-4 h-4 text-[#A67C37]" />
              {previewPlaying ? 'Đang chạy thử...' : 'Xem trước hoạt cảnh'}
            </button>
            <button
              type="button"
              onClick={handleSaveNow}
              disabled={saving}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#15294B] text-white text-[15px] font-semibold flex items-center gap-1.5 hover:bg-[#1f3b6b]"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Đang lưu...' : 'Lưu bản đồ'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa sổ"
              className="w-11 h-11 rounded-xl border border-stone-300 bg-white flex items-center justify-center text-slate-700 hover:bg-stone-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Workspace Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Interactive Map Canvas */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-stone-200 rounded-xl px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {(Object.keys(SCOPE_PROJECTION_CONFIG) as MapRegionScope[]).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        scope: sc,
                        showVietnamIslands: sc === 'vietnam' || sc === 'sea',
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-[14px] font-semibold border ${
                      draft.scope === sc
                        ? 'bg-[#15294B] text-white border-[#15294B]'
                        : 'bg-[#FAF8F4] text-slate-700 border-stone-200'
                    }`}
                  >
                    {SCOPE_PROJECTION_CONFIG[sc].label}
                  </button>
                ))}
              </div>
              <label className="min-h-[38px] px-3 py-1.5 rounded-lg border border-stone-300 bg-[#FAF8F4] text-[#15294B] text-[13.5px] font-semibold cursor-pointer inline-flex items-center gap-1.5 hover:border-[#A67C37]">
                <ImagePlus className="w-4 h-4 text-[#A67C37]" />
                {draft.customBackgroundImage ? 'Đổi ảnh nền bản đồ' : 'Tải ảnh nền bản đồ'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleUploadBg(e.target.files?.[0])}
                />
              </label>
            </div>

            <HistoricalMap2DCanvas
              story={draft}
              stage={currentStage}
              selectedLandmarkId={selectedLandmark?.id ?? null}
              onSelectLandmark={(lm) => {
                setSelectedLandmarkId(lm.id);
                setActiveTab('landmarks');
              }}
              activeLayers={DEFAULT_ACTIVE_LAYERS}
              showLabels={true}
              zoomLevel={1}
              editable={true}
              onCanvasClickCoords={handleAddLandmarkAt}
              onMoveLandmark={handleMoveLandmark}
            />

            {/* Stage Selector Strip */}
            <div className="bg-white border border-stone-200 rounded-xl p-3 flex flex-wrap items-center gap-2">
              <span className="text-[14px] font-bold text-[#15294B]">Giai đoạn xem trước:</span>
              {draft.stages.map((st, i) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setActiveStageIdx(i)}
                  className={`px-3 py-1.5 rounded-lg text-[14px] font-semibold border ${
                    i === activeStageIdx
                      ? 'bg-[#15294B] text-white border-[#15294B]'
                      : 'bg-[#FAF8F4] text-slate-700 border-stone-200'
                  }`}
                >
                  {i + 1}. {st.yearLabel}
                </button>
              ))}
              <button
                type="button"
                onClick={handleAddStage}
                className="px-3 py-1.5 rounded-lg text-[14px] font-semibold border border-dashed border-[#A67C37] text-[#15294B] inline-flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> Thêm giai đoạn
              </button>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-4 flex flex-col gap-4">
            <div className="grid grid-cols-5 gap-1 bg-[#FAF8F4] p-1 rounded-xl border border-stone-200">
              {(
                [
                  { id: 'info', label: 'Thông tin' },
                  { id: 'landmarks', label: `Địa danh (${draft.landmarks.length})` },
                  { id: 'stages', label: `Giai đoạn (${draft.stages.length})` },
                  { id: 'legend', label: `Chú giải (${draft.legend.length})` },
                  { id: 'tasks', label: 'Nhiệm vụ' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`min-h-[40px] px-1.5 py-1.5 rounded-lg text-[13px] font-semibold ${
                    activeTab === t.id ? 'bg-[#15294B] text-white' : 'text-slate-700 hover:bg-stone-200/60'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {activeTab === 'info' && (
              <div className="space-y-3 text-[14.5px]">
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="font-semibold text-[#15294B]">Khối lớp</span>
                    <select
                      value={draft.grade}
                      onChange={(e) => {
                        const g = Number(e.target.value) as GradeLevel;
                        const firstL = ALL_LESSONS.find((l) => l.grade === g);
                        setDraft((prev) => ({
                          ...prev,
                          grade: g,
                          lessonId: firstL?.id ?? prev.lessonId,
                          lessonTitle: firstL?.title ?? prev.lessonTitle,
                          themeTitle: firstL?.themeTitle ?? prev.themeTitle,
                        }));
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl border border-stone-300 bg-white"
                    >
                      <option value={10}>Lớp 10</option>
                      <option value={11}>Lớp 11</option>
                      <option value={12}>Lớp 12</option>
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="font-semibold text-[#15294B]">Loại bản đồ</span>
                    <select
                      value={draft.mapCategory}
                      onChange={(e) => {
                        const found = MAP_CATEGORY_OPTIONS.find((o) => o.value === e.target.value);
                        setDraft((prev) => ({
                          ...prev,
                          mapCategory: (found?.value ?? 'event_progression') as HistoricalMapStory['mapCategory'],
                          mapCategoryLabel: found?.label ?? prev.mapCategoryLabel,
                        }));
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl border border-stone-300 bg-white"
                    >
                      {MAP_CATEGORY_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="font-semibold text-[#15294B]">Bài học liên kết (GDPT 2018)</span>
                  <select
                    value={draft.lessonId}
                    onChange={(e) => {
                      const found = lessonsForGrade.find((l) => l.id === e.target.value);
                      if (found) {
                        setDraft((prev) => ({
                          ...prev,
                          lessonId: found.id,
                          lessonTitle: found.title,
                          themeTitle: found.themeTitle,
                        }));
                      }
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-stone-300 bg-white"
                  >
                    {lessonsForGrade.map((l) => (
                      <option key={l.id} value={l.id}>
                        Bài {l.lessonNumber}: {l.title}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-[#15294B]">Tên sự kiện / Tiêu đề bản đồ</span>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-stone-300 bg-white"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-[#15294B]">Khoảng thời gian</span>
                  <input
                    type="text"
                    value={draft.timeRange}
                    onChange={(e) => setDraft((prev) => ({ ...prev, timeRange: e.target.value }))}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-stone-300 bg-white"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-[#15294B]">Bối cảnh lịch sử</span>
                  <textarea
                    rows={2}
                    value={draft.context}
                    onChange={(e) => setDraft((prev) => ({ ...prev, context: e.target.value }))}
                    className="w-full p-2.5 rounded-xl border border-stone-300 bg-white"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-[#15294B]">Kết quả & Ý nghĩa lịch sử</span>
                  <textarea
                    rows={2}
                    value={draft.significance}
                    onChange={(e) => setDraft((prev) => ({ ...prev, significance: e.target.value }))}
                    className="w-full p-2.5 rounded-xl border border-stone-300 bg-white"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-[#15294B]">Nguồn tư liệu đối chiếu</span>
                  <input
                    type="text"
                    value={draft.sourceRef}
                    onChange={(e) => setDraft((prev) => ({ ...prev, sourceRef: e.target.value }))}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-stone-300 bg-white"
                  />
                </label>
              </div>
            )}

            {activeTab === 'landmarks' && (
              <div className="space-y-3 text-[14.5px]">
                <p className="text-slate-600">
                  Nhấn trực tiếp vào bất kì vị trí nào trên bản đồ bên trái để thêm địa danh mới, hoặc kéo thả điểm số để chỉnh tọa độ.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {draft.landmarks.map((lm) => (
                    <button
                      key={lm.id}
                      type="button"
                      onClick={() => setSelectedLandmarkId(lm.id)}
                      className={`px-3 py-1.5 rounded-lg text-[13.5px] font-semibold border ${
                        selectedLandmark?.id === lm.id
                          ? 'bg-[#15294B] text-white border-[#15294B]'
                          : 'bg-[#FAF8F4] text-slate-700 border-stone-200'
                      }`}
                    >
                      {lm.codeNumber}. {lm.name.slice(0, 18)}
                    </button>
                  ))}
                </div>

                {selectedLandmark && (
                  <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#15294B]">Chỉnh sửa điểm số {selectedLandmark.codeNumber}</span>
                      {draft.landmarks.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveLandmark(selectedLandmark.id)}
                          className="text-rose-700 text-[13.5px] font-semibold inline-flex items-center gap-1 hover:underline"
                        >
                          <Trash2 className="w-4 h-4" /> Xóa điểm
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={selectedLandmark.name}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          landmarks: prev.landmarks.map((l) =>
                            l.id === selectedLandmark.id ? { ...l, name: e.target.value } : l,
                          ),
                        }))
                      }
                      placeholder="Tên địa danh"
                      className="w-full min-h-[40px] px-3 rounded-lg border border-stone-300 bg-white"
                    />
                    <input
                      type="text"
                      value={selectedLandmark.yearLabel}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          landmarks: prev.landmarks.map((l) =>
                            l.id === selectedLandmark.id ? { ...l, yearLabel: e.target.value } : l,
                          ),
                        }))
                      }
                      placeholder="Mốc thời gian (VD: 30/4/1975)"
                      className="w-full min-h-[40px] px-3 rounded-lg border border-stone-300 bg-white"
                    />
                    <textarea
                      rows={2}
                      value={selectedLandmark.detail}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          landmarks: prev.landmarks.map((l) =>
                            l.id === selectedLandmark.id
                              ? { ...l, detail: e.target.value, summary: e.target.value.slice(0, 120) }
                              : l,
                          ),
                        }))
                      }
                      placeholder="Nội dung lịch sử, sự kiện gắn với địa danh..."
                      className="w-full p-2.5 rounded-lg border border-stone-300 bg-white"
                    />
                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                      <label className="min-h-[38px] px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-[#15294B] text-[13.5px] font-semibold cursor-pointer inline-flex items-center gap-1.5 hover:border-[#A67C37]">
                        <ImagePlus className="w-4 h-4 text-[#A67C37]" />
                        {selectedLandmark.imageUrl ? 'Đổi ảnh địa danh' : 'Chèn ảnh minh họa địa danh'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadLandmarkImage(selectedLandmark.id, e.target.files?.[0])}
                        />
                      </label>
                      {selectedLandmark.imageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              landmarks: prev.landmarks.map((l) =>
                                l.id === selectedLandmark.id ? { ...l, imageUrl: undefined } : l,
                              ),
                            }))
                          }
                          className="text-rose-700 text-[13px] font-semibold hover:underline"
                        >
                          Gỡ ảnh
                        </button>
                      )}
                    </div>
                    {selectedLandmark.imageUrl && (
                      <img
                        src={selectedLandmark.imageUrl}
                        alt={selectedLandmark.name}
                        className="w-full h-32 object-cover rounded-lg border border-stone-200"
                      />
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'stages' && currentStage && (
              <div className="space-y-3 text-[14.5px]">
                <div className="flex items-center justify-between gap-2 bg-[#FAF8F4] border border-stone-200 rounded-xl px-3 py-2">
                  <span className="font-bold text-[#15294B]">
                    Thứ tự xuất hiện: Giai đoạn {activeStageIdx + 1}/{draft.stages.length}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={activeStageIdx === 0}
                      onClick={() => handleMoveStageOrder(activeStageIdx, -1)}
                      aria-label="Đưa giai đoạn lên trước"
                      className="w-9 h-9 rounded-lg border border-stone-300 bg-white flex items-center justify-center disabled:opacity-35"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={activeStageIdx === draft.stages.length - 1}
                      onClick={() => handleMoveStageOrder(activeStageIdx, 1)}
                      aria-label="Đưa giai đoạn xuống sau"
                      className="w-9 h-9 rounded-lg border border-stone-300 bg-white flex items-center justify-center disabled:opacity-35"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    {draft.stages.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveStage(activeStageIdx)}
                        aria-label="Xóa giai đoạn này"
                        className="w-9 h-9 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                <label className="block space-y-1">
                  <span className="font-semibold text-[#15294B]">Mốc thời gian giai đoạn {activeStageIdx + 1}</span>
                  <input
                    type="text"
                    value={currentStage.yearLabel}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        stages: prev.stages.map((s, idx) =>
                          idx === activeStageIdx ? { ...s, yearLabel: e.target.value } : s,
                        ),
                      }))
                    }
                    className="w-full min-h-[40px] px-3 rounded-lg border border-stone-300 bg-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-[#15294B]">Tiêu đề giai đoạn</span>
                  <input
                    type="text"
                    value={currentStage.title}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        stages: prev.stages.map((s, idx) =>
                          idx === activeStageIdx ? { ...s, title: e.target.value } : s,
                        ),
                      }))
                    }
                    className="w-full min-h-[40px] px-3 rounded-lg border border-stone-300 bg-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-[#15294B]">Lời dẫn thuyết minh</span>
                  <textarea
                    rows={3}
                    value={currentStage.narrationText}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        stages: prev.stages.map((s, idx) =>
                          idx === activeStageIdx
                            ? { ...s, narrationText: e.target.value, summary: e.target.value }
                            : s,
                        ),
                      }))
                    }
                    className="w-full p-2.5 rounded-lg border border-stone-300 bg-white"
                  />
                </label>

                <div className="space-y-1.5">
                  <span className="font-semibold text-[#15294B] block">Địa danh hiển thị ở giai đoạn này</span>
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {draft.landmarks.map((lm) => {
                      const checked = currentStage.visibleLandmarkIds.includes(lm.id);
                      return (
                        <label key={lm.id} className="flex items-center gap-2 text-[14px] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setDraft((prev) => ({
                                ...prev,
                                stages: prev.stages.map((s, idx) => {
                                  if (idx !== activeStageIdx) return s;
                                  const nextIds = checked
                                    ? s.visibleLandmarkIds.filter((x) => x !== lm.id)
                                    : [...s.visibleLandmarkIds, lm.id];
                                  return { ...s, visibleLandmarkIds: nextIds };
                                }),
                              }))
                            }
                            className="accent-[#15294B]"
                          />
                          <span>
                            {lm.codeNumber}. {lm.name}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'legend' && (
              <div className="space-y-3 text-[14.5px]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#15294B]">Chú giải bản đồ</span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        legend: [
                          ...prev.legend,
                          {
                            id: `lg-${Date.now()}`,
                            symbol: 'dot',
                            color: '#15294B',
                            label: `Kí hiệu chú giải ${prev.legend.length + 1}`,
                          },
                        ],
                      }))
                    }
                    className="px-3 py-1.5 rounded-lg border border-stone-300 bg-[#FAF8F4] text-[#15294B] font-semibold inline-flex items-center gap-1"
                  >
                    <Plus className="w-4 h-4" /> Thêm chú giải
                  </button>
                </div>
                <div className="space-y-2 max-h-[360px] overflow-y-auto">
                  {draft.legend.map((lg, i) => (
                    <div
                      key={lg.id}
                      className="p-2.5 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={lg.color}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              legend: prev.legend.map((item, idx) =>
                                idx === i ? { ...item, color: e.target.value } : item,
                              ),
                            }))
                          }
                          aria-label="Màu kí hiệu"
                          className="w-9 h-9 rounded-lg border border-stone-300 bg-white cursor-pointer shrink-0"
                        />
                        <select
                          value={lg.symbol}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              legend: prev.legend.map((item, idx) =>
                                idx === i
                                  ? { ...item, symbol: e.target.value as HistoricalMapLegendItem['symbol'] }
                                  : item,
                              ),
                            }))
                          }
                          className="min-h-[38px] px-2 rounded-lg border border-stone-300 bg-white text-[13.5px]"
                        >
                          <option value="dot">Điểm mốc</option>
                          <option value="line">Tuyến liền</option>
                          <option value="dashed">Tuyến nét đứt</option>
                          <option value="zone">Vùng không gian</option>
                          <option value="island">Quần đảo</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              legend: prev.legend.filter((_, idx) => idx !== i),
                            }))
                          }
                          aria-label="Xóa dòng chú giải"
                          className="ml-auto w-9 h-9 rounded-lg border border-rose-200 bg-white text-rose-700 flex items-center justify-center shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={lg.label}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            legend: prev.legend.map((item, idx) =>
                              idx === i ? { ...item, label: e.target.value } : item,
                            ),
                          }))
                        }
                        placeholder="Nội dung chú giải hiển thị trên bản đồ"
                        className="w-full min-h-[38px] px-2.5 rounded-lg border border-stone-300 bg-white"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'tasks' && (
              <div className="space-y-3 text-[14.5px]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#15294B]">Nhiệm vụ khám phá cho học sinh</span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        tasks: [
                          ...prev.tasks,
                          {
                            id: `tk-${Date.now()}`,
                            title: `Nhiệm vụ ${prev.tasks.length + 1}`,
                            instruction: 'Nhấn vào địa danh tương ứng trên bản đồ và trả lời câu hỏi.',
                            targetLandmarkId: prev.landmarks[0]?.id,
                            hint: 'Quan sát kĩ chú giải bản đồ.',
                          },
                        ],
                      }))
                    }
                    className="px-3 py-1.5 rounded-lg border border-stone-300 bg-[#FAF8F4] text-[#15294B] font-semibold inline-flex items-center gap-1"
                  >
                    <Plus className="w-4 h-4" /> Thêm nhiệm vụ
                  </button>
                </div>
                <div className="space-y-2.5 max-h-[360px] overflow-y-auto">
                  {draft.tasks.map((tk, i) => (
                    <div key={tk.id} className="p-3 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-2">
                      <input
                        type="text"
                        value={tk.title}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            tasks: prev.tasks.map((t, idx) => (idx === i ? { ...t, title: e.target.value } : t)),
                          }))
                        }
                        className="w-full min-h-[38px] px-2.5 rounded-lg border border-stone-300 bg-white font-semibold"
                      />
                      <textarea
                        rows={2}
                        value={tk.instruction}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            tasks: prev.tasks.map((t, idx) => (idx === i ? { ...t, instruction: e.target.value } : t)),
                          }))
                        }
                        className="w-full p-2 rounded-lg border border-stone-300 bg-white"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
