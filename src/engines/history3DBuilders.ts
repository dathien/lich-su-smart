import * as THREE from 'three';
import type { Scene3DKind } from '../types/history';
import type { MaterialLibrary } from './materialLibrary';
import type { EnvironmentPreset, GraphicsQuality } from './environmentManager';
import {
  buildEgyptGizaScene,
  buildGreatWallScene,
  buildIndiaSanchiScene,
  buildMesopotamiaZigguratScene,
  buildParthenonScene,
  buildRomeColosseumScene,
} from './builders/worldBuilders';
import {
  buildCoLoaScene,
  buildDongSonScene,
  buildHueImperialScene,
  buildMySonChampaScene,
  buildThangLongScene,
  buildVanMieuScene,
} from './builders/vietnamHeritageBuilders';
import {
  buildBachDangSandtable,
  buildChiLangSandtable,
  buildDienBienPhuSandtable,
  buildNgocHoiDongDaSandtable,
  buildSpring1975Sandtable,
} from './builders/sandtableBuilders';
import {
  buildHoChiMinhGalleryScene,
  buildSteamFactoryScene,
} from './builders/modernBuilders';
import { buildUnAseanMuseum3DScene } from './builders/unAseanMuseum3D';

export interface BuiltHistoricalScene {
  root: THREE.Group;
  environmentPreset: EnvironmentPreset;
  heightAt?: (x: number, z: number) => number;
  contourLines?: THREE.LineSegments;
  supportsPeriodToggle?: boolean;
  periodLabels?: { modern: string; ancient: string };
  setPeriodMode?: (mode: 'modern' | 'ancient') => void;
  setLayerVisible?: (layer: 'contours' | 'routes', visible: boolean) => void;
  setHistoricalLayerVisible?: (layerId: string, visible: boolean) => void;
  setHighlightedLayer?: (layerId: string | null) => void;
  setSelectedHotspot?: (hotspotId: string | null) => void;
  onStageChange?: (stageIndex: number) => void;
  update?: (elapsed: number, stageIndex: number, isPlaying: boolean, speed: number) => void;
}

export function buildHistorical3DScene(
  kind: Scene3DKind,
  mats: MaterialLibrary,
  quality: GraphicsQuality = 'medium',
): BuiltHistoricalScene {
  const segs = quality === 'high' ? 96 : quality === 'medium' ? 76 : 52;

  switch (kind) {
    case 'dong_son_drum':
      return buildDongSonScene(mats);
    case 'co_loa_citadel':
      return buildCoLoaScene(mats, segs);
    case 'egypt_giza':
      return buildEgyptGizaScene(mats, segs);
    case 'greece_parthenon':
      return buildParthenonScene(mats, segs);
    case 'rome_colosseum':
      return buildRomeColosseumScene(mats, segs);
    case 'india_sanchi':
      return buildIndiaSanchiScene(mats, segs);
    case 'mesopotamia_ziggurat':
      return buildMesopotamiaZigguratScene(mats, segs);
    case 'china_great_wall':
      return buildGreatWallScene(mats, segs);
    case 'my_son_champa':
      return buildMySonChampaScene(mats, segs);
    case 'thang_long_citadel':
      return buildThangLongScene(mats, segs);
    case 'van_mieu_hanoi':
      return buildVanMieuScene(mats, segs);
    case 'hue_imperial_city':
      return buildHueImperialScene(mats, segs);
    case 'industrial_steam_factory':
      return buildSteamFactoryScene(mats);
    case 'bach_dang_sandtable':
      return buildBachDangSandtable(mats, segs);
    case 'chi_lang_sandtable':
      return buildChiLangSandtable(mats, segs);
    case 'ngoc_hoi_dong_da':
      return buildNgocHoiDongDaSandtable(mats, segs);
    case 'dien_bien_phu_sandtable':
      return buildDienBienPhuSandtable(mats, segs);
    case 'spring_1975_sandtable':
      return buildSpring1975Sandtable(mats, segs);
    case 'un_asean_exhibition':
      return buildUnAseanMuseum3DScene(mats);
    case 'ho_chi_minh_gallery':
      return buildHoChiMinhGalleryScene(mats, segs);
  }
}
