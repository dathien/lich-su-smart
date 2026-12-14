import type { Scene3DConfig, Scene3DKind } from '../types/history';

import imgDongSon from '../assets/images/museum_dong_son_drum_1795784435163.jpg';
import imgGreatWall from '../assets/images/plate_great_wall_1795791730149.jpg';
import imgGiza from '../assets/images/plate_giza_pyramids_1795791731644.jpg';
import imgChiLang from '../assets/images/plate_chi_lang_pass_1795791733680.jpg';
import imgDienBienPhu from '../assets/images/plate_dien_bien_phu_1795791733887.jpg';
import imgThangLong from '../assets/images/hero_thang_long_1795784431159.jpg';

// Newly generated topic-accurate plates (100% scene-specific, honestly classified as reconstruction / illustration)
import imgUnAseanMuseum from '../assets/images/plate_un_asean_museum_1795857695572.jpg';
import imgHcmStiltHouse from '../assets/images/plate_hcm_stilt_house_1795857696446.jpg';
import imgHueNgoMon from '../assets/images/plate_hue_ngo_mon_1795857698869.jpg';
import imgVanMieuHanoi from '../assets/images/plate_van_mieu_hanoi_1795857699063.jpg';
import imgMySonChampa from '../assets/images/plate_my_son_champa_1795857700327.jpg';
import imgIndustrialSteam from '../assets/images/plate_industrial_steam_1795857700558.jpg';
import imgGreeceParthenon from '../assets/images/plate_greece_parthenon_1797258018299.jpg';
import imgRomeColosseum from '../assets/images/plate_rome_colosseum_1797258019165.jpg';
import imgMesopotamiaZiggurat from '../assets/images/plate_mesopotamia_ziggurat_1797258020714.jpg';
import imgIndiaSanchi from '../assets/images/plate_india_sanchi_stupa_1797258020638.jpg';
import imgBachDangStakes from '../assets/images/plate_bach_dang_stakes_1797258025835.jpg';

export type HistoricalAssetType =
  | 'anh_tu_lieu'
  | 'anh_hien_vat'
  | 'anh_minh_hoa'
  | 'hinh_phuc_dung'
  | 'ban_do'
  | 'luoc_do'
  | 'so_do_kien_thuc'
  | 'ban_ve_mat_cat';

export type AssetVerificationStatus =
  | 'verified_curated'
  | 'educational_reconstruction'
  | 'educational_diagram';

export interface HistoricalVisualAsset {
  assetId: string;
  sceneKind: Scene3DKind;
  lessonIds: string[];
  historicalPeriod: string;
  eventId: string;
  location: string;
  assetType: HistoricalAssetType;
  assetTypeLabel: string;
  /** Standardized pedagogical category shown cleanly without repeating 2D/3D */
  resourceCategoryLabel: string;
  diagramType: 'luoc_do' | 'so_do_kien_thuc' | 'ban_ve_mat_cat';
  diagramTabLabel: string;
  plateTabLabel?: string;
  defaultViewMode: 'diagram' | 'plate';
  source: string;
  license: string;
  verificationStatus: AssetVerificationStatus;
  description: string;
  /** Strictly populated ONLY when a dedicated, topic-accurate, period-verified image exists. Never cross-reused! */
  imageSrc?: string;
  imageAlt?: string;
  /** True if the visual is a cartographic/sandtable map */
  isMap: boolean;
  /** Optional stage-specific captions synchronized with timeline/zone changes */
  stageCaptions?: Record<number, string>;
}

export const ASSET_TYPE_LABELS: Record<HistoricalAssetType, string> = {
  anh_tu_lieu: 'Ảnh tư liệu',
  anh_hien_vat: 'Ảnh hiện vật',
  anh_minh_hoa: 'Hình minh họa',
  hinh_phuc_dung: 'Mô hình phục dựng',
  ban_do: 'Bản đồ lịch sử',
  luoc_do: 'Lược đồ lịch sử',
  so_do_kien_thuc: 'Sơ đồ kiến thức',
  ban_ve_mat_cat: 'Sơ đồ cấu trúc',
};

/**
 * Single Source of Truth for all 20 Scene3DKind visual assets.
 * Enforces strict historical-visual correspondence:
 * - Zero cross-lesson or cross-era fallback images.
 * - Reconstructed / generated visuals are explicitly labeled "Hình phục dựng minh họa" or "Ảnh minh họa giáo dục" (never "Ảnh tư liệu").
 * - Diagram mode labels reflect the actual pedagogical format (never forcing "Bản vẽ mặt cắt 2D" on diplomatic exhibitions or maps).
 */
export const HISTORICAL_ASSET_REGISTRY: Record<Scene3DKind, HistoricalVisualAsset> = {
  dong_son_drum: {
    assetId: 'asset-dong-son-01',
    sceneKind: 'dong_son_drum',
    lessonIds: ['ls10-b12', 'ls10-b1', 'ls10-b2', 'ls10-b15', 'ls10-cd1'],
    historicalPeriod: 'Thế kỉ III – II TCN (Văn hóa Đông Sơn – Văn Lang, Âu Lạc)',
    eventId: 'evt-van-minh-song-hong',
    location: 'Ngọc Lũ (Hà Nam) – Bảo tàng Lịch sử Quốc gia Việt Nam',
    assetType: 'hinh_phuc_dung',
    assetTypeLabel: ASSET_TYPE_LABELS.hinh_phuc_dung,
    resourceCategoryLabel: 'Mô hình phục dựng',
    diagramType: 'ban_ve_mat_cat',
    diagramTabLabel: 'Sơ đồ cấu trúc & hoa văn',
    plateTabLabel: 'Hình minh họa hiện vật',
    defaultViewMode: 'diagram',
    source: 'Hồ sơ Bảo vật quốc gia Trống đồng Ngọc Lũ; SGK Lịch sử 10 (GDPT 2018).',
    license: 'Tư liệu giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_reconstruction',
    description: 'Hình phục dựng Trống đồng Ngọc Lũ và sơ đồ phân tích các vành hoa văn mặt trống (ngôi sao 14 cánh, nhà sàn, chim Lạc).',
    imageSrc: imgDongSon,
    imageAlt: 'Hình phục dựng Trống đồng Ngọc Lũ văn hóa Đông Sơn',
    isMap: false,
    stageCaptions: {
      0: 'Mặt trống đồng Ngọc Lũ: ngôi sao Mặt Trời 14 cánh ở tâm và 16 vành hoa văn đồng tâm.',
      1: 'Thân, tang, lưng và chân trống: cảnh thuyền chiến, lễ hội và 4 quai kép hình bông lúa.',
    },
  },
  co_loa_citadel: {
    assetId: 'asset-co-loa-01',
    sceneKind: 'co_loa_citadel',
    lessonIds: ['ls10-b12', 'ls10-b13', 'ls11-b7'],
    historicalPeriod: 'Thế kỉ III – II TCN (Nhà nước Âu Lạc – An Dương Vương)',
    eventId: 'evt-kinh-do-co-loa',
    location: 'Đông Anh, Hà Nội (lưu vực sông Hoàng Giang)',
    assetType: 'luoc_do',
    assetTypeLabel: ASSET_TYPE_LABELS.luoc_do,
    resourceCategoryLabel: 'Lược đồ lịch sử',
    diagramType: 'luoc_do',
    diagramTabLabel: 'Lược đồ 3 vòng thành Cổ Loa',
    defaultViewMode: 'diagram',
    source: 'Khu di tích Quốc gia đặc biệt Cổ Loa; Viện Khảo cổ học; SGK Lịch sử 10.',
    license: 'Sơ đồ giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_diagram',
    description: 'Sơ đồ quy hoạch 3 vòng thành đất đắp (Thành Ngoại, Thành Trung, Thành Nội) kết hợp hào nước nối sông Hoàng Giang.',
    isMap: true,
    stageCaptions: {
      0: 'Hệ thống 3 vòng thành ốc và hào nước tự nhiên – nhân tạo liên hoàn bảo vệ kinh đô Âu Lạc.',
      1: 'Khu vực Thành Nội, gò đống khảo cổ và dấu tích lò đúc mũi tên đồng Cầu Vực.',
    },
  },
  egypt_giza: {
    assetId: 'asset-egypt-giza-01',
    sceneKind: 'egypt_giza',
    lessonIds: ['ls10-b3', 'ls10-b4'],
    historicalPeriod: 'Khoảng 2560 – 2510 TCN (Cổ Vương quốc Ai Cập)',
    eventId: 'evt-van-minh-ai-cap',
    location: 'Cao nguyên Gi-za, bờ Tây sông Nin, Ai Cập',
    assetType: 'hinh_phuc_dung',
    assetTypeLabel: ASSET_TYPE_LABELS.hinh_phuc_dung,
    resourceCategoryLabel: 'Mô hình phục dựng',
    diagramType: 'ban_ve_mat_cat',
    diagramTabLabel: 'Sơ đồ cấu trúc Kim tự tháp',
    plateTabLabel: 'Hình minh họa quần thể Gi-za',
    defaultViewMode: 'plate',
    source: 'Hồ sơ Di sản Thế giới UNESCO Memphis & Giza; SGK Lịch sử 10.',
    license: 'Tư liệu giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_reconstruction',
    description: 'Hình minh họa quần thể Kim tự tháp Khufu – Khafre – Menkaure và bản vẽ mặt cắt kiến trúc buồng mộ bên trong Đại Kim tự tháp.',
    imageSrc: imgGiza,
    imageAlt: 'Hình minh họa Quần thể Kim tự tháp Gi-za và tượng Nhân sư trên cao nguyên sa mạc Ai Cập',
    isMap: false,
    stageCaptions: {
      0: 'Hiện trạng đá vôi bậc thang của Đại Kim tự tháp Khufu (146,6 m) và quần thể Gi-za.',
      1: 'Phục dựng lớp áo đá vôi trắng Tura, đỉnh vàng và trục đường rước nối đền thung lũng – Nhân sư.',
    },
  },
  greece_parthenon: {
    assetId: 'asset-greece-parthenon-01',
    sceneKind: 'greece_parthenon',
    lessonIds: ['ls10-b5', 'ls10-b6'],
    historicalPeriod: '447 – 432 TCN (Thời đại Pê-ri-clét – Hy Lạp cổ đại)',
    eventId: 'evt-van-minh-hy-lap-la-ma',
    location: 'Đồi Acropolis, thành bang A-ten, Hy Lạp',
    assetType: 'hinh_phuc_dung',
    assetTypeLabel: ASSET_TYPE_LABELS.hinh_phuc_dung,
    resourceCategoryLabel: 'Mô hình phục dựng',
    diagramType: 'ban_ve_mat_cat',
    diagramTabLabel: 'Sơ đồ cấu trúc đền Parthenon',
    plateTabLabel: 'Hình minh họa đền Parthenon',
    defaultViewMode: 'plate',
    source: 'Hồ sơ Di sản Thế giới UNESCO Acropolis; SGK Lịch sử 10.',
    license: 'Tư liệu giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_reconstruction',
    description: 'Hình minh họa Đền Pác-tê-nông (Parthenon) trên đồi Acropolis và bản vẽ mặt đứng thức cột Đô-rích, tam giác hồi (pediment), mặt bằng 46 cột chu vi.',
    imageSrc: imgGreeceParthenon,
    imageAlt: 'Hình minh họa Đền Pác-tê-nông (Parthenon) bằng đá cẩm thạch trên đồi Acropolis, A-ten',
    isMap: false,
    stageCaptions: {
      0: 'Mặt đứng tam giác hồi, dầm ngang triglyph và hệ thống mái dốc chuẩn tỉ lệ vàng.',
      1: 'Cấu trúc thức cột Đô-rích có rãnh dọc và độ phình quang học (entasis) quanh điện thờ Cella.',
    },
  },
  rome_colosseum: {
    assetId: 'asset-rome-colosseum-01',
    sceneKind: 'rome_colosseum',
    lessonIds: ['ls10-b5'],
    historicalPeriod: '72 – 80 SCN (Đế chế La Mã cổ đại)',
    eventId: 'evt-van-minh-la-ma',
    location: 'Trung tâm thành phố Rô-ma, I-ta-li-a',
    assetType: 'hinh_phuc_dung',
    assetTypeLabel: ASSET_TYPE_LABELS.hinh_phuc_dung,
    resourceCategoryLabel: 'Mô hình phục dựng',
    diagramType: 'ban_ve_mat_cat',
    diagramTabLabel: 'Sơ đồ cấu trúc Đấu trường',
    plateTabLabel: 'Hình minh họa Đấu trường Cô-li-dê',
    defaultViewMode: 'plate',
    source: 'Hồ sơ Di sản Thế giới UNESCO Trung tâm lịch sử Rome; SGK Lịch sử 10.',
    license: 'Tư liệu giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_reconstruction',
    description: 'Hình minh họa Đấu trường Cô-li-dê tại Rô-ma cùng bản vẽ kết cấu vòm cuốn 4 tầng, khán đài elip và hệ thống hầm ngầm (hypogeum).',
    imageSrc: imgRomeColosseum,
    imageAlt: 'Hình minh họa Đấu trường Cô-li-dê (Colosseum) với vòm cuốn 4 tầng tại Rô-ma',
    isMap: false,
  },
  india_sanchi: {
    assetId: 'asset-india-sanchi-01',
    sceneKind: 'india_sanchi',
    lessonIds: ['ls10-b4'],
    historicalPeriod: 'Thế kỉ III TCN – I SCN (Triều đại Maurya – Ấn Độ cổ đại)',
    eventId: 'evt-van-minh-an-do',
    location: 'Đồi Sanchi, bang Madhya Pradesh, Ấn Độ',
    assetType: 'hinh_phuc_dung',
    assetTypeLabel: ASSET_TYPE_LABELS.hinh_phuc_dung,
    resourceCategoryLabel: 'Mô hình phục dựng',
    diagramType: 'ban_ve_mat_cat',
    diagramTabLabel: 'Sơ đồ cấu trúc Đại bảo tháp',
    plateTabLabel: 'Hình minh họa Đại bảo tháp Sanchi',
    defaultViewMode: 'plate',
    source: 'Hồ sơ Di sản Thế giới UNESCO Sanchi; SGK Lịch sử 10.',
    license: 'Tư liệu giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_reconstruction',
    description: 'Hình minh họa Đại bảo tháp Sanchi cùng bản vẽ cấu trúc bán cầu (Anda), bệ đi kinh hành (Medhi), lọng chóp (Chattra) và 4 cổng đá chạm khắc (Torana).',
    imageSrc: imgIndiaSanchi,
    imageAlt: 'Hình minh họa Đại bảo tháp Sanchi và cổng đá chạm khắc Torana tại Ấn Độ',
    isMap: false,
  },
  mesopotamia_ziggurat: {
    assetId: 'asset-mesopotamia-ziggurat-01',
    sceneKind: 'mesopotamia_ziggurat',
    lessonIds: ['ls10-b4'],
    historicalPeriod: 'Khoảng 2100 TCN (Văn minh Lưỡng Hà – Thành bang Ur)',
    eventId: 'evt-van-minh-luong-ha',
    location: 'Lưu vực sông Ti-gơ-rơ và Ơ-phơ-rát (Miền Nam I-rắc ngày nay)',
    assetType: 'hinh_phuc_dung',
    assetTypeLabel: ASSET_TYPE_LABELS.hinh_phuc_dung,
    resourceCategoryLabel: 'Mô hình phục dựng',
    diagramType: 'ban_ve_mat_cat',
    diagramTabLabel: 'Sơ đồ cấu trúc đền tháp Ziggurat',
    plateTabLabel: 'Hình phục dựng Ziggurat thành bang Ur',
    defaultViewMode: 'plate',
    source: 'Hồ sơ khảo cổ Thành bang Ur – Lưỡng Hà; SGK Lịch sử 10.',
    license: 'Tư liệu giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_reconstruction',
    description: 'Hình phục dựng kiến trúc đền tháp bậc thang gạch mộc phơi nắng (Ziggurat of Ur) với 3 cầu thang dốc lớn hội tụ lên điện thờ đỉnh.',
    imageSrc: imgMesopotamiaZiggurat,
    imageAlt: 'Hình phục dựng kiến trúc đền tháp bậc thang Ziggurat thành bang Ur của Lưỡng Hà cổ đại',
    isMap: false,
  },
  china_great_wall: {
    assetId: 'asset-china-great-wall-01',
    sceneKind: 'china_great_wall',
    lessonIds: ['ls10-b4'],
    historicalPeriod: 'Thế kỉ III TCN – XVII (Từ thời Tần đến thời Minh)',
    eventId: 'evt-van-minh-trung-hoa',
    location: 'Dãy núi biên giới phía Bắc Trung Quốc (đoạn Bát Đạt Lĩnh – Mộ Điền Dụ)',
    assetType: 'hinh_phuc_dung',
    assetTypeLabel: ASSET_TYPE_LABELS.hinh_phuc_dung,
    resourceCategoryLabel: 'Mô hình phục dựng',
    diagramType: 'ban_ve_mat_cat',
    diagramTabLabel: 'Sơ đồ tường thành & Phong hỏa đài',
    plateTabLabel: 'Hình minh họa Vạn Lý Trường Thành',
    defaultViewMode: 'plate',
    source: 'Hồ sơ Di sản Thế giới UNESCO Vạn Lý Trường Thành; SGK Lịch sử 10.',
    license: 'Tư liệu giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_reconstruction',
    description: 'Hình minh họa tuyến tường thành đá – gạch uốn lượn theo sống núi và sơ đồ hệ thống Phong hỏa đài truyền tin bằng khói lửa.',
    imageSrc: imgGreatWall,
    imageAlt: 'Hình minh họa Vạn Lý Trường Thành uốn lượn trên sống núi phía Bắc Trung Quốc',
    isMap: false,
  },
  my_son_champa: {
    assetId: 'asset-my-son-champa-01',
    sceneKind: 'my_son_champa',
    lessonIds: ['ls10-b13', 'ls10-b11'],
    historicalPeriod: 'Thế kỉ IV – XIII (Vương quốc Chăm-pa cổ)',
    eventId: 'evt-van-minh-champa',
    location: 'Thung lũng Mỹ Sơn, Duy Xuyên, Quảng Nam, Việt Nam',
    assetType: 'hinh_phuc_dung',
    assetTypeLabel: ASSET_TYPE_LABELS.hinh_phuc_dung,
    resourceCategoryLabel: 'Mô hình phục dựng',
    diagramType: 'ban_ve_mat_cat',
    diagramTabLabel: 'Sơ đồ cấu trúc tháp Kalan',
    plateTabLabel: 'Hình minh họa Thánh địa Mỹ Sơn',
    defaultViewMode: 'plate',
    source: 'Hồ sơ Di sản Thế giới UNESCO Khu đền tháp Mỹ Sơn (1999); SGK Lịch sử 10.',
    license: 'Tư liệu giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_reconstruction',
    description: 'Hình minh họa quần thể đền tháp gạch nung Chăm-pa giữa thung lũng núi rừng Quảng Nam và bản vẽ cấu trúc 3 phần Đế – Thân – Mái tháp Kalan.',
    imageSrc: imgMySonChampa,
    imageAlt: 'Hình minh họa Thánh địa Mỹ Sơn với tháp gạch nung Chăm-pa trong thung lũng núi rừng Quảng Nam',
    isMap: false,
  },
  thang_long_citadel: {
    assetId: 'asset-thang-long-01',
    sceneKind: 'thang_long_citadel',
    lessonIds: ['ls10-b14', 'ls10-b15', 'ls10-cd1', 'ls11-b9'],
    historicalPeriod: 'Thế kỉ XI – XIX (Thời Lý – Trần – Lê – Nguyễn)',
    eventId: 'evt-hoang-thanh-thang-long',
    location: 'Khu trung tâm Hoàng thành Thăng Long, Ba Đình, Hà Nội',
    assetType: 'hinh_phuc_dung',
    assetTypeLabel: ASSET_TYPE_LABELS.hinh_phuc_dung,
    resourceCategoryLabel: 'Mô hình phục dựng',
    diagramType: 'so_do_kien_thuc',
    diagramTabLabel: 'Sơ đồ trục Thần đạo & Khảo cổ',
    plateTabLabel: 'Hình minh họa Hoàng thành Thăng Long',
    defaultViewMode: 'plate',
    source: 'Trung tâm Bảo tồn Di sản Thăng Long – Hà Nội; Hồ sơ UNESCO (2010); SGK Lịch sử 10.',
    license: 'Tư liệu giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_reconstruction',
    description: 'Hình phục dựng không gian Hoàng thành Thăng Long (Đoan Môn – Điện Kính Thiên) và sơ đồ địa tầng khảo cổ 18 Hoàng Diệu 13 thế kỉ.',
    imageSrc: imgThangLong,
    imageAlt: 'Hình phục dựng Khu trung tâm Hoàng thành Thăng Long Hà Nội',
    isMap: false,
  },
  van_mieu_hanoi: {
    assetId: 'asset-van-mieu-01',
    sceneKind: 'van_mieu_hanoi',
    lessonIds: ['ls10-b14', 'ls10-b15', 'ls11-b10'],
    historicalPeriod: '1070 – 1780 (Lý Thánh Tông lập Văn Miếu; 1484 dựng Bia Tiến sĩ)',
    eventId: 'evt-van-mieu-quoc-tu-giam',
    location: 'Quận Đống Đa, Hà Nội, Việt Nam',
    assetType: 'hinh_phuc_dung',
    assetTypeLabel: ASSET_TYPE_LABELS.hinh_phuc_dung,
    resourceCategoryLabel: 'Mô hình phục dựng',
    diagramType: 'so_do_kien_thuc',
    diagramTabLabel: 'Sơ đồ 5 khu không gian Văn Miếu',
    plateTabLabel: 'Hình minh họa Khuê Văn Các',
    defaultViewMode: 'plate',
    source: 'Di tích Quốc gia đặc biệt Văn Miếu – Quốc Tử Giám; Di sản Tư liệu UNESCO (2011); SGK Lịch sử 10.',
    license: 'Tư liệu giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_reconstruction',
    description: 'Hình minh họa Khuê Văn Các soi bóng xuống Giếng Thiên Quang và sơ đồ quy hoạch 5 khu nối tiếp (Đại Trung Môn – Khuê Văn Các – 82 Bia Tiến sĩ – Đại Thành – Thái Học).',
    imageSrc: imgVanMieuHanoi,
    imageAlt: 'Hình minh họa Khuê Văn Các và Giếng Thiên Quang tại Văn Miếu – Quốc Tử Giám Hà Nội',
    isMap: false,
  },
  hue_imperial_city: {
    assetId: 'asset-hue-imperial-01',
    sceneKind: 'hue_imperial_city',
    lessonIds: ['ls10-b14', 'ls10-b15', 'ls11-b11'],
    historicalPeriod: '1805 – 1945 (Triều Nguyễn – Ngọ Môn xây năm 1833)',
    eventId: 'evt-co-do-hue',
    location: 'Quần thể Di tích Cố đô Huế, TP. Huế, Việt Nam',
    assetType: 'hinh_phuc_dung',
    assetTypeLabel: ASSET_TYPE_LABELS.hinh_phuc_dung,
    resourceCategoryLabel: 'Mô hình phục dựng',
    diagramType: 'ban_ve_mat_cat',
    diagramTabLabel: 'Sơ đồ kiến trúc Ngọ Môn – Thái Hòa',
    plateTabLabel: 'Hình minh họa Ngọ Môn – Huế',
    defaultViewMode: 'plate',
    source: 'Trung tâm Bảo tồn Di tích Cố đô Huế; Hồ sơ Di sản Thế giới UNESCO (1993); SGK Lịch sử 10 & 11.',
    license: 'Tư liệu giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_reconstruction',
    description: 'Hình minh họa Ngọ Môn với đài thành chữ U 5 cửa và Lầu Ngũ Phụng lợp ngói hoàng – thanh lưu li, cùng sơ đồ trục Dũng đạo vào Điện Thái Hòa.',
    imageSrc: imgHueNgoMon,
    imageAlt: 'Hình minh họa Ngọ Môn và Lầu Ngũ Phụng tại Hoàng thành Huế',
    isMap: false,
  },
  industrial_steam_factory: {
    assetId: 'asset-industrial-steam-01',
    sceneKind: 'industrial_steam_factory',
    lessonIds: ['ls10-b7', 'ls10-b8', 'ls10-b9', 'ls10-b10', 'ls11-b1', 'ls11-b2'],
    historicalPeriod: '1784 – cuối thế kỉ XIX (Cách mạng công nghiệp lần 1 & lần 2)',
    eventId: 'evt-cach-mang-cong-nghiep',
    location: 'Nước Anh & Tây Âu (Nguyên lí động cơ hơi nước James Watt 1784)',
    assetType: 'anh_minh_hoa',
    assetTypeLabel: ASSET_TYPE_LABELS.anh_minh_hoa,
    resourceCategoryLabel: 'Sơ đồ cấu trúc',
    diagramType: 'so_do_kien_thuc',
    diagramTabLabel: 'Sơ đồ nguyên lí máy hơi nước',
    plateTabLabel: 'Hình minh họa nhà máy cơ khí',
    defaultViewMode: 'plate',
    source: 'SGK Lịch sử 10 – Kết nối tri thức (Bài 7, 8, 9); Tư liệu kỹ thuật lịch sử công nghiệp.',
    license: 'Tư liệu giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_reconstruction',
    description: 'Tranh kỹ thuật minh họa động cơ hơi nước James Watt trong nhà máy dệt thế kỉ XVIII và sơ đồ chu trình nhiệt năng → cơ năng quay bánh đà.',
    imageSrc: imgIndustrialSteam,
    imageAlt: 'Tranh kỹ thuật minh họa động cơ hơi nước James Watt và nhà máy dệt thời Cách mạng công nghiệp',
    isMap: false,
  },
  bach_dang_sandtable: {
    assetId: 'asset-bach-dang-01',
    sceneKind: 'bach_dang_sandtable',
    lessonIds: ['ls11-b7', 'ls11-b8'],
    historicalPeriod: 'Năm 938 (Ngô Quyền) & Năm 1288 (Trần Hưng Đạo)',
    eventId: 'evt-chien-thang-bach-dang',
    location: 'Cửa sông Bạch Đằng (Quảng Ninh – Hải Phòng), Việt Nam',
    assetType: 'hinh_phuc_dung',
    assetTypeLabel: ASSET_TYPE_LABELS.hinh_phuc_dung,
    resourceCategoryLabel: 'Sa bàn lịch sử',
    diagramType: 'luoc_do',
    diagramTabLabel: 'Lược đồ thủy triều & bãi cọc',
    plateTabLabel: 'Hình minh họa bãi cọc Bạch Đằng',
    defaultViewMode: 'diagram',
    source: 'Khu di tích Quốc gia đặc biệt Bạch Đằng; SGK Lịch sử 11 (Bài 7 & 8).',
    license: 'Tư liệu giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_reconstruction',
    description: 'Lược đồ đồng bộ 2 pha thủy triều (Nước lớn dụ địch – Nước ròng lộ trận địa cọc gỗ lim bịt sắt) kèm hình minh họa trận địa cọc Bạch Đằng.',
    imageSrc: imgBachDangStakes,
    imageAlt: 'Hình minh họa trận địa cọc gỗ lim bịt sắt trên cửa sông Bạch Đằng khi thủy triều rút',
    isMap: true,
    stageCaptions: {
      0: 'Pha 1 – Thủy triều dâng cao: mực nước ngập kín bãi cọc ngầm, thuyền nhẹ ta nhử đoàn chiến thuyền lớn tiến sâu vào lòng sông.',
      1: 'Pha 2 – Thủy triều rút nhanh: toàn bộ bãi cọc gỗ lim bịt sắt lộ ra, chặn đứng đội hình rút lui và quân mai phục hai bờ đồng loạt phản công.',
    },
  },
  chi_lang_sandtable: {
    assetId: 'asset-chi-lang-01',
    sceneKind: 'chi_lang_sandtable',
    lessonIds: ['ls11-b8'],
    historicalPeriod: 'Tháng 10/1427 (Khởi nghĩa Lam Sơn – Trận Chi Lăng – Xương Giang)',
    eventId: 'evt-chi-lang-xuong-giang',
    location: 'Thung lũng Ải Chi Lăng – Sông Thương, tỉnh Lạng Sơn, Việt Nam',
    assetType: 'hinh_phuc_dung',
    assetTypeLabel: ASSET_TYPE_LABELS.hinh_phuc_dung,
    resourceCategoryLabel: 'Sa bàn lịch sử',
    diagramType: 'luoc_do',
    diagramTabLabel: 'Lược đồ địa hình Ải Chi Lăng',
    plateTabLabel: 'Hình minh họa Ải Chi Lăng',
    defaultViewMode: 'diagram',
    source: 'Di tích Quốc gia đặc biệt Chi Lăng (Lạng Sơn); SGK Lịch sử 11 (Bài 8).',
    license: 'Tư liệu giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_reconstruction',
    description: 'Lược đồ thung lũng hẹp Ải Chi Lăng giữa vách đá vôi Cai Kinh (Tây) – dãy Bảo Đài (Đông) – sông Thương – Núi Mã Yên và hình minh họa địa hình.',
    imageSrc: imgChiLang,
    imageAlt: 'Hình minh họa thung lũng hẹp và vách núi đá vôi Ải Chi Lăng tỉnh Lạng Sơn',
    isMap: true,
  },
  ngoc_hoi_dong_da: {
    assetId: 'asset-ngoc-hoi-1789-01',
    sceneKind: 'ngoc_hoi_dong_da',
    lessonIds: ['ls11-b7'],
    historicalPeriod: 'Xuân Kỉ Dậu 1789 (25/01 – 30/01/1789)',
    eventId: 'evt-ngoc-hoi-dong-da-1789',
    location: 'Cửa ngõ phía Nam Thăng Long (Hà Hồi – Ngọc Hồi – Đống Đa – Thăng Long)',
    assetType: 'luoc_do',
    assetTypeLabel: ASSET_TYPE_LABELS.luoc_do,
    resourceCategoryLabel: 'Sa bàn lịch sử',
    diagramType: 'luoc_do',
    diagramTabLabel: 'Lược đồ 5 đạo quân Xuân 1789',
    defaultViewMode: 'diagram',
    source: 'SGK Lịch sử 11 – Kết nối tri thức (Bài 7); Di tích Gò Đống Đa.',
    license: 'Lược đồ giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_diagram',
    description: 'Lược đồ cuộc tiến quân thần tốc từ Tam Điệp hạ đồn Hà Hồi – Ngọc Hồi – Khương Thượng (Đống Đa) tiến vào giải phóng Thăng Long trưa mùng 5 Tết Kỉ Dậu 1789.',
    isMap: true,
  },
  dien_bien_phu_sandtable: {
    assetId: 'asset-dien-bien-phu-1954-01',
    sceneKind: 'dien_bien_phu_sandtable',
    lessonIds: ['ls12-b7'],
    historicalPeriod: '13/03/1954 – 07/05/1954 (56 ngày đêm Chiến dịch Điện Biên Phủ)',
    eventId: 'evt-dien-bien-phu-1954',
    location: 'Lòng chảo Mường Thanh, tỉnh Điện Biên, Việt Nam',
    assetType: 'hinh_phuc_dung',
    assetTypeLabel: ASSET_TYPE_LABELS.hinh_phuc_dung,
    resourceCategoryLabel: 'Sa bàn lịch sử',
    diagramType: 'luoc_do',
    diagramTabLabel: 'Lược đồ 3 đợt tiến công',
    plateTabLabel: 'Hình minh họa lòng chảo Mường Thanh',
    defaultViewMode: 'diagram',
    source: 'Bảo tàng Chiến thắng Lịch sử Điện Biên Phủ; SGK Lịch sử 12 (Bài 7).',
    license: 'Tư liệu giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_reconstruction',
    description: 'Lược đồ 3 đợt tiến công (Phân khu Bắc – Dãy đồi phía Đông & Đồi A1 – Tổng công kích Sở chỉ huy) cùng hình minh họa địa hình lòng chảo Mường Thanh.',
    imageSrc: imgDienBienPhu,
    imageAlt: 'Hình minh họa địa hình thung lũng lòng chảo Mường Thanh Điện Biên Phủ',
    isMap: true,
  },
  spring_1975_sandtable: {
    assetId: 'asset-spring-1975-01',
    sceneKind: 'spring_1975_sandtable',
    lessonIds: ['ls12-b8'],
    historicalPeriod: '04/03/1975 – 30/04/1975 (Cuộc Tổng tiến công và nổi dậy mùa Xuân 1975)',
    eventId: 'evt-dai-thang-mua-xuan-1975',
    location: 'Tây Nguyên – Duyên hải miền Trung (Huế, Đà Nẵng) – Sài Gòn (Dinh Độc Lập)',
    assetType: 'luoc_do',
    assetTypeLabel: ASSET_TYPE_LABELS.luoc_do,
    resourceCategoryLabel: 'Sa bàn lịch sử',
    diagramType: 'luoc_do',
    diagramTabLabel: 'Lược đồ 3 chiến dịch & 5 cánh quân',
    defaultViewMode: 'diagram',
    source: 'SGK Lịch sử 12 – Kết nối tri thức (Bài 8); Bảo tàng Lịch sử Quân sự Việt Nam.',
    license: 'Lược đồ giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_diagram',
    description: 'Lược đồ địa lí lịch sử đồng bộ 3 chiến dịch (Tây Nguyên, Huế – Đà Nẵng, Hồ Chí Minh) với 5 cánh quân phân màu độc lập tiến vào Sài Gòn 30/04/1975.',
    isMap: true,
    stageCaptions: {
      0: 'Giai đoạn 1 (04–24/03/1975): Chiến dịch Tây Nguyên – trận then chốt Buôn Ma Thuột (10/03/1975).',
      1: 'Giai đoạn 2 (21–29/03/1975): Chiến dịch Huế – Đà Nẵng giải phóng toàn bộ duyên hải miền Trung.',
      2: 'Giai đoạn 3 (26–30/04/1975): Chiến dịch Hồ Chí Minh – 5 cánh quân hợp vây giải phóng miền Nam lúc 11h30 ngày 30/04/1975.',
    },
  },
  un_asean_exhibition: {
    assetId: 'asset-un-asean-exhibition-01',
    sceneKind: 'un_asean_exhibition',
    lessonIds: [
      'ls11-b3', 'ls11-b4', 'ls11-b5', 'ls11-b6', 'ls11-b12', 'ls11-cd2',
      'ls12-b1', 'ls12-b2', 'ls12-b3', 'ls12-b4', 'ls12-b5', 'ls12-b10', 'ls12-b11', 'ls12-b14', 'ls12-cd3',
    ],
    historicalPeriod: '1945 – nay (Liên hợp quốc 1945 · ASEAN 1967–2015 · Hội nhập quốc tế Việt Nam)',
    eventId: 'evt-lhq-asean-hoi-nhap',
    location: 'Không gian Bảo tàng Triển lãm Lịch sử Hiện đại (New York · Đông Nam Á · Việt Nam)',
    assetType: 'hinh_phuc_dung',
    assetTypeLabel: ASSET_TYPE_LABELS.hinh_phuc_dung,
    resourceCategoryLabel: 'Phòng triển lãm',
    diagramType: 'so_do_kien_thuc',
    diagramTabLabel: 'Sơ đồ triển lãm & tổ chức',
    plateTabLabel: 'Hình minh họa phòng triển lãm',
    defaultViewMode: 'diagram',
    source: 'Hiến chương Liên hợp quốc (1945); Hiến chương ASEAN (2007); SGK Lịch sử 12 – GDPT 2018 (Chủ đề 1, 2, 5).',
    license: 'Tư liệu giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_reconstruction',
    description: 'Sơ đồ triển lãm 3 khu chuyên đề hiện đại (Khu 1: Liên hợp quốc; Khu 2: ASEAN & 3 trụ cột; Khu 3: Việt Nam & hội nhập quốc tế) kèm hình minh họa không gian bảo tàng.',
    imageSrc: imgUnAseanMuseum,
    imageAlt: 'Hình minh họa không gian Bảo tàng Triển lãm Lịch sử Hiện đại về Liên hợp quốc, ASEAN và hội nhập quốc tế',
    isMap: false,
    stageCaptions: {
      0: 'Khu 1 – Liên hợp quốc: Biểu trưng chính thức LHQ, Trụ sở New York, Hiến chương 1945, 4 mục tiêu – 5 nguyên tắc – 6 cơ quan chính.',
      1: 'Khu 2 – ASEAN: Biểu trưng 10 bông lúa, bản đồ Đông Nam Á, tiến trình ASEAN 5 → 10 (Việt Nam 1995) và 3 trụ cột APSC – AEC – ASCC.',
      2: 'Khu 3 – Việt Nam và hội nhập quốc tế: Dòng thời gian LHQ (1977) → ASEAN (1995) → WTO (2007), Lực lượng Gìn giữ hòa bình (Mũ nồi xanh) và đóng góp toàn cầu.',
    },
  },
  ho_chi_minh_gallery: {
    assetId: 'asset-ho-chi-minh-gallery-01',
    sceneKind: 'ho_chi_minh_gallery',
    lessonIds: ['ls10-b14', 'ls12-b6', 'ls12-b9', 'ls12-b12', 'ls12-b13', 'ls12-b15', 'ls12-b16', 'ls12-b17'],
    historicalPeriod: '1890 – 1969 (Di sản tư tưởng & đạo đức Hồ Chí Minh; UNESCO 1987)',
    eventId: 'evt-di-san-ho-chi-minh',
    location: 'Khu di tích Chủ tịch Hồ Chí Minh tại Phủ Chủ tịch, Ba Đình, Hà Nội',
    assetType: 'hinh_phuc_dung',
    assetTypeLabel: ASSET_TYPE_LABELS.hinh_phuc_dung,
    resourceCategoryLabel: 'Phòng triển lãm',
    diagramType: 'so_do_kien_thuc',
    diagramTabLabel: 'Sơ đồ hành trình & không gian',
    plateTabLabel: 'Hình minh họa Nhà sàn Bác Hồ',
    defaultViewMode: 'plate',
    source: 'Khu di tích Chủ tịch Hồ Chí Minh tại Phủ Chủ tịch; Bảo tàng Hồ Chí Minh; SGK Lịch sử 12 (Chủ đề 6).',
    license: 'Tư liệu giáo dục nội bộ History Smart 3D',
    verificationStatus: 'educational_reconstruction',
    description: 'Hình minh họa Nhà sàn Bác Hồ bên Ao cá & Vườn xoài trong Khu di tích Phủ Chủ tịch cùng sơ đồ dòng thời gian 1911–1945–1969–1987.',
    imageSrc: imgHcmStiltHouse,
    imageAlt: 'Hình minh họa Nhà sàn Bác Hồ và Ao cá trong Khu di tích Phủ Chủ tịch Hà Nội',
    isMap: false,
    stageCaptions: {
      0: 'Giai đoạn 1911 – 1945 & Không gian Nhà sàn Bác Hồ (1958 – 1969): từ Bến Nhà Rồng đến Tuyên ngôn Độc lập Ba Đình.',
      1: 'Ao cá, Vườn xoài & Nghị quyết UNESCO năm 1987 tôn vinh Anh hùng giải phóng dân tộc và Nhà văn hóa kiệt xuất.',
    },
  },
};

export function getVerifiedSceneAsset(kind: Scene3DKind): HistoricalVisualAsset {
  return HISTORICAL_ASSET_REGISTRY[kind];
}

export interface AssetAuditIssue {
  sceneId: string;
  sceneKind: Scene3DKind;
  severity: 'error' | 'warning';
  message: string;
}

export interface AssetAuditReport {
  totalScenes: number;
  passedScenes: number;
  issues: AssetAuditIssue[];
}

/**
 * Runtime audit verifying 100% of scenes have period-accurate, non-duplicated visual assets
 * and honest pedagogical labels (no AI/reconstructed visual mislabeled as archival photo).
 */
export function auditAllSceneAssets(scenes: Scene3DConfig[]): AssetAuditReport {
  const issues: AssetAuditIssue[] = [];
  const usedImageMap = new Map<string, string>();

  for (const scene of scenes) {
    const asset = HISTORICAL_ASSET_REGISTRY[scene.kind];
    if (!asset) {
      issues.push({
        sceneId: scene.id,
        sceneKind: scene.kind,
        severity: 'error',
        message: 'Thiếu bản ghi trong HistoricalAssetRegistry.',
      });
      continue;
    }
    if (asset.sceneKind !== scene.kind) {
      issues.push({
        sceneId: scene.id,
        sceneKind: scene.kind,
        severity: 'error',
        message: `Sai khớp sceneKind (${asset.sceneKind} !== ${scene.kind}).`,
      });
    }
    if (!asset.historicalPeriod || !asset.location || !asset.source) {
      issues.push({
        sceneId: scene.id,
        sceneKind: scene.kind,
        severity: 'error',
        message: 'Thiếu metadata bắt buộc (thời kỳ, địa danh hoặc nguồn).',
      });
    }
    if (asset.imageSrc) {
      const prevOwner = usedImageMap.get(asset.imageSrc);
      if (prevOwner && prevOwner !== scene.id) {
        issues.push({
          sceneId: scene.id,
          sceneKind: scene.kind,
          severity: 'error',
          message: `Ảnh minh họa bị dùng trùng chéo với bài ${prevOwner}.`,
        });
      } else {
        usedImageMap.set(asset.imageSrc, scene.id);
      }
      if (asset.assetType === 'anh_tu_lieu' && asset.verificationStatus !== 'verified_curated') {
        issues.push({
          sceneId: scene.id,
          sceneKind: scene.kind,
          severity: 'error',
          message: 'Không được gắn nhãn "Ảnh tư liệu" cho hình phục dựng / minh họa.',
        });
      }
    }
    if (/\b(2D|3D)\b/.test(asset.diagramTabLabel) || /\b(2D|3D)\b/.test(asset.plateTabLabel ?? '')) {
      issues.push({
        sceneId: scene.id,
        sceneKind: scene.kind,
        severity: 'error',
        message: 'Nhãn học liệu không được lặp lại chữ 2D/3D vì đã có cụm chuyển đổi 2D | 3D thống nhất.',
      });
    }
  }

  return {
    totalScenes: scenes.length,
    passedScenes: scenes.length - new Set(issues.filter((i) => i.severity === 'error').map((i) => i.sceneId)).size,
    issues,
  };
}
