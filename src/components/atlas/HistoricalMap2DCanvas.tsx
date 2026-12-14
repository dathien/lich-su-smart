import { useMemo, useRef, useState } from 'react';
import { feature } from 'topojson-client';
import { geoMercator, geoNaturalEarth1, geoPath } from 'd3-geo';
import worldAtlas from 'world-atlas/countries-110m.json';
import { MAJOR_RIVERS_BY_SCOPE } from '../../data/historicalMapsData';
import type {
  HistoricalMapLandmark,
  HistoricalMapStage,
  HistoricalMapStory,
  MapLayerKey,
  MapRegionScope,
} from '../../types/history';
import { normalizeVietnameseText } from '../../utils/vietnameseText';

export const SCOPE_PROJECTION_CONFIG: Record<
  MapRegionScope,
  { label: string; center: [number, number]; scale: number; scaleKm: string; kmPerPx: number }
> = {
  vietnam: { label: 'Việt Nam & Biển Đông', center: [108.5, 16.0], scale: 1850, scaleKm: '200 km', kmPerPx: 3.1 },
  sea: { label: 'Đông Nam Á', center: [110.5, 8.2], scale: 740, scaleKm: '500 km', kmPerPx: 7.8 },
  asia: { label: 'Châu Á', center: [92, 28], scale: 380, scaleKm: '1.000 km', kmPerPx: 15.0 },
  europe: { label: 'Châu Âu', center: [15, 49], scale: 620, scaleKm: '500 km', kmPerPx: 8.5 },
  world: { label: 'Toàn thế giới', center: [16, 18], scale: 185, scaleKm: '2.500 km', kmPerPx: 34.0 },
};

interface HistoricalMap2DCanvasProps {
  story: HistoricalMapStory;
  stage: HistoricalMapStage;
  selectedLandmarkId: string | null;
  onSelectLandmark: (landmark: HistoricalMapLandmark) => void;
  activeLayers: Record<MapLayerKey, boolean>;
  showLabels: boolean;
  zoomLevel: number;
  showVietnamIslands?: boolean;
  challengePromptMode?: boolean;
  editable?: boolean;
  isPlaying?: boolean;
  speed?: number;
  onCanvasClickCoords?: (coords: [number, number]) => void;
  onMoveLandmark?: (landmarkId: string, coords: [number, number]) => void;
}

export function HistoricalMap2DCanvas({
  story,
  stage,
  selectedLandmarkId,
  onSelectLandmark,
  activeLayers,
  showLabels,
  zoomLevel,
  showVietnamIslands = story.showVietnamIslands,
  challengePromptMode = false,
  editable = false,
  isPlaying = false,
  speed = 1,
  onCanvasClickCoords,
  onMoveLandmark,
}: HistoricalMap2DCanvasProps) {
  const width = 960;
  const height = 540; // Strict 16:9 classroom presentation aspect ratio
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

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

  const cfg = SCOPE_PROJECTION_CONFIG[story.scope];
  const effectiveScale = cfg.scale * zoomLevel;

  const projection = useMemo(() => {
    if (story.scope === 'world') {
      return geoNaturalEarth1()
        .scale(effectiveScale)
        .translate([width / 2, height / 2 + 16]);
    }
    return geoMercator()
      .center(cfg.center)
      .scale(effectiveScale)
      .translate([width / 2, height / 2]);
  }, [story.scope, cfg.center, effectiveScale, width, height]);

  const pathGen = useMemo(() => geoPath(projection), [projection]);

  const visibleLandmarks = useMemo(() => {
    const allowedIds = new Set(stage.visibleLandmarkIds);
    return story.landmarks.filter((lm) => {
      if (!editable && !challengePromptMode && allowedIds.size > 0 && !allowedIds.has(lm.id)) {
        return false;
      }
      if (lm.layerType === 'events' && !activeLayers.events) return false;
      if (lm.layerType === 'heritage' && !activeLayers.heritage) return false;
      if (lm.layerType === 'architecture' && !activeLayers.architecture) return false;
      if (lm.layerType === 'landmarks' && !activeLayers.landmarks) return false;
      return true;
    });
  }, [story.landmarks, stage.visibleLandmarkIds, activeLayers, editable, challengePromptMode]);

  const visibleRoutes = useMemo(() => {
    if (!activeLayers.routes) return [];
    const activeIds = new Set(stage.activeRouteIds);
    return story.routes.filter((rt) => editable || activeIds.has(rt.id));
  }, [story.routes, stage.activeRouteIds, activeLayers.routes, editable]);

  const visibleZones = useMemo(() => {
    if (!activeLayers.zones) return [];
    const activeIds = new Set(stage.activeZoneIds);
    return story.zones.filter((zn) => editable || activeIds.has(zn.id));
  }, [story.zones, stage.activeZoneIds, activeLayers.zones, editable]);

  const rivers = MAJOR_RIVERS_BY_SCOPE[story.scope] ?? [];
  const hoangSaPt = projection([112.0, 16.5]);
  const truongSaPt = projection([114.2, 9.8]);
  const showIslandsNow =
    showVietnamIslands && (story.scope === 'vietnam' || story.scope === 'sea' || story.scope === 'asia');

  const clientToGeo = (clientX: number, clientY: number): [number, number] | null => {
    const svg = svgRef.current;
    if (!svg || !projection.invert) return null;
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * width;
    const y = ((clientY - rect.top) / rect.height) * height;
    const inverted = projection.invert([x, y]);
    if (!inverted || Number.isNaN(inverted[0]) || Number.isNaN(inverted[1])) return null;
    return [Number(inverted[0].toFixed(3)), Number(inverted[1].toFixed(3))];
  };

  // Compute non-overlapping label placements cleanly
  const labelPlacements = useMemo(() => {
    const placed: Array<{ x: number; y: number; w: number; h: number }> = [];
    const map = new Map<string, { dx: number; dy: number; w: number; text: string }>();

    for (const lm of visibleLandmarks) {
      const pt = projection(lm.coordinates);
      if (!pt) continue;
      const rawText = `${lm.codeNumber}. ${normalizeVietnameseText(lm.name)}`;
      const shortText = rawText.length > 34 ? `${rawText.slice(0, 32)}…` : rawText;
      const w = Math.max(152, Math.min(286, shortText.length * 8.1 + 22));
      const h = 30;

      const candidates = [
        { dx: 0, dy: -22 },
        { dx: 0, dy: 34 },
        { dx: w / 2 + 16, dy: 4 },
        { dx: -(w / 2 + 16), dy: 4 },
        { dx: w / 2 + 16, dy: -26 },
        { dx: -(w / 2 + 16), dy: -26 },
      ];

      let best = candidates[0];
      for (const cand of candidates) {
        const cx = Math.max(w / 2 + 10, Math.min(width - w / 2 - 10, pt[0] + cand.dx));
        const cy = Math.max(h + 10, Math.min(height - 20, pt[1] + cand.dy));
        const box = { x: cx - w / 2, y: cy - h, w, h };
        const overlaps = placed.some(
          (p) => !(box.x + box.w + 4 < p.x || p.x + p.w + 4 < box.x || box.y + box.h + 4 < p.y || p.y + p.h + 4 < box.y),
        );
        if (!overlaps) {
          best = { dx: cx - pt[0], dy: cy - pt[1] };
          placed.push(box);
          break;
        }
      }
      map.set(lm.id, { ...best, w, text: shortText });
    }
    return map;
  }, [visibleLandmarks, projection, width, height]);

  const markerFill = (lm: HistoricalMapLandmark, isSel: boolean, isHighlight: boolean) => {
    if (isSel) return '#15294B';
    if (lm.accentColor) return lm.accentColor;
    if (isHighlight) return '#C0392B';
    if (lm.layerType === 'heritage') return '#0D9488';
    if (lm.layerType === 'architecture') return '#B45309';
    return '#B83227';
  };

  return (
    <div className="relative w-full aspect-video bg-[#d7e8f3] border border-stone-200 rounded-2xl overflow-hidden shadow-inner">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className={`w-full h-full block select-none ${editable ? 'cursor-crosshair' : ''}`}
        onClick={(e) => {
          if (!editable || !onCanvasClickCoords || draggingId) return;
          const coords = clientToGeo(e.clientX, e.clientY);
          if (coords) onCanvasClickCoords(coords);
        }}
        onPointerMove={(e) => {
          if (!editable || !draggingId || !onMoveLandmark) return;
          const coords = clientToGeo(e.clientX, e.clientY);
          if (coords) onMoveLandmark(draggingId, coords);
        }}
        onPointerUp={() => setDraggingId(null)}
        onPointerLeave={() => setDraggingId(null)}
      >
        <defs>
          <linearGradient id="oceanBathymetry" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d4e7f4" />
            <stop offset="55%" stopColor="#c5dfef" />
            <stop offset="100%" stopColor="#b8d6ea" />
          </linearGradient>
          <linearGradient id="terrainLand" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f3ede1" />
            <stop offset="55%" stopColor="#e8decb" />
            <stop offset="100%" stopColor="#dfd1b8" />
          </linearGradient>
          <linearGradient id="vietnamHighlight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f1dcab" />
            <stop offset="100%" stopColor="#e2c37c" />
          </linearGradient>
          <marker id="routeArrowNavy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#15294B" />
          </marker>
          <marker id="routeArrowCrimson" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#B83227" />
          </marker>
          <marker id="routeArrowGold" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#A67C37" />
          </marker>
          <marker id="routeArrowTeal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#0D9488" />
          </marker>
          <filter id="landShadow" x="-5%" y="-5%" width="110%" height="110%">
            <feDropShadow dx="0" dy="1.5" stdDeviation="1.6" floodColor="#64748b" floodOpacity="0.24" />
          </filter>
        </defs>

        {/* Ocean Layer */}
        <rect width={width} height={height} fill="url(#oceanBathymetry)" />

        {/* Subtle Graticule */}
        {[0.2, 0.4, 0.6, 0.8].map((f) => (
          <line
            key={`hg-${f}`}
            x1={0}
            y1={height * f}
            x2={width}
            y2={height * f}
            stroke="#a5c4d8"
            strokeDasharray="4 5"
            strokeWidth={0.75}
            opacity={0.7}
          />
        ))}
        {[0.2, 0.4, 0.6, 0.8].map((f) => (
          <line
            key={`vg-${f}`}
            x1={width * f}
            y1={0}
            x2={width * f}
            y2={height}
            stroke="#a5c4d8"
            strokeDasharray="4 5"
            strokeWidth={0.75}
            opacity={0.7}
          />
        ))}

        {/* Optional Teacher Uploaded Custom Background Map / Diagram */}
        {story.customBackgroundImage ? (
          <image
            href={story.customBackgroundImage}
            x={0}
            y={0}
            width={width}
            height={height}
            preserveAspectRatio="xMidYMid slice"
            opacity={0.86}
          />
        ) : (
          /* Country / Terrain Vector Layer */
          <g filter={activeLayers.terrain ? 'url(#landShadow)' : undefined}>
            {countries.map((feat, idx) => {
              const isVietnam = String(feat.id) === '704';
              const d = pathGen(feat as never) ?? '';
              if (!d) return null;
              const fill = activeLayers.terrain
                ? isVietnam && (story.scope === 'vietnam' || story.scope === 'sea')
                  ? 'url(#vietnamHighlight)'
                  : 'url(#terrainLand)'
                : isVietnam && (story.scope === 'vietnam' || story.scope === 'sea')
                  ? '#efe0b8'
                  : '#f6f3ec';
              return (
                <path
                  key={String(feat.id ?? idx)}
                  d={d}
                  fill={fill}
                  stroke={
                    activeLayers.coastline
                      ? isVietnam && (story.scope === 'vietnam' || story.scope === 'sea')
                        ? '#8c5a18'
                        : '#8e8677'
                      : '#cdc5b8'
                  }
                  strokeWidth={
                    activeLayers.coastline
                      ? isVietnam && (story.scope === 'vietnam' || story.scope === 'sea')
                        ? 1.7
                        : 0.9
                      : 0.45
                  }
                />
              );
            })}
          </g>
        )}

        {/* Rivers Layer */}
        {activeLayers.rivers && !story.customBackgroundImage && (
          <g>
            {rivers.map((river) => {
              const pts = river.points
                .map((coord) => projection(coord))
                .filter((p): p is [number, number] => Boolean(p));
              if (pts.length < 2) return null;
              const d = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
              const mid = pts[Math.floor(pts.length / 2)];
              return (
                <g key={river.id}>
                  <path d={d} fill="none" stroke="#3b82b6" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" opacity={0.82} />
                  {showLabels && story.scope !== 'world' && (
                    <text
                      x={mid[0] + 6}
                      y={mid[1] - 4}
                      fontSize={12.5}
                      fontWeight={600}
                      fill="#1e5c8a"
                      style={{ paintOrder: 'stroke', stroke: 'rgba(255,255,255,0.85)', strokeWidth: 3 }}
                    >
                      {normalizeVietnameseText(river.name)}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        )}

        {/* Historical Space / Influence Zones Layer */}
        {visibleZones.map((zone) => {
          const pt = projection(zone.center);
          if (!pt) return null;
          const r = Math.max(26, Math.min(185, (zone.radiusKm / cfg.kmPerPx) * zoomLevel));
          return (
            <g key={zone.id} transform={`translate(${pt[0]}, ${pt[1]})`}>
              <circle
                r={r}
                fill={zone.color}
                fillOpacity={0.14}
                stroke={zone.color}
                strokeOpacity={0.62}
                strokeWidth={1.6}
                strokeDasharray="6 4"
              />
              {showLabels && (
                <text
                  textAnchor="middle"
                  y={r + 16}
                  fontSize={13.5}
                  fontWeight={700}
                  fill={zone.color}
                  style={{ paintOrder: 'stroke', stroke: 'rgba(255,255,255,0.9)', strokeWidth: 3.5 }}
                >
                  {normalizeVietnameseText(zone.label)}
                </text>
              )}
            </g>
          );
        })}

        {/* Historical Routes / Progression Arrows Layer with Animated Motion */}
        {visibleRoutes.map((route, rIdx) => {
          const pFrom = projection(route.from);
          const pTo = projection(route.to);
          if (!pFrom || !pTo) return null;
          const pVia = route.via ? projection(route.via) : null;
          const mx = pVia ? pVia[0] : (pFrom[0] + pTo[0]) / 2;
          const my = pVia ? pVia[1] : (pFrom[1] + pTo[1]) / 2 - 26;
          const d = `M ${pFrom[0].toFixed(1)} ${pFrom[1].toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${pTo[0].toFixed(1)} ${pTo[1].toFixed(1)}`;
          const pathId = `map-route-path-${story.id}-${route.id}-${rIdx}`;
          const animDurationSec = Math.max(1.1, (isPlaying ? 2.6 : 4.8) / Math.max(0.5, speed));
          const markerEnd =
            route.color.toUpperCase() === '#B83227' || route.color.toUpperCase() === '#C0392B'
              ? 'url(#routeArrowCrimson)'
              : route.color.toUpperCase() === '#0D9488'
                ? 'url(#routeArrowTeal)'
                : route.color.toUpperCase() === '#A67C37' || route.color.toUpperCase() === '#B45309'
                  ? 'url(#routeArrowGold)'
                  : 'url(#routeArrowNavy)';
          return (
            <g key={route.id}>
              <path
                d={d}
                fill="none"
                stroke="#ffffff"
                strokeWidth={5.4}
                strokeLinecap="round"
                opacity={0.78}
              />
              <path
                id={pathId}
                d={d}
                fill="none"
                stroke={route.color}
                strokeWidth={3.2}
                strokeDasharray={route.dashed ? '8 5' : undefined}
                strokeLinecap="round"
                markerEnd={markerEnd}
              />
              {!editable && (
                <circle r={isPlaying ? 5.5 : 4.2} fill="#ffffff" stroke={route.color} strokeWidth={2.5}>
                  <animateMotion dur={`${animDurationSec.toFixed(2)}s`} repeatCount="indefinite" rotate="auto">
                    <mpath href={`#${pathId}`} />
                  </animateMotion>
                </circle>
              )}
            </g>
          );
        })}

        {/* Hoàng Sa & Trường Sa Sovereignty Markers (Vietnam & SEA Scopes) */}
        {showIslandsNow && hoangSaPt && (
          <g transform={`translate(${hoangSaPt[0]}, ${hoangSaPt[1]})`}>
            <circle r={5.5} fill="#C0392B" stroke="#ffffff" strokeWidth={2} />
            <circle r={12} fill="none" stroke="#C0392B" strokeDasharray="3 2.5" strokeWidth={1.3} />
            <rect x={14} y={-14} width={196} height={26} rx={7} fill="rgba(255,255,255,0.95)" stroke="#e7b6b0" strokeWidth={1.2} />
            <text x={22} y={4} fontSize={14.5} fontWeight={700} fill="#8e2318">
              Quần đảo Hoàng Sa (VN)
            </text>
          </g>
        )}
        {showIslandsNow && truongSaPt && (
          <g transform={`translate(${truongSaPt[0]}, ${truongSaPt[1]})`}>
            <circle r={5.5} fill="#C0392B" stroke="#ffffff" strokeWidth={2} />
            <circle r={12} fill="none" stroke="#C0392B" strokeDasharray="3 2.5" strokeWidth={1.3} />
            <rect x={14} y={-14} width={198} height={26} rx={7} fill="rgba(255,255,255,0.95)" stroke="#e7b6b0" strokeWidth={1.2} />
            <text x={22} y={4} fontSize={14.5} fontWeight={700} fill="#8e2318">
              Quần đảo Trường Sa (VN)
            </text>
          </g>
        )}

        {/* Interactive Numbered Landmark Markers */}
        {visibleLandmarks.map((lm) => {
          const pt = projection(lm.coordinates);
          if (!pt || pt[0] < 6 || pt[0] > width - 6 || pt[1] < 6 || pt[1] > height - 6) return null;
          const isSel = lm.id === selectedLandmarkId;
          const isHighlight = lm.id === stage.highlightLandmarkId;
          const fill = markerFill(lm, isSel, isHighlight);
          const placement = labelPlacements.get(lm.id);

          return (
            <g
              key={lm.id}
              transform={`translate(${pt[0]}, ${pt[1]})`}
              onClick={(e) => {
                e.stopPropagation();
                onSelectLandmark(lm);
              }}
              onPointerDown={(e) => {
                if (!editable) return;
                e.stopPropagation();
                setDraggingId(lm.id);
              }}
              className={editable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}
            >
              {(isSel || isHighlight) && (
                <g>
                  <circle r={isSel ? 20 : 17} fill={fill} fillOpacity={0.22} stroke={fill} strokeWidth={1.5}>
                    <animate
                      attributeName="r"
                      values={isSel ? '16;24;16' : '14;21;14'}
                      dur={isPlaying ? '1.6s' : '2.8s'}
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="fill-opacity"
                      values="0.28;0.08;0.28"
                      dur={isPlaying ? '1.6s' : '2.8s'}
                      repeatCount="indefinite"
                    />
                  </circle>
                </g>
              )}
              <circle r={isSel ? 13.5 : 11.5} fill={fill} stroke="#ffffff" strokeWidth={2.5} />
              <text textAnchor="middle" y={4.8} fontSize={13} fontWeight={800} fill="#ffffff">
                {lm.codeNumber}
              </text>

              {/* Non-overlapping readable label >= 15px (hidden during pinpoint challenge to avoid spoiling!) */}
              {showLabels && !challengePromptMode && placement && (
                <g>
                  <line
                    x1={0}
                    y1={placement.dy < 0 ? -13 : 13}
                    x2={placement.dx * 0.45}
                    y2={placement.dy + (placement.dy < 0 ? 2 : -28)}
                    stroke={isSel ? '#15294B' : '#64748b'}
                    strokeWidth={1.3}
                    opacity={0.75}
                  />
                  <g transform={`translate(${placement.dx}, ${placement.dy})`}>
                    <rect
                      x={-placement.w / 2}
                      y={-28}
                      width={placement.w}
                      height={30}
                      rx={8}
                      fill={isSel ? '#15294B' : 'rgba(255,255,255,0.96)'}
                      stroke={isSel ? '#A67C37' : '#cbd5e1'}
                      strokeWidth={isSel ? 1.8 : 1.1}
                    />
                    <text
                      textAnchor="middle"
                      y={-8}
                      fontSize={15}
                      fontWeight={isSel ? 700 : 600}
                      fill={isSel ? '#ffffff' : '#15294B'}
                    >
                      {placement.text}
                    </text>
                  </g>
                </g>
              )}
            </g>
          );
        })}

        {/* Compass Rose (Top Right) */}
        <g transform={`translate(${width - 44}, 44)`}>
          <circle r={24} fill="rgba(255,255,255,0.94)" stroke="#15294B" strokeWidth={1.5} />
          <polygon points="0,-18 5,0 0,4 -5,0" fill="#15294B" />
          <polygon points="0,18 5,0 0,-4 -5,0" fill="#A67C37" />
          <text textAnchor="middle" y={-6} fontSize={11} fontWeight={700} fill="#ffffff">
            B
          </text>
        </g>

        {/* Scale Bar (Bottom Left) */}
        <g transform={`translate(18, ${height - 24})`}>
          <rect x={-6} y={-18} width={154} height={30} rx={8} fill="rgba(255,255,255,0.94)" stroke="#cbd5e1" strokeWidth={1} />
          <line x1={6} y1={1} x2={70} y2={1} stroke="#15294B" strokeWidth={3} />
          <line x1={6} y1={-5} x2={6} y2={5} stroke="#15294B" strokeWidth={1.8} />
          <line x1={70} y1={-5} x2={70} y2={5} stroke="#15294B" strokeWidth={1.8} />
          <text x={78} y={6} fontSize={14} fontWeight={700} fill="#15294B">
            {cfg.scaleKm}
          </text>
        </g>
      </svg>

      {/* Compact On-Map Legend Overlay (Toggleable via 'legend' layer) */}
      {activeLayers.legend && story.legend.length > 0 && (
        <div className="absolute left-3 top-3 max-w-[270px] bg-white/95 backdrop-blur-sm border border-stone-200 rounded-xl px-3.5 py-2.5 shadow-sm pointer-events-auto">
          <p className="text-[12px] font-bold uppercase text-[#15294B] mb-1.5">Chú giải bản đồ</p>
          <div className="space-y-1.5">
            {story.legend.map((item) => (
              <div key={item.id} className="flex items-center gap-2 text-[13.5px] text-slate-700 leading-snug">
                {item.symbol === 'dot' && (
                  <span className="w-3 h-3 rounded-full shrink-0 border border-white shadow-xs" style={{ backgroundColor: item.color }} />
                )}
                {item.symbol === 'island' && (
                  <span className="w-3.5 h-3.5 rounded-full shrink-0 border-2 border-dashed" style={{ borderColor: item.color, backgroundColor: `${item.color}33` }} />
                )}
                {item.symbol === 'line' && (
                  <span className="w-5 h-1 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                )}
                {item.symbol === 'dashed' && (
                  <span className="w-5 border-t-2 border-dashed shrink-0" style={{ borderColor: item.color }} />
                )}
                {(item.symbol === 'zone' || item.symbol === 'ring') && (
                  <span className="w-3.5 h-3.5 rounded-sm shrink-0 border" style={{ backgroundColor: `${item.color}28`, borderColor: item.color }} />
                )}
                <span className="font-medium">{normalizeVietnameseText(item.label)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {editable && (
        <div className="absolute right-3 bottom-3 bg-[#15294B]/92 text-white text-[13.5px] font-medium px-3 py-1.5 rounded-lg pointer-events-none">
          Nhấn trên bản đồ để thêm địa danh · Kéo thả điểm số để di chuyển vị trí
        </div>
      )}
    </div>
  );
}
