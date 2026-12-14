import type { HistoricalMapLandmark } from '../../types/history';
import { getLandmarkCategoryColor } from '../../utils/mapGeometry';
import { normalizeVietnameseText } from '../../utils/vietnameseText';

export interface RectBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SmartLabelLayoutItem {
  landmarkId: string;
  codeNumber: number;
  lines: string[];
  pinX: number;
  pinY: number;
  box: RectBox;
  anchorX: number;
  anchorY: number;
  visible: boolean;
  isSelected: boolean;
  isHovered: boolean;
  isHighlighted: boolean;
  categoryColor: string;
  usesLeaderLine: boolean;
}

export interface ComputeSmartMapLabelsInput {
  landmarks: HistoricalMapLandmark[];
  project: (coords: [number, number]) => [number, number] | null;
  selectedId: string | null;
  highlightedId?: string | null;
  hoveredId?: string | null;
  width: number;
  height: number;
  zoomLevel: number;
  reservedRects: RectBox[];
}

function rectsOverlap(a: RectBox, b: RectBox, pad = 5): boolean {
  return !(
    a.x + a.w + pad < b.x ||
    b.x + b.w + pad < a.x ||
    a.y + a.h + pad < b.y ||
    b.y + b.h + pad < a.y
  );
}

/**
 * Wraps a Vietnamese landmark name into 1 or 2 crisp balanced lines WITHOUT truncating with "…".
 * Ensures no awkward 1-word orphan breaks and keeps every character legible.
 */
export function wrapVietnameseLabelLines(
  codeNumber: number,
  rawName: string,
  maxCharsPerLine = 28
): string[] {
  const full = `${codeNumber}. ${normalizeVietnameseText(rawName).trim()}`;
  if (full.length <= maxCharsPerLine) {
    return [full];
  }

  // Prefer natural break before parenthesis or dash if it yields balanced lines
  const parenIdx = full.indexOf(' (');
  if (parenIdx > 8 && parenIdx <= maxCharsPerLine + 2 && full.length - parenIdx <= maxCharsPerLine + 4) {
    return [full.slice(0, parenIdx).trim(), full.slice(parenIdx + 1).trim()];
  }

  const words = full.split(/\s+/);
  const targetMid = Math.ceil(full.length / 2);
  let line1 = '';
  let splitIdx = 0;

  for (let i = 0; i < words.length; i++) {
    const next = line1 ? `${line1} ${words[i]}` : words[i];
    if (next.length > maxCharsPerLine && line1.length > 0) {
      break;
    }
    line1 = next;
    splitIdx = i + 1;
    if (line1.length >= targetMid && i < words.length - 1) {
      break;
    }
  }

  const line2 = words.slice(splitIdx).join(' ').trim();
  if (!line2) return [line1];
  return [line1, line2];
}

/**
 * Pure collision-avoiding label layout engine for Historical Maps.
 * Priority: Selected landmark (ALWAYS shown full, never truncated) > Hovered > Stage Highlight > Others.
 * Checks collisions against placed labels, all pin markers, reserved UI boxes (Legend, Compass, Scale Bar),
 * and viewport boundaries. Non-selected labels that would overlap gracefully remain as numbered pins until
 * hovered or zoomed in.
 */
export function computeSmartMapLabels(
  input: ComputeSmartMapLabelsInput
): SmartLabelLayoutItem[] {
  const {
    landmarks,
    project,
    selectedId,
    highlightedId,
    hoveredId,
    width,
    height,
    zoomLevel,
    reservedRects,
  } = input;

  const projectedPoints = new Map<string, [number, number]>();
  const pinExclusionRects: Array<{ id: string; rect: RectBox }> = [];

  for (const lm of landmarks) {
    const pt = project(lm.coordinates);
    if (!pt || pt[0] < 8 || pt[0] > width - 8 || pt[1] < 8 || pt[1] > height - 8) continue;
    projectedPoints.set(lm.id, pt);
    pinExclusionRects.push({
      id: lm.id,
      rect: { x: pt[0] - 15, y: pt[1] - 15, w: 30, h: 30 },
    });
  }

  // Sort strictly by pedagogical priority so selected landmark always gets prime placement
  const ordered = [...landmarks]
    .filter((lm) => projectedPoints.has(lm.id))
    .sort((a, b) => {
      const score = (lm: HistoricalMapLandmark) => {
        if (lm.id === selectedId) return 0;
        if (lm.id === hoveredId) return 1;
        if (lm.id === highlightedId) return 2;
        return 3 + lm.codeNumber * 0.01;
      };
      return score(a) - score(b);
    });

  const placedLabelRects: RectBox[] = [];
  const results: SmartLabelLayoutItem[] = [];
  const margin = 10;

  for (const lm of ordered) {
    const pt = projectedPoints.get(lm.id)!;
    const isSelected = lm.id === selectedId;
    const isHovered = lm.id === hoveredId;
    const isHighlighted = lm.id === highlightedId;
    const categoryColor = getLandmarkCategoryColor(lm);

    // Selected & hovered landmarks ALWAYS show complete full name without ellipsis truncation
    const maxLineChars = isSelected || isHovered ? 32 : zoomLevel >= 1.25 ? 28 : 24;
    const lines = wrapVietnameseLabelLines(lm.codeNumber, lm.name, maxLineChars);
    const longestLine = Math.max(...lines.map((l) => l.length));
    const fontSize = isSelected ? 15.5 : 15;
    const charW = fontSize * 0.56;
    const boxW = Math.max(120, Math.min(340, Math.ceil(longestLine * charW + 28)));
    const boxH = lines.length === 2 ? 48 : 31;

    // 10 radial candidate positions around the pin
    const candidates: Array<{ x: number; y: number; leader: boolean }> = [
      { x: pt[0] - boxW / 2, y: pt[1] - 19 - boxH, leader: false }, // Top center
      { x: pt[0] - boxW / 2, y: pt[1] + 20, leader: false }, // Bottom center
      { x: pt[0] + 20, y: pt[1] - boxH / 2, leader: true }, // Right
      { x: pt[0] - 20 - boxW, y: pt[1] - boxH / 2, leader: true }, // Left
      { x: pt[0] + 18, y: pt[1] - 16 - boxH, leader: true }, // Top-right
      { x: pt[0] - 18 - boxW, y: pt[1] - 16 - boxH, leader: true }, // Top-left
      { x: pt[0] + 18, y: pt[1] + 18, leader: true }, // Bottom-right
      { x: pt[0] - 18 - boxW, y: pt[1] + 18, leader: true }, // Bottom-left
      { x: pt[0] - boxW / 2, y: pt[1] - 42 - boxH, leader: true }, // Far top
      { x: pt[0] - boxW / 2, y: pt[1] + 44, leader: true }, // Far bottom
    ];

    let chosenBox: RectBox | null = null;
    let usesLeaderLine = false;
    let lowestPenalty = Infinity;
    let fallbackBox: RectBox = {
      x: Math.max(margin, Math.min(width - boxW - margin, candidates[0].x)),
      y: Math.max(margin, Math.min(height - boxH - margin, candidates[0].y)),
      w: boxW,
      h: boxH,
    };

    for (const cand of candidates) {
      const clampedX = Math.max(margin, Math.min(width - boxW - margin, cand.x));
      const clampedY = Math.max(margin, Math.min(height - boxH - margin, cand.y));
      const candidateRect: RectBox = { x: clampedX, y: clampedY, w: boxW, h: boxH };

      const hitsPlaced = placedLabelRects.some((r) => rectsOverlap(candidateRect, r, 6));
      const hitsReserved = reservedRects.some((r) => rectsOverlap(candidateRect, r, 6));
      const hitsOtherPin = pinExclusionRects.some(
        (p) => p.id !== lm.id && rectsOverlap(candidateRect, p.rect, 4)
      );
      const hitsOwnPin = rectsOverlap(candidateRect, { x: pt[0] - 12, y: pt[1] - 12, w: 24, h: 24 }, 2);

      if (!hitsPlaced && !hitsReserved && !hitsOtherPin && !hitsOwnPin) {
        chosenBox = candidateRect;
        const distFromPin = Math.hypot(
          candidateRect.x + candidateRect.w / 2 - pt[0],
          candidateRect.y + candidateRect.h / 2 - pt[1]
        );
        usesLeaderLine = cand.leader || distFromPin > boxH * 0.9 + 18;
        break;
      }

      // Compute fallback penalty (only used for selected/hovered landmark so it is ALWAYS shown cleanly)
      const penalty =
        (hitsPlaced ? 100 : 0) +
        (hitsReserved ? 60 : 0) +
        (hitsOtherPin ? 40 : 0) +
        (hitsOwnPin ? 80 : 0) +
        Math.hypot(clampedX - cand.x, clampedY - cand.y) * 0.2;
      if (penalty < lowestPenalty) {
        lowestPenalty = penalty;
        fallbackBox = candidateRect;
      }
    }

    const mustShow = isSelected || isHovered;
    if (chosenBox || mustShow) {
      const finalBox = chosenBox ?? fallbackBox;
      placedLabelRects.push(finalBox);

      // Anchor point on nearest edge of label box for crisp leader line
      const anchorX = Math.max(finalBox.x + 8, Math.min(finalBox.x + finalBox.w - 8, pt[0]));
      const anchorY = Math.max(finalBox.y, Math.min(finalBox.y + finalBox.h, pt[1]));

      results.push({
        landmarkId: lm.id,
        codeNumber: lm.codeNumber,
        lines,
        pinX: pt[0],
        pinY: pt[1],
        box: finalBox,
        anchorX,
        anchorY,
        visible: true,
        isSelected,
        isHovered,
        isHighlighted,
        categoryColor,
        usesLeaderLine: usesLeaderLine || !chosenBox,
      });
    } else {
      // Gracefully keep as numbered pin at dense zoom levels; hovering or zooming in reveals it
      results.push({
        landmarkId: lm.id,
        codeNumber: lm.codeNumber,
        lines,
        pinX: pt[0],
        pinY: pt[1],
        box: fallbackBox,
        anchorX: pt[0],
        anchorY: pt[1],
        visible: false,
        isSelected: false,
        isHovered: false,
        isHighlighted,
        categoryColor,
        usesLeaderLine: false,
      });
    }
  }

  return results;
}

interface SmartMapLabelsSvgLayerProps {
  layouts: SmartLabelLayoutItem[];
  onSelectLandmarkId: (id: string) => void;
  onHoverLandmarkId?: (id: string | null) => void;
}

/**
 * Renders non-overlapping SVG map labels (>= 15px Be Vietnam Pro) with clean leader lines,
 * semantic category accents, and guaranteed top z-order for selected/hovered landmarks.
 */
export function SmartMapLabelsSvgLayer({
  layouts,
  onSelectLandmarkId,
  onHoverLandmarkId,
}: SmartMapLabelsSvgLayerProps) {
  // Draw non-selected first, hovered & selected last so selected label always sits cleanly on top
  const drawOrder = [...layouts]
    .filter((item) => item.visible)
    .sort((a, b) => {
      const z = (x: SmartLabelLayoutItem) => (x.isSelected ? 3 : x.isHovered ? 2 : 1);
      return z(a) - z(b);
    });

  return (
    <g>
      {drawOrder.map((item) => {
        const { box, pinX, pinY, anchorX, anchorY, isSelected, isHovered, lines, categoryColor } =
          item;
        const isActive = isSelected || isHovered;
        const centerX = box.x + box.w / 2;

        return (
          <g
            key={`label-${item.landmarkId}`}
            className="cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              onSelectLandmarkId(item.landmarkId);
            }}
            onMouseEnter={() => onHoverLandmarkId?.(item.landmarkId)}
            onMouseLeave={() => onHoverLandmarkId?.(null)}
          >
            {/* Clean leader line connecting pin to label */}
            <line
              x1={pinX}
              y1={pinY}
              x2={anchorX}
              y2={anchorY}
              stroke={isActive ? '#15294B' : '#64748b'}
              strokeWidth={isActive ? 1.8 : 1.2}
              strokeDasharray={item.usesLeaderLine && !isActive ? '3 2.5' : undefined}
              opacity={isActive ? 0.9 : 0.7}
            />

            {/* Label pill/card container */}
            <rect
              x={box.x}
              y={box.y}
              width={box.w}
              height={box.h}
              rx={9}
              fill={isSelected ? '#15294B' : 'rgba(255,255,255,0.97)'}
              stroke={isSelected ? '#B4883E' : isHovered ? categoryColor : '#cbd5e1'}
              strokeWidth={isSelected ? 2 : isHovered ? 1.8 : 1.15}
              filter={isActive ? 'url(#landShadow)' : undefined}
            />

            {/* Semantic category color accent bar on the left edge of the label */}
            <rect
              x={box.x + 1.5}
              y={box.y + 4}
              width={4.5}
              height={box.h - 8}
              rx={2.25}
              fill={categoryColor}
            />

            {/* 1-line or 2-line crisp Be Vietnam Pro text >= 15px */}
            {lines.length === 1 ? (
              <text
                x={centerX + 3}
                y={box.y + 20.5}
                textAnchor="middle"
                fontSize={isSelected ? 15.5 : 15}
                fontWeight={isSelected ? 700 : 600}
                fill={isSelected ? '#ffffff' : '#15294B'}
              >
                {lines[0]}
              </text>
            ) : (
              <>
                <text
                  x={centerX + 3}
                  y={box.y + 19.5}
                  textAnchor="middle"
                  fontSize={15}
                  fontWeight={isSelected ? 700 : 600}
                  fill={isSelected ? '#ffffff' : '#15294B'}
                >
                  {lines[0]}
                </text>
                <text
                  x={centerX + 3}
                  y={box.y + 38.5}
                  textAnchor="middle"
                  fontSize={14.5}
                  fontWeight={isSelected ? 600 : 500}
                  fill={isSelected ? '#f8edd6' : '#334155'}
                >
                  {lines[1]}
                </text>
              </>
            )}
          </g>
        );
      })}
    </g>
  );
}
