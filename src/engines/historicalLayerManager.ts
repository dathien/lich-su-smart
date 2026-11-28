import type { HistoricalLayer, Scene3DConfig } from '../types/history';

export interface LayerVisibilityMap {
  [layerId: string]: boolean;
}

/**
 * Shared HistoricalLayerManager used synchronously by BOTH 3D WebGL scenes
 * and 2D Visual / Schematic layers so toggling or highlighting a group
 * updates both view modes identically.
 */
export class HistoricalLayerManager {
  static getDefaultVisibility(layers: HistoricalLayer[] = []): LayerVisibilityMap {
    const map: LayerVisibilityMap = {};
    for (const layer of layers) {
      map[layer.id] = layer.defaultVisible !== false;
    }
    return map;
  }

  static getLayersForStage(
    scene: Scene3DConfig,
    stageIndex: number,
  ): { primary: HistoricalLayer[]; all: HistoricalLayer[] } {
    const all = scene.layers ?? [];
    const primary = all.filter(
      (l) => l.stageIndex === undefined || l.stageIndex === stageIndex,
    );
    return { primary, all };
  }

  static toggle(map: LayerVisibilityMap, layerId: string): LayerVisibilityMap {
    return {
      ...map,
      [layerId]: !(map[layerId] ?? true),
    };
  }

  static setAll(layers: HistoricalLayer[], visible: boolean): LayerVisibilityMap {
    const map: LayerVisibilityMap = {};
    for (const l of layers) {
      map[l.id] = visible;
    }
    return map;
  }

  static isolate(layers: HistoricalLayer[], targetId: string): LayerVisibilityMap {
    const map: LayerVisibilityMap = {};
    for (const l of layers) {
      map[l.id] = l.id === targetId;
    }
    return map;
  }
}
