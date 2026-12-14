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
import { normalizeVietnameseText } from '../../utils/vietnameseText';
import { SCOPE_PROJECTION_CONFIG } from './HistoricalMap2DCanvas';

interface ProjectedLabel {
  id: string;
  codeNumber: number;
  name: string;
  x: number;
  y: number;
  visible: boolean;
  isSelected: boolean;
  isHighlight: boolean;
}

interface HistoricalMap3DCanvasProps {
  story: HistoricalMapStory;
  stage: HistoricalMapStage;
  selectedLandmarkId: string | null;
  onSelectLandmark: (landmark: HistoricalMapLandmark) => void;
  activeLayers: Record<MapLayerKey, boolean>;
  showLabels: boolean;
  zoomLevel: number;
  showVietnamIslands?: boolean;
  challengePromptMode?: boolean;
  isPlaying?: boolean;
  speed?: number;
}

const RELIEF_W = 14.4;
const RELIEF_D = 8.4;

/**
 * Distinct procedural regional topographic relief profiles so each geographic scope
 * displays authentic mountain ranges, plateaus, river deltas, and maritime basins.
 */
function computeReliefElevation(scope: MapRegionScope, x: number, z: number): number {
  const nx = x / (RELIEF_W / 2); // -1 .. +1 (West .. East)
  const nz = z / (RELIEF_D / 2); // -1 .. +1 (North .. South)
  const detail = Math.max(0, Math.sin(x * 1.45 + 0.4) * Math.cos(z * 1.35 - 0.2)) * 0.045;

  if (scope === 'vietnam') {
    // Tây Bắc massif (upper-left) + Trường Sơn mountain spine (west-central), flat Biển Đông (east)
    const eastSeaMask = nx > 0.14 ? Math.max(0, 1 - (nx - 0.14) * 3.2) : 1;
    const tayBac = Math.exp(-((nx + 0.42) ** 2 / 0.14 + (nz + 0.58) ** 2 / 0.16)) * 0.46;
    const truongSon = Math.exp(-((nx + 0.18 - nz * 0.12) ** 2 / 0.045 + (nz - 0.05) ** 2 / 0.42)) * 0.34;
    const tayNguyen = Math.exp(-((nx + 0.06) ** 2 / 0.06 + (nz - 0.35) ** 2 / 0.1)) * 0.28;
    return (tayBac + truongSon + tayNguyen + detail) * eastSeaMask;
  }

  if (scope === 'sea') {
    // Northern Indochina highlands + volcanic island arcs (Sumatra/Java) + maritime basin
    const indochina = Math.exp(-((nx + 0.28) ** 2 / 0.18 + (nz + 0.48) ** 2 / 0.22)) * 0.38;
    const archipelagoArc = Math.exp(-((nz - 0.58 - Math.sin(nx * 2.2) * 0.12) ** 2 / 0.035)) * 0.22;
    return indochina + archipelagoArc + detail * 0.85;
  }

  if (scope === 'asia') {
    // High Tibetan Plateau & Himalayan arc in center-west + Altai ridges + fertile East/South river plains
    const tibetPlateau = Math.exp(-((nx + 0.16) ** 2 / 0.16 + (nz + 0.02) ** 2 / 0.09)) * 0.54;
    const himalayaRidge = Math.exp(-((nx + 0.22) ** 2 / 0.14 + (nz - 0.12) ** 2 / 0.025)) * 0.3;
    const tianshan = Math.exp(-((nx + 0.32) ** 2 / 0.12 + (nz + 0.36) ** 2 / 0.05)) * 0.26;
    return tibetPlateau + himalayaRidge + tianshan + detail;
  }

  if (scope === 'europe') {
    // Alpine mountain arc (south-central) + Pyrenees (southwest) + Carpathians (east-central) + flat Northern plain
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
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

function buildReliefSurfaceTexture(
  scope: MapRegionScope,
  activeLayers: Record<MapLayerKey, boolean>,
  showVietnamIslands: boolean,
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

  // Subtle bathymetry grid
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

  // Rivers on relief texture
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

  // Hoàng Sa & Trường Sa labels directly on terrain map for Vietnam/SEA/Asia scopes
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

  // Graticule lines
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

export function HistoricalMap3DCanvas({
  story,
  stage,
  selectedLandmarkId,
  onSelectLandmark,
  activeLayers,
  showLabels,
  zoomLevel,
  showVietnamIslands = story.showVietnamIslands,
  challengePromptMode = false,
  isPlaying = false,
  speed = 1,
}: HistoricalMap3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [resetTick, setResetTick] = useState(0);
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

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const width = el.clientWidth || 960;
    const height = el.clientHeight || 540;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isGlobeMode ? '#0f1d35' : '#dce9f3');

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 160);
    if (isGlobeMode) {
      camera.position.set(0, 2.2, 6.4 / Math.max(0.75, Math.min(1.6, zoomLevel)));
    } else {
      camera.position.set(0, 7.8 / Math.max(0.75, Math.min(1.6, zoomLevel)), 7.6 / Math.max(0.75, Math.min(1.6, zoomLevel)));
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

    // Warm key + cool hemisphere lighting (threejs skill constitution)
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
    controls.minDistance = isGlobeMode ? 3.4 : 4.2;
    controls.maxDistance = isGlobeMode ? 11.5 : 18.5;
    if (!isGlobeMode) {
      controls.maxPolarAngle = Math.PI / 2.25;
      controls.minPolarAngle = 0.28;
    }

    const disposables: Array<{ dispose: () => void }> = [envRT, pmrem];
    const clickableMeshes: THREE.Object3D[] = [];
    const markerAnchors: Array<{ lm: HistoricalMapLandmark; pos: THREE.Vector3; isSelected: boolean; isHighlight: boolean }> = [];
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

    const GLOBE_R = 2.25;

    if (isGlobeMode) {
      // Interactive 3D Globe Mode
      const globeTex = buildWorldGlobeTexture(activeLayers);
      disposables.push(globeTex);
      const globeGeo = new THREE.SphereGeometry(GLOBE_R, 64, 48);
      const globeMat = new THREE.MeshStandardMaterial({
        map: globeTex,
        roughness: 0.62,
        metalness: 0.08,
      });
      disposables.push(globeGeo, globeMat);
      const globe = new THREE.Mesh(globeGeo, globeMat);
      scene.add(globe);

      // Subtle atmospheric halo
      const atmoGeo = new THREE.SphereGeometry(GLOBE_R * 1.032, 48, 36);
      const atmoMat = new THREE.MeshBasicMaterial({
        color: '#60a5fa',
        transparent: true,
        opacity: 0.12,
        side: THREE.BackSide,
      });
      disposables.push(atmoGeo, atmoMat);
      scene.add(new THREE.Mesh(atmoGeo, atmoMat));

      // Focus camera cleanly toward stage focusCenter on stage change
      const focusVec = latLngToGlobeVector(stage.focusCenter[0], stage.focusCenter[1], 1).normalize();
      const targetDist = 6.2 / Math.max(0.75, Math.min(1.6, zoomLevel));
      camera.position.copy(focusVec.multiplyScalar(targetDist));
      camera.lookAt(0, 0, 0);

      // Zones on Globe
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

      // Routes as elevated 3D great-circle tubes with animated travelling progression orb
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

      // Composite landmark pins on Globe
      for (const lm of visibleLandmarks) {
        const isSel = lm.id === selectedLandmarkId;
        const isHigh = lm.id === stage.highlightLandmarkId;
        const color = isSel ? '#f59e0b' : isHigh ? '#ef4444' : '#e11d48';
        const base = latLngToGlobeVector(lm.coordinates[0], lm.coordinates[1], GLOBE_R);
        const normal = base.clone().normalize();
        const tip = base.clone().add(normal.clone().multiplyScalar(isSel ? 0.28 : 0.2));

        const group = new THREE.Group();
        const stemGeo = new THREE.CylinderGeometry(0.016, 0.022, isSel ? 0.24 : 0.16, 12);
        const stemMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', metalness: 0.35, roughness: 0.3 });
        const headGeo = new THREE.SphereGeometry(isSel ? 0.085 : 0.065, 20, 16);
        const headMat = new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: isSel ? 0.55 : 0.28,
          roughness: 0.25,
        });
        disposables.push(stemGeo, stemMat, headGeo, headMat);

        const stem = new THREE.Mesh(stemGeo, stemMat);
        stem.position.copy(base.clone().add(normal.clone().multiplyScalar(isSel ? 0.12 : 0.08)));
        stem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

        const head = new THREE.Mesh(headGeo, headMat);
        head.position.copy(tip);
        head.userData = { landmark: lm };

        group.add(stem, head);
        scene.add(group);
        clickableMeshes.push(head);
        markerAnchors.push({ lm, pos: tip.clone().add(normal.clone().multiplyScalar(0.12)), isSelected: isSel, isHighlight: isHigh });
      }
    } else {
      // Regional 3D Relief Terrain Map Mode (Sandtable Board)
      // Wooden Museum Plinth Base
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

      // Relief Displaced Surface Mesh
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

      // Raised 3D Sovereign Island Beacons for Hoàng Sa & Trường Sa when applicable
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

      // Historical Space / Influence Zones on 3D Relief
      for (const zn of visibleZones) {
        const center = coordToReliefPos(zn.center, 0.14);
        const radius = Math.max(0.45, Math.min(2.6, (zn.radiusKm / cfg.kmPerPx) * 0.015));
        const discGeo = new THREE.CylinderGeometry(radius, radius, 0.03, 40);
        const discMat = new THREE.MeshStandardMaterial({
          color: zn.color,
          transparent: true,
          opacity: 0.24,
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

      // Elevated 3D Routes on Relief Map with Animated Travelling Orbs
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

      // Distinct Grounded Landmark Silhouettes by Layer Type (Architecture / Heritage / Events)
      for (const lm of visibleLandmarks) {
        const isSel = lm.id === selectedLandmarkId;
        const isHigh = lm.id === stage.highlightLandmarkId;
        const color = isSel
          ? '#15294B'
          : isHigh
            ? '#C0392B'
            : lm.layerType === 'heritage'
              ? '#0D9488'
              : lm.layerType === 'architecture'
                ? '#B45309'
                : '#B83227';
        const basePos = coordToReliefPos(lm.coordinates, 0.08);
        const poleH = isSel ? 0.85 : 0.62;

        const pedestalGeo = new THREE.CylinderGeometry(0.2, 0.26, 0.14, 18);
        const pedestalMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35, metalness: 0.2 });
        disposables.push(pedestalGeo, pedestalMat);
        const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
        pedestal.position.copy(basePos);
        if (!isSoftwareGl) pedestal.castShadow = true;
        scene.add(pedestal);

        let topMesh: THREE.Mesh;
        if (lm.layerType === 'architecture') {
          // Tiered pavilion monument silhouette
          const bodyGeo = new THREE.BoxGeometry(0.24, poleH * 0.68, 0.24);
          const bodyMat = new THREE.MeshStandardMaterial({ color: '#e6dcc8', roughness: 0.45 });
          const roofGeo = new THREE.ConeGeometry(0.26, 0.28, 4);
          const roofMat = new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: isSel ? 0.38 : 0.16,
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
          // Commemorative stele + gilded finial silhouette
          const steleGeo = new THREE.BoxGeometry(0.18, poleH * 0.82, 0.08);
          const steleMat = new THREE.MeshStandardMaterial({ color: '#d4c39c', roughness: 0.5, metalness: 0.15 });
          const finialGeo = new THREE.OctahedronGeometry(isSel ? 0.19 : 0.15, 0);
          const finialMat = new THREE.MeshStandardMaterial({
            color,
            emissive: color,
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
          // Standard brass beacon spire + glowing orb
          const poleGeo = new THREE.CylinderGeometry(0.032, 0.038, poleH, 12);
          const poleMat = new THREE.MeshStandardMaterial({ color: '#b78b3e', roughness: 0.3, metalness: 0.6 });
          const orbGeo = new THREE.SphereGeometry(isSel ? 0.21 : 0.16, 22, 18);
          const orbMat = new THREE.MeshStandardMaterial({
            color,
            emissive: color,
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
          const haloGeo = new THREE.RingGeometry(0.24, 0.36, 28);
          haloGeo.rotateX(-Math.PI / 2);
          const haloMat = new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.55,
            side: THREE.DoubleSide,
          });
          disposables.push(haloGeo, haloMat);
          const halo = new THREE.Mesh(haloGeo, haloMat);
          halo.position.set(basePos.x, basePos.y + 0.05, basePos.z);
          scene.add(halo);
          animatedPulses.push(halo);
        }

        markerAnchors.push({
          lm,
          pos: new THREE.Vector3(basePos.x, basePos.y + poleH + 0.45, basePos.z),
          isSelected: isSel,
          isHighlight: isHigh,
        });
      }

      // Smoothly damp OrbitControls target toward stage focus
      const targetPos = coordToReliefPos(stage.focusCenter, 0.2);
      desiredControlsTarget = new THREE.Vector3(
        THREE.MathUtils.clamp(targetPos.x, -4.5, 4.5),
        0.2,
        THREE.MathUtils.clamp(targetPos.z, -2.5, 2.5),
      );
      controls.target.copy(desiredControlsTarget);
      controls.update();
    }

    // Raycast click (ignoring orbit drags)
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
      if (dist > 6) return; // User was orbiting/panning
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

    // Pre-allocated vectors for zero-GC animation loop
    const projVec = new THREE.Vector3();
    const camDir = new THREE.Vector3();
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
        const sc = playingNow ? 1.15 : 0.85;
        flow.mesh.scale.setScalar(sc);
      }

      for (const halo of animatedPulses) {
        const s = 1 + Math.sin(elapsed * 2.8) * 0.15;
        halo.scale.set(s, 1, s);
      }

      renderer.render(scene, camera);

      // Update projected HTML labels every 3 frames for smooth, crisp badges
      frameCount++;
      if (frameCount % 3 === 0) {
        const cw = el.clientWidth || 960;
        const ch = el.clientHeight || 540;
        camera.getWorldDirection(camDir);
        const nextLabels: ProjectedLabel[] = markerAnchors.map((item) => {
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
          };
        });
        setLabels(nextLabels);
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
    visibleLandmarks,
    visibleRoutes,
    visibleZones,
    activeLayers,
    zoomLevel,
    showVietnamIslands,
    isGlobeMode,
    resetTick,
  ]);

  return (
    <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-stone-200 bg-[#0f1d35] shadow-inner">
      <div ref={containerRef} className="w-full h-full" />

      {/* Synced HTML Numbered Landmark Badges (Never blocks OrbitControls dragging) */}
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
                className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-full px-2.5 py-1 rounded-lg text-[15px] font-semibold shadow-md border whitespace-nowrap transition-colors ${
                  lb.isSelected
                    ? 'bg-[#15294B] text-white border-[#A67C37] z-20'
                    : 'bg-white/95 text-[#15294B] border-stone-300 hover:border-[#A67C37] z-10'
                }`}
              >
                {lb.codeNumber}. {lb.name.length > 28 ? `${lb.name.slice(0, 26)}…` : lb.name}
              </button>
            ) : null,
          )}
        </div>
      )}

      {/* Quick 3D Camera Reset Button */}
      <button
        type="button"
        onClick={() => setResetTick((t) => t + 1)}
        title="Đặt lại góc nhìn 3D"
        className="absolute right-3 top-3 min-h-[40px] px-3 py-1.5 rounded-xl bg-white/92 hover:bg-white text-[#15294B] text-[14px] font-semibold border border-stone-200 shadow-sm flex items-center gap-1.5"
      >
        <RotateCcw className="w-4 h-4 text-[#A67C37]" />
        Đặt lại góc nhìn
      </button>

      {/* Legend Overlay */}
      {activeLayers.legend && story.legend.length > 0 && (
        <div className="absolute left-3 top-3 max-w-[260px] bg-white/94 backdrop-blur-sm border border-stone-200 rounded-xl px-3.5 py-2.5 shadow-sm">
          <p className="text-[12px] font-bold uppercase text-[#15294B] mb-1.5">
            {isGlobeMode ? 'Chú giải địa cầu 3D' : 'Chú giải sa bàn địa hình 3D'}
          </p>
          <div className="space-y-1">
            {story.legend.map((item) => (
              <div key={item.id} className="flex items-center gap-2 text-[13.5px] text-slate-700 leading-snug">
                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                <span className="font-medium">{normalizeVietnameseText(item.label)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="absolute right-3 bottom-3 bg-[#15294B]/88 text-white text-[13.5px] font-medium px-3 py-1.5 rounded-lg pointer-events-none">
        {isGlobeMode
          ? 'Kéo xoay quả địa cầu · Cuộn phóng to/nhỏ · Nhấn điểm sáng để xem tư liệu'
          : 'Kéo xoay sa bàn địa hình 3D · Cuộn phóng to/nhỏ · Nhấn cột mốc để khám phá'}
      </div>
    </div>
  );
}
