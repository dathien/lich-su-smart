import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, BookOpen, Box, Columns2, Download, ListOrdered, Maximize2, Search } from 'lucide-react';
import { TIMELINE_EVENTS } from '../data/timelineData';
import { exportTimelineHtml } from '../engines/scormAndHtmlExportEngine';
import { useAppStore } from '../store/useAppStore';
import { PageHeaderSection } from '../components/common/AppLayoutPrimitives';
import type { GradeLevel, TimelineEvent } from '../types/history';

export function TimelinePage() {
  const { navigate } = useAppStore();
  const [scope, setScope] = useState<'all' | 'vietnam' | 'world'>('all');
  const [grade, setGrade] = useState<GradeLevel | 'all'>('all');
  const [mode, setMode] = useState<'chronological' | 'parallel' | 'exercise'>('chronological');
  const [query, setQuery] = useState('');
  const [presentation, setPresentation] = useState(false);

  const sorted = useMemo(() => {
    return [...TIMELINE_EVENTS]
      .filter((e) => {
        if (scope !== 'all' && e.scope !== scope) return false;
        if (grade !== 'all' && e.grade !== grade) return false;
        if (!query.trim()) return true;
        const q = query.toLowerCase();
        return (
          e.title.toLowerCase().includes(q) ||
          e.yearDisplay.toLowerCase().includes(q) ||
          e.summary.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.year - b.year);
  }, [scope, grade, query]);

  const [selected, setSelected] = useState<TimelineEvent | null>(sorted[0] ?? null);

  // Ordering exercise state (6 iconic Vietnam/World events)
  const exerciseBase = useMemo(
    () =>
      [...TIMELINE_EVENTS]
        .filter((e) => !e.isApproximate)
        .slice(0, 6)
        .sort((a, b) => a.year - b.year),
    [],
  );
  const [userOrder, setUserOrder] = useState<TimelineEvent[]>(() =>
    [...exerciseBase].sort((a, b) => a.title.localeCompare(b.title, 'vi')),
  );
  const [orderChecked, setOrderChecked] = useState(false);

  const moveOrder = (idx: number, delta: -1 | 1) => {
    const t = idx + delta;
    if (t < 0 || t >= userOrder.length) return;
    const next = [...userOrder];
    [next[idx], next[t]] = [next[t], next[idx]];
    setUserOrder(next);
    setOrderChecked(false);
  };

  const correctPositions = userOrder.filter((ev, i) => ev.id === exerciseBase[i]?.id).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeaderSection
        eyebrow="Trục thời gian lịch sử thống nhất (TCN – SCN)"
        title="Dòng thời gian Lịch sử Việt Nam & Thế giới"
        description="Theo dõi diễn tiến lịch sử liên tục, đối chiếu song song sự kiện Việt Nam – Thế giới cùng thời kì và thực hành sắp xếp niên đại."
        actions={
          <>
            <button
              type="button"
              onClick={() => setMode('chronological')}
              className={`app-btn px-3.5 py-2 min-h-[42px] rounded-xl text-[15px] font-semibold border ${
                mode === 'chronological' ? 'bg-[#15294B] text-white border-[#15294B]' : 'bg-[#FAF8F4] text-[#15294B] border-stone-200'
              }`}
            >
              Trục thời gian
            </button>
            <button
              type="button"
              onClick={() => setMode('parallel')}
              className={`app-btn px-3.5 py-2 min-h-[42px] rounded-xl text-[15px] font-semibold border flex items-center gap-1.5 ${
                mode === 'parallel' ? 'bg-[#15294B] text-white border-[#15294B]' : 'bg-[#FAF8F4] text-[#15294B] border-stone-200'
              }`}
            >
              <Columns2 className="w-4 h-4 shrink-0" />
              Song song VN – Thế giới
            </button>
            <button
              type="button"
              onClick={() => setMode('exercise')}
              className={`app-btn px-3.5 py-2 min-h-[42px] rounded-xl text-[15px] font-semibold border flex items-center gap-1.5 ${
                mode === 'exercise' ? 'bg-[#A67C37] text-white border-[#A67C37]' : 'bg-[#FAF8F4] text-[#15294B] border-stone-200'
              }`}
            >
              <ListOrdered className="w-4 h-4 shrink-0" />
              Bài tập sắp xếp
            </button>
            <button
              type="button"
              onClick={() =>
                exportTimelineHtml(
                  sorted,
                  grade === 'all'
                    ? 'Dòng thời gian Lịch sử THPT 10–11–12'
                    : `Dòng thời gian Lịch sử Lớp ${grade}`,
                )
              }
              className="app-btn px-3.5 py-2 min-h-[42px] rounded-xl text-[15px] font-semibold border border-stone-200 bg-white text-[#15294B] hover:border-[#A67C37] flex items-center gap-1.5"
            >
              <Download className="w-4 h-4 text-[#A67C37] shrink-0" />
              Tải HTML
            </button>
            <button
              type="button"
              onClick={() => setPresentation((p) => !p)}
              className="app-btn px-3.5 py-2 min-h-[42px] rounded-xl text-[15px] font-semibold border border-stone-200 bg-white text-slate-700 hover:bg-stone-50 flex items-center gap-1.5"
            >
              <Maximize2 className="w-4 h-4 shrink-0" />
              {presentation ? 'Thoát trình chiếu' : 'Trình chiếu'}
            </button>
          </>
        }
      />

      {/* Filters */}
      {mode !== 'exercise' && (
        <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'vietnam', 'world'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setScope(s)}
                className={`app-btn px-3 py-1.5 rounded-lg text-[15px] font-medium border ${
                  scope === s ? 'bg-[#15294B] text-white border-[#15294B]' : 'bg-[#FAF8F4] text-slate-700 border-stone-200'
                }`}
              >
                {s === 'all' ? 'Tất cả phạm vi' : s === 'vietnam' ? 'Lịch sử Việt Nam' : 'Lịch sử Thế giới'}
              </button>
            ))}
            <span className="mx-1 text-stone-300">|</span>
            {(['all', 10, 11, 12] as const).map((g) => (
              <button
                key={String(g)}
                type="button"
                onClick={() => setGrade(g)}
                className={`app-btn px-3 py-1.5 rounded-lg text-[15px] font-medium border ${
                  grade === g ? 'bg-[#A67C37] text-white border-[#A67C37]' : 'bg-white text-slate-700 border-stone-200'
                }`}
              >
                {g === 'all' ? 'Cả 3 khối' : `Lớp ${g}`}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm sự kiện, năm..."
              className="pl-9 pr-3 py-1.5 rounded-lg border border-stone-300 text-sm bg-white"
            />
          </div>
        </div>
      )}

      {/* Chronological View */}
      {mode === 'chronological' && (
        <div className={`grid grid-cols-1 ${presentation ? '' : 'lg:grid-cols-12'} gap-6`}>
          <div className={presentation ? 'space-y-4' : 'lg:col-span-7 space-y-3'}>
            {sorted.map((ev) => {
              const isSel = selected?.id === ev.id;
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setSelected(ev)}
                  className={`w-full text-left p-5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-start gap-4 ${
isSel
? 'bg-[#15294B] text-white border-[#15294B] shadow-md'
: 'bg-white text-slate-800 border-stone-200 hover:border-[#A67C37]'
}`}
                >
                  <div className="sm:w-36 shrink-0">
                    <p className={`text-sm font-bold tabular-nums ${isSel ? 'text-[#E5C57B]' : 'text-[#A67C37]'}`}>
                      {ev.yearDisplay}
                    </p>
                    <p className={`text-xs mt-0.5 ${isSel ? 'text-slate-300' : 'text-slate-500'}`}>
                      {ev.scope === 'vietnam' ? 'Việt Nam' : 'Thế giới'} · Lớp {ev.grade}
                    </p>
                  </div>
                  <div className="flex-1">
                    <h3 className={`font-bold ${presentation ? 'text-xl' : 'text-base'}`}>{ev.title}</h3>
                    <p className={`mt-1 leading-relaxed ${presentation ? 'text-base' : 'text-sm'} ${isSel ? 'text-slate-200' : 'text-slate-600'}`}>
                      {ev.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {!presentation && selected && (
            <aside className="lg:col-span-5">
              <div className="sticky top-24 bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
                <p className="text-xs font-semibold uppercase text-[#A67C37]">
                  {selected.yearDisplay} · {selected.period} · {selected.century}
                </p>
                <h2 className="text-2xl font-bold text-[#15294B]">{selected.title}</h2>
                {selected.isApproximate && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
                    Lưu ý niên đại ước lượng theo kết quả khảo cổ học và SGK GDPT 2018.
                  </p>
                )}
                <p className="text-[15px] text-slate-700 leading-relaxed">{selected.summary}</p>
                <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 text-sm text-slate-700">
                  <strong className="text-[#15294B]">Ý nghĩa lịch sử:</strong> {selected.significance}
                </div>
                <p className="text-xs text-slate-500">Nguồn tham khảo: {selected.sourceRef}</p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => navigate('lesson', { lessonId: selected.lessonId })}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#15294B] text-white text-sm font-semibold hover:bg-[#1f3b6b] flex items-center justify-center gap-1.5"
                  >
                    <BookOpen className="w-4 h-4" />
                    Mở bài học
                  </button>
                  {selected.scene3DId && (
                    <button
                      type="button"
                      onClick={() => navigate('explore-3d', { sceneId: selected.scene3DId })}
                      className="flex-1 py-2.5 px-4 rounded-xl border border-stone-200 bg-[#FAF8F4] text-[#15294B] text-sm font-semibold hover:border-[#A67C37] flex items-center justify-center gap-1.5"
                    >
                      <Box className="w-4 h-4 text-[#A67C37]" />
                      Khám phá 3D
                    </button>
                  )}
                </div>
              </div>
            </aside>
          )}
        </div>
      )}

      {/* Parallel Simultaneous Comparison Mode */}
      {mode === 'parallel' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
            <h2 className="text-lg font-bold text-[#15294B] border-b border-stone-100 pb-3">
              Tiến trình Lịch sử Việt Nam
            </h2>
            {sorted
              .filter((e) => e.scope === 'vietnam')
              .map((ev) => (
                <div key={ev.id} className="p-3.5 rounded-xl bg-[#FAF8F4] border border-stone-200">
                  <p className="text-xs font-bold text-[#b83227]">{ev.yearDisplay}</p>
                  <p className="text-[15px] font-bold text-[#15294B] mt-0.5">{ev.title}</p>
                  <p className="text-sm text-slate-600 mt-1">{ev.summary}</p>
                </div>
              ))}
          </div>
          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
            <h2 className="text-lg font-bold text-[#15294B] border-b border-stone-100 pb-3">
              Tiến trình Lịch sử Thế giới cùng thời kì
            </h2>
            {sorted
              .filter((e) => e.scope === 'world')
              .map((ev) => (
                <div key={ev.id} className="p-3.5 rounded-xl bg-[#FAF8F4] border border-stone-200">
                  <p className="text-xs font-bold text-[#A67C37]">{ev.yearDisplay}</p>
                  <p className="text-[15px] font-bold text-[#15294B] mt-0.5">{ev.title}</p>
                  <p className="text-sm text-slate-600 mt-1">{ev.summary}</p>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Ordering Exercise */}
      {mode === 'exercise' && (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-5 max-w-3xl">
          <div>
            <h2 className="text-xl font-bold text-[#15294B]">Bài tập sắp xếp sự kiện theo đúng trình tự thời gian</h2>
            <p className="text-[15px] text-slate-600 mt-1">
              Sắp xếp 6 sự kiện dưới đây từ sớm nhất (số 1) đến muộn nhất (số 6), sau đó nhấn kiểm tra.
            </p>
          </div>
          <div className="space-y-2.5">
            {userOrder.map((ev, idx) => {
              const ok = orderChecked && ev.id === exerciseBase[idx]?.id;
              return (
                <div
                  key={ev.id}
                  className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
orderChecked
? ok
? 'bg-emerald-50 border-emerald-300'
: 'bg-rose-50 border-rose-300'
: 'bg-[#FAF8F4] border-stone-200'
}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-[#15294B] text-white font-bold text-sm flex items-center justify-center tabular-nums">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="font-bold text-[#15294B] text-[15px]">{ev.title}</p>
                      {orderChecked && (
                        <p className="text-xs font-semibold text-[#A67C37]">Niên đại chính xác: {ev.yearDisplay}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveOrder(idx, -1)}
                      disabled={idx === 0}
                      className="p-2 rounded-lg bg-white border border-stone-200 disabled:opacity-35"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveOrder(idx, 1)}
                      disabled={idx === userOrder.length - 1}
                      className="p-2 rounded-lg bg-white border border-stone-200 disabled:opacity-35"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setOrderChecked(true)}
              className="px-5 py-2.5 rounded-xl bg-[#15294B] text-white font-semibold text-sm hover:bg-[#1f3b6b]"
            >
              Kiểm tra thứ tự niên đại
            </button>
            {orderChecked && (
              <span className="text-base font-bold text-[#15294B] tabular-nums">
                Chính xác: {correctPositions}/{exerciseBase.length} mốc
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
