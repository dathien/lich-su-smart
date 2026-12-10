import { useMemo, useState } from 'react';
import { feature } from 'topojson-client';
import { geoMercator, geoNaturalEarth1, geoPath } from 'd3-geo';
import worldAtlas from 'world-atlas/countries-110m.json';
import { BookOpen, Box, Columns2, Compass, Search } from 'lucide-react';
import { TIMELINE_EVENTS } from '../data/timelineData';
import { Globe3DCanvas } from '../components/atlas/Globe3DCanvas';
import { SimulationModeSwitcher } from '../components/common/SimulationModeSwitcher';
import { useAppStore } from '../store/useAppStore';
import type { TimelineEvent } from '../types/history';

type RegionKey = 'vietnam' | 'sea' | 'asia' | 'europe' | 'world';

const REGIONS: Record<
  RegionKey,
  { label: string; center: [number, number]; scale: number; scaleKm: string }
> = {
  vietnam: { label: 'Việt Nam & Biển Đông', center: [108.5, 16.2], scale: 1650, scaleKm: '200 km' },
  sea: { label: 'Đông Nam Á', center: [112, 8.5], scale: 680, scaleKm: '500 km' },
  asia: { label: 'Châu Á', center: [95, 28], scale: 340, scaleKm: '1.000 km' },
  europe: { label: 'Châu Âu', center: [14, 49], scale: 560, scaleKm: '500 km' },
  world: { label: 'Toàn thế giới', center: [15, 18], scale: 165, scaleKm: '2.500 km' },
};

const REGION_BOUNDS: Record<RegionKey, { minLng: number; maxLng: number; minLat: number; maxLat: number }> = {
  vietnam: { minLng: 100.5, maxLng: 117.5, minLat: 7.5, maxLat: 24.5 },
  sea: { minLng: 92, maxLng: 136, minLat: -11, maxLat: 26 },
  asia: { minLng: 42, maxLng: 150, minLat: -10, maxLat: 56 },
  europe: { minLng: -12, maxLng: 42, minLat: 34, maxLat: 66 },
  world: { minLng: -180, maxLng: 180, minLat: -85, maxLat: 85 },
};

function isPointInRegion(coords: [number, number], region: RegionKey): boolean {
  const b = REGION_BOUNDS[region];
  return coords[0] >= b.minLng && coords[0] <= b.maxLng && coords[1] >= b.minLat && coords[1] <= b.maxLat;
}

function pickBestRegionForCoordinates(coords: [number, number]): RegionKey {
  if (isPointInRegion(coords, 'vietnam')) return 'vietnam';
  if (isPointInRegion(coords, 'sea')) return 'sea';
  if (isPointInRegion(coords, 'europe')) return 'europe';
  if (isPointInRegion(coords, 'asia')) return 'asia';
  return 'world';
}

const PERIOD_STOPS = [
  { id: 'all', label: 'Tất cả thời kì', min: -4000, max: 2026 },
  { id: 'ancient', label: 'Cổ đại (Trước CN – TK V)', min: -4000, max: 500 },
  { id: 'medieval', label: 'Trung đại (TK VI – TK XV)', min: 501, max: 1500 },
  { id: 'early_modern', label: 'Cận đại (1501 – 1917)', min: 1501, max: 1917 },
  { id: 'modern_1', label: 'Hiện đại 1918 – 1975', min: 1918, max: 1975 },
  { id: 'modern_2', label: 'Đổi mới & Hội nhập (1976 – nay)', min: 1976, max: 2026 },
];

function MapCanvas2D({
  region,
  events,
  selectedId,
  onSelect,
  showIslands,
  compact = false,
}: {
  region: RegionKey;
  events: TimelineEvent[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  showIslands: boolean;
  compact?: boolean;
}) {
  const width = 800;
  const height = compact ? 380 : 500;

  const countries = useMemo(() => {
    const topo = worldAtlas as unknown as {
      type: 'Topology';
      objects: { countries: { type: 'GeometryCollection'; geometries: unknown[] } };
    };
    const fc = feature(topo as never, topo.objects.countries as never) as unknown as {
      features: Array<{ id?: string | number; properties?: { name?: string }; geometry: unknown }>;
    };
    return fc.features;
  }, []);

  const cfg = REGIONS[region];
  const projection = useMemo(() => {
    if (region === 'world') {
      return geoNaturalEarth1()
        .scale(cfg.scale)
        .translate([width / 2, height / 2 + 12]);
    }
    return geoMercator()
      .center(cfg.center)
      .scale(cfg.scale)
      .translate([width / 2, height / 2]);
  }, [region, cfg.center, cfg.scale, width, height]);

  const pathGen = useMemo(() => geoPath(projection), [projection]);

  const hoangSaPt = projection([112.0, 16.5]);
  const truongSaPt = projection([114.2, 9.8]);

  return (
    <div className="relative bg-[#dcebf5] border border-stone-200 rounded-xl overflow-hidden">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block select-none">
        {/* Ocean background & subtle graticule */}
        <rect width={width} height={height} fill="#d7e7f2" />
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={`h-${f}`}
            x1={0}
            y1={height * f}
            x2={width}
            y2={height * f}
            stroke="#b7cfe0"
            strokeDasharray="4 4"
            strokeWidth={0.8}
          />
        ))}
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={`v-${f}`}
            x1={width * f}
            y1={0}
            x2={width * f}
            y2={height}
            stroke="#b7cfe0"
            strokeDasharray="4 4"
            strokeWidth={0.8}
          />
        ))}

        {/* Verified world-atlas TopoJSON country geometries */}
        <g>
          {countries.map((feat, idx) => {
            const isVietnam = String(feat.id) === '704';
            const d = pathGen(feat as never) ?? '';
            return (
              <path
                key={String(feat.id ?? idx)}
                d={d}
                fill={isVietnam ? '#e9d39f' : '#efeae0'}
                stroke={isVietnam ? '#8c5a18' : '#a9a091'}
                strokeWidth={isVietnam ? 1.4 : 0.75}
              />
            );
          })}
        </g>

        {/* Biển Đông & Hai quần đảo Hoàng Sa, Trường Sa (Việt Nam) */}
        {showIslands && hoangSaPt && (
          <g transform={`translate(${hoangSaPt[0]}, ${hoangSaPt[1]})`}>
            <circle r={5} fill="#c0392b" stroke="#ffffff" strokeWidth={1.8} />
            <circle r={10} fill="none" stroke="#c0392b" strokeDasharray="2.5 2.5" strokeWidth={1.2} />
            <rect x={12} y={-12} width={182} height={24} rx={6} fill="rgba(255,255,255,0.92)" stroke="#e7c3be" strokeWidth={1} />
            <text x={18} y={5} fontSize={14} fontWeight="bold" fill="#8e2318">
              Quần đảo Hoàng Sa (VN)
            </text>
          </g>
        )}
        {showIslands && truongSaPt && (
          <g transform={`translate(${truongSaPt[0]}, ${truongSaPt[1]})`}>
            <circle r={5} fill="#c0392b" stroke="#ffffff" strokeWidth={1.8} />
            <circle r={11} fill="none" stroke="#c0392b" strokeDasharray="2.5 2.5" strokeWidth={1.2} />
            <rect x={12} y={-12} width={184} height={24} rx={6} fill="rgba(255,255,255,0.92)" stroke="#e7c3be" strokeWidth={1} />
            <text x={18} y={5} fontSize={14} fontWeight="bold" fill="#8e2318">
              Quần đảo Trường Sa (VN)
            </text>
          </g>
        )}

        {/* Historical Event Markers */}
        {events.map((ev) => {
          if (!ev.coordinates) return null;
          const pt = projection(ev.coordinates);
          if (!pt || pt[0] < 8 || pt[0] > width - 8 || pt[1] < 8 || pt[1] > height - 8) return null;
          const isSel = ev.id === selectedId;
          const badgeText = (ev.locationName || ev.title.slice(0, 26)).normalize('NFC');
          const badgeW = Math.max(168, Math.min(270, badgeText.length * 8.4 + 26));
          const clampedDx =
            pt[0] - badgeW / 2 < 10
              ? 10 - (pt[0] - badgeW / 2)
              : pt[0] + badgeW / 2 > width - 10
                ? width - 10 - (pt[0] + badgeW / 2)
                : 0;
          const badgeYOffset = pt[1] < 48 ? 38 : -16;
          return (
            <g
              key={ev.id}
              transform={`translate(${pt[0]}, ${pt[1]})`}
              onClick={() => onSelect(ev.id)}
              className="cursor-pointer"
            >
              <circle
                r={isSel ? 9 : 6}
                fill={isSel ? '#15294B' : ev.scope === 'vietnam' ? '#b83227' : '#A67C37'}
                stroke="#ffffff"
                strokeWidth={2.2}
              />
              {isSel && (
                <g transform={`translate(${clampedDx}, ${badgeYOffset})`}>
                  <rect
                    x={-badgeW / 2}
                    y={-26}
                    width={badgeW}
                    height={28}
                    rx={7}
                    fill="#15294B"
                    stroke="#ffffff"
                    strokeWidth={1.4}
                    opacity={0.97}
                  />
                  <text textAnchor="middle" y={-7} fontSize={14} fontWeight="bold" fill="#ffffff">
                    {badgeText}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Compass Rose (Top Right) */}
        <g transform={`translate(${width - 44}, 44)`}>
          <circle r={24} fill="rgba(255,255,255,0.92)" stroke="#15294B" strokeWidth={1.4} />
          <polygon points="0,-18 5,0 0,4 -5,0" fill="#15294B" />
          <polygon points="0,18 5,0 0,-4 -5,0" fill="#A67C37" />
          <text textAnchor="middle" y={-6} fontSize={11} fontWeight="bold" fill="#ffffff">
            B
          </text>
        </g>

        {/* Scale Bar (Bottom Left) */}
        <g transform={`translate(18, ${height - 26})`}>
          <rect x={-6} y={-16} width={144} height={28} rx={6} fill="rgba(255,255,255,0.94)" stroke="#cbd5e1" strokeWidth={1} />
          <line x1={4} y1={2} x2={68} y2={2} stroke="#15294B" strokeWidth={2.8} />
          <line x1={4} y1={-4} x2={4} y2={5} stroke="#15294B" strokeWidth={1.8} />
          <line x1={68} y1={-4} x2={68} y2={5} stroke="#15294B" strokeWidth={1.8} />
          <text x={76} y={6} fontSize={13} fontWeight="bold" fill="#15294B">
            {cfg.scaleKm}
          </text>
        </g>
      </svg>
    </div>
  );
}

export function AtlasPage() {
  const { navigate } = useAppStore();
  const [viewMode, setViewMode] = useState<'map2d' | 'compare' | 'globe3d'>('map2d');
  const [region, setRegion] = useState<RegionKey>('vietnam');
  const [periodIdx, setPeriodIdx] = useState<number>(0);
  const [comparePeriodB, setComparePeriodB] = useState<number>(4);
  const [gradeFilter, setGradeFilter] = useState<'all' | 10 | 11 | 12>('all');
  const [showIslands, setShowIslands] = useState(true);
  const [query, setQuery] = useState('');

  const mappableEvents = useMemo(
    () => TIMELINE_EVENTS.filter((e) => Boolean(e.coordinates)),
    [],
  );

  const filterByPeriod = (pIdx: number) => {
    const p = PERIOD_STOPS[pIdx] ?? PERIOD_STOPS[0];
    return mappableEvents.filter((e) => {
      const inRange = e.year >= p.min && e.year <= p.max;
      if (!inRange) return false;
      if (gradeFilter !== 'all' && e.grade !== gradeFilter) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        e.title.toLowerCase().includes(q) ||
        (e.locationName ?? '').toLowerCase().includes(q) ||
        e.summary.toLowerCase().includes(q)
      );
    });
  };

  const visibleEvents = useMemo(
    () => filterByPeriod(periodIdx),
    [periodIdx, gradeFilter, query, mappableEvents],
  );
  const visibleEventsB = useMemo(
    () => filterByPeriod(comparePeriodB),
    [comparePeriodB, gradeFilter, query, mappableEvents],
  );

  const [selectedId, setSelectedId] = useState<string | null>(mappableEvents[0]?.id ?? null);
  const selectedEvent = mappableEvents.find((e) => e.id === selectedId) ?? visibleEvents[0];

  const handleSelectEvent = (id: string) => {
    setSelectedId(id);
    const target = mappableEvents.find((e) => e.id === id);
    if (target?.coordinates && viewMode !== 'globe3d' && !isPointInRegion(target.coordinates, region)) {
      setRegion(pickBestRegionForCoordinates(target.coordinates));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
            Atlas Lịch sử & Hệ thống thông tin địa lí lịch sử
          </p>
          <h1 className="font-serif text-[22px] sm:text-[26px] font-bold text-[#15294B] mt-1">
            Atlas Lịch sử Việt Nam, Biển Đông & Địa cầu trực quan
          </h1>
          <p className="text-[15px] text-slate-600 mt-1">
            Bản đồ lịch sử kèm hai quần đảo Hoàng Sa – Trường Sa (Việt Nam), thanh trượt thời kì, so sánh 2 giai đoạn và quả địa cầu tương tác.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <SimulationModeSwitcher
            mode={viewMode === 'globe3d' ? '3d' : '2d'}
            onChange={(m) => setViewMode(m === '3d' ? 'globe3d' : 'map2d')}
            ariaLabel="Chuyển đổi hiển thị Bản đồ phẳng và Quả địa cầu"
          />
          <button
            type="button"
            onClick={() => setViewMode((v) => (v === 'compare' ? 'map2d' : 'compare'))}
            aria-pressed={viewMode === 'compare'}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-[15px] sm:text-[16px] font-semibold border flex items-center gap-2 transition-colors whitespace-nowrap ${
              viewMode === 'compare'
                ? 'bg-[#15294B] text-white border-[#15294B]'
                : 'bg-[#FAF8F4] text-[#15294B] border-stone-300 hover:border-[#A67C37]'
            }`}
          >
            <Columns2 className="w-4 h-4" />
            So sánh 2 thời kì
          </button>
        </div>
      </div>

      {/* Controls Strip */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(REGIONS) as RegionKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setRegion(key)}
              disabled={viewMode === 'globe3d'}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border disabled:opacity-40 ${
                region === key
                  ? 'bg-[#15294B] text-white border-[#15294B]'
                  : 'bg-[#FAF8F4] text-slate-700 border-stone-200 hover:border-[#A67C37]'
              }`}
            >
              {REGIONS[key].label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg border border-stone-200 bg-[#FAF8F4] p-1">
            {(['all', 10, 11, 12] as const).map((g) => (
              <button
                key={String(g)}
                type="button"
                onClick={() => setGradeFilter(g)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                  gradeFilter === g
                    ? 'bg-[#15294B] text-white'
                    : 'text-slate-700 hover:bg-stone-200/70'
                }`}
              >
                {g === 'all' ? 'Tất cả lớp' : `Lớp ${g}`}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={showIslands}
              onChange={(e) => setShowIslands(e.target.checked)}
              className="rounded accent-[#15294B]"
            />
            Hiển thị Hoàng Sa & Trường Sa
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm địa danh, sự kiện..."
              className="pl-9 pr-3 py-1.5 rounded-lg border border-stone-300 text-sm bg-white"
            />
          </div>
        </div>
      </div>

      {/* Time Slider */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-bold text-[#15294B] flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-[#A67C37]" />
            Thanh trượt giai đoạn lịch sử: <span className="text-[#A67C37]">{PERIOD_STOPS[periodIdx].label}</span>
          </span>
          <span className="text-xs text-slate-500 tabular-nums">{visibleEvents.length} địa điểm trên bản đồ</span>
        </div>
        <input
          type="range"
          min={0}
          max={PERIOD_STOPS.length - 1}
          value={periodIdx}
          onChange={(e) => setPeriodIdx(Number(e.target.value))}
          className="w-full accent-[#15294B]"
        />
        <div className="flex justify-between text-xs text-slate-500 overflow-x-auto gap-2">
          {PERIOD_STOPS.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriodIdx(i)}
              className={`whitespace-nowrap ${i === periodIdx ? 'font-bold text-[#15294B]' : ''}`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Map + Inspector Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          {viewMode === 'map2d' && (
            <MapCanvas2D
              region={region}
              events={visibleEvents}
              selectedId={selectedEvent?.id ?? null}
              onSelect={handleSelectEvent}
              showIslands={showIslands}
            />
          )}

          {viewMode === 'compare' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-sm font-bold text-[#15294B]">
                  Giai đoạn A: {PERIOD_STOPS[periodIdx].label}
                </p>
                <MapCanvas2D
                  region={region}
                  events={visibleEvents}
                  selectedId={selectedEvent?.id ?? null}
                  onSelect={handleSelectEvent}
                  showIslands={showIslands}
                  compact
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[#15294B]">Giai đoạn B:</p>
                  <select
                    value={comparePeriodB}
                    onChange={(e) => setComparePeriodB(Number(e.target.value))}
                    className="text-xs border border-stone-300 rounded-lg px-2 py-1 bg-white"
                  >
                    {PERIOD_STOPS.map((p, i) => (
                      <option key={p.id} value={i}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <MapCanvas2D
                  region={region}
                  events={visibleEventsB}
                  selectedId={selectedEvent?.id ?? null}
                  onSelect={handleSelectEvent}
                  showIslands={showIslands}
                  compact
                />
              </div>
            </div>
          )}

          {viewMode === 'globe3d' && (
            <Globe3DCanvas
              pins={visibleEvents.map((e) => ({
                id: e.id,
                title: e.title,
                yearDisplay: e.yearDisplay,
                coordinates: e.coordinates!,
                scope: e.scope,
              }))}
              selectedPinId={selectedEvent?.id ?? null}
              onSelectPin={handleSelectEvent}
            />
          )}

          {/* Map Legend & Historical Border Reference Note */}
          <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-2.5 text-[15px] text-slate-700">
            <div className="flex flex-wrap items-center gap-5">
              <span className="font-bold text-[#15294B]">Chú giải bản đồ:</span>
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full bg-[#b83227] inline-block" /> Sự kiện lịch sử Việt Nam
              </span>
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full bg-[#A67C37] inline-block" /> Sự kiện lịch sử Thế giới
              </span>
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-sm bg-[#e9d39f] border border-[#8c5a18] inline-block" /> Lãnh thổ Việt Nam & Biển Đông
              </span>
            </div>
            <p className="text-[15px] text-slate-700 pt-2.5 border-t border-stone-100 leading-relaxed">
              <strong className="text-[#15294B]">Ghi chú địa lí lịch sử:</strong> Nền bản đồ sử dụng ranh giới địa lí hiện đại làm hệ quy chiếu tọa độ để học sinh định vị địa danh cổ – trung – cận – hiện đại (lãnh thổ các quốc gia lịch sử có sự biến đổi theo từng thời kì). Hai quần đảo <strong className="text-[#8e2318]">Hoàng Sa</strong> và <strong className="text-[#8e2318]">Trường Sa</strong> thuộc chủ quyền Việt Nam được thể hiện xuyên suốt trên nền bản đồ Biển Đông.
            </p>
          </div>
        </div>

        {/* Selected Location Inspector */}
        <aside className="lg:col-span-4 space-y-4">
          {selectedEvent ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
                {selectedEvent.yearDisplay} · {selectedEvent.locationName || 'Địa danh lịch sử'}
              </p>
              <h2 className="text-xl font-bold text-[#15294B]">{selectedEvent.title}</h2>
              <p className="text-[15px] text-slate-700 leading-relaxed">{selectedEvent.summary}</p>
              <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-stone-200 text-[15px] text-slate-700">
                <strong className="text-[#15294B]">Ý nghĩa lịch sử:</strong> {selectedEvent.significance}
              </div>
              <p className="text-sm text-slate-500">Nguồn đối chiếu: {selectedEvent.sourceRef}</p>
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('lesson', { lessonId: selectedEvent.lessonId })}
                  className="flex-1 min-h-[44px] py-2 px-3.5 rounded-xl bg-[#15294B] text-white text-[15px] font-semibold hover:bg-[#1f3b6b] flex items-center justify-center gap-1.5"
                >
                  <BookOpen className="w-4 h-4" />
                  Bài học SGK
                </button>
                {selectedEvent.scene3DId && (
                  <button
                    type="button"
                    onClick={() => navigate('explore-3d', { sceneId: selectedEvent.scene3DId })}
                    className="flex-1 min-h-[44px] py-2 px-3.5 rounded-xl border border-stone-300 bg-[#FAF8F4] text-[#15294B] text-[15px] font-semibold hover:border-[#A67C37] flex items-center justify-center gap-1.5"
                  >
                    <Box className="w-4 h-4 text-[#A67C37]" />
                    Khám phá mô phỏng
                  </button>
                )}
              </div>
            </div>
          ) : null}

          <div className="bg-white border border-stone-200 rounded-2xl p-4 max-h-[300px] overflow-y-auto space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Danh sách địa điểm ({visibleEvents.length})
            </p>
            {visibleEvents.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => handleSelectEvent(ev.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                  ev.id === selectedEvent?.id
                    ? 'bg-[#15294B] text-white font-semibold'
                    : 'hover:bg-[#FAF8F4] text-slate-700'
                }`}
              >
                <span className="font-semibold">{ev.yearDisplay}</span> – {ev.title}
                <span className="ml-1.5 text-[11px] opacity-75">(Lớp {ev.grade})</span>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
