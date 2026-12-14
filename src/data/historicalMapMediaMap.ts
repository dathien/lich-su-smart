import {
  resolveLandmarkMedia,
  type HistoricalMediaKind,
  type HistoricalMediaRecord,
} from '../utils/historicalImageResolver';

export interface MapMediaItem {
  landmarkId: string;
  src: string;
  alt: string;
  caption: string;
  kind: HistoricalMediaKind;
  kindLabel: string;
  sourceNote: string;
  periodLabel: string;
  locationLabel: string;
}

/**
 * Strictly resolves media for a specific landmark via HistoricalImageResolver.
 * Zero cross-landmark or story-wide fallback: if a landmark has no dedicated verified visual,
 * returns null so the UI renders clean textual historical analysis without mismatched imagery.
 */
export function getMapStoryMedia(
  storyId: string,
  landmarkId?: string,
  customLandmarkImageUrl?: string,
  landmarkName?: string,
  landmarkPeriod?: string
): MapMediaItem | null {
  const resolved: HistoricalMediaRecord | null = resolveLandmarkMedia({
    storyId,
    landmarkId,
    landmarkName,
    landmarkPeriod,
    customImageUrl: customLandmarkImageUrl,
  });

  if (!resolved) {
    return null;
  }

  return {
    landmarkId: resolved.landmarkId,
    src: resolved.src,
    alt: resolved.alt,
    caption: resolved.caption,
    kind: resolved.kind,
    kindLabel: resolved.kindLabel,
    sourceNote: resolved.sourceNote,
    periodLabel: resolved.periodLabel,
    locationLabel: resolved.locationLabel,
  };
}
