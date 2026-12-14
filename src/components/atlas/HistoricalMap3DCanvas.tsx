import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { feature } from 'topojson-client';
import { geoMercator, geoNaturalEarth1, geoPath } from 'd3-geo';
import worldAtlas from 'world-atlas/countries-110m.json';
import { RotateCcw } from 'lucide-react';
import { MAJOR_RIVERS_BY_SCOPE } from '../../data/historicalMapsData';
import type {
  HistoricalMapLandmark,
  HistoricalMapStage,
  HistoricalMapStory,
  MapLayerKey,
  MapRegionScope,
} from '../../types/history';
import {
  SCOPE_PROJECTION_CONFIG,
  getLandmarkCategoryColor,
  type MapViewFocusMode,
} from '../../utils/mapGeometry';
import { normalizeVietnameseText } from '../../utils/vietnameseText';
import { HistoricalLegend } from './HistoricalLegend';

interface ProjectedLabel {
  id: string;
  codeNumber: number;
  name: string;
  x: number;
  y: number;
  visible: boolean;
  isSelected: boolean;
  isHighlight: boolean;
  categoryColor: string;
}

interface HistoricalMap3DCanvasProps {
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
  isPlaying?: boolean;
  speed?: number;
  legendOpen?: boolean;
  onToggleLegend?: () => void;
}

const RELIEF_W = 14.4;
const RELIEF_D = 8.4;

function computeReliefElevation(scope: MapRegionScope, x: number, z: number): number {
  const nx = x / (RELIEF_W / 2);
  const nz = z / (RELIEF_D / 2);
  const detail = Math.max(0, Math.sin(x * 1.45 + 0.4) * Math.cos(z * 1.35 - 0.2)) * 0.045;

  if (scope === 'vietnam') {
    const eastSeaMask = nx > 0.14 ? Math.max(0, 1 - (nx - 0.14) * 3.2) : 1;
    const tayBac = Math.exp(-((nx + 0.42) ** 2 / 0.14 + (nz + 0.58) ** 2 / 0.16)) * 0.46;
    const truongSon = Math.exp(-((nx + 0.18 - nz * 0.12) ** 2 / 0.045 + (nz - 0.05) ** 2 / 0.42)) * 0.34;
    const tayNguyen = Math.exp(-((nx + 0.06) ** 2 / 0.06 + (nz - 0.35) ** 2 / 0.1)) * 0.28;
    return (tayBac + truongSon + tayNguyen + detail) * eastSeaMask;
  }

  if (scope === 'sea') {
    const indochina = Math.exp(-((nx + 0.28) ** 2 / 0.18 + (nz + 0.48) ** 2 / 0.22)) * 0.38;
    const archipelagoArc = Math.exp(-((nz - 0.58 - Math.sin(nx * 2.2) * 0.12) ** 2 / 0.035)) * 0.22;
    return indochina + archipelagoArc + detail * 0.85;
  }

  if (scope === 'asia') {
    const tibetPlateau = Math.exp(-((nx + 0.16) ** 2 / 0.16 + (nz + 0.02) ** 2 / 0.09)) * 0.54;
    const himalayaRidge = Math.exp(-((nx + 0.22) ** 2 / 0.14 + (nz - 0.12) ** 2 / 0.025)) * 0.3;
    const tianshan = Math.exp(-((nx + 0.32) ** 2 / 0.12 + (nz + 0.36) ** 2 / 0.05)) * 0.26;
    return tibetPlateau + himalayaRidge + tianshan + detail;
  }

  if (scope === 'europe') {
    const alps = Math.exp(-((nx + 0.08) ** 2 / 0.09 + (nz - 0.14) ** 2 / 0.04)) * 0.44;
    const pyrenees = Math.exp(-((nx + 0.52) ** 2 / 0.06 + (nz - 0.32) ** 2 / 0.03)) * 0.28;
    const carpathians = Math.exp(-((nx - 0.28) ** 2 / 0.08 + (nz - 0.06) ** 2 / 0.06)) * 0.24;
    const scandinavia = Math.exp(-((nx + 0.05) ** 2 / 0.14 + (nz + 0.72) ** 2 / 0.08)) * 0.28;
    return alps + pyrenees + carpathians + scandinavia + detail;
  }

  return detail;
}

function latLngToGlobeVector(lng: number, lat: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function buildReliefSurfaceTexture(
  scope: MapRegionScope,
  activeLayers: Record<MapLayerKey, boolean>,
  showVietnamIslands: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 934;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, '#c8e1f1');
  grad.addColorStop(0.55, '#b2d3e8');
  grad.addColorStop(1, '#9fc6e0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = 'rgba(21,41,75,0.08)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 8; i++) {
    const y = (canvas.height / 8) * i;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
  for (let i = 1; i < 12; i++) {
    const x = (canvas.width / 12) * i;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  const topo = worldAtlas as unknown as {
    type: 'Topology';
    objects: { countries: { type: 'GeometryCollection'; geometries: unknown[] } };
  };
  const fc = feature(topo as never, topo.objects.countries as never) as unknown as {
    features: Array<{ id?: string | number; geometry: unknown }>;
  };

  const cfg = SCOPE_PROJECTION_CONFIG[scope];
  const proj =
    scope === 'world'
      ? geoNaturalEarth1().scale(cfg.scale * 1.65).translate([canvas.width / 2, canvas.height / 2 + 20])
      : geoMercator()
          .center(cfg.center)
          .scale(cfg.scale * 1.65)
          .translate([canvas.width / 2, canvas.height / 2]);
  const path = geoPath(proj, ctx);

  for (const feat of fc.features) {
    const isVN = String(feat.id) === '704';
    ctx.beginPath();
    path(feat as never);
    ctx.fillStyle =
      isVN && (scope === 'vietnam' || scope === 'sea')
        ? '#e9cf93'
        : activeLayers.terrain
          ? '#e8dec8'
          : '#f2ece0';
    ctx.fill();
    if (activeLayers.coastline) {
      ctx.strokeStyle = isVN && (scope === 'vietnam' || scope === 'sea') ? '#8c5a18' : '#857b6b';
      ctx.lineWidth = isVN && (scope === 'vietnam' || scope === 'sea') ? 2.8 : 1.5;
      ctx.stroke();
    }
  }

  if (activeLayers.rivers) {
    const rivers = MAJOR_RIVERS_BY_SCOPE[scope] ?? [];
    ctx.strokeStyle = '#2d7bb3';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const r of rivers) {
      const pts = r.points.map((p) => proj(p)).filter((p): p is [number, number] => Boolean(p));
      if (pts.length < 2) continue;
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
      ctx.stroke();
    }
  }

  if (showVietnamIslands && (scope === 'vietnam' || scope === 'sea' || scope === 'asia')) {
    const drawIsland = (coord: [number, number], label: string) => {
      const pt = proj(coord);
      if (!pt) return;
      ctx.fillStyle = '#C0392B';
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.font = '700 22px "Be Vietnam Pro", sans-serif';
      ctx.fillStyle = '#8e2318';
      ctx.fillText(label, pt[0] + 15, pt[1] + 7);
    };
    drawIsland([112.0, 16.5], 'Quần đảo Hoàng Sa (VN)');
    drawIsland([114.2, 9.8], 'Quần đảo Trường Sa (VN)');
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function buildWorldGlobeTexture(activeLayers: Record<MapLayerKey, boolean>): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const ocean = ctx.createLinearGradient(0, 0, 0, canvas.height);
  ocean.addColorStop(0, '#16355a');
  ocean.addColorStop(0.5, '#1e4a7a');
  ocean.addColorStop(1, '#142f4f');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = ((90 - lat) / 180) * canvas.height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
  for (let lng = -150; lng <= 150; lng += 30) {
    const x = ((lng + 180) / 360) * canvas.width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  const topo = worldAtlas as unknown as {
    type: 'Topology';
    objects: { countries: { type: 'GeometryCollection'; geometries: unknown[] } };
  };
  const fc = feature(topo as never, topo.objects.countries as never) as unknown as {
    features: Array<{ id?: string | number; geometry: unknown }>;
  };

  const drawRing = (ring: number[][], fill: string, stroke: string) => {
    if (ring.length < 3) return;
    ctx.beginPath();
    ring.forEach(([lng, lat], i) => {
      const x = ((lng + 180) / 360) * canvas.width;
      const y = ((90 - lat) / 180) * canvas.height;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (activeLayers.coastline) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  };

  for (const feat of fc.features) {
    const isVN = String(feat.id) === '704';
    const fill = isVN ? '#e7c97f' : activeLayers.terrain ? '#ddd1b7' : '#e6decb';
    const stroke = isVN ? '#8c5a18' : '#7a7264';
    const geom = feat.geometry as { type: string; coordinates: unknown };
    if (geom.type === 'Polygon') {
      const coords = geom.coordinates as number[][][];
      if (coords[0]) drawRing(coords[0], fill, stroke);
    } else if (geom.type === 'MultiPolygon') {
      const polys = geom.coordinates as number[][][][];
      for (const p of polys) {
        if (p[0]) drawRing(p[0], fill, stroke);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Resolves 2D screen-space overlaps among projected 3D landmark badges,
 * strictly prioritizing the selected landmark (which is NEVER truncated or hidden).
 */
function resolveProjected3DLabelCollisions(
  rawLabels: ProjectedLabel[],
  containerW: number,
  containerH: number
): ProjectedLabel[] {
  const sorted = [...rawLabels].sort((a, b) => {
    if (a.isSelected !== b.isSelected) return a.isSelected ? -1 : 1;
    if (a.isHighlight !== b.isHighlight) return a.isHighlight ? -1 : 1;
    return a.codeNumber - b.codeNumber;
  });

  const placed: Array<{ x: number; y: number; w: number; h: number }> = [];
  const results: ProjectedLabel[] = [];

  for (const lb of sorted) {
    if (!lb.visible) continue;
    const estW = Math.min(310, Math.max(124, (`${lb.codeNumber}. ${lb.name}`).length * 8.2 + 26));
    const estH = 34;

    const clampedX = Math.max(estW / 2 + 12, Math.min(containerW - estW / 2 - 12, lb.x));
    const clampedY = Math.max(estH + 14, Math.min(containerH - 44, lb.y));

    const offsets = [
      { dx: 0, dy: 0 },
      { dx: 0, dy: -38 },
      { dx: 0, dy: 42 },
      { dx: estW * 0.48, dy: 0 },
      { dx: -estW * 0.48, dy: 0 },
    ];

    let placedCoords: { x: number; y: number } | null = null;
    for (const off of offsets) {
      const cx = Math.max(estW / 2 + 12, Math.min(containerW - estW / 2 - 12, clampedX + off.dx));
      const cy = Math.max(estH + 14, Math.min(containerH - 44, clampedY + off.dy));
      const box = { x: cx - estW / 2, y: cy - estH, w: estW, h: estH };
      const collides = placed.some(
        (p) =>
          !(
            box.x + box.w + 6 < p.x ||
            p.x + p.w + 6 < box.x ||
            box.y + box.h + 6 < p.y ||
            p.y + p.h + 6 < box.y
          )
      );
      if (!collides) {
        placed.push(box);
        placedCoords = { x: cx, y: cy };
        break;
      }
    }

    if (placedCoords || lb.isSelected) {
      const finalPos = placedCoords ?? { x: clampedX, y: clampedY };
      if (!placedCoords) {
        placed.push({ x: finalPos.x - estW / 2, y: finalPos.y - estH, w: estW, h: estH });
      }
      results.push({ ...lb, x: finalPos.x, y: finalPos.y, visible: true });
    }
  }

  return results;
}

export function HistoricalMap3DCanvas({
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
  isPlaying = false,
  speed = 1,
  legendOpen: controlledLegendOpen,
  onToggleLegend,
}: HistoricalMap3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [resetTick, setResetTick] = useState(0);
  const [internalLegendOpen, setInternalLegendOpen] = useState(false);

  const isLegendOpen =
    controlledLegendOpen !== undefined ? controlledLegendOpen : internalLegendOpen;
  const handleToggleLegend = () => {
    if (onToggleLegend) onToggleLegend();
    else setInternalLegendOpen((prev) => !prev);
  };

  const onSelectRef = useRef(onSelectLandmark);
  onSelectRef.current = onSelectLandmark;
  const playStateRef = useRef({ isPlaying, speed });
  playStateRef.current = { isPlaying, speed };

  const isGlobeMode = story.scope === 'world';

  const visibleLandmarks = useMemo(() => {
    const allowedIds = new Set(stage.visibleLandmarkIds);
    return story.landmarks.filter((lm) => {
      if (!challengePromptMode && allowedIds.size > 0 && !allowedIds.has(lm.id)) return false;
      if (lm.layerType === 'events' && !activeLayers.events) return false;
      if (lm.layerType === 'heritage' && !activeLayers.heritage) return false;
      if (lm.layerType === 'architecture' && !activeLayers.architecture) return false;
      if (lm.layerType === 'landmarks' && !activeLayers.landmarks) return false;
      return true;
    });
  }, [story.landmarks, stage.visibleLandmarkIds, activeLayers, challengePromptMode]);

  const visibleRoutes = useMemo(() => {
    if (!activeLayers.routes) return [];
    const activeIds = new Set(stage.activeRouteIds);
    return story.routes.filter((r) => activeIds.has(r.id));
  }, [story.routes, stage.activeRouteIds, activeLayers.routes]);

  const visibleZones = useMemo(() => {
    if (!activeLayers.zones) return [];
    const activeIds = new Set(stage.activeZoneIds);
    return story.zones.filter((z) => activeIds.has(z.id));
  }, [story.zones, stage.activeZoneIds, activeLayers.zones]);

  const selectedLandmark = useMemo(
    () => story.landmarks.find((lm) => lm.id === selectedLandmarkId) ?? null,
    [story.landmarks, selectedLandmarkId]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const width = el.clientWidth || 960;
    const height = el.clientHeight || 540;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isGlobeMode ? '#0f1d35' : '#dce9f3');

    const safeZoom = Math.max(0.7, Math.min(2.0, zoomLevel));
    const focusZoomBoost =
      viewFocusMode === 'landmark' ? 1.38 : viewFocusMode === 'overview' ? 0.86 : 1.05;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 160);
    if (isGlobeMode) {
      camera.position.set(0, 2.2, 6.2 / (safeZoom * focusZoomBoost));
    } else {
      camera.position.set(
        0,
        7.6 / (safeZoom * focusZoomBoost),
        7.4 / (safeZoom * focusZoomBoost)
      );
    }

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const gpuStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(gpuStr);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.72;

    const hemi = new THREE.HemisphereLight('#f8fbff', '#52657a', 0.95);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight('#fff6e5', 1.65);
    keyLight.position.set(7, 12, 8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0004;
    }
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight('#b7d3f2', 0.65);
    rimLight.position.set(-8, 6, -7);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = isGlobeMode ? 3.2 : 3.8;
    controls.maxDistance = isGlobeMode ? 11.5 : 18.5;
    if (!isGlobeMode) {
      controls.maxPolarAngle = Math.PI / 2.25;
      controls.minPolarAngle = 0.28;
    }

    const disposables: Array<{ dispose: () => void }> = [envRT, pmrem];
    const clickableMeshes: THREE.Object3D[] = [];
    const markerAnchors: Array<{
      lm: HistoricalMapLandmark;
      pos: THREE.Vector3;
      isSelected: boolean;
      isHighlight: boolean;
      categoryColor: string;
    }> = [];
    const animatedPulses: THREE.Mesh[] = [];
    const animatedRouteFlows: Array<{ curve: THREE.QuadraticBezierCurve3; mesh: THREE.Mesh; phase: number }> = [];
    let desiredControlsTarget: THREE.Vector3 | null = null;

    const cfg = SCOPE_PROJECTION_CONFIG[story.scope];
    const reliefProj = geoMercator()
      .center(cfg.center)
      .scale(cfg.scale * 1.65)
      .translate([800, 467]);

    const coordToReliefPos = (coord: [number, number], yOffset = 0.26): THREE.Vector3 => {
      const pt = reliefProj(coord) ?? [800, 467];
      const nx = pt[0] / 1600 - 0.5;
      const nz = pt[1] / 934 - 0.5;
      const rx = nx * RELIEF_W;
      const rz = nz * RELIEF_D;
      const groundY = activeLayers.terrain ? computeReliefElevation(story.scope, rx, rz) : 0;
      return new THREE.Vector3(rx, groundY + yOffset, rz);
    };

    // Determine target geographic focus coordinate based on viewFocusMode
    const targetGeoFocus: [number, number] =
      viewFocusMode === 'landmark' && selectedLandmark
        ? selectedLandmark.coordinates
        : visibleLandmarks.length > 0 && viewFocusMode === 'region'
          ? [
              visibleLandmarks.reduce((acc, l) => acc + l.coordinates[0], 0) / visibleLandmarks.length,
              visibleLandmarks.reduce((acc, l) => acc + l.coordinates[1], 0) / visibleLandmarks.length,
            ]
          : stage.focusCenter;

    const GLOBE_R = 2.25;

    if (isGlobeMode) {
      const globeTex = buildWorldGlobeTexture(activeLayers);
      disposables.push(globeTex);
      const globeGeo = new THREE.SphereGeometry(GLOBE_R, 64, 48);
      const globeMat = new THREE.MeshStandardMaterial({
        map: globeTex,
        roughness: 0.62,
        metalness: 0.08,
      });
      disposables.push(globeGeo, globeMat);
      scene.add(new THREE.Mesh(globeGeo, globeMat));

      const atmoGeo = new THREE.SphereGeometry(GLOBE_R * 1.032, 48, 36);
      const atmoMat = new THREE.MeshBasicMaterial({
        color: '#60a5fa',
        transparent: true,
        opacity: 0.12,
        side: THREE.BackSide,
      });
      disposables.push(atmoGeo, atmoMat);
      scene.add(new THREE.Mesh(atmoGeo, atmoMat));

      const focusVec = latLngToGlobeVector(targetGeoFocus[0], targetGeoFocus[1], 1).normalize();
      const targetDist = Math.max(3.5, Math.min(8.6, 5.9 / (safeZoom * focusZoomBoost)));
      camera.position.copy(focusVec.multiplyScalar(targetDist));
      camera.lookAt(0, 0, 0);

      for (const zn of visibleZones) {
        const pos = latLngToGlobeVector(zn.center[0], zn.center[1], GLOBE_R + 0.02);
        const ringGeo = new THREE.RingGeometry(0.18, Math.min(0.65, zn.radiusKm / 3600 + 0.22), 36);
        const ringMat = new THREE.MeshBasicMaterial({
          color: zn.color,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
        });
        disposables.push(ringGeo, ringMat);
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.copy(pos);
        ring.lookAt(pos.clone().multiplyScalar(2));
        scene.add(ring);
      }

      visibleRoutes.forEach((rt, rIdx) => {
        const start = latLngToGlobeVector(rt.from[0], rt.from[1], GLOBE_R + 0.03);
        const end = latLngToGlobeVector(rt.to[0], rt.to[1], GLOBE_R + 0.03);
        const mid = start.clone().add(end).multiplyScalar(0.5).normalize().multiplyScalar(GLOBE_R + 0.45);
        const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
        const tubeGeo = new THREE.TubeGeometry(curve, 40, 0.022, 8, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: rt.color,
          emissive: rt.color,
          emissiveIntensity: 0.35,
          roughness: 0.35,
        });
        const travelerGeo = new THREE.SphereGeometry(0.052, 14, 12);
        const travelerMat = new THREE.MeshStandardMaterial({
          color: '#ffffff',
          emissive: rt.color,
          emissiveIntensity: 0.85,
          roughness: 0.2,
        });
        disposables.push(tubeGeo, tubeMat, travelerGeo, travelerMat);
        scene.add(new THREE.Mesh(tubeGeo, tubeMat));
        const traveler = new THREE.Mesh(travelerGeo, travelerMat);
        traveler.position.copy(curve.getPointAt(0));
        scene.add(traveler);
        animatedRouteFlows.push({ curve, mesh: traveler, phase: rIdx * 0.27 });
      });

      // Composite landmark pins on Globe (strictly preserving category color!)
      for (const lm of visibleLandmarks) {
        const isSel = lm.id === selectedLandmarkId;
        const isHigh = lm.id === stage.highlightLandmarkId;
        const categoryColor = getLandmarkCategoryColor(lm);
        const base = latLngToGlobeVector(lm.coordinates[0], lm.coordinates[1], GLOBE_R);
        const normal = base.clone().normalize();
        const tip = base.clone().add(normal.clone().multiplyScalar(isSel ? 0.3 : 0.2));

        const group = new THREE.Group();
        const stemGeo = new THREE.CylinderGeometry(0.016, 0.024, isSel ? 0.26 : 0.16, 12);
        const stemMat = new THREE.MeshStandardMaterial({
          color: isSel ? '#f4d38c' : '#f8fafc',
          metalness: 0.4,
          roughness: 0.3,
        });
        const headGeo = new THREE.SphereGeometry(isSel ? 0.095 : 0.068, 20, 16);
        const headMat = new THREE.MeshStandardMaterial({
          color: categoryColor,
          emissive: categoryColor,
          emissiveIntensity: isSel ? 0.55 : 0.28,
          roughness: 0.24,
        });
        disposables.push(stemGeo, stemMat, headGeo, headMat);

        const stem = new THREE.Mesh(stemGeo, stemMat);
        stem.position.copy(base.clone().add(normal.clone().multiplyScalar(isSel ? 0.13 : 0.08)));
        stem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

        const head = new THREE.Mesh(headGeo, headMat);
        head.position.copy(tip);
        head.userData = { landmark: lm };

        group.add(stem, head);

        if (isSel) {
          // Gold selection ring around base on globe
          const selRingGeo = new THREE.RingGeometry(0.09, 0.145, 28);
          const selRingMat = new THREE.MeshBasicMaterial({
            color: '#f4c459',
            transparent: true,
            opacity: 0.88,
            side: THREE.DoubleSide,
          });
          disposables.push(selRingGeo, selRingMat);
          const selRing = new THREE.Mesh(selRingGeo, selRingMat);
          selRing.position.copy(base.clone().add(normal.clone().multiplyScalar(0.025)));
          selRing.lookAt(base.clone().multiplyScalar(2));
          group.add(selRing);
        }

        scene.add(group);
        clickableMeshes.push(head);
        markerAnchors.push({
          lm,
          pos: tip.clone().add(normal.clone().multiplyScalar(0.14)),
          isSelected: isSel,
          isHighlight: isHigh,
          categoryColor,
        });
      }
    } else {
      // Regional 3D Relief Terrain Map Mode
      const baseGeo = new THREE.BoxGeometry(RELIEF_W + 0.6, 0.55, RELIEF_D + 0.6);
      const baseMat = new THREE.MeshStandardMaterial({ color: '#1b2c49', roughness: 0.55, metalness: 0.15 });
      const trimGeo = new THREE.BoxGeometry(RELIEF_W + 0.72, 0.08, RELIEF_D + 0.72);
      const trimMat = new THREE.MeshStandardMaterial({ color: '#b78b3e', roughness: 0.35, metalness: 0.55 });
      disposables.push(baseGeo, baseMat, trimGeo, trimMat);
      const baseMesh = new THREE.Mesh(baseGeo, baseMat);
      baseMesh.position.y = -0.32;
      baseMesh.receiveShadow = true;
      const trimMesh = new THREE.Mesh(trimGeo, trimMat);
      trimMesh.position.y = -0.02;
      scene.add(baseMesh, trimMesh);

      const surfTex = buildReliefSurfaceTexture(story.scope, activeLayers, showVietnamIslands);
      disposables.push(surfTex);
      const planeGeo = new THREE.PlaneGeometry(RELIEF_W, RELIEF_D, 72, 44);
      planeGeo.rotateX(-Math.PI / 2);

      if (activeLayers.terrain) {
        const posAttr = planeGeo.attributes.position;
        for (let i = 0; i < posAttr.count; i++) {
          const x = posAttr.getX(i);
          const z = posAttr.getZ(i);
          posAttr.setY(i, computeReliefElevation(story.scope, x, z));
        }
        planeGeo.computeVertexNormals();
      }

      const planeMat = new THREE.MeshStandardMaterial({
        map: surfTex,
        roughness: 0.78,
        metalness: 0.04,
      });
      disposables.push(planeGeo, planeMat);
      const terrainMesh = new THREE.Mesh(planeGeo, planeMat);
      terrainMesh.position.y = 0.04;
      terrainMesh.receiveShadow = true;
      scene.add(terrainMesh);

      if (showVietnamIslands && (story.scope === 'vietnam' || story.scope === 'sea' || story.scope === 'asia')) {
        const islandCoords: Array<[number, number]> = [
          [112.0, 16.5],
          [114.2, 9.8],
        ];
        for (const ic of islandCoords) {
          const ip = coordToReliefPos(ic, 0.08);
          const atollGeo = new THREE.CylinderGeometry(0.16, 0.24, 0.08, 16);
          const atollMat = new THREE.MeshStandardMaterial({ color: '#C0392B', roughness: 0.4 });
          const ringGeo = new THREE.TorusGeometry(0.28, 0.02, 8, 28);
          ringGeo.rotateX(Math.PI / 2);
          const ringMat = new THREE.MeshBasicMaterial({ color: '#C0392B', transparent: true, opacity: 0.55 });
          disposables.push(atollGeo, atollMat, ringGeo, ringMat);
          const atoll = new THREE.Mesh(atollGeo, atollMat);
          atoll.position.copy(ip);
          const ring = new THREE.Mesh(ringGeo, ringMat);
          ring.position.set(ip.x, ip.y + 0.02, ip.z);
          scene.add(atoll, ring);
        }
      }

      for (const zn of visibleZones) {
        const center = coordToReliefPos(zn.center, 0.14);
        const radius = Math.max(0.45, Math.min(2.6, (zn.radiusKm / cfg.kmPerPx) * 0.015));
        const discGeo = new THREE.CylinderGeometry(radius, radius, 0.03, 40);
        const discMat = new THREE.MeshStandardMaterial({
          color: zn.color,
          transparent: true,
          opacity: 0.22,
          roughness: 0.6,
        });
        const ringGeo = new THREE.TorusGeometry(radius, 0.024, 10, 48);
        ringGeo.rotateX(Math.PI / 2);
        const ringMat = new THREE.MeshStandardMaterial({ color: zn.color, roughness: 0.4 });
        disposables.push(discGeo, discMat, ringGeo, ringMat);
        const disc = new THREE.Mesh(discGeo, discMat);
        disc.position.copy(center);
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.set(center.x, center.y + 0.02, center.z);
        scene.add(disc, ring);
      }

      visibleRoutes.forEach((rt, rIdx) => {
        const pFrom = coordToReliefPos(rt.from, 0.2);
        const pTo = coordToReliefPos(rt.to, 0.2);
        const pMid = rt.via
          ? coordToReliefPos(rt.via, 0.72)
          : pFrom.clone().add(pTo).multiplyScalar(0.5).setY(Math.max(pFrom.y, pTo.y) + 0.62);
        const curve = new THREE.QuadraticBezierCurve3(pFrom, pMid, pTo);
        const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.048, 10, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: rt.color,
          emissive: rt.color,
          emissiveIntensity: 0.22,
          roughness: 0.38,
        });
        const travelerGeo = new THREE.SphereGeometry(0.11, 16, 14);
        const travelerMat = new THREE.MeshStandardMaterial({
          color: '#ffffff',
          emissive: rt.color,
          emissiveIntensity: 0.75,
          roughness: 0.2,
        });
        disposables.push(tubeGeo, tubeMat, travelerGeo, travelerMat);
        const tube = new THREE.Mesh(tubeGeo, tubeMat);
        if (!isSoftwareGl) tube.castShadow = true;
        scene.add(tube);
        const traveler = new THREE.Mesh(travelerGeo, travelerMat);
        traveler.position.copy(curve.getPointAt(0));
        scene.add(traveler);
        animatedRouteFlows.push({ curve, mesh: traveler, phase: rIdx * 0.29 });
      });

      // Grounded Landmark Monuments (strictly preserving category color; gold collar marks selection!)
      for (const lm of visibleLandmarks) {
        const isSel = lm.id === selectedLandmarkId;
        const isHigh = lm.id === stage.highlightLandmarkId;
        const categoryColor = getLandmarkCategoryColor(lm);
        const basePos = coordToReliefPos(lm.coordinates, 0.08);
        const poleH = isSel ? 0.9 : 0.62;

        const pedestalGeo = new THREE.CylinderGeometry(0.2, 0.26, 0.14, 18);
        const pedestalMat = new THREE.MeshStandardMaterial({
          color: isSel ? '#f4d38c' : '#f8fafc',
          roughness: 0.32,
          metalness: isSel ? 0.45 : 0.18,
        });
        disposables.push(pedestalGeo, pedestalMat);
        const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
        pedestal.position.copy(basePos);
        if (!isSoftwareGl) pedestal.castShadow = true;
        scene.add(pedestal);

        let topMesh: THREE.Mesh;
        if (lm.layerType === 'architecture') {
          const bodyGeo = new THREE.BoxGeometry(0.24, poleH * 0.68, 0.24);
          const bodyMat = new THREE.MeshStandardMaterial({ color: '#e6dcc8', roughness: 0.45 });
          const roofGeo = new THREE.ConeGeometry(isSel ? 0.3 : 0.26, 0.28, 4);
          const roofMat = new THREE.MeshStandardMaterial({
            color: categoryColor,
            emissive: categoryColor,
            emissiveIntensity: isSel ? 0.4 : 0.16,
            roughness: 0.3,
          });
          disposables.push(bodyGeo, bodyMat, roofGeo, roofMat);
          const body = new THREE.Mesh(bodyGeo, bodyMat);
          body.position.set(basePos.x, basePos.y + poleH * 0.34 + 0.07, basePos.z);
          topMesh = new THREE.Mesh(roofGeo, roofMat);
          topMesh.rotation.y = Math.PI / 4;
          topMesh.position.set(basePos.x, basePos.y + poleH * 0.68 + 0.21, basePos.z);
          if (!isSoftwareGl) {
            body.castShadow = true;
            topMesh.castShadow = true;
          }
          scene.add(body, topMesh);
        } else if (lm.layerType === 'heritage') {
          const steleGeo = new THREE.BoxGeometry(0.18, poleH * 0.82, 0.08);
          const steleMat = new THREE.MeshStandardMaterial({ color: '#d4c39c', roughness: 0.5, metalness: 0.15 });
          const finialGeo = new THREE.OctahedronGeometry(isSel ? 0.21 : 0.15, 0);
          const finialMat = new THREE.MeshStandardMaterial({
            color: categoryColor,
            emissive: categoryColor,
            emissiveIntensity: isSel ? 0.42 : 0.2,
            roughness: 0.25,
          });
          disposables.push(steleGeo, steleMat, finialGeo, finialMat);
          const stele = new THREE.Mesh(steleGeo, steleMat);
          stele.position.set(basePos.x, basePos.y + poleH * 0.41 + 0.07, basePos.z);
          topMesh = new THREE.Mesh(finialGeo, finialMat);
          topMesh.position.set(basePos.x, basePos.y + poleH * 0.82 + 0.22, basePos.z);
          if (!isSoftwareGl) {
            stele.castShadow = true;
            topMesh.castShadow = true;
          }
          scene.add(stele, topMesh);
        } else {
          const poleGeo = new THREE.CylinderGeometry(0.032, 0.038, poleH, 12);
          const poleMat = new THREE.MeshStandardMaterial({ color: '#b78b3e', roughness: 0.3, metalness: 0.6 });
          const orbGeo = new THREE.SphereGeometry(isSel ? 0.23 : 0.16, 22, 18);
          const orbMat = new THREE.MeshStandardMaterial({
            color: categoryColor,
            emissive: categoryColor,
            emissiveIntensity: isSel ? 0.42 : 0.2,
            roughness: 0.25,
          });
          disposables.push(poleGeo, poleMat, orbGeo, orbMat);
          const pole = new THREE.Mesh(poleGeo, poleMat);
          pole.position.set(basePos.x, basePos.y + poleH / 2 + 0.06, basePos.z);
          topMesh = new THREE.Mesh(orbGeo, orbMat);
          topMesh.position.set(basePos.x, basePos.y + poleH + 0.12, basePos.z);
          if (!isSoftwareGl) topMesh.castShadow = true;
          scene.add(pole, topMesh);
        }

        topMesh.userData = { landmark: lm };
        clickableMeshes.push(topMesh);

        if (isSel || isHigh) {
          const haloGeo = new THREE.RingGeometry(0.28, 0.42, 28);
          haloGeo.rotateX(-Math.PI / 2);
          const haloMat = new THREE.MeshBasicMaterial({
            color: isSel ? '#B4883E' : categoryColor,
            transparent: true,
            opacity: 0.65,
            side: THREE.DoubleSide,
          });
          disposables.push(haloGeo, haloMat);
          const halo = new THREE.Mesh(haloGeo, haloMat);
          halo.position.set(basePos.x, basePos.y + 0.06, basePos.z);
          scene.add(halo);
          animatedPulses.push(halo);
        }

        markerAnchors.push({
          lm,
          pos: new THREE.Vector3(basePos.x, basePos.y + poleH + 0.45, basePos.z),
          isSelected: isSel,
          isHighlight: isHigh,
          categoryColor,
        });
      }

      const targetPos = coordToReliefPos(targetGeoFocus, 0.2);
      desiredControlsTarget = new THREE.Vector3(
        THREE.MathUtils.clamp(targetPos.x, -4.5, 4.5),
        0.2,
        THREE.MathUtils.clamp(targetPos.z, -2.5, 2.5)
      );
      controls.target.copy(desiredControlsTarget);
      controls.update();
    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const lm = hits[0].object.userData.landmark as HistoricalMapLandmark | undefined;
        if (lm) onSelectRef.current(lm);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!el) return;
      const w = el.clientWidth || 960;
      const h = el.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const projVec = new THREE.Vector3();
    let rafId = 0;
    let frameCount = 0;
    const clock = new THREE.Clock();
    let flowClock = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;
      const { isPlaying: playingNow, speed: speedNow } = playStateRef.current;

      if (desiredControlsTarget && !isGlobeMode) {
        controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredControlsTarget.x, 4, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredControlsTarget.z, 4, dt);
      }
      controls.update();

      flowClock += dt * (playingNow ? 0.32 * Math.max(0.5, speedNow) : 0.11);
      for (const flow of animatedRouteFlows) {
        const t = (flowClock + flow.phase) % 1;
        flow.mesh.position.copy(flow.curve.getPointAt(t));
        flow.mesh.scale.setScalar(playingNow ? 1.15 : 0.85);
      }

      for (const halo of animatedPulses) {
        const s = 1 + Math.sin(elapsed * 2.8) * 0.15;
        halo.scale.set(s, 1, s);
      }

      renderer.render(scene, camera);

      frameCount++;
      if (frameCount % 3 === 0) {
        const cw = el.clientWidth || 960;
        const ch = el.clientHeight || 540;
        const rawProjected: ProjectedLabel[] = markerAnchors.map((item) => {
          projVec.copy(item.pos).project(camera);
          let isFront = projVec.z < 1;
          if (isGlobeMode) {
            const dot = item.pos.clone().normalize().dot(camera.position.clone().normalize());
            isFront = isFront && dot > 0.15;
          }
          return {
            id: item.lm.id,
            codeNumber: item.lm.codeNumber,
            name: normalizeVietnameseText(item.lm.name),
            x: (projVec.x * 0.5 + 0.5) * cw,
            y: (-projVec.y * 0.5 + 0.5) * ch,
            visible: isFront,
            isSelected: item.isSelected,
            isHighlight: item.isHighlight,
            categoryColor: item.categoryColor,
          };
        });
        setLabels(resolveProjected3DLabelCollisions(rawProjected, cw, ch));
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [
    story.id,
    story.scope,
    stage.id,
    stage.focusCenter,
    selectedLandmarkId,
    selectedLandmark,
    visibleLandmarks,
    visibleRoutes,
    visibleZones,
    activeLayers,
    zoomLevel,
    viewFocusMode,
    showVietnamIslands,
    isGlobeMode,
    resetTick,
  ]);

  const showIslandsNow =
    showVietnamIslands &&
    (story.scope === 'vietnam' || story.scope === 'sea' || story.scope === 'asia');

  return (
    <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-stone-200 bg-[#0f1d35] shadow-inner">
      <div ref={containerRef} className="w-full h-full" />

      {/* Collision-Resolved HTML Landmark Badges (Selected Landmark ALWAYS Shown Full, Never Truncated!) */}
      {showLabels && !challengePromptMode && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {labels.map((lb) =>
            lb.visible ? (
              <button
                key={lb.id}
                type="button"
                onClick={() => {
                  const found = story.landmarks.find((l) => l.id === lb.id);
                  if (found) onSelectLandmark(found);
                }}
                style={{ left: `${lb.x}px`, top: `${lb.y}px` }}
                className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-full inline-flex items-center gap-2 px-2.5 py-1 rounded-lg text-[15px] font-semibold shadow-md border transition-colors max-w-[320px] text-left leading-snug ${
                  lb.isSelected
                    ? 'bg-[#15294B] text-white border-[#B4883E] z-20'
                    : 'bg-white/96 text-[#15294B] border-stone-300 hover:border-[#B4883E] z-10 whitespace-nowrap'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/80"
                  style={{ backgroundColor: lb.categoryColor }}
                />
                <span>
                  {lb.codeNumber}. {lb.name}
                </span>
              </button>
            ) : null
          )}
        </div>
      )}

      {/* Quick 3D Camera Reset Button */}
      <button
        type="button"
        onClick={() => setResetTick((t) => t + 1)}
        title="Đặt lại góc nhìn 3D"
        className="absolute right-3 top-3 z-20 min-h-[40px] px-3 py-1.5 rounded-xl bg-white/95 hover:bg-white text-[#15294B] text-[14px] font-semibold border border-stone-200 shadow-sm flex items-center gap-1.5"
      >
        <RotateCcw className="w-4 h-4 text-[#B4883E]" />
        Đặt lại góc nhìn
      </button>

      {/* Collapsible, Context-Filtered Legend */}
      <HistoricalLegend
        story={story}
        visibleLandmarks={visibleLandmarks}
        visibleRoutes={visibleRoutes}
        visibleZones={visibleZones}
        activeLayers={activeLayers}
        showVietnamIslands={showIslandsNow}
        isOpen={isLegendOpen}
        onToggle={handleToggleLegend}
        title={isGlobeMode ? 'Chú giải địa cầu' : 'Chú giải sa bàn'}
      />

      <div className="absolute right-3 bottom-3 bg-[#15294B]/88 text-white text-[13.5px] font-medium px-3 py-1.5 rounded-lg pointer-events-none">
        {isGlobeMode
          ? 'Kéo xoay địa cầu · Cuộn phóng to/nhỏ · Nhấn điểm màu để xem tư liệu'
          : 'Kéo xoay sa bàn địa hình · Cuộn phóng to/nhỏ · Nhấn cột mốc để khám phá'}
      </div>
    </div>
  );
}
