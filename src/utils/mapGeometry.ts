import { geoMercator, geoNaturalEarth1, type GeoProjection } from 'd3-geo';
import type {
  HistoricalMapLandmark,
  HistoricalMapRoute,
  MapRegionScope,
} from '../types/history';

export type MapViewFocusMode = 'overview' | 'region' | 'landmark';

export const SCOPE_PROJECTION_CONFIG: Record<
  MapRegionScope,
  { label: string; center: [number, number]; scale: number; minAutoScale: number; maxAutoScale: number; kmPerPx: number }
> = {
  vietnam: {
    label: 'Việt Nam & Biển Đông',
    center: [108.2, 16.0],
    scale: 1850,
    minAutoScale: 1350,
    maxAutoScale: 4200,
    kmPerPx: 3.1,
  },
  sea: {
    label: 'Đông Nam Á',
    center: [109.2, 9.5],
    scale: 780,
    minAutoScale: 620,
    maxAutoScale: 2400,
    kmPerPx: 7.4,
  },
  asia: {
    label: 'Châu Á',
    center: [92, 28],
    scale: 430,
    minAutoScale: 340,
    maxAutoScale: 1650,
    kmPerPx: 13.5,
  },
  europe: {
    label: 'Châu Âu',
    center: [14, 48.5],
    scale: 660,
    minAutoScale: 520,
    maxAutoScale: 2100,
    kmPerPx: 8.2,
  },
  world: {
    label: 'Toàn thế giới',
    center: [22, 24],
    scale: 195,
    minAutoScale: 175,
    maxAutoScale: 1450,
    kmPerPx: 32.0,
  },
};

/**
 * Single Source of Truth for landmark category color.
 * Selection NEVER overwrites this semantic color — selection is shown via size, halo & ring.
 */
export function getLandmarkCategoryColor(lm: HistoricalMapLandmark): string {
  if (lm.accentColor) return lm.accentColor;
  if (lm.layerType === 'heritage') return '#0D9488';
  if (lm.layerType === 'architecture') return '#B45309';
  return '#B83227';
}

/**
 * True geodesic Haversine distance in kilometers between two [lng, lat] points.
 */
export function haversineDistanceKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export interface DynamicScaleBarMetric {
  kmValue: number;
  label: string;
  barWidthPx: number;
  kmPerPx: number;
}

const CLEAN_SCALE_STEPS_KM = [
  10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000,
];

function formatViNumber(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Computes an accurate cartographic scale bar from the active projection at viewport center,
 * snapping to clean round distances (e.g., 50 km, 200 km, 500 km, 1.000 km) and updating
 * automatically whenever zoom, region auto-fit, or latitude changes.
 */
export function computeDynamicScaleBar(
  projection: GeoProjection,
  width: number,
  height: number,
  fallbackKmPerPx = 10
): DynamicScaleBarMetric {
  const samplePx = 100;
  const cx = width * 0.5;
  const cy = height * 0.52;
  let kmPerPx = fallbackKmPerPx;

  if (projection.invert) {
    const p1 = projection.invert([cx - samplePx / 2, cy]);
    const p2 = projection.invert([cx + samplePx / 2, cy]);
    if (
      p1 &&
      p2 &&
      Number.isFinite(p1[0]) &&
      Number.isFinite(p1[1]) &&
      Number.isFinite(p2[0]) &&
      Number.isFinite(p2[1])
    ) {
      const distKm = haversineDistanceKm([p1[0], p1[1]], [p2[0], p2[1]]);
      if (distKm > 0.1 && Number.isFinite(distKm)) {
        kmPerPx = distKm / samplePx;
      }
    }
  }

  // Target bar width around 76-118px on the 960px SVG canvas
  const targetKm = kmPerPx * 92;
  let chosenKm = CLEAN_SCALE_STEPS_KM[CLEAN_SCALE_STEPS_KM.length - 1];
  for (const step of CLEAN_SCALE_STEPS_KM) {
    if (step >= targetKm * 0.72) {
      chosenKm = step;
      break;
    }
  }

  const rawWidth = chosenKm / Math.max(0.05, kmPerPx);
  const barWidthPx = Math.max(46, Math.min(132, Math.round(rawWidth)));

  return {
    kmValue: chosenKm,
    label: `${formatViNumber(chosenKm)} km`,
    barWidthPx,
    kmPerPx,
  };
}

export interface AutoFitProjectionInput {
  scope: MapRegionScope;
  viewFocusMode: MapViewFocusMode;
  visibleLandmarks: HistoricalMapLandmark[];
  allLandmarks: HistoricalMapLandmark[];
  visibleRoutes: HistoricalMapRoute[];
  selectedLandmark: HistoricalMapLandmark | null;
  width: number;
  height: number;
  zoomLevel: number;
  showVietnamIslands?: boolean;
  hasCustomBackground?: boolean;
}

export interface AutoFitProjectionResult {
  projection: GeoProjection;
  scaleBar: DynamicScaleBarMetric;
  center: [number, number];
  effectiveScale: number;
  usesWorldGlobeProjection: boolean;
}

/**
 * Computes an auto-fitted cartographic projection with comfortable padding for labels & legend:
 * - `region` (default): fits the currently visible stage's landmarks & active routes cleanly so
 *   regional themes (e.g., Ancient Civilizations East Med / Middle East / Asia) zoom straight to
 *   the relevant geographic space instead of leaving empty oceans.
 * - `landmark`: focuses smoothly on the currently selected landmark at close contextual scale.
 * - `overview`: frames the full story or geographic scope.
 */
export function computeAutoFitProjection(
  input: AutoFitProjectionInput
): AutoFitProjectionResult {
  const {
    scope,
    viewFocusMode,
    visibleLandmarks,
    allLandmarks,
    visibleRoutes,
    selectedLandmark,
    width,
    height,
    zoomLevel,
    showVietnamIslands,
    hasCustomBackground,
  } = input;

  const cfg = SCOPE_PROJECTION_CONFIG[scope];
  const safeZoom = Math.max(0.65, Math.min(2.6, zoomLevel));

  // Custom teacher image background must keep fixed scope projection to preserve uploaded pin coords
  if (hasCustomBackground) {
    const effectiveScale = cfg.scale * safeZoom;
    const projection =
      scope === 'world'
        ? geoNaturalEarth1().scale(effectiveScale).translate([width / 2, height / 2 + 16])
        : geoMercator().center(cfg.center).scale(effectiveScale).translate([width / 2, height / 2]);
    return {
      projection,
      scaleBar: computeDynamicScaleBar(projection, width, height, cfg.kmPerPx / safeZoom),
      center: cfg.center,
      effectiveScale,
      usesWorldGlobeProjection: scope === 'world',
    };
  }

  // Mode 1: Focused on Selected Landmark
  if (viewFocusMode === 'landmark' && selectedLandmark) {
    const landmarkScaleByScope: Record<MapRegionScope, number> = {
      vietnam: 3100,
      sea: 1550,
      asia: 1150,
      europe: 1550,
      world: 920,
    };
    const baseScale = landmarkScaleByScope[scope];
    const effectiveScale = baseScale * safeZoom;
    const center: [number, number] = [
      selectedLandmark.coordinates[0],
      selectedLandmark.coordinates[1],
    ];
    const projection = geoMercator()
      .center(center)
      .scale(effectiveScale)
      .translate([width * 0.52, height * 0.52]);

    return {
      projection,
      scaleBar: computeDynamicScaleBar(projection, width, height, cfg.kmPerPx / safeZoom),
      center,
      effectiveScale,
      usesWorldGlobeProjection: false,
    };
  }

  // Gather points to fit
  const targetLandmarks =
    viewFocusMode === 'region' && visibleLandmarks.length > 0
      ? visibleLandmarks
      : allLandmarks;

  const coords: Array<[number, number]> = targetLandmarks.map((l) => l.coordinates);

  if (viewFocusMode === 'region') {
    for (const rt of visibleRoutes) {
      coords.push(rt.from, rt.to);
      if (rt.via) coords.push(rt.via);
    }
  }

  if (
    showVietnamIslands &&
    (scope === 'vietnam' || (scope === 'sea' && viewFocusMode === 'overview'))
  ) {
    coords.push([112.0, 16.5], [114.2, 9.8]);
  }

  // Check if points span across the globe (> 165 deg longitude) -> use NaturalEarth1 world view
  if (coords.length === 0) {
    const effectiveScale = cfg.scale * safeZoom;
    const projection =
      scope === 'world'
        ? geoNaturalEarth1().scale(effectiveScale).translate([width / 2, height / 2 + 16])
        : geoMercator().center(cfg.center).scale(effectiveScale).translate([width / 2, height / 2]);
    return {
      projection,
      scaleBar: computeDynamicScaleBar(projection, width, height, cfg.kmPerPx / safeZoom),
      center: cfg.center,
      effectiveScale,
      usesWorldGlobeProjection: scope === 'world',
    };
  }

  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  for (const [lng, lat] of coords) {
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }

  const lngSpan = maxLng - minLng;
  const latSpan = maxLat - minLat;

  // Full global overview (e.g., USA + Japan + Europe spanning > 170° longitude)
  if (scope === 'world' && (viewFocusMode === 'overview' || lngSpan > 165)) {
    const effectiveScale = (viewFocusMode === 'overview' ? 190 : 210) * safeZoom;
    const projection = geoNaturalEarth1()
      .scale(effectiveScale)
      .translate([width / 2, height / 2 + 14]);
    return {
      projection,
      scaleBar: computeDynamicScaleBar(projection, width, height, cfg.kmPerPx / safeZoom),
      center: [12, 18],
      effectiveScale,
      usesWorldGlobeProjection: true,
    };
  }

  // Regional auto-fit using Mercator with clean cartographic margins (space for legend, compass, labels)
  const centerLng = (minLng + maxLng) / 2;
  const centerLat = Math.max(-55, Math.min(68, (minLat + maxLat) / 2));

  // Enforce minimum span so 1-2 closely spaced landmarks still show rich geographic context
  const minSpanByScope: Record<MapRegionScope, { lng: number; lat: number }> = {
    vietnam: { lng: 7.5, lat: 7.0 },
    sea: { lng: 14.0, lat: 12.0 },
    asia: { lng: 28.0, lat: 18.0 },
    europe: { lng: 16.0, lat: 11.0 },
    world: { lng: 26.0, lat: 16.0 },
  };
  const minSpan = minSpanByScope[scope];
  const paddedLngSpan = Math.max(lngSpan * 1.48, minSpan.lng);
  const paddedLatSpan = Math.max(latSpan * 1.62, minSpan.lat);

  // Mercator scale approximation: widthPx / ((lngSpanRad) ) and heightPx / (latSpanRad / cos(lat))
  const usableWidth = width - 210; // reserve room for legend & right-side labels
  const usableHeight = height - 155; // reserve room for top/bottom labels & scale bar
  const cosLat = Math.max(0.35, Math.cos((centerLat * Math.PI) / 180));
  const scaleFromLng = usableWidth / ((paddedLngSpan * Math.PI) / 180);
  const scaleFromLat = usableHeight / (((paddedLatSpan * Math.PI) / 180) / cosLat);

  const unclampedBaseScale = Math.min(scaleFromLng, scaleFromLat);
  const clampedBaseScale = Math.max(
    cfg.minAutoScale,
    Math.min(cfg.maxAutoScale, unclampedBaseScale)
  );
  const effectiveScale = clampedBaseScale * safeZoom;

  // Shift center slightly right of 50% (53%) to balance the top-left collapsible legend cleanly
  const projection = geoMercator()
    .center([centerLng, centerLat])
    .scale(effectiveScale)
    .translate([width * 0.525, height * 0.515]);

  return {
    projection,
    scaleBar: computeDynamicScaleBar(projection, width, height, cfg.kmPerPx / safeZoom),
    center: [centerLng, centerLat],
    effectiveScale,
    usesWorldGlobeProjection: false,
  };
}
