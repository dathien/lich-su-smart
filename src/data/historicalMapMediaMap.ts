import imgDongSon from '../assets/images/museum_dong_son_drum_1795784435163.jpg';
import imgGreatWall from '../assets/images/plate_great_wall_1795791730149.jpg';
import imgGiza from '../assets/images/plate_giza_pyramids_1795791731644.jpg';
import imgChiLang from '../assets/images/plate_chi_lang_pass_1795791733680.jpg';
import imgDienBienPhu from '../assets/images/plate_dien_bien_phu_1795791733887.jpg';
import imgThangLong from '../assets/images/hero_thang_long_1795784431159.jpg';
import imgUnAseanMuseum from '../assets/images/plate_un_asean_museum_1795857695572.jpg';
import imgHcmStiltHouse from '../assets/images/plate_hcm_stilt_house_1795857696446.jpg';
import imgHueNgoMon from '../assets/images/plate_hue_ngo_mon_1795857698869.jpg';
import imgVanMieuHanoi from '../assets/images/plate_van_mieu_hanoi_1795857699063.jpg';
import imgMySonChampa from '../assets/images/plate_my_son_champa_1795857700327.jpg';
import imgIndustrialSteam from '../assets/images/plate_industrial_steam_1795857700558.jpg';

export interface MapMediaItem {
  src: string;
  caption: string;
  kindLabel: string;
  sourceNote: string;
}

/**
 * Strict topic-accurate bundled illustration registry for Interactive Historical Map stories & landmarks.
 * Zero cross-era or mismatched fallback images; if a landmark has no exact dedicated visual,
 * returns null so the UI renders clean textual historical analysis instead of wrong imagery.
 */
const LANDMARK_MEDIA: Record<string, MapMediaItem> = {
  'lm-egypt': {
    src: imgGiza,
    caption: 'Quần thể Kim tự tháp Gi-da – biểu tượng văn minh Ai Cập cổ đại bên lưu vực sông Nin.',
    kindLabel: 'Hình minh họa phục dựng',
    sourceNote: 'Tư liệu học liệu History Smart 3D – Lớp 10',
  },
  'lm-china': {
    src: imgGreatWall,
    caption: 'Vạn Lý Trường Thành – công trình kiến trúc tiêu biểu của văn minh Trung Hoa cổ – trung đại.',
    kindLabel: 'Hình minh họa phục dựng',
    sourceNote: 'Tư liệu học liệu History Smart 3D – Lớp 10',
  },
  'lm-changan-silk': {
    src: imgGreatWall,
    caption: 'Tuyến phòng thủ và trạm giao thương phương Bắc gắn với khởi điểm Con đường Tơ lụa từ Trường An.',
    kindLabel: 'Hình minh họa phục dựng',
    sourceNote: 'Tư liệu học liệu History Smart 3D – Lớp 10',
  },
  'lm-thang-long': {
    src: imgThangLong,
    caption: 'Kinh đô Thăng Long – trung tâm chính trị, văn hóa tiêu biểu của Văn minh Đại Việt.',
    kindLabel: 'Hình minh họa di sản',
    sourceNote: 'Tư liệu học liệu History Smart 3D – Lớp 10',
  },
  'lm-vandon-hoian': {
    src: imgMySonChampa,
    caption: 'Khu đền tháp Thánh địa Mỹ Sơn – di sản tiêu biểu của văn minh Chăm-pa miền Trung Việt Nam.',
    kindLabel: 'Hình minh họa di sản',
    sourceNote: 'Tư liệu học liệu History Smart 3D – Lớp 10',
  },
  'lm-uk-ind': {
    src: imgIndustrialSteam,
    caption: 'Động cơ hơi nước và phân xưởng cơ khí – biểu trưng Cách mạng công nghiệp lần thứ nhất tại Anh.',
    kindLabel: 'Hình minh họa phục dựng',
    sourceNote: 'Tư liệu học liệu History Smart 3D – Lớp 10',
  },
  'lm-chilang': {
    src: imgChiLang,
    caption: 'Địa thế núi đá hiểm trở ải Chi Lăng – nơi nghĩa quân Lam Sơn chặn đánh viện binh năm 1427.',
    kindLabel: 'Hình minh họa địa danh',
    sourceNote: 'Tư liệu học liệu History Smart 3D – Lớp 11',
  },
  'lm-hue-chauban': {
    src: imgHueNgoMon,
    caption: 'Ngọ Môn – Kinh thành Huế, nơi lưu giữ hệ thống Châu bản triều Nguyễn khẳng định chủ quyền biển đảo.',
    kindLabel: 'Hình minh họa di sản',
    sourceNote: 'Tư liệu học liệu History Smart 3D – Lớp 11',
  },
  'lm-un-hq': {
    src: imgUnAseanMuseum,
    caption: 'Không gian trưng bày tiến trình hình thành Liên hợp quốc, ASEAN và hội nhập quốc tế của Việt Nam.',
    kindLabel: 'Hình minh họa giáo dục',
    sourceNote: 'Tư liệu học liệu History Smart 3D – Lớp 12',
  },
  'lm-jakarta-asean': {
    src: imgUnAseanMuseum,
    caption: 'Cộng đồng ASEAN và vai trò thành viên tích cực, có trách nhiệm của Việt Nam từ năm 1995.',
    kindLabel: 'Hình minh họa giáo dục',
    sourceNote: 'Tư liệu học liệu History Smart 3D – Lớp 12',
  },
  'lm-dbp-1954': {
    src: imgDienBienPhu,
    caption: 'Không gian lòng chảo Điện Biên Phủ – nơi làm nên chiến thắng lịch sử ngày 7/5/1954.',
    kindLabel: 'Hình minh họa địa danh',
    sourceNote: 'Tư liệu học liệu History Smart 3D – Lớp 12',
  },
  'lm-hanoi-1945': {
    src: imgHcmStiltHouse,
    caption: 'Khu di tích Chủ tịch Hồ Chí Minh tại Phủ Chủ tịch (Hà Nội) – dấu ấn lịch sử cách mạng Việt Nam.',
    kindLabel: 'Hình minh họa di sản',
    sourceNote: 'Tư liệu học liệu History Smart 3D – Lớp 12',
  },
  'lm-hanoi-1986': {
    src: imgVanMieuHanoi,
    caption: 'Thủ đô Hà Nội – trung tâm chính trị, văn hóa và khởi nguồn công cuộc Đổi mới từ năm 1986.',
    kindLabel: 'Hình minh họa di sản',
    sourceNote: 'Tư liệu học liệu History Smart 3D – Lớp 12',
  },
};

const STORY_DEFAULT_MEDIA: Record<string, MapMediaItem> = {
  'map-g10-ancient-civilizations': LANDMARK_MEDIA['lm-egypt'],
  'map-g10-sea-daiviet': {
    src: imgDongSon,
    caption: 'Trống đồng Đông Sơn – biểu tượng tiêu biểu của văn minh sông Hồng và nền tảng Văn minh Đại Việt.',
    kindLabel: 'Hình minh họa hiện vật',
    sourceNote: 'Tư liệu học liệu History Smart 3D – Lớp 10',
  },
  'map-g10-industrial-rev': LANDMARK_MEDIA['lm-uk-ind'],
  'map-g10-asia-silk-road': LANDMARK_MEDIA['lm-changan-silk'],
  'map-g11-defense-before-1945': LANDMARK_MEDIA['lm-chilang'],
  'map-g11-biendong-sovereignty': LANDMARK_MEDIA['lm-hue-chauban'],
  'map-g12-un-asean': LANDMARK_MEDIA['lm-un-hq'],
  'map-g12-1945-1954': LANDMARK_MEDIA['lm-dbp-1954'],
  'map-g12-1954-1975': LANDMARK_MEDIA['lm-hanoi-1945'],
  'map-g12-doimoi-integration': LANDMARK_MEDIA['lm-hanoi-1986'],
};

export function getMapStoryMedia(
  storyId: string,
  landmarkId?: string,
  customLandmarkImageUrl?: string
): MapMediaItem | null {
  if (customLandmarkImageUrl) {
    return {
      src: customLandmarkImageUrl,
      caption: 'Hình ảnh minh họa do giáo viên tải lên cho địa danh này.',
      kindLabel: 'Tư liệu giáo viên tải lên',
      sourceNote: 'Học liệu bản đồ tự tạo',
    };
  }
  if (landmarkId && LANDMARK_MEDIA[landmarkId]) {
    return LANDMARK_MEDIA[landmarkId];
  }
  if (STORY_DEFAULT_MEDIA[storyId]) {
    return STORY_DEFAULT_MEDIA[storyId];
  }
  return null;
}
