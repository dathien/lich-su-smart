import * as THREE from 'three';

export interface ManagedLabelInput {
  id: string;
  index: number;
  text: string;
  worldPos: [number, number, number];
  isSelected: boolean;
  isExplored?: boolean;
  isPrimary?: boolean;
}

export interface AnchoredProjectedLabel {
  id: string;
  index: number;
  text: string;
  /** Exact screen pixel position of the 3D anchor point on the object */
  anchorX: number;
  anchorY: number;
  /** Collision-resolved screen pixel position of the unified "1. Tên đối tượng" label badge */
  labelX: number;
  labelY: number;
  visible: boolean;
  isSelected: boolean;
  isExplored: boolean;
  isOccluded: boolean;
  needsLeaderLine: boolean;
}

interface Box2D {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function boxesOverlap(a: Box2D, b: Box2D, pad = 8): boolean {
  return !(
    a.x2 + pad < b.x1 ||
    a.x1 - pad > b.x2 ||
    a.y2 + pad < b.y1 ||
    a.y1 - pad > b.y2
  );
}

/**
 * Shared 3D-to-2D Anchored LabelManager.
 * - Computes exact screen anchor coordinates (anchorX, anchorY) on the 3D object.
 * - Finds collision-free label badge coordinates (labelX, labelY) with crisp leader lines.
 * - Clamps strictly inside safe viewport bounds so labels never clip or overlap toolbars.
 * - Keeps active-stage unified labels ("1. Tên đối tượng") readable without jitter.
 */
export class LabelManager {
  private prevAnchors = new Map<string, { x: number; y: number }>();
  private prevLabels = new Map<string, { x: number; y: number }>();

  public project(
    items: ManagedLabelInput[],
    camera: THREE.Camera,
    width: number,
    height: number,
    showLabels: boolean,
  ): AnchoredProjectedLabel[] {
    if (width <= 0 || height <= 0 || items.length === 0) return [];

    const tempVec = new THREE.Vector3();
    const camPos = new THREE.Vector3();
    camera.getWorldPosition(camPos);

    const candidates: Array<{
      item: ManagedLabelInput;
      anchorX: number;
      anchorY: number;
      depth: number;
      distToCam: number;
      widthPx: number;
      heightPx: number;
    }> = [];

    for (const item of items) {
      tempVec.set(item.worldPos[0], item.worldPos[1], item.worldPos[2]);
      const distToCam = tempVec.distanceTo(camPos);
      tempVec.project(camera);

      // Skip points behind camera frustum
      if (tempVec.z > 1 || tempVec.z < -1) continue;

      const rawX = (tempVec.x * 0.5 + 0.5) * width;
      const rawY = (-tempVec.y * 0.5 + 0.5) * height;

      // Skip points well outside viewport bounds
      if (rawX < -40 || rawX > width + 40 || rawY < -40 || rawY > height + 40) continue;

      const clampedAnchorX = Math.max(18, Math.min(width - 18, rawX));
      const clampedAnchorY = Math.max(18, Math.min(height - 18, rawY));

      const prevA = this.prevAnchors.get(item.id);
      const anchorX = prevA ? prevA.x + (clampedAnchorX - prevA.x) * 0.45 : clampedAnchorX;
      const anchorY = prevA ? prevA.y + (clampedAnchorY - prevA.y) * 0.45 : clampedAnchorY;
      this.prevAnchors.set(item.id, { x: anchorX, y: anchorY });

      const fullText = `${item.index}. ${item.text.normalize('NFC')}`;
      const widthPx = showLabels
        ? Math.min(265, Math.max(120, fullText.length * 8.6 + 44))
        : 44;
      const heightPx = 44;

      candidates.push({
        item,
        anchorX,
        anchorY,
        depth: tempVec.z,
        distToCam,
        widthPx,
        heightPx,
      });
    }

    if (candidates.length === 0) return [];

    // Compute median camera distance to softly dim far-side markers when crowded
    const sortedDists = candidates.map((c) => c.distToCam).sort((a, b) => a - b);
    const minDist = sortedDists[0];

    // Priority order: Selected first, then Primary, then closest to camera
    candidates.sort((a, b) => {
      if (a.item.isSelected !== b.item.isSelected) return a.item.isSelected ? -1 : 1;
      if (Boolean(a.item.isPrimary) !== Boolean(b.item.isPrimary)) return a.item.isPrimary ? -1 : 1;
      return a.depth - b.depth;
    });

    const occupied: Box2D[] = [];
    const results: AnchoredProjectedLabel[] = [];

    // Candidate offset vectors relative to anchor (prefer cleanly above or to the side so label never covers object)
    const offsetSlots: Array<[number, number]> = [
      [0, -52],
      [78, -46],
      [-78, -46],
      [118, 0],
      [-118, 0],
      [78, 52],
      [-78, 52],
      [0, 56],
      [0, -104],
      [135, -72],
      [-135, -72],
      [135, 76],
      [-135, 76],
    ];

    const safeTop = 26;
    const safeBottom = Math.max(safeTop + 60, height - 28);

    for (const c of candidates) {
      const halfW = c.widthPx / 2;
      const halfH = c.heightPx / 2;
      const minX = halfW + 12;
      const maxX = Math.max(minX, width - halfW - 12);
      const minY = safeTop + halfH;
      const maxY = Math.max(minY, safeBottom - halfH);

      let chosenX = Math.max(minX, Math.min(maxX, c.anchorX));
      let chosenY = Math.max(minY, Math.min(maxY, showLabels ? c.anchorY - 52 : c.anchorY));

      if (showLabels) {
        let placed = false;
        for (const [dx, dy] of offsetSlots) {
          const candX = Math.max(minX, Math.min(maxX, c.anchorX + dx));
          const candY = Math.max(minY, Math.min(maxY, c.anchorY + dy));
          const box: Box2D = {
            x1: candX - halfW,
            y1: candY - halfH,
            x2: candX + halfW,
            y2: candY + halfH,
          };
          if (!occupied.some((occ) => boxesOverlap(occ, box, 8))) {
            chosenX = candX;
            chosenY = candY;
            placed = true;
            break;
          }
        }

        // Fallback vertical scan if all immediate ring slots collided
        if (!placed) {
          for (let step = 1; step <= 6; step++) {
            for (const dir of [-1, 1]) {
              const candY = Math.max(minY, Math.min(maxY, chosenY + dir * step * 52));
              const box: Box2D = {
                x1: chosenX - halfW,
                y1: candY - halfH,
                x2: chosenX + halfW,
                y2: candY + halfH,
              };
              if (!occupied.some((occ) => boxesOverlap(occ, box, 6))) {
                chosenY = candY;
                placed = true;
                break;
              }
            }
            if (placed) break;
          }
        }
      }

      // Smooth label badge coordinates to avoid jumping
      const prevL = this.prevLabels.get(c.item.id);
      const labelX = prevL ? prevL.x + (chosenX - prevL.x) * 0.35 : chosenX;
      const labelY = prevL ? prevL.y + (chosenY - prevL.y) * 0.35 : chosenY;
      this.prevLabels.set(c.item.id, { x: labelX, y: labelY });

      occupied.push({
        x1: labelX - halfW,
        y1: labelY - halfH,
        x2: labelX + halfW,
        y2: labelY + halfH,
      });

      const distFromAnchor = Math.hypot(labelX - c.anchorX, labelY - c.anchorY);
      const isOccluded =
        !c.item.isSelected &&
        candidates.length > 2 &&
        c.distToCam > minDist * 1.65;

      results.push({
        id: c.item.id,
        index: c.item.index,
        text: c.item.text.normalize('NFC'),
        anchorX: Math.round(c.anchorX),
        anchorY: Math.round(c.anchorY),
        labelX: Math.round(labelX),
        labelY: Math.round(labelY),
        visible: true,
        isSelected: c.item.isSelected,
        isExplored: Boolean(c.item.isExplored),
        isOccluded,
        needsLeaderLine: showLabels && distFromAnchor > 24,
      });
    }

    // Re-sort by index so DOM tab order matches 1, 2, 3...
    results.sort((a, b) => a.index - b.index);
    return results;
  }

  public reset() {
    this.prevAnchors.clear();
    this.prevLabels.clear();
  }
}
