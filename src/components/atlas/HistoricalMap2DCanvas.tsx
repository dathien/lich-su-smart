import { useMemo, useRef, useState } from 'react';
import { feature } from 'topojson-client';
import { geoPath } from 'd3-geo';
import worldAtlas from 'world-atlas/countries-110m.json';
import { MAJOR_RIVERS_BY_SCOPE } from '../../data/historicalMapsData';
import type {
  HistoricalMapLandmark,
  HistoricalMapStage,
  HistoricalMapStory,
  MapLayerKey,
} from '../../types/history';
import {
  SCOPE_PROJECTION_CONFIG,
  computeAutoFitProjection,
  getLandmarkCategoryColor,
  type MapViewFocusMode,
} from '../../utils/mapGeometry';
import { normalizeVietnameseText } from '../../utils/vietnameseText';
import { HistoricalLegend } from './HistoricalLegend';
import {
  SmartMapLabelsSvgLayer,
  computeSmartMapLabels,
  type RectBox,
} from './SmartMapLabels';

export { SCOPE_PROJECTION_CONFIG };

interface HistoricalMap2DCanvasProps {
  story: HistoricalMapStory;
  stage: HistoricalMapStage;
  selectedLandmarkId: string | null;
  onSelectLandmark: (landmark: HistoricalMapLandmark) => void;
  activeLayers: Record<MapLayerKey, boolean>;
  showLabels: boolean;
  zoomLevel: number;
  viewFocusMode?: MapViewFocusMode;
  showVietnamIslands?: boolean;
  challengePromptMode?: boolean;
  editable?: boolean;
  isPlaying?: boolean;
  speed?: number;
  legendOpen?: boolean;
  onToggleLegend?: () => void;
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
  viewFocusMode = 'region',
  showVietnamIslands = story.showVietnamIslands,
  challengePromptMode = false,
  editable = false,
  isPlaying = false,
  speed = 1,
  legendOpen: controlledLegendOpen,
  onToggleLegend,
  onCanvasClickCoords,
  onMoveLandmark,
}: HistoricalMap2DCanvasProps) {
  const width = 960;
  const height = 540; // Strict 16:9 classroom presentation aspect ratio
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [hoveredLandmarkId, setHoveredLandmarkId] = useState<string | null>(null);
  const [internalLegendOpen, setInternalLegendOpen] = useState<boolean>(false);

  const isLegendOpen =
    controlledLegendOpen !== undefined ? controlledLegendOpen : internalLegendOpen;
  const handleToggleLegend = () => {
    if (onToggleLegend) onToggleLegend();
    else setInternalLegendOpen((prev) => !prev);
  };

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

  const selectedLandmark = useMemo(
    () => story.landmarks.find((lm) => lm.id === selectedLandmarkId) ?? null,
    [story.landmarks, selectedLandmarkId]
  );

  // Auto-Fit Bounds + View Focus Projection + True Dynamic Geodesic Scale Bar
  const autoFit = useMemo(
    () =>
      computeAutoFitProjection({
        scope: story.scope,
        viewFocusMode: editable ? 'overview' : viewFocusMode,
        visibleLandmarks,
        allLandmarks: story.landmarks,
        visibleRoutes,
        selectedLandmark,
        width,
        height,
        zoomLevel,
        showVietnamIslands,
        hasCustomBackground: Boolean(story.customBackgroundImage),
      }),
    [
      story.scope,
      story.landmarks,
      story.customBackgroundImage,
      editable,
      viewFocusMode,
      visibleLandmarks,
      visibleRoutes,
      selectedLandmark,
      width,
      height,
      zoomLevel,
      showVietnamIslands,
    ]
  );

  const { projection, scaleBar, usesWorldGlobeProjection } = autoFit;
  const pathGen = useMemo(() => geoPath(projection), [projection]);

  const rivers = MAJOR_RIVERS_BY_SCOPE[story.scope] ?? [];
  const hoangSaPt = projection([112.0, 16.5]);
  const truongSaPt = projection([114.2, 9.8]);
  const showIslandsNow =
    showVietnamIslands &&
    (story.scope === 'vietnam' || story.scope === 'sea' || story.scope === 'asia');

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

  // Reserved screen-space exclusion boxes so SmartMapLabels NEVER collides with Legend, Compass, Scale Bar, or Sovereign Islands
  const reservedRects = useMemo<RectBox[]>(() => {
    const rects: RectBox[] = [
      // Compass rose (top-right)
      { x: width - 78, y: 12, w: 68, h: 68 },
      // Dynamic scale bar (bottom-left)
      { x: 10, y: height - 50, w: scaleBar.barWidthPx + 108, h: 42 },
    ];

    if (activeLayers.legend && story.legend.length > 0) {
      rects.push(
        isLegendOpen
          ? { x: 10, y: 10, w: 276, h: Math.min(240, 62 + story.legend.length * 30) }
          : { x: 10, y: 10, w: 204, h: 48 }
      );
    }

    if (showIslandsNow && hoangSaPt) {
      rects.push({ x: hoangSaPt[0] - 12, y: hoangSaPt[1] - 16, w: 224, h: 32 });
    }
    if (showIslandsNow && truongSaPt) {
      rects.push({ x: truongSaPt[0] - 12, y: truongSaPt[1] - 16, w: 226, h: 32 });
    }

    return rects;
  }, [
    width,
    height,
    scaleBar.barWidthPx,
    activeLayers.legend,
    story.legend.length,
    isLegendOpen,
    showIslandsNow,
    hoangSaPt,
    truongSaPt,
  ]);

  // Collision-free Smart Map Labels (prioritizes selected & hovered landmarks without ellipsis truncation)
  const smartLabels = useMemo(
    () =>
      computeSmartMapLabels({
        landmarks: visibleLandmarks,
        project: (coords) => projection(coords) ?? null,
        selectedId: selectedLandmarkId,
        highlightedId: stage.highlightLandmarkId,
        hoveredId: hoveredLandmarkId,
        width,
        height,
        zoomLevel,
        reservedRects,
      }),
    [
      visibleLandmarks,
      projection,
      selectedLandmarkId,
      stage.highlightLandmarkId,
      hoveredLandmarkId,
      width,
      height,
      zoomLevel,
      reservedRects,
    ]
  );

  const scaleBoxWidth = scaleBar.barWidthPx + 96;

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
        onPointerLeave={() => {
          setDraggingId(null);
          setHoveredLandmarkId(null);
        }}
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
          <marker id="routeArrowBlue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#2563EB" />
          </marker>
          <marker id="routeArrowPurple" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#7C3AED" />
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
              const d = pts
                .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
                .join(' ');
              const mid = pts[Math.floor(pts.length / 2)];
              return (
                <g key={river.id}>
                  <path
                    d={d}
                    fill="none"
                    stroke="#3b82b6"
                    strokeWidth={2.3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={0.82}
                  />
                  {showLabels && !usesWorldGlobeProjection && mid[0] > 40 && mid[0] < width - 80 && mid[1] > 40 && mid[1] < height - 50 && (
                    <text
                      x={mid[0] + 6}
                      y={mid[1] - 4}
                      fontSize={12.5}
                      fontWeight={600}
                      fill="#1e5c8a"
                      style={{ paintOrder: 'stroke', stroke: 'rgba(255,255,255,0.88)', strokeWidth: 3 }}
                    >
                      {normalizeVietnameseText(river.name)}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        )}

        {/* Historical Space / Influence Zones Layer (scaled dynamically using true kmPerPx) */}
        {visibleZones.map((zone) => {
          const pt = projection(zone.center);
          if (!pt) return null;
          const r = Math.max(26, Math.min(185, zone.radiusKm / Math.max(0.5, scaleBar.kmPerPx)));
          return (
            <g key={zone.id} transform={`translate(${pt[0]}, ${pt[1]})`}>
              <circle
                r={r}
                fill={zone.color}
                fillOpacity={0.12}
                stroke={zone.color}
                strokeOpacity={0.58}
                strokeWidth={1.6}
                strokeDasharray="6 4"
              />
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
          const colorUpper = route.color.toUpperCase();
          const markerEnd =
            colorUpper === '#B83227' || colorUpper === '#C0392B'
              ? 'url(#routeArrowCrimson)'
              : colorUpper === '#0D9488'
                ? 'url(#routeArrowTeal)'
                : colorUpper === '#2563EB'
                  ? 'url(#routeArrowBlue)'
                  : colorUpper === '#7C3AED'
                    ? 'url(#routeArrowPurple)'
                    : colorUpper === '#A67C37' || colorUpper === '#B45309'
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

        {/* Hoàng Sa & Trường Sa Sovereignty Markers (Vietnam, SEA & Asia Scopes) */}
        {showIslandsNow && hoangSaPt && hoangSaPt[0] > 10 && hoangSaPt[0] < width - 10 && (
          <g transform={`translate(${hoangSaPt[0]}, ${hoangSaPt[1]})`}>
            <circle r={5.5} fill="#C0392B" stroke="#ffffff" strokeWidth={2} />
            <circle r={12} fill="none" stroke="#C0392B" strokeDasharray="3 2.5" strokeWidth={1.3} />
            <rect x={14} y={-14} width={196} height={26} rx={7} fill="rgba(255,255,255,0.95)" stroke="#e7b6b0" strokeWidth={1.2} />
            <text x={22} y={4} fontSize={14.5} fontWeight={700} fill="#8e2318">
              Quần đảo Hoàng Sa (VN)
            </text>
          </g>
        )}
        {showIslandsNow && truongSaPt && truongSaPt[0] > 10 && truongSaPt[0] < width - 10 && (
          <g transform={`translate(${truongSaPt[0]}, ${truongSaPt[1]})`}>
            <circle r={5.5} fill="#C0392B" stroke="#ffffff" strokeWidth={2} />
            <circle r={12} fill="none" stroke="#C0392B" strokeDasharray="3 2.5" strokeWidth={1.3} />
            <rect x={14} y={-14} width={198} height={26} rx={7} fill="rgba(255,255,255,0.95)" stroke="#e7b6b0" strokeWidth={1.2} />
            <text x={22} y={4} fontSize={14.5} fontWeight={700} fill="#8e2318">
              Quần đảo Trường Sa (VN)
            </text>
          </g>
        )}

        {/* Interactive Numbered Landmark Pins (Strictly Preserving Category Color!) */}
        {visibleLandmarks.map((lm) => {
          const pt = projection(lm.coordinates);
          if (!pt || pt[0] < 6 || pt[0] > width - 6 || pt[1] < 6 || pt[1] > height - 6) return null;
          const isSel = lm.id === selectedLandmarkId;
          const isHov = lm.id === hoveredLandmarkId;
          const isHighlight = lm.id === stage.highlightLandmarkId;
          const categoryFill = getLandmarkCategoryColor(lm);

          return (
            <g
              key={lm.id}
              transform={`translate(${pt[0]}, ${pt[1]})`}
              onClick={(e) => {
                e.stopPropagation();
                onSelectLandmark(lm);
              }}
              onMouseEnter={() => setHoveredLandmarkId(lm.id)}
              onMouseLeave={() => setHoveredLandmarkId(null)}
              onPointerDown={(e) => {
                if (!editable) return;
                e.stopPropagation();
                setDraggingId(lm.id);
              }}
              className={editable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}
            >
              {(isSel || isHighlight) && (
                <circle r={isSel ? 22 : 18} fill={categoryFill} fillOpacity={0.22} stroke={categoryFill} strokeWidth={1.6}>
                  <animate
                    attributeName="r"
                    values={isSel ? '17;26;17' : '15;22;15'}
                    dur={isPlaying ? '1.6s' : '2.8s'}
                    repeatCount="indefinite"
                  />
                  <animate
                    attributeName="fill-opacity"
                    values="0.3;0.08;0.3"
                    dur={isPlaying ? '1.6s' : '2.8s'}
                    repeatCount="indefinite"
                  />
                </circle>
              )}

              {/* Selection outer gold-navy halo ring (highlights without changing semantic color!) */}
              {isSel && (
                <circle
                  r={17.5}
                  fill="none"
                  stroke="#B4883E"
                  strokeWidth={2.8}
                />
              )}

              <circle
                r={isSel ? 14 : isHov ? 13 : 11.5}
                fill={categoryFill}
                stroke="#ffffff"
                strokeWidth={isSel ? 3 : 2.4}
              />
              <text
                textAnchor="middle"
                y={4.8}
                fontSize={isSel ? 14 : 13}
                fontWeight={800}
                fill="#ffffff"
              >
                {lm.codeNumber}
              </text>
            </g>
          );
        })}

        {/* Collision-Free Smart Map Labels Layer (rendered above all pins & routes) */}
        {showLabels && !challengePromptMode && (
          <SmartMapLabelsSvgLayer
            layouts={smartLabels}
            onSelectLandmarkId={(id) => {
              const found = visibleLandmarks.find((l) => l.id === id);
              if (found) onSelectLandmark(found);
            }}
            onHoverLandmarkId={setHoveredLandmarkId}
          />
        )}

        {/* Compass Rose (Top Right) */}
        <g transform={`translate(${width - 44}, 44)`}>
          <circle r={24} fill="rgba(255,255,255,0.95)" stroke="#15294B" strokeWidth={1.5} />
          <polygon points="0,-18 5,0 0,4 -5,0" fill="#15294B" />
          <polygon points="0,18 5,0 0,-4 -5,0" fill="#B4883E" />
          <text textAnchor="middle" y={-6} fontSize={11} fontWeight={700} fill="#ffffff">
            B
          </text>
        </g>

        {/* True Dynamic Geodesic Scale Bar (Bottom Left) */}
        <g transform={`translate(18, ${height - 26})`}>
          <rect
            x={-6}
            y={-18}
            width={scaleBoxWidth}
            height={32}
            rx={8}
            fill="rgba(255,255,255,0.95)"
            stroke="#cbd5e1"
            strokeWidth={1}
          />
          <line x1={6} y1={2} x2={6 + scaleBar.barWidthPx} y2={2} stroke="#15294B" strokeWidth={3} />
          <line x1={6} y1={-4} x2={6} y2={6} stroke="#15294B" strokeWidth={1.8} />
          <line
            x1={6 + scaleBar.barWidthPx / 2}
            y1={-2}
            x2={6 + scaleBar.barWidthPx / 2}
            y2={4}
            stroke="#15294B"
            strokeWidth={1.2}
          />
          <line
            x1={6 + scaleBar.barWidthPx}
            y1={-4}
            x2={6 + scaleBar.barWidthPx}
            y2={6}
            stroke="#15294B"
            strokeWidth={1.8}
          />
          <text
            x={14 + scaleBar.barWidthPx}
            y={6.5}
            fontSize={14}
            fontWeight={700}
            fill="#15294B"
          >
            {scaleBar.label}
          </text>
        </g>
      </svg>

      {/* Collapsible, Context-Aware Legend Overlay */}
      <HistoricalLegend
        story={story}
        visibleLandmarks={visibleLandmarks}
        visibleRoutes={visibleRoutes}
        visibleZones={visibleZones}
        activeLayers={activeLayers}
        showVietnamIslands={showIslandsNow}
        isOpen={isLegendOpen}
        onToggle={handleToggleLegend}
        title="Chú giải"
      />

      {editable && (
        <div className="absolute right-3 bottom-3 bg-[#15294B]/92 text-white text-[13.5px] font-medium px-3 py-1.5 rounded-lg pointer-events-none">
          Nhấn trên bản đồ để thêm địa danh · Kéo thả điểm số để di chuyển vị trí
        </div>
      )}
    </div>
  );
}
