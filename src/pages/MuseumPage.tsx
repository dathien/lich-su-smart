import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  CheckCircle2,
  Columns2,
  Eye,
  Landmark,
  Maximize2,
  Puzzle,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MUSEUM_EXHIBITS, MUSEUM_GALLERIES } from '../data/museumData';
import { getScene3DById } from '../data/scenes3DData';
import { History3DViewport } from '../components/three/History3DViewport';
import { AudioManager } from '../services/audioManager';
import { useAppStore } from '../store/useAppStore';

type MuseumMode = 'explore' | 'compare' | 'match';

export function MuseumPage() {
  const { navigate } = useAppStore();
  const [mode, setMode] = useState<MuseumMode>('explore');
  const [galleryId, setGalleryId] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string>(MUSEUM_EXHIBITS[0].id);
  const [showInline3D, setShowInline3D] = useState(false);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [presentationMode, setPresentationMode] = useState(false);

  // Side-by-side comparison state
  const [compareLeftId, setCompareLeftId] = useState<string>(MUSEUM_EXHIBITS[0].id);
  const [compareRightId, setCompareRightId] = useState<string>(
    MUSEUM_EXHIBITS[1]?.id ?? MUSEUM_EXHIBITS[0].id,
  );

  // Artifact-to-civilization matching activity state
  const matchItems = useMemo(() => MUSEUM_EXHIBITS.slice(0, 6), []);
  const galleryTitleMap = useMemo(
    () => new Map(MUSEUM_GALLERIES.map((g) => [g.id, g.title])),
    [],
  );
  const [activeMatchExhibitId, setActiveMatchExhibitId] = useState<string | null>(
    matchItems[0]?.id ?? null,
  );
  const [matchedPairs, setMatchedPairs] = useState<Record<string, boolean>>({});
  const [matchFeedback, setMatchFeedback] = useState<string | null>(null);

  useEffect(() => {
    return AudioManager.subscribe(() => setIsSpeaking(AudioManager.getState().isSpeaking));
  }, []);

  const filtered = useMemo(() => {
    if (galleryId === 'all') return MUSEUM_EXHIBITS;
    return MUSEUM_EXHIBITS.filter((e) => e.galleryId === galleryId);
  }, [galleryId]);

  const active = filtered.find((e) => e.id === selectedId) ?? filtered[0] ?? MUSEUM_EXHIBITS[0];
  const compareLeft = MUSEUM_EXHIBITS.find((e) => e.id === compareLeftId) ?? MUSEUM_EXHIBITS[0];
  const compareRight =
    MUSEUM_EXHIBITS.find((e) => e.id === compareRightId) ??
    MUSEUM_EXHIBITS[1] ??
    MUSEUM_EXHIBITS[0];

  const handleSelect = (id: string) => {
    setSelectedId(id);
    setQuizChoice(null);
    setShowInline3D(false);
    AudioManager.stop();
  };

  const toggleRead = () => {
    if (isSpeaking) AudioManager.stop();
    else AudioManager.speak(`${active.name}. ${active.narration}`);
  };

  const uniqueOriginTargets = useMemo(() => {
    const shuffled = [...matchItems].map((m) => ({
      exhibitId: m.id,
      originLabel: `${m.origin} (${m.era})`,
      galleryLabel: galleryTitleMap.get(m.galleryId) ?? 'Phòng trưng bày lịch sử',
    }));
    // Deterministic reorder so items aren't aligned 1-to-1 by index
    return shuffled.sort((a, b) => a.originLabel.localeCompare(b.originLabel, 'vi'));
  }, [matchItems, galleryTitleMap]);

  const handleAttemptMatch = (targetExhibitId: string) => {
    if (!activeMatchExhibitId) return;
    if (activeMatchExhibitId === targetExhibitId) {
      const next = { ...matchedPairs, [activeMatchExhibitId]: true };
      setMatchedPairs(next);
      const matchedObj = matchItems.find((m) => m.id === activeMatchExhibitId);
      setMatchFeedback(`Chính xác! "${matchedObj?.name}" thuộc ${matchedObj?.origin} (${matchedObj?.era}).`);
      const nextUnmatched = matchItems.find((m) => !next[m.id]);
      setActiveMatchExhibitId(nextUnmatched?.id ?? null);
    } else {
      setMatchFeedback('Chưa khớp nền văn minh / niên đại. Hãy đọc gợi ý chất liệu của hiện vật và thử lại.');
    }
  };

  const matchedCount = Object.keys(matchedPairs).length;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
            Bảo tàng Lịch sử ảo · {MUSEUM_GALLERIES.length} phòng trưng bày chuyên đề
          </p>
          <h1 className="font-serif text-[22px] sm:text-[26px] font-bold text-[#15294B] mt-1">
            Không gian Di sản & Hiện vật Lịch sử
          </h1>
          <p className="text-[15px] text-slate-600 mt-1">
            Tham quan hiện vật khảo cổ với mô phỏng trực quan tích hợp, so sánh song song 2 hiện vật và thực hành ghép hiện vật với nền văn minh.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
          <button
            type="button"
            onClick={() => setMode('explore')}
            className={`px-3.5 py-2 rounded-xl text-sm font-semibold border flex items-center gap-1.5 ${
              mode === 'explore'
                ? 'bg-[#15294B] text-white border-[#15294B]'
                : 'bg-[#FAF8F4] text-[#15294B] border-stone-200 hover:border-[#A67C37]'
            }`}
          >
            <Eye className="w-4 h-4" />
            Tham quan
          </button>
          <button
            type="button"
            onClick={() => setMode('compare')}
            className={`px-3.5 py-2 rounded-xl text-sm font-semibold border flex items-center gap-1.5 ${
              mode === 'compare'
                ? 'bg-[#15294B] text-white border-[#15294B]'
                : 'bg-[#FAF8F4] text-[#15294B] border-stone-200 hover:border-[#A67C37]'
            }`}
          >
            <Columns2 className="w-4 h-4" />
            So sánh 2 hiện vật
          </button>
          <button
            type="button"
            onClick={() => setMode('match')}
            className={`px-3.5 py-2 rounded-xl text-sm font-semibold border flex items-center gap-1.5 ${
              mode === 'match'
                ? 'bg-[#A67C37] text-white border-[#A67C37]'
                : 'bg-[#FAF8F4] text-[#15294B] border-stone-200 hover:border-[#A67C37]'
            }`}
          >
            <Puzzle className="w-4 h-4" />
            Ghép hiện vật – Văn minh
          </button>
          {mode === 'explore' && (
            <button
              type="button"
              onClick={() => setPresentationMode((v) => !v)}
              className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-[#15294B] text-sm font-semibold hover:border-[#A67C37] flex items-center gap-1.5"
            >
              <Maximize2 className="w-4 h-4 text-[#A67C37]" />
              {presentationMode ? 'Thoát trình chiếu' : 'Trình chiếu'}
            </button>
          )}
        </div>
      </div>

      {/* MODE 1: EXPLORE WITH INLINE 3D/2D */}
      {mode === 'explore' && (
        <>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setGalleryId('all')}
              className={`px-3.5 py-2 rounded-xl text-sm font-semibold border ${
                galleryId === 'all'
                  ? 'bg-[#15294B] text-white border-[#15294B]'
                  : 'bg-white text-slate-700 border-stone-200 hover:border-[#A67C37]'
              }`}
            >
              Tất cả ({MUSEUM_EXHIBITS.length})
            </button>
            {MUSEUM_GALLERIES.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGalleryId(g.id)}
                className={`px-3.5 py-2 rounded-xl text-sm font-semibold border ${
                  galleryId === g.id
                    ? 'bg-[#15294B] text-white border-[#15294B]'
                    : 'bg-white text-slate-700 border-stone-200 hover:border-[#A67C37]'
                }`}
              >
                {g.title}
              </button>
            ))}
          </div>

          <div className={`grid grid-cols-1 ${presentationMode ? '' : 'lg:grid-cols-12'} gap-6`}>
            {!presentationMode && (
              <aside className="lg:col-span-4 space-y-2.5 max-h-[720px] overflow-y-auto pr-1">
                {filtered.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-all ${
                      item.id === active.id
                        ? 'bg-[#15294B] text-white border-[#15294B] shadow-md'
                        : 'bg-white text-slate-800 border-stone-200 hover:border-[#A67C37]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-xs font-semibold ${item.id === active.id ? 'text-[#E5C57B]' : 'text-[#A67C37]'}`}>
                        {item.era} · {item.material}
                      </p>
                      {item.scene3DId && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-[#E5C57B]">
                          Mô phỏng
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold mt-1">{item.name}</h3>
                    <p className={`text-xs mt-1 line-clamp-2 ${item.id === active.id ? 'text-slate-200' : 'text-slate-500'}`}>
                      {item.origin}
                    </p>
                  </button>
                ))}
              </aside>
            )}

            {/* Active Exhibit Display */}
            <div className={presentationMode ? 'space-y-6' : 'lg:col-span-8 space-y-6'}>
              <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
                {showInline3D && active.scene3DId ? (
                  <div className="p-4 bg-[#FAF8F4] border-b border-stone-200 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#A67C37]">
                        Mô phỏng trực quan ngay trong bảo tàng
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowInline3D(false)}
                        className="text-sm font-semibold text-[#15294B] hover:underline"
                      >
                        Quay lại ảnh hiện vật
                      </button>
                    </div>
                    <History3DViewport sceneConfig={getScene3DById(active.scene3DId)} compact />
                  </div>
                ) : (
                  active.imageUrl && (
                    <div className="h-[260px] sm:h-[320px] bg-stone-100 relative overflow-hidden">
                      <img
                        src={active.imageUrl}
                        alt={active.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )
                )}

                <div className="p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37] flex items-center gap-1.5">
                        <Landmark className="w-3.5 h-3.5" />
                        {active.era} · {active.origin}
                      </p>
                      <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#15294B] mt-1">
                        {active.name}
                      </h2>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={toggleRead}
                        className={`min-h-[44px] px-4 py-2 rounded-xl text-[15px] font-semibold border flex items-center gap-1.5 ${
                          isSpeaking
                            ? 'bg-[#A67C37] text-white border-[#A67C37]'
                            : 'bg-[#FAF8F4] text-[#15294B] border-stone-300 hover:border-[#A67C37]'
                        }`}
                      >
                        {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                        {isSpeaking ? 'Dừng thuyết minh' : 'Nghe thuyết minh'}
                      </button>
                      {active.scene3DId && (
                        <>
                          <button
                            type="button"
                            onClick={() => setShowInline3D((v) => !v)}
                            className={`min-h-[44px] px-4 py-2 rounded-xl text-[15px] font-semibold border flex items-center gap-1.5 ${
                              showInline3D
                                ? 'bg-[#A67C37] text-white border-[#A67C37]'
                                : 'bg-amber-50 text-[#15294B] border-amber-300 hover:bg-amber-100'
                            }`}
                          >
                            <Box className="w-4 h-4" />
                            {showInline3D ? 'Ẩn mô phỏng tại chỗ' : 'Khám phá tại chỗ'}
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('explore-3d', { sceneId: active.scene3DId })}
                            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#15294B] text-white text-[15px] font-semibold hover:bg-[#1f3b6b] flex items-center gap-1.5"
                          >
                            <Maximize2 className="w-4 h-4 text-[#E5C57B]" />
                            Mở Phòng khám phá
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[15px]">
                    <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Chất liệu & Đặc điểm</p>
                      <p className="font-semibold text-[#15294B] mt-1">{active.material}</p>
                      <p className="text-slate-700 mt-1.5 leading-relaxed">{active.characteristics}</p>
                    </div>
                    <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Giá trị lịch sử – văn hóa</p>
                      <p className="text-slate-700 mt-1.5 leading-relaxed">{active.historicalValue}</p>
                      <p className="text-xs text-slate-500 mt-2">Nguồn: {active.sourceRef}</p>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-stone-50 border border-stone-200">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#A67C37] mb-1">
                      Lời bình bảo tàng
                    </p>
                    <p className="text-[15px] italic text-slate-700 leading-relaxed">“{active.narration}”</p>
                  </div>

                  {/* Discovery Quiz */}
                  <div className="p-5 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#15294B]">
                      Câu hỏi khám phá hiện vật
                    </p>
                    <p className="text-[15px] font-bold text-[#15294B]">{active.discoveryQuestion.question}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {active.discoveryQuestion.options.map((opt, idx) => {
                        const chosen = quizChoice === idx;
                        const right = idx === active.discoveryQuestion.correctIndex;
                        let cls = 'bg-white border-stone-200 text-slate-800 hover:border-[#15294B]';
                        if (quizChoice !== null) {
                          if (right) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
                          else if (chosen) cls = 'bg-rose-50 border-rose-400 text-rose-900';
                        }
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setQuizChoice(idx)}
                            className={`text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${cls}`}
                          >
                            {String.fromCharCode(65 + idx)}. {opt}
                          </button>
                        );
                      })}
                    </div>
                    {quizChoice !== null && (
                      <p className="text-sm text-slate-700">
                        <strong>Giải thích:</strong> {active.discoveryQuestion.explanation}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* MODE 2: COMPARE 2 ARTIFACTS SIDE-BY-SIDE */}
      {mode === 'compare' && (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-bold text-[#15294B]">
                So sánh đối chiếu 2 hiện vật / di sản lịch sử
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Chọn 2 hiện vật bất kì để đối chiếu niên đại, chất liệu, kĩ thuật chế tác và giá trị văn minh.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { label: 'Hiện vật A', value: compareLeftId, onChange: setCompareLeftId, item: compareLeft },
              { label: 'Hiện vật B', value: compareRightId, onChange: setCompareRightId, item: compareRight },
            ].map((col) => (
              <div key={col.label} className="rounded-2xl border border-stone-200 bg-[#FAF8F4] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#A67C37]">{col.label}</span>
                  <select
                    value={col.value}
                    onChange={(e) => col.onChange(e.target.value)}
                    className="flex-1 max-w-[260px] text-sm font-semibold border border-stone-300 rounded-lg px-2.5 py-1.5 bg-white text-[#15294B]"
                  >
                    {MUSEUM_EXHIBITS.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.name}
                      </option>
                    ))}
                  </select>
                </div>

                {col.item.imageUrl && (
                  <div className="h-44 rounded-xl overflow-hidden bg-stone-200">
                    <img src={col.item.imageUrl} alt={col.item.name} className="w-full h-full object-cover" />
                  </div>
                )}

                <h3 className="font-serif text-lg font-bold text-[#15294B]">{col.item.name}</h3>
                <dl className="space-y-2 text-sm">
                  <div className="bg-white rounded-lg p-3 border border-stone-200">
                    <dt className="text-xs font-bold text-slate-500 uppercase">Niên đại & Nguồn gốc</dt>
                    <dd className="text-[#15294B] font-semibold mt-0.5">
                      {col.item.era} · {col.item.origin}
                    </dd>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-stone-200">
                    <dt className="text-xs font-bold text-slate-500 uppercase">Chất liệu & Đặc điểm</dt>
                    <dd className="text-slate-700 mt-0.5">
                      <strong>{col.item.material}:</strong> {col.item.characteristics}
                    </dd>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-stone-200">
                    <dt className="text-xs font-bold text-slate-500 uppercase">Giá trị lịch sử – văn hóa</dt>
                    <dd className="text-slate-700 mt-0.5">{col.item.historicalValue}</dd>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-stone-200">
                    <dt className="text-xs font-bold text-slate-500 uppercase">Nguồn đối chiếu</dt>
                    <dd className="text-xs text-slate-600 mt-0.5">{col.item.sourceRef}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODE 3: INTERACTIVE ARTIFACT-CIVILIZATION MATCHING */}
      {mode === 'match' && (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-bold text-[#15294B]">
                Thực hành: Ghép hiện vật với nền văn minh & niên đại
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Bước 1: Chọn một hiện vật ở cột trái. Bước 2: Nhấn vào nguồn gốc / nền văn minh tương ứng ở cột phải.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold text-[#15294B] tabular-nums">
                Đã ghép đúng: {matchedCount}/{matchItems.length}
              </span>
              <button
                type="button"
                onClick={() => {
                  setMatchedPairs({});
                  setActiveMatchExhibitId(matchItems[0]?.id ?? null);
                  setMatchFeedback(null);
                }}
                className="px-3 py-1.5 rounded-lg border border-stone-200 bg-[#FAF8F4] text-xs font-semibold text-[#15294B] hover:border-[#A67C37] flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Làm lại
              </button>
            </div>
          </div>

          {matchFeedback && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-sm text-[#15294B] font-medium">
              {matchFeedback}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                1. Chọn hiện vật trưng bày
              </p>
              {matchItems.map((item) => {
                const isDone = Boolean(matchedPairs[item.id]);
                const isSelected = activeMatchExhibitId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={isDone}
                    onClick={() => setActiveMatchExhibitId(item.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-all ${
                      isDone
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900 opacity-85'
                        : isSelected
                          ? 'bg-[#15294B] text-white border-[#15294B] shadow-sm'
                          : 'bg-[#FAF8F4] text-slate-800 border-stone-200 hover:border-[#A67C37]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm">{item.name}</span>
                      {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                    </div>
                    <p className={`text-xs mt-1 ${isSelected ? 'text-slate-200' : 'text-slate-600'}`}>
                      Chất liệu: {item.material}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                2. Ghép với nền văn minh & niên đại
              </p>
              {uniqueOriginTargets.map((target) => {
                const isDone = Boolean(matchedPairs[target.exhibitId]);
                return (
                  <button
                    key={target.exhibitId}
                    type="button"
                    disabled={isDone || !activeMatchExhibitId}
                    onClick={() => handleAttemptMatch(target.exhibitId)}
                    className={`w-full text-left p-4 rounded-xl border transition-all ${
                      isDone
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-white text-slate-800 border-stone-200 hover:border-[#15294B] hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#A67C37]">{target.galleryLabel}</p>
                    <p className="text-sm font-bold text-[#15294B] mt-0.5">{target.originLabel}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

