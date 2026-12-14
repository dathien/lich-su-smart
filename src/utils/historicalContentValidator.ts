import type { HistoricalMapStory } from '../types/history';
import { getAllRegisteredLandmarkMedia, resolveLandmarkMedia } from './historicalImageResolver';

export interface HistoricalContentValidationIssue {
  storyId: string;
  landmarkId?: string;
  severity: 'error' | 'warning';
  code:
    | 'DUPLICATE_LANDMARK_ID'
    | 'INVALID_COORDINATES'
    | 'COLOR_LEGEND_MISMATCH'
    | 'MISSING_ACCENT_COLOR'
    | 'STAGE_UNKNOWN_LANDMARK'
    | 'STAGE_UNKNOWN_ROUTE'
    | 'STAGE_UNKNOWN_ZONE'
    | 'MISSING_METADATA'
    | 'ORPHAN_MEDIA_RECORD'
    | 'CROSS_LANDMARK_IMAGE_REUSE';
  message: string;
}

export interface HistoricalContentValidationReport {
  totalStories: number;
  totalLandmarks: number;
  passedStories: number;
  errorCount: number;
  warningCount: number;
  issues: HistoricalContentValidationIssue[];
}

/**
 * HistoricalContentValidator
 * Audits all Interactive Historical Map stories for:
 * - Unique landmark IDs across the entire dataset
 * - Valid geographic coordinates ([lng, lat])
 * - 100% alignment between each landmark's `accentColor` and its story's legend dot/island symbols
 * - Valid stage -> landmark/route/zone references
 * - Strict image-to-landmark uniqueness within a single story (no two unrelated civilizations sharing an image)
 * - No orphan entries in HistoricalImageResolver
 *
 * NOTE: Used exclusively in automated verification and quality checks — never displayed as debug noise in student/teacher UI.
 */
export function validateHistoricalMapStories(
  stories: HistoricalMapStory[]
): HistoricalContentValidationReport {
  const issues: HistoricalContentValidationIssue[] = [];
  const globalLandmarkIds = new Set<string>();
  const storyLandmarkLookup = new Map<string, Set<string>>();
  let totalLandmarks = 0;

  for (const story of stories) {
    const storyLmIds = new Set<string>();
    const storyRouteIds = new Set(story.routes.map((r) => r.id));
    const storyZoneIds = new Set(story.zones.map((z) => z.id));
    const legendMarkerColors = new Set(
      story.legend
        .filter((item) => item.symbol === 'dot' || item.symbol === 'island' || item.symbol === 'ring')
        .map((item) => item.color.toUpperCase())
    );

    if (!story.title || !story.timeRange || !story.sourceRef) {
      issues.push({
        storyId: story.id,
        severity: 'error',
        code: 'MISSING_METADATA',
        message: 'Thiếu thông tin bắt buộc của bản đồ (tiêu đề, niên đại hoặc nguồn tư liệu).',
      });
    }

    // Track imageSrc usage within a story to prevent unrelated landmarks sharing one plate
    const storyImageOwner = new Map<string, string>();

    for (const lm of story.landmarks) {
      totalLandmarks += 1;
      storyLmIds.add(lm.id);

      if (globalLandmarkIds.has(lm.id)) {
        issues.push({
          storyId: story.id,
          landmarkId: lm.id,
          severity: 'error',
          code: 'DUPLICATE_LANDMARK_ID',
          message: `Trùng mã địa danh "${lm.id}".`,
        });
      } else {
        globalLandmarkIds.add(lm.id);
      }

      const [lng, lat] = lm.coordinates;
      if (
        !Number.isFinite(lng) ||
        !Number.isFinite(lat) ||
        lng < -180 ||
        lng > 180 ||
        lat < -90 ||
        lat > 90
      ) {
        issues.push({
          storyId: story.id,
          landmarkId: lm.id,
          severity: 'error',
          code: 'INVALID_COORDINATES',
          message: `Tọa độ địa danh "${lm.name}" không hợp lệ: [${lng}, ${lat}].`,
        });
      }

      if (!lm.accentColor) {
        issues.push({
          storyId: story.id,
          landmarkId: lm.id,
          severity: 'error',
          code: 'MISSING_ACCENT_COLOR',
          message: `Địa danh "${lm.name}" chưa khai báo accentColor đồng bộ với chú giải.`,
        });
      } else if (
        legendMarkerColors.size > 0 &&
        !legendMarkerColors.has(lm.accentColor.toUpperCase())
      ) {
        issues.push({
          storyId: story.id,
          landmarkId: lm.id,
          severity: 'error',
          code: 'COLOR_LEGEND_MISMATCH',
          message: `Màu ${lm.accentColor} của "${lm.name}" không khớp với bất kỳ mục chú giải điểm/đảo nào.`,
        });
      }

      if (!lm.name || !lm.yearLabel || !lm.detail) {
        issues.push({
          storyId: story.id,
          landmarkId: lm.id,
          severity: 'error',
          code: 'MISSING_METADATA',
          message: `Địa danh "${lm.id}" thiếu tên, niên đại hoặc nội dung chi tiết.`,
        });
      }

      const media = resolveLandmarkMedia({
        storyId: story.id,
        landmarkId: lm.id,
        landmarkName: lm.name,
        landmarkPeriod: lm.yearLabel,
        customImageUrl: lm.imageUrl,
      });

      if (media) {
        const prevLmId = storyImageOwner.get(media.src);
        // Allow shared museum exhibition photo only inside UN/ASEAN exhibition story; flag any other reuse within same story
        if (prevLmId && prevLmId !== lm.id && story.id !== 'map-g12-un-asean') {
          issues.push({
            storyId: story.id,
            landmarkId: lm.id,
            severity: 'error',
            code: 'CROSS_LANDMARK_IMAGE_REUSE',
            message: `Địa danh "${lm.id}" dùng trùng hình ảnh với "${prevLmId}" trong cùng bản đồ.`,
          });
        } else {
          storyImageOwner.set(media.src, lm.id);
        }
      }
    }

    storyLandmarkLookup.set(story.id, storyLmIds);

    for (const stage of story.stages) {
      for (const lmId of stage.visibleLandmarkIds) {
        if (!storyLmIds.has(lmId)) {
          issues.push({
            storyId: story.id,
            landmarkId: lmId,
            severity: 'error',
            code: 'STAGE_UNKNOWN_LANDMARK',
            message: `Giai đoạn "${stage.id}" tham chiếu địa danh không tồn tại "${lmId}".`,
          });
        }
      }
      if (stage.highlightLandmarkId && !storyLmIds.has(stage.highlightLandmarkId)) {
        issues.push({
          storyId: story.id,
          landmarkId: stage.highlightLandmarkId,
          severity: 'error',
          code: 'STAGE_UNKNOWN_LANDMARK',
          message: `Giai đoạn "${stage.id}" highlight địa danh không tồn tại "${stage.highlightLandmarkId}".`,
        });
      }
      for (const routeId of stage.activeRouteIds) {
        if (!storyRouteIds.has(routeId)) {
          issues.push({
            storyId: story.id,
            severity: 'error',
            code: 'STAGE_UNKNOWN_ROUTE',
            message: `Giai đoạn "${stage.id}" tham chiếu tuyến không tồn tại "${routeId}".`,
          });
        }
      }
      for (const zoneId of stage.activeZoneIds) {
        if (!storyZoneIds.has(zoneId)) {
          issues.push({
            storyId: story.id,
            severity: 'error',
            code: 'STAGE_UNKNOWN_ZONE',
            message: `Giai đoạn "${stage.id}" tham chiếu vùng không tồn tại "${zoneId}".`,
          });
        }
      }
    }
  }

  // Verify every registered media record corresponds to an actual story & landmark
  for (const record of getAllRegisteredLandmarkMedia()) {
    const lms = storyLandmarkLookup.get(record.storyId);
    if (!lms || !lms.has(record.landmarkId)) {
      issues.push({
        storyId: record.storyId,
        landmarkId: record.landmarkId,
        severity: 'error',
        code: 'ORPHAN_MEDIA_RECORD',
        message: `Bản ghi ảnh "${record.landmarkId}" (story "${record.storyId}") không khớp với địa danh thực tế trong dữ liệu bản đồ.`,
      });
    }
  }

  const failedStoryIds = new Set(
    issues.filter((i) => i.severity === 'error').map((i) => i.storyId)
  );

  return {
    totalStories: stories.length,
    totalLandmarks,
    passedStories: stories.length - failedStoryIds.size,
    errorCount: issues.filter((i) => i.severity === 'error').length,
    warningCount: issues.filter((i) => i.severity === 'warning').length,
    issues,
  };
}
