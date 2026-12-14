import imgGreatWall from '../assets/images/plate_great_wall_1795791730149.jpg';
import imgGiza from '../assets/images/plate_giza_pyramids_1795791731644.jpg';
import imgGreeceParthenon from '../assets/images/plate_greece_parthenon_1797258018299.jpg';
import imgRomeColosseum from '../assets/images/plate_rome_colosseum_1797258019165.jpg';
import imgMesopotamiaZiggurat from '../assets/images/plate_mesopotamia_ziggurat_1797258020714.jpg';
import imgIndiaSanchi from '../assets/images/plate_india_sanchi_stupa_1797258020638.jpg';
import imgAngkorWat from '../assets/images/plate_angkor_wat_1797258023072.jpg';
import imgBachDangStakes from '../assets/images/plate_bach_dang_stakes_1797258025835.jpg';
import imgChiLang from '../assets/images/plate_chi_lang_pass_1795791733680.jpg';
import imgDienBienPhu from '../assets/images/plate_dien_bien_phu_1795791733887.jpg';
import imgThangLong from '../assets/images/hero_thang_long_1795784431159.jpg';
import imgUnAseanMuseum from '../assets/images/plate_un_asean_museum_1795857695572.jpg';
import imgHcmStiltHouse from '../assets/images/plate_hcm_stilt_house_1795857696446.jpg';
import imgHueNgoMon from '../assets/images/plate_hue_ngo_mon_1795857698869.jpg';
import imgVanMieuHanoi from '../assets/images/plate_van_mieu_hanoi_1795857699063.jpg';
import imgMySonChampa from '../assets/images/plate_my_son_champa_1795857700327.jpg';
import imgIndustrialSteam from '../assets/images/plate_industrial_steam_1795857700558.jpg';

export type HistoricalMediaKind =
  | 'anh_di_tich'
  | 'anh_hien_vat'
  | 'anh_tu_lieu'
  | 'tranh_minh_hoa'
  | 'hinh_phuc_dung'
  | 'mo_hinh_3d'
  | 'tu_lieu_giao_vien';

export interface HistoricalMediaRecord {
  /** Exact unique landmark ID this visual is bound to */
  landmarkId: string;
  /** Exact story ID(s) where this landmark image is valid */
  storyId: string;
  src: string;
  alt: string;
  caption: string;
  kind: HistoricalMediaKind;
  kindLabel: string;
  sourceNote: string;
  periodLabel: string;
  locationLabel: string;
}

export const MEDIA_KIND_LABELS: Record<HistoricalMediaKind, string> = {
  anh_di_tich: 'Hình minh họa di tích',
  anh_hien_vat: 'Hình minh họa hiện vật',
  anh_tu_lieu: 'Ảnh tư liệu lịch sử',
  tranh_minh_hoa: 'Tranh minh họa lịch sử',
  hinh_phuc_dung: 'Hình minh họa phục dựng',
  mo_hinh_3d: 'Mô hình 3D tương tác',
  tu_lieu_giao_vien: 'Tư liệu giáo viên tải lên',
};

/**
 * Single Source of Truth for landmark-specific historical imagery.
 * Strict rules enforced:
 * 1. Every entry is keyed by exact `landmarkId` AND validated against `storyId`.
 * 2. ZERO story-wide fallback across unrelated landmarks (selecting Hy Lạp NEVER falls back to Ai Cập).
 * 3. Honest pedagogical classification — never labels AI/reconstructed plates as archival photographs.
 * 4. When a landmark has no dedicated verified visual, resolver returns `null` so UI cleanly hides image box.
 */
const VERIFIED_LANDMARK_MEDIA: Record<string, HistoricalMediaRecord> = {
  // === LỚP 10: CÁC NỀN VĂN MINH CỔ ĐẠI PHƯƠNG ĐÔNG & PHƯƠNG TÂY ===
  'lm-egypt': {
    landmarkId: 'lm-egypt',
    storyId: 'map-g10-ancient-civilizations',
    src: imgGiza,
    alt: 'Quần thể Kim tự tháp Gi-za bên lưu vực sông Nin – Ai Cập cổ đại',
    caption: 'Quần thể Kim tự tháp Gi-za – biểu tượng kiến trúc và toán học của văn minh Ai Cập cổ đại bên lưu vực sông Nin.',
    kind: 'anh_di_tich',
    kindLabel: MEDIA_KIND_LABELS.anh_di_tich,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 10 (Chủ đề 3)',
    periodLabel: 'Khoảng 2560 TCN',
    locationLabel: 'Cao nguyên Gi-za, Ai Cập',
  },
  'lm-mesopotamia': {
    landmarkId: 'lm-mesopotamia',
    storyId: 'map-g10-ancient-civilizations',
    src: imgMesopotamiaZiggurat,
    alt: 'Đền tháp bậc thang Ziggurat thành bang Ur – Lưỡng Hà cổ đại',
    caption: 'Đền tháp bậc thang Ziggurat thành bang Ur xây bằng gạch mộc – công trình kiến trúc tiêu biểu của văn minh Lưỡng Hà cổ đại.',
    kind: 'hinh_phuc_dung',
    kindLabel: MEDIA_KIND_LABELS.hinh_phuc_dung,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 10 (Chủ đề 3)',
    periodLabel: 'Khoảng 2100 TCN',
    locationLabel: 'Lưu vực Ti-grơ – Ơ-phơ-rát (Lưỡng Hà)',
  },
  'lm-india': {
    landmarkId: 'lm-india',
    storyId: 'map-g10-ancient-civilizations',
    src: imgIndiaSanchi,
    alt: 'Đại bảo tháp Sanchi với cổng đá chạm khắc Torana – Ấn Độ cổ đại',
    caption: 'Đại bảo tháp Sanchi với cổng đá chạm khắc Torana – di sản kiến trúc Phật giáo tiêu biểu của văn minh Ấn Độ cổ đại.',
    kind: 'anh_di_tich',
    kindLabel: MEDIA_KIND_LABELS.anh_di_tich,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 10 (Chủ đề 3)',
    periodLabel: 'Thế kỉ III TCN – I SCN',
    locationLabel: 'Sanchi, Ấn Độ',
  },
  'lm-china': {
    landmarkId: 'lm-china',
    storyId: 'map-g10-ancient-civilizations',
    src: imgGreatWall,
    alt: 'Vạn Lý Trường Thành – công trình phòng thủ tiêu biểu của Trung Hoa cổ – trung đại',
    caption: 'Vạn Lý Trường Thành uốn lượn qua núi non phía Bắc – công trình kiến trúc quân sự đồ sộ của văn minh Trung Hoa cổ – trung đại.',
    kind: 'anh_di_tich',
    kindLabel: MEDIA_KIND_LABELS.anh_di_tich,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 10 (Chủ đề 3)',
    periodLabel: 'Thế kỉ III TCN – XVII',
    locationLabel: 'Bắc Trung Quốc',
  },
  'lm-greece': {
    landmarkId: 'lm-greece',
    storyId: 'map-g10-ancient-civilizations',
    src: imgGreeceParthenon,
    alt: 'Đền Pác-tê-nông (Parthenon) trên đồi Acropolis, A-ten – Hy Lạp cổ đại',
    caption: 'Đền Pác-tê-nông (Parthenon) với thức cột Đô-rích trên đồi Acropolis, A-ten – đỉnh cao nghệ thuật kiến trúc Hy Lạp cổ đại.',
    kind: 'anh_di_tich',
    kindLabel: MEDIA_KIND_LABELS.anh_di_tich,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 10 (Chủ đề 3)',
    periodLabel: '447 – 432 TCN',
    locationLabel: 'Đồi Acropolis, A-ten (Hy Lạp)',
  },
  'lm-rome': {
    landmarkId: 'lm-rome',
    storyId: 'map-g10-ancient-civilizations',
    src: imgRomeColosseum,
    alt: 'Đấu trường Cô-li-dê (Colosseum) tại Rô-ma – La Mã cổ đại',
    caption: 'Đấu trường Cô-li-dê (Colosseum) với kết cấu vòm cuốn 4 tầng tại Rô-ma – kiệt tác kĩ thuật xây dựng của đế chế La Mã cổ đại.',
    kind: 'anh_di_tich',
    kindLabel: MEDIA_KIND_LABELS.anh_di_tich,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 10 (Chủ đề 3)',
    periodLabel: '72 – 80 SCN',
    locationLabel: 'Rô-ma (I-ta-li-a)',
  },

  // === LỚP 10: VĂN MINH ĐÔNG NAM Á & VĂN MINH ĐẠI VIỆT ===
  'lm-thang-long': {
    landmarkId: 'lm-thang-long',
    storyId: 'map-g10-sea-daiviet',
    src: imgThangLong,
    alt: 'Hoàng thành Thăng Long – trung tâm Văn minh Đại Việt',
    caption: 'Không gian Hoàng thành Thăng Long – trung tâm chính trị, văn hóa và giáo dục tiêu biểu của Văn minh Đại Việt từ năm 1010.',
    kind: 'hinh_phuc_dung',
    kindLabel: MEDIA_KIND_LABELS.hinh_phuc_dung,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 10 (Chủ đề 6)',
    periodLabel: 'Thế kỉ XI – XIX',
    locationLabel: 'Hà Nội, Việt Nam',
  },
  'lm-vandon-hoian': {
    landmarkId: 'lm-vandon-hoian',
    storyId: 'map-g10-sea-daiviet',
    src: imgMySonChampa,
    alt: 'Thánh địa Mỹ Sơn – di sản văn minh Chăm-pa miền Trung Việt Nam',
    caption: 'Khu đền tháp gạch nung Thánh địa Mỹ Sơn – di sản tiêu biểu của văn minh Chăm-pa gần thương cảng cổ Hội An.',
    kind: 'anh_di_tich',
    kindLabel: MEDIA_KIND_LABELS.anh_di_tich,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 10 (Chủ đề 6)',
    periodLabel: 'Thế kỉ IV – XIII',
    locationLabel: 'Quảng Nam, Việt Nam',
  },
  'lm-angkor': {
    landmarkId: 'lm-angkor',
    storyId: 'map-g10-sea-daiviet',
    src: imgAngkorWat,
    alt: 'Quần thể đền đài Angkor Wat – Cam-pu-chia',
    caption: 'Quần thể đền đài Angkor Wat với cụm tháp đá sa thạch và hào nước bao quanh – đỉnh cao kiến trúc Đông Nam Á cổ – trung đại.',
    kind: 'anh_di_tich',
    kindLabel: MEDIA_KIND_LABELS.anh_di_tich,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 10 (Chủ đề 5)',
    periodLabel: 'Thế kỉ XII',
    locationLabel: 'Xiêm Riệp, Cam-pu-chia',
  },

  // === LỚP 10: CÁCH MẠNG CÔNG NGHIỆP ===
  'lm-uk-ind': {
    landmarkId: 'lm-uk-ind',
    storyId: 'map-g10-industrial-rev',
    src: imgIndustrialSteam,
    alt: 'Động cơ hơi nước và phân xưởng cơ khí thời Cách mạng công nghiệp lần 1 ở Anh',
    caption: 'Động cơ hơi nước Giêm Oát và phân xưởng cơ khí – biểu trưng Cách mạng công nghiệp lần thứ nhất khởi phát tại Vương quốc Anh.',
    kind: 'tranh_minh_hoa',
    kindLabel: MEDIA_KIND_LABELS.tranh_minh_hoa,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 10 (Chủ đề 4)',
    periodLabel: 'Cuối thế kỉ XVIII',
    locationLabel: 'Vương quốc Anh',
  },

  // === LỚP 10: CON ĐƯỜNG TƠ LỤA CHÂU Á ===
  'lm-changan-silk': {
    landmarkId: 'lm-changan-silk',
    storyId: 'map-g10-asia-silk-road',
    src: imgGreatWall,
    alt: 'Tuyến thành lũy và trạm giao thương phương Bắc gắn với khởi điểm Con đường Tơ lụa từ Trường An',
    caption: 'Tuyến phòng thủ và trạm giao thương phía Bắc – cửa ngõ kết nối khởi điểm Trường An với hành lang Con đường Tơ lụa.',
    kind: 'anh_di_tich',
    kindLabel: MEDIA_KIND_LABELS.anh_di_tich,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 10',
    periodLabel: 'Thế kỉ II TCN – XIV',
    locationLabel: 'Trường An (Tây An), Trung Quốc',
  },
  'lm-nalanda-india': {
    landmarkId: 'lm-nalanda-india',
    storyId: 'map-g10-asia-silk-road',
    src: imgIndiaSanchi,
    alt: 'Di sản kiến trúc Phật giáo Ấn Độ cổ đại gắn với tuyến giao lưu văn hóa Ấn Độ – Đông Á',
    caption: 'Kiến trúc bảo tháp Phật giáo Ấn Độ cổ đại – biểu trưng cho dòng giao lưu học thuật, tôn giáo từ lưu vực sông Hằng sang Đông Á.',
    kind: 'anh_di_tich',
    kindLabel: MEDIA_KIND_LABELS.anh_di_tich,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 10',
    periodLabel: 'Thế kỉ III TCN – XII',
    locationLabel: 'Lưu vực sông Hằng, Ấn Độ',
  },

  // === LỚP 11: CHIẾN TRANH BẢO VỆ TỔ QUỐC TRƯỚC 1945 ===
  'lm-bach-dang': {
    landmarkId: 'lm-bach-dang',
    storyId: 'map-g11-defense-before-1945',
    src: imgBachDangStakes,
    alt: 'Trận địa cọc gỗ lim bịt sắt trên cửa sông Bạch Đằng khi thủy triều rút',
    caption: 'Minh họa trận địa cọc gỗ lim bịt sắt trên cửa sông Bạch Đằng khi thủy triều rút – nghệ thuật quân sự kiệt xuất năm 938 và 1288.',
    kind: 'tranh_minh_hoa',
    kindLabel: MEDIA_KIND_LABELS.tranh_minh_hoa,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 11 (Bài 7 & Bài 8)',
    periodLabel: 'Năm 938 & 1288',
    locationLabel: 'Cửa sông Bạch Đằng (Quảng Ninh – Hải Phòng)',
  },
  'lm-chi-lang': {
    landmarkId: 'lm-chi-lang',
    storyId: 'map-g11-defense-before-1945',
    src: imgChiLang,
    alt: 'Địa thế thung lũng hẹp và vách núi đá vôi Ải Chi Lăng (Lạng Sơn)',
    caption: 'Địa thế núi đá vôi hiểm trở Ải Chi Lăng – nơi nghĩa quân Lam Sơn bố trí trận địa mai phục chặn đánh đạo viện binh nhà Minh năm 1427.',
    kind: 'anh_di_tich',
    kindLabel: MEDIA_KIND_LABELS.anh_di_tich,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 11 (Bài 8)',
    periodLabel: 'Tháng 10/1427',
    locationLabel: 'Chi Lăng, Lạng Sơn',
  },

  // === LỚP 11: CHỦ QUYỀN BIỂN ĐÔNG ===
  'lm-hue-chauban': {
    landmarkId: 'lm-hue-chauban',
    storyId: 'map-g11-biendong-sovereignty',
    src: imgHueNgoMon,
    alt: 'Ngọ Môn – Kinh thành Huế, nơi lưu trữ hệ thống Châu bản triều Nguyễn',
    caption: 'Ngọ Môn – Kinh thành Huế, trung tâm hành chính triều Nguyễn ban hành nhiều Châu bản khẳng định chủ quyền tại Hoàng Sa và Trường Sa.',
    kind: 'anh_di_tich',
    kindLabel: MEDIA_KIND_LABELS.anh_di_tich,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 11 (Chủ đề 6)',
    periodLabel: 'Thế kỉ XIX',
    locationLabel: 'TP. Huế, Việt Nam',
  },

  // === LỚP 12: LIÊN HỢP QUỐC, ASEAN & HỘI NHẬP ===
  'lm-sanfrancisco': {
    landmarkId: 'lm-sanfrancisco',
    storyId: 'map-g12-un-asean',
    src: imgUnAseanMuseum,
    alt: 'Không gian trưng bày Liên hợp quốc, ASEAN và tiến trình hội nhập quốc tế',
    caption: 'Không gian triển lãm giáo dục về sự ra đời Liên hợp quốc (1945), Hiến chương San Francisco và vai trò duy trì hòa bình thế giới.',
    kind: 'hinh_phuc_dung',
    kindLabel: MEDIA_KIND_LABELS.hinh_phuc_dung,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 12 (Chủ đề 1)',
    periodLabel: 'Năm 1945 – nay',
    locationLabel: 'San Francisco & New York (Hoa Kỳ)',
  },
  'lm-jakarta-asean': {
    landmarkId: 'lm-jakarta-asean',
    storyId: 'map-g12-un-asean',
    src: imgUnAseanMuseum,
    alt: 'Không gian triển lãm Cộng đồng ASEAN và hội nhập khu vực',
    caption: 'Không gian trưng bày tiến trình phát triển Cộng đồng ASEAN 3 trụ cột (APSC – AEC – ASCC) và đóng góp của Việt Nam từ năm 1995.',
    kind: 'hinh_phuc_dung',
    kindLabel: MEDIA_KIND_LABELS.hinh_phuc_dung,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 12 (Chủ đề 2)',
    periodLabel: 'Năm 1967 – nay',
    locationLabel: 'Gia-các-ta & Ba-li (In-đô-nê-xi-a)',
  },

  // === LỚP 12: CÁCH MẠNG THÁNG TÁM & KHÁNG CHIẾN CHỐNG PHÁP ===
  'lm-hanoi-1945': {
    landmarkId: 'lm-hanoi-1945',
    storyId: 'map-g12-1945-1954',
    src: imgHcmStiltHouse,
    alt: 'Khu di tích Chủ tịch Hồ Chí Minh tại Phủ Chủ tịch, Ba Đình, Hà Nội',
    caption: 'Khu di tích Chủ tịch Hồ Chí Minh tại Ba Đình, Hà Nội – gắn với mốc lịch sử ngày 2/9/1945 khai sinh nước Việt Nam Dân chủ Cộng hòa.',
    kind: 'anh_di_tich',
    kindLabel: MEDIA_KIND_LABELS.anh_di_tich,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 12 (Chủ đề 3)',
    periodLabel: 'Năm 1945',
    locationLabel: 'Ba Đình, Hà Nội',
  },
  'lm-dien-bien-phu': {
    landmarkId: 'lm-dien-bien-phu',
    storyId: 'map-g12-1945-1954',
    src: imgDienBienPhu,
    alt: 'Địa hình lòng chảo Mường Thanh – Chiến dịch Điện Biên Phủ (1954)',
    caption: 'Địa hình lòng chảo Mường Thanh – nơi quân dân ta làm nên chiến thắng lịch sử Điện Biên Phủ ngày 7/5/1954.',
    kind: 'anh_di_tich',
    kindLabel: MEDIA_KIND_LABELS.anh_di_tich,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 12 (Bài 7)',
    periodLabel: '13/3 – 7/5/1954',
    locationLabel: 'Điện Biên Phủ, tỉnh Điện Biên',
  },

  // === LỚP 12: ĐỔI MỚI & HỘI NHẬP QUỐC TẾ ===
  'lm-hanoi-1986': {
    landmarkId: 'lm-hanoi-1986',
    storyId: 'map-g12-doimoi-integration',
    src: imgVanMieuHanoi,
    alt: 'Thủ đô Hà Nội – biểu tượng văn hiến và khởi nguồn công cuộc Đổi mới 1986',
    caption: 'Thủ đô Hà Nội – trung tâm chính trị, văn hóa nghìn năm và nơi Đại hội VI (12/1986) khởi xướng đường lối Đổi mới đất nước.',
    kind: 'anh_di_tich',
    kindLabel: MEDIA_KIND_LABELS.anh_di_tich,
    sourceNote: 'Học liệu History Smart 3D – SGK Lịch sử 12 (Chủ đề 4)',
    periodLabel: 'Từ tháng 12/1986',
    locationLabel: 'Thủ đô Hà Nội',
  },
};

export interface ResolveLandmarkMediaInput {
  storyId: string;
  landmarkId?: string;
  landmarkName?: string;
  landmarkPeriod?: string;
  customImageUrl?: string;
}

/**
 * HistoricalImageResolver — Resolves landmark imagery strictly by unique `landmarkId` + `storyId`.
 * NEVER falls back to another landmark's or story's default image.
 */
export function resolveLandmarkMedia(input: ResolveLandmarkMediaInput): HistoricalMediaRecord | null {
  const { storyId, landmarkId, landmarkName, landmarkPeriod, customImageUrl } = input;

  if (customImageUrl && customImageUrl.trim().length > 0) {
    return {
      landmarkId: landmarkId ?? 'custom',
      storyId,
      src: customImageUrl.trim(),
      alt: landmarkName ? `Hình ảnh minh họa: ${landmarkName}` : 'Hình ảnh minh họa địa danh lịch sử',
      caption: landmarkName
        ? `Hình ảnh tư liệu minh họa cho địa danh ${landmarkName}.`
        : 'Hình ảnh minh họa do giáo viên tải lên cho địa danh này.',
      kind: 'tu_lieu_giao_vien',
      kindLabel: MEDIA_KIND_LABELS.tu_lieu_giao_vien,
      sourceNote: 'Học liệu bản đồ giáo viên biên soạn',
      periodLabel: landmarkPeriod ?? '',
      locationLabel: landmarkName ?? '',
    };
  }

  if (!landmarkId) {
    return null;
  }

  const record = VERIFIED_LANDMARK_MEDIA[landmarkId];
  if (!record) {
    return null;
  }

  // Strict storyId verification prevents cross-story mismatches
  if (record.storyId !== storyId) {
    return null;
  }

  return record;
}

/**
 * Exposes all registered media records for automated integrity auditing.
 */
export function getAllRegisteredLandmarkMedia(): HistoricalMediaRecord[] {
  return Object.values(VERIFIED_LANDMARK_MEDIA);
}

/**
 * Checks whether a specific landmark has a dedicated verified image.
 */
export function hasVerifiedLandmarkMedia(storyId: string, landmarkId: string): boolean {
  return resolveLandmarkMedia({ storyId, landmarkId }) !== null;
}
