import * as THREE from 'three';

export interface ManagedLabelInput {
  id: string;
  text: string;
  worldPos: [number, number, number];
  isSelected: boolean;
  isPrimary?: boolean;
}

export interface ProjectedLabel {
  id: string;
  text: string;
  x: number;
  y: number;
  visible: boolean;
  isSelected: boolean;
}

interface Box2D {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function boxesOverlap(a: Box2D, b: Box2D, pad = 6): boolean {
  return !(
    a.x2 + pad < b.x1 ||
    a.x1 - pad > b.x2 ||
    a.y2 + pad < b.y1 ||
    a.y1 - pad > b.y2
  );
}

/**
 * Shared 3D-to-2D LabelManager preventing overlapping text labels in WebGL viewports.
 * Prioritizes selected labels, clamps inside safe viewport bounds, and suppresses colliding secondary labels.
 */
export class LabelManager {
  private prevPositions = new Map<string, { x: number; y: number }>();

  public project(
    items: ManagedLabelInput[],
    camera: THREE.Camera,
    width: number,
    height: number,
    showLabels: boolean,
  ): ProjectedLabel[] {
    if (!showLabels || width <= 0 || height <= 0) return [];

    const tempVec = new THREE.Vector3();
    const candidates: Array<{
      item: ManagedLabelInput;
      x: number;
      y: number;
      depth: number;
      widthPx: number;
      heightPx: number;
    }> = [];

    for (const item of items) {
      tempVec.set(item.worldPos[0], item.worldPos[1], item.worldPos[2]);
      tempVec.project(camera);

      // Behind camera frustum check
      if (tempVec.z > 1 || tempVec.z < -1) continue;

      const rawX = (tempVec.x * 0.5 + 0.5) * width;
      const rawY = (-tempVec.y * 0.5 + 0.5) * height;

      // Safe margin to avoid overlapping bottom dock or edges
      const marginX = 72;
      const marginTop = 28;
      const marginBottom = 88;
      if (rawX < -30 || rawX > width + 30 || rawY < -20 || rawY > height - 40) continue;

      const clampedX = Math.max(marginX, Math.min(width - marginX, rawX));
      const clampedY = Math.max(marginTop, Math.min(height - marginBottom, rawY));

      // Hysteresis smoothing to prevent micro-jitter
      const prev = this.prevPositions.get(item.id);
      const x = prev ? prev.x + (clampedX - prev.x) * 0.35 : clampedX;
      const y = prev ? prev.y + (clampedY - prev.y) * 0.35 : clampedY;
      this.prevPositions.set(item.id, { x, y });

      const widthPx = Math.min(180, Math.max(78, item.text.length * 7.2 + 24));
      candidates.push({
        item,
        x,
        y,
        depth: tempVec.z,
        widthPx,
        heightPx: 28,
      });
    }

    // Priority order: Selected first, then Primary, then closest to camera
    candidates.sort((a, b) => {
      if (a.item.isSelected !== b.item.isSelected) return a.item.isSelected ? -1 : 1;
      if (Boolean(a.item.isPrimary) !== Boolean(b.item.isPrimary)) return a.item.isPrimary ? -1 : 1;
      return a.depth - b.depth;
    });

    const occupied: Box2D[] = [];
    const results: ProjectedLabel[] = [];

    for (const c of candidates) {
      const box: Box2D = {
        x1: c.x - c.widthPx / 2,
        y1: c.y - c.heightPx / 2,
        x2: c.x + c.widthPx / 2,
        y2: c.y + c.heightPx / 2,
      };

      const collides = occupied.some((occ) => boxesOverlap(occ, box));
      if (!collides || c.item.isSelected) {
        occupied.push(box);
        results.push({
          id: c.item.id,
          text: c.item.text,
          x: Math.round(c.x),
          y: Math.round(c.y),
          visible: true,
          isSelected: c.item.isSelected,
        });
      }
    }

    return results;
  }

  public reset() {
    this.prevPositions.clear();
  }
}
