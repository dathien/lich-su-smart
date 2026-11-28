import imgPortraitsHall from '../assets/images/game_cover_portraits_hall_1795848694930.jpg';
import imgArchaeologyRelics from '../assets/images/game_cover_archaeology_relics_1795848697245.jpg';
import imgChronicleScroll from '../assets/images/game_cover_chronicle_scroll_1795848697515.jpg';
import imgGreatWall from '../assets/images/plate_great_wall_1795791730149.jpg';
import imgVietnamCartography from '../assets/images/game_cover_vietnam_cartography_1795848699485.jpg';
import imgScholarArchives from '../assets/images/game_cover_scholar_archives_1795848700673.jpg';
import imgChiLangPass from '../assets/images/plate_chi_lang_pass_1795791733680.jpg';
import imgIndustrialClockwork from '../assets/images/game_cover_industrial_clockwork_1795848698931.jpg';
import imgVietnamHeritage from '../assets/images/hero_vietnam_heritage_1795784433993.jpg';
import imgGizaPyramids from '../assets/images/plate_giza_pyramids_1795791731644.jpg';
import imgDongSonDrum from '../assets/images/museum_dong_son_drum_1795784435163.jpg';
import imgWorldCivilizations from '../assets/images/hero_world_civilizations_1795784431887.jpg';
import imgDienBienPhu from '../assets/images/plate_dien_bien_phu_1795791733887.jpg';
import imgThangLong from '../assets/images/hero_thang_long_1795784431159.jpg';
import imgMaritimeHeritage from '../assets/images/atlas_maritime_heritage_1795784435313.jpg';

export type GameMechanic =
  | 'clue_deduction'
  | 'pair_match'
  | 'timeline_sort'
  | 'map_click'
  | 'crossword'
  | 'memory_flip'
  | 'blitz_60s'
  | 'true_false'
  | 'odd_one_out'
  | 'bucket_sort'
  | 'image_puzzle'
  | 'source_decode'
  | 'speed_streak'
  | 'historian_critic'
  | 'mixed_gauntlet';

export type GameCategory = 'tu_duy' | 'nien_dai' | 'di_san' | 'toc_do';
export type GameDifficulty = 'co_ban' | 'trung_binh' | 'nang_cao';

export type SvgCoverVariant =
  | 'svg_dong_son_cards'
  | 'svg_archive_manuscript'
  | 'svg_scales_truth'
  | 'svg_lightning_streak'
  | 'svg_grand_medallion';

export interface GameDefinition {
  id: string;
  number: number;
  title: string;
  displayBadgeTitle: string;
  subtitle: string;
  mechanic: GameMechanic;
  grades: Array<10 | 11 | 12>;
  category: GameCategory;
  topicLabel: string;
  gameTypeLabel: string;
  difficulty: GameDifficulty;
  estimatedMin: number;
  iconKey:
    | 'user'
    | 'gem'
    | 'link'
    | 'clock_history'
    | 'map'
    | 'grid'
    | 'layers'
    | 'users'
    | 'timer'
    | 'landmark'
    | 'scroll'
    | 'compass'
    | 'puzzle'
    | 'scale'
    | 'zap'
    | 'filter'
    | 'columns'
    | 'search'
    | 'mappin'
    | 'trophy';
  coverImage?: string;
  svgCover?: SvgCoverVariant;
  rulesSummary: string;
  scoringSummary: string;
}

export const DIFFICULTY_LABELS: Record<GameDifficulty, string> = {
  co_ban: 'Cơ bản',
  trung_binh: 'Trung bình',
  nang_cao: 'Nâng cao',
};

export const CATEGORY_LABELS: Record<GameCategory, string> = {
  tu_duy: 'Tư duy & Giải mã',
  nien_dai: 'Niên đại & Sự kiện',
  di_san: 'Di sản & Bản đồ',
  toc_do: 'Tốc độ & Tổng hợp',
};

export const GAMES_CATALOG: GameDefinition[] = [
  {
    id: 'g01-ai-la-nhan-vat',
    number: 1,
    title: 'Ai là nhân vật lịch sử?',
    displayBadgeTitle: 'Giải mã danh nhân',
    subtitle: 'Mở dần 3 gợi ý mật để giải mã chân dung và hồ sơ danh nhân lịch sử.',
    mechanic: 'clue_deduction',
    grades: [10, 11, 12],
    category: 'tu_duy',
    topicLabel: 'Nhân vật lịch sử',
    gameTypeLabel: 'Suy luận 3 gợi ý',
    difficulty: 'trung_binh',
    estimatedMin: 4,
    iconKey: 'user',
    coverImage: imgPortraitsHall,
    rulesSummary:
      'Mỗi vòng ẩn danh một nhân vật lịch sử tiêu biểu. Bạn có thể mở tối đa 3 thẻ gợi ý trước khi chọn 1 trong 4 đáp án; đoán đúng càng sớm điểm thưởng càng cao và mở khóa toàn bộ hồ sơ sử liệu.',
    scoringSummary: 'Gợi ý 1: +20đ · Gợi ý 2: +15đ · Gợi ý 3: +10đ (5 vòng, tối đa 100đ).',
  },
  {
    id: 'g02-giai-ma-hien-vat',
    number: 2,
    title: 'Giải mã hiện vật',
    displayBadgeTitle: 'Khảo cổ học hiện vật',
    subtitle: 'Quan sát hình ảnh bảo vật, soi chất liệu – niên đại và mô hình 3D để định danh.',
    mechanic: 'clue_deduction',
    grades: [10, 11],
    category: 'di_san',
    topicLabel: 'Di sản & Khảo cổ',
    gameTypeLabel: 'Giám định hiện vật',
    difficulty: 'trung_binh',
    estimatedMin: 4,
    iconKey: 'gem',
    coverImage: imgArchaeologyRelics,
    rulesSummary:
      'Quan sát ảnh hiện vật bảo tàng (có thể xoay mô hình 3D đối chiếu), mở các manh mối về chất liệu – xuất xứ – đặc trưng và chọn đúng tên hiện vật lịch sử.',
    scoringSummary: 'Đoán đúng ở manh mối 1/2/3 nhận +20/+15/+10 điểm (5 vòng, tối đa 100đ).',
  },
  {
    id: 'g03-ghep-su-kien-nien-dai',
    number: 3,
    title: 'Ghép sự kiện với niên đại',
    displayBadgeTitle: 'Kết nối quá khứ',
    subtitle: 'Kéo dây nối SVG động hoặc chạm cặp để liên kết chính xác sự kiện với mốc năm.',
    mechanic: 'pair_match',
    grades: [10, 11, 12],
    category: 'nien_dai',
    topicLabel: 'Biên niên sử Việt Nam',
    gameTypeLabel: 'Nối dây tương tác',
    difficulty: 'co_ban',
    estimatedMin: 3,
    iconKey: 'link',
    coverImage: imgChronicleScroll,
    rulesSummary:
      'Kéo trực tiếp đường nối từ điểm kết nối bên cột Sự kiện sang cột Niên đại hoặc nhấn lần lượt hai thẻ. Cặp đúng khóa xanh và cộng điểm; cặp sai báo đỏ ngắn để thử lại mà không mất các cặp đã đúng.',
    scoringSummary: 'Mỗi cặp đúng +20đ, mỗi lần nối nhầm trừ 5đ (5 cặp/vòng, tối đa 100đ).',
  },
  {
    id: 'g04-sap-xep-dong-thoi-gian',
    number: 4,
    title: 'Sắp xếp dòng thời gian',
    displayBadgeTitle: 'Trục biên niên sử',
    subtitle: 'Kéo thả thẻ sự kiện lên trục thời gian theo đúng trình tự từ sớm đến muộn.',
    mechanic: 'timeline_sort',
    grades: [10, 11, 12],
    category: 'nien_dai',
    topicLabel: 'Tiến trình lịch sử',
    gameTypeLabel: 'Kéo thả trục thời gian',
    difficulty: 'trung_binh',
    estimatedMin: 3,
    iconKey: 'clock_history',
    coverImage: imgGreatWall,
    rulesSummary:
      'Kéo thả thẻ sự kiện hoặc dùng nút lên/xuống để sắp xếp 5 sự kiện theo thứ tự từ sớm nhất đến muộn nhất, sau đó nhấn Kiểm tra để xem trình tự chuẩn kèm giải thích.',
    scoringSummary: 'Mỗi vị trí chính xác nhận +20đ (5 sự kiện, tối đa 100đ).',
  },
  {
    id: 'g05-tim-dia-danh-ban-do',
    number: 5,
    title: 'Tìm địa danh trên bản đồ',
    displayBadgeTitle: 'Định vị địa danh VN',
    subtitle: 'Phóng to, thu nhỏ bản đồ Việt Nam & Biển Đông và ghim chính xác tọa độ chiến địa.',
    mechanic: 'map_click',
    grades: [10, 11, 12],
    category: 'di_san',
    topicLabel: 'Địa lí lịch sử Việt Nam',
    gameTypeLabel: 'Bản đồ tương tác',
    difficulty: 'trung_binh',
    estimatedMin: 4,
    iconKey: 'map',
    coverImage: imgVietnamCartography,
    rulesSummary:
      'Đọc gợi ý địa danh lịch sử, phóng to hoặc thu nhỏ bản đồ chuẩn Việt Nam – Biển Đông (gồm Hoàng Sa, Trường Sa) và nhấn vào vị trí tương ứng để ghi điểm.',
    scoringSummary: 'Ghim trúng vùng chuẩn +20đ · Vùng lân cận +10đ (6 địa danh, tối đa 120đ).',
  },
  {
    id: 'g06-o-chu-lich-su',
    number: 6,
    title: 'Ô chữ lịch sử',
    displayBadgeTitle: 'Giải mã hàng dọc',
    subtitle: 'Điền 7 từ khóa hàng ngang trực tiếp trên lưới ô chữ để hé lộ từ khóa dọc VIETNAM.',
    mechanic: 'crossword',
    grades: [10, 11, 12],
    category: 'tu_duy',
    topicLabel: 'Từ khóa lịch sử',
    gameTypeLabel: 'Lưới ô chữ tương tác',
    difficulty: 'nang_cao',
    estimatedMin: 5,
    iconKey: 'grid',
    coverImage: imgScholarArchives,
    rulesSummary:
      'Chọn từng hàng ngang để nhập chữ cái (hỗ trợ bàn phím trực tiếp và bàn phím chữ cảm ứng). Các ô tô viền vàng đồng hợp thành từ khóa dọc lịch sử 7 chữ cái.',
    scoringSummary: 'Mỗi hàng ngang đúng +15đ · Hoàn thành trọn từ khóa dọc nhận thưởng tối đa 105đ.',
  },
  {
    id: 'g07-lat-the-kien-thuc',
    number: 7,
    title: 'Lật thẻ kiến thức',
    displayBadgeTitle: 'Trí nhớ 3D lịch sử',
    subtitle: 'Lật cặp thẻ 3D ghép đúng Nhân vật / Sự kiện với mốc lịch sử trong ít lượt nhất.',
    mechanic: 'memory_flip',
    grades: [10, 11, 12],
    category: 'tu_duy',
    topicLabel: 'Ghi nhớ sự kiện',
    gameTypeLabel: 'Lật thẻ 3D',
    difficulty: 'co_ban',
    estimatedMin: 3,
    iconKey: 'layers',
    svgCover: 'svg_dong_son_cards',
    rulesSummary:
      'Nhấn lật 2 thẻ mỗi lượt để ghi nhớ vị trí và tìm ra 6 cặp nhân vật – sự kiện tương ứng. Càng ít lượt mở nhầm, điểm thành tích càng cao.',
    scoringSummary: 'Hoàn thành 6 cặp: tối đa 100đ (trừ 4đ mỗi lượt vượt chuẩn 6 lượt, tối thiểu 40đ).',
  },
  {
    id: 'g08-noi-nhan-vat-su-kien',
    number: 8,
    title: 'Nối nhân vật với sự kiện',
    displayBadgeTitle: 'Danh nhân & Chiến công',
    subtitle: 'Kết nối dây tương tác giữa các anh hùng, danh nhân lịch sử và đóng góp tiêu biểu.',
    mechanic: 'pair_match',
    grades: [11, 12],
    category: 'nien_dai',
    topicLabel: 'Danh nhân & Chiến công',
    gameTypeLabel: 'Nối dây tương tác',
    difficulty: 'co_ban',
    estimatedMin: 3,
    iconKey: 'users',
    coverImage: imgChiLangPass,
    rulesSummary:
      'Kéo đường nối hoặc chạm lần lượt để liên kết mỗi nhân vật lịch sử bên trái với chiến công, tác phẩm hoặc đóng góp tiêu biểu bên phải.',
    scoringSummary: 'Mỗi cặp đúng +20đ, mỗi lần nối nhầm trừ 5đ (5 cặp, tối đa 100đ).',
  },
  {
    id: 'g09-thu-thach-60-giay',
    number: 9,
    title: 'Thử thách 60 giây',
    displayBadgeTitle: 'Đấu trường 60 giây',
    subtitle: 'Chạy đua cùng đồng hồ bấm giờ cổ điển chinh phục tối đa câu hỏi trắc nghiệm THPT.',
    mechanic: 'blitz_60s',
    grades: [10, 11, 12],
    category: 'toc_do',
    topicLabel: 'Tổng ôn trắc nghiệm',
    gameTypeLabel: 'Đua tốc độ 60s',
    difficulty: 'nang_cao',
    estimatedMin: 2,
    iconKey: 'timer',
    coverImage: imgIndustrialClockwork,
    rulesSummary:
      'Trả lời nhanh bộ câu hỏi lịch sử lớp 10–11–12 trước khi đồng hồ 60 giây kết thúc (chế độ Học tập cho phép làm không giới hạn thời gian).',
    scoringSummary: 'Mỗi câu trả lời đúng +10đ, cộng thêm điểm chuỗi đúng liên tiếp (10 câu, tối đa 100đ).',
  },
  {
    id: 'g10-kham-pha-bao-tang',
    number: 10,
    title: 'Khám phá bảo tàng',
    displayBadgeTitle: 'Hành trình giám tuyển',
    subtitle: 'Tham quan các phòng trưng bày ảo, đối chiếu niên đại – văn minh và giải mã di sản.',
    mechanic: 'clue_deduction',
    grades: [10, 11, 12],
    category: 'di_san',
    topicLabel: 'Bảo tàng & Văn minh',
    gameTypeLabel: 'Khám phá di sản 3D',
    difficulty: 'trung_binh',
    estimatedMin: 4,
    iconKey: 'landmark',
    coverImage: imgVietnamHeritage,
    rulesSummary:
      'Quan sát ảnh tư liệu và mô hình 3D bảo tàng, mở gợi ý giám tuyển về giá trị lịch sử – bối cảnh văn minh và trả lời câu hỏi khám phá di sản.',
    scoringSummary: 'Đoán đúng sớm +20đ · Sau gợi ý 2: +15đ · Sau gợi ý 3: +10đ (5 vòng, tối đa 100đ).',
  },
  {
    id: 'g11-giai-ma-tu-lieu',
    number: 11,
    title: 'Giải mã tư liệu',
    displayBadgeTitle: 'Phân tích sử liệu gốc',
    subtitle: 'Phóng to trích đoạn văn kiện, đánh dấu từ khóa chứng cứ và truy xuất nguồn gốc.',
    mechanic: 'source_decode',
    grades: [10, 11, 12],
    category: 'tu_duy',
    topicLabel: 'Tư liệu lịch sử gốc',
    gameTypeLabel: 'Đánh dấu & phân tích tư liệu',
    difficulty: 'nang_cao',
    estimatedMin: 5,
    iconKey: 'scroll',
    svgCover: 'svg_archive_manuscript',
    rulesSummary:
      'Đọc đoạn trích sử liệu, phóng to văn bản hoặc nhấn đánh dấu chi tiết quan trọng rồi xác định chính xác tên tác phẩm, tác giả và bối cảnh ra đời.',
    scoringSummary: 'Mỗi hồ sơ tư liệu xác định đúng nhận +25đ (4 hồ sơ, tối đa 100đ).',
  },
  {
    id: 'g12-hanh-trinh-xuyen-thoi-gian',
    number: 12,
    title: 'Hành trình xuyên thời gian',
    displayBadgeTitle: '5 Trạm xuyên thế kỉ',
    subtitle: 'Sắp xếp 5 trạm lịch sử từ Cổ đại đến Hiện đại để mở thông hành dòng thời gian.',
    mechanic: 'timeline_sort',
    grades: [10, 11, 12],
    category: 'nien_dai',
    topicLabel: 'Lịch sử Việt Nam & Thế giới',
    gameTypeLabel: 'Chặng hành trình thời gian',
    difficulty: 'trung_binh',
    estimatedMin: 4,
    iconKey: 'compass',
    coverImage: imgGizaPyramids,
    rulesSummary:
      'Kéo thả 5 trạm sự kiện lịch sử xuyên thời đại (Cổ đại – Trung đại – Cận đại – Hiện đại) vào đúng thứ tự thời gian và đối chiếu bảng giải thích niên đại.',
    scoringSummary: 'Mỗi trạm đặt đúng thứ tự nhận +20đ (5 trạm, tối đa 100đ).',
  },
  {
    id: 'g13-ghep-hinh-di-san',
    number: 13,
    title: 'Ghép hình di sản',
    displayBadgeTitle: 'Phục dựng bức ảnh di sản',
    subtitle: 'Hoán đổi 9 mảnh ghép phục dựng hoàn chỉnh bức ảnh di sản lịch sử Việt Nam.',
    mechanic: 'image_puzzle',
    grades: [10, 11, 12],
    category: 'di_san',
    topicLabel: 'Di sản văn hóa',
    gameTypeLabel: 'Ghép tranh 3×3',
    difficulty: 'co_ban',
    estimatedMin: 3,
    iconKey: 'puzzle',
    coverImage: imgDongSonDrum,
    rulesSummary:
      'Chọn bộ ảnh di sản (Trống đồng Đông Sơn, Hoàng thành Thăng Long, Cố đô Huế, Điện Biên Phủ), nhấn hoặc kéo 2 mảnh để hoán đổi đến khi bức ảnh hoàn chỉnh.',
    scoringSummary: 'Hoàn thành bức ảnh tối đa 100đ (điểm tối ưu khi ít bước hoán đổi).',
  },
  {
    id: 'g14-dung-hay-sai',
    number: 14,
    title: 'Đúng hay sai',
    displayBadgeTitle: 'Thẩm định nhận định',
    subtitle: 'Phán đoán nhanh 8 nhận định lịch sử chuẩn cấu trúc thi tốt nghiệp THPT.',
    mechanic: 'true_false',
    grades: [10, 11, 12],
    category: 'toc_do',
    topicLabel: 'Nhận định Đúng / Sai',
    gameTypeLabel: 'Thẩm định nhanh',
    difficulty: 'co_ban',
    estimatedMin: 3,
    iconKey: 'scale',
    svgCover: 'svg_scales_truth',
    rulesSummary:
      'Đọc kỹ từng nhận định lịch sử trên thẻ tư liệu, chọn ĐÚNG hoặc SAI (hỗ trợ phím D/S hoặc mũi tên trái/phải) và xem ngay giải thích đối chiếu SGK.',
    scoringSummary: 'Mỗi nhận định chuẩn xác +12,5đ (8 nhận định, tối đa 100đ).',
  },
  {
    id: 'g15-ai-nhanh-hon',
    number: 15,
    title: 'Ai nhanh hơn?',
    displayBadgeTitle: 'Chuỗi Combo tốc độ',
    subtitle: 'Giữ mạch trả lời đúng liên tiếp để nhân hệ số combo và lập kỷ lục tốc độ.',
    mechanic: 'speed_streak',
    grades: [10, 11, 12],
    category: 'toc_do',
    topicLabel: 'Phản xạ kiến thức',
    gameTypeLabel: 'Combo nhân điểm',
    difficulty: 'nang_cao',
    estimatedMin: 3,
    iconKey: 'zap',
    svgCover: 'svg_lightning_streak',
    rulesSummary:
      'Vượt qua 8 câu hỏi trắc nghiệm nhanh. Mỗi câu đúng liên tiếp tăng hệ số chuỗi (x1 → x2 → x3 → x4) giúp cộng điểm thưởng tốc độ.',
    scoringSummary: 'Câu đúng +10đ + thưởng chuỗi liên tiếp (tối đa 120đ).',
  },
  {
    id: 'g16-tim-su-kien-khong-cung-nhom',
    number: 16,
    title: 'Tìm sự kiện không cùng nhóm',
    displayBadgeTitle: 'Phát hiện yếu tố lạc nhóm',
    subtitle: 'So sánh 4 dữ kiện lịch sử và chỉ ra yếu tố khác thời kì hoặc nền văn minh.',
    mechanic: 'odd_one_out',
    grades: [10, 11, 12],
    category: 'tu_duy',
    topicLabel: 'Phân loại & Hệ thống hóa',
    gameTypeLabel: 'Loại trừ tư duy',
    difficulty: 'trung_binh',
    estimatedMin: 3,
    iconKey: 'filter',
    coverImage: imgWorldCivilizations,
    rulesSummary:
      'Trong mỗi bộ gồm 4 sự kiện hoặc công trình, có 3 yếu tố cùng một nhóm lịch sử và 1 yếu tố lạc nhóm. Hãy phát hiện đúng yếu tố khác biệt.',
    scoringSummary: 'Mỗi bộ phát hiện đúng +20đ (5 bộ, tối đa 100đ).',
  },
  {
    id: 'g17-so-sanh-hai-thoi-ky',
    number: 17,
    title: 'So sánh hai thời kỳ',
    displayBadgeTitle: 'Phân loại hai giai đoạn',
    subtitle: 'Kéo thả các sự kiện và đặc trưng lịch sử vào đúng hộp giai đoạn tương ứng.',
    mechanic: 'bucket_sort',
    grades: [10, 11, 12],
    category: 'tu_duy',
    topicLabel: 'So sánh lịch sử',
    gameTypeLabel: 'Kéo thả phân loại',
    difficulty: 'trung_binh',
    estimatedMin: 4,
    iconKey: 'columns',
    coverImage: imgDienBienPhu,
    rulesSummary:
      'Kéo thả từng thẻ sự kiện vào đúng khung thời kì (Kháng chiến chống Pháp 1945–1954 vs Chống Mỹ 1954–1975; hoặc Văn minh phương Đông vs phương Tây cổ đại) rồi nhấn Kiểm tra.',
    scoringSummary: 'Tỉ lệ thẻ phân loại đúng quy đổi thang 100 điểm.',
  },
  {
    id: 'g18-nha-su-hoc-nhi',
    number: 18,
    title: 'Nhà sử học nhí',
    displayBadgeTitle: 'Biên tập & Đính chính sử liệu',
    subtitle: 'Rà soát bản tin lịch sử, phát hiện lỗi sai niên đại – nhân vật và đính chính chuẩn xác.',
    mechanic: 'historian_critic',
    grades: [10, 11, 12],
    category: 'tu_duy',
    topicLabel: 'Phê phán sử liệu',
    gameTypeLabel: 'Phát hiện lỗi sai',
    difficulty: 'nang_cao',
    estimatedMin: 4,
    iconKey: 'search',
    coverImage: imgThangLong,
    rulesSummary:
      'Đọc các đoạn bản tin lịch sử có cài cắm lỗi sai thực tế về niên đại, nhân vật hoặc chủ trương. Chỉ ra chính xác điểm sai để đóng dấu thẩm định sử học.',
    scoringSummary: 'Mỗi hồ sơ đính chính chuẩn xác +25đ (4 hồ sơ, tối đa 100đ).',
  },
  {
    id: 'g19-truy-tim-dau-tich',
    number: 19,
    title: 'Truy tìm dấu tích lịch sử',
    displayBadgeTitle: 'Hành trình di tích Tổ quốc',
    subtitle: 'Lần theo hồ sơ khảo cổ định vị 6 di tích – quần đảo thiêng liêng trên bản đồ Việt Nam.',
    mechanic: 'map_click',
    grades: [10, 11, 12],
    category: 'di_san',
    topicLabel: 'Di tích & Chủ quyền biển đảo',
    gameTypeLabel: 'Bản đồ dấu tích',
    difficulty: 'trung_binh',
    estimatedMin: 4,
    iconKey: 'mappin',
    coverImage: imgMaritimeHeritage,
    rulesSummary:
      'Dựa vào mô tả dấu tích khảo cổ và di sản, định vị đúng vị trí trên bản đồ Việt Nam & Biển Đông (từ Cổ Loa, Hoa Lư, Mỹ Sơn đến Củ Chi và Quần đảo Trường Sa).',
    scoringSummary: 'Định vị chuẩn +20đ · Lân cận +10đ (6 di tích, tối đa 120đ).',
  },
  {
    id: 'g20-thu-thach-tong-hop',
    number: 20,
    title: 'Thử thách tổng hợp',
    displayBadgeTitle: 'Đấu trường 4 chặng toàn cấp',
    subtitle: 'Chinh phục 4 chặng đa dạng: Đúng/Sai, Giải mã danh nhân, Loại trừ và Trắc nghiệm 10–12.',
    mechanic: 'mixed_gauntlet',
    grades: [10, 11, 12],
    category: 'toc_do',
    topicLabel: 'Tổng hợp THPT 10–11–12',
    gameTypeLabel: 'Đấu trường 4 chặng',
    difficulty: 'nang_cao',
    estimatedMin: 6,
    iconKey: 'trophy',
    svgCover: 'svg_grand_medallion',
    rulesSummary:
      'Vượt qua liên tiếp 4 chặng thử thách với 4 hình thức câu hỏi khác nhau phủ kiến thức Lịch sử lớp 10, 11 và 12 để nhận danh hiệu Chinh phục lịch sử.',
    scoringSummary: '10 thử thách qua 4 chặng, mỗi câu đúng +10đ (tối đa 100đ).',
  },
];

// ==================== VERIFIED VERTICAL KEYWORD CROSSWORD: "VIETNAM" ====================
export interface CrosswordRowItem {
  clue: string;
  answer: string;
  highlightIndex: number;
  eraNote: string;
}

export const CROSSWORD_VERTICAL_KEYWORD = 'VIETNAM';

export const CROSSWORD_ROWS: CrosswordRowItem[] = [
  {
    clue: 'Trường đại học đầu tiên của Đại Việt xây dựng thời Lý (1070–1076) – không dấu',
    answer: 'VANMIEU',
    highlightIndex: 0, // V
    eraNote: 'Văn Miếu – Quốc Tử Giám (Hà Nội), biểu tượng truyền thống hiếu học Đại Việt.',
  },
  {
    clue: 'Tên hai chữ đầu của chiến thắng lừng lẫy năm châu ngày 07/5/1954 – không dấu',
    answer: 'DIENBIEN',
    highlightIndex: 1, // I
    eraNote: 'Chiến dịch Điện Biên Phủ (13/3 – 7/5/1954) kết thúc thắng lợi kháng chiến chống Pháp.',
  },
  {
    clue: 'Vị anh hùng dân tộc lãnh đạo khởi nghĩa Lam Sơn (1418–1427) – không dấu',
    answer: 'LELOI',
    highlightIndex: 1, // E
    eraNote: 'Lê Lợi (vua Lê Thái Tổ) giải phóng đất nước, mở ra triều đại Lê sơ thịnh trị.',
  },
  {
    clue: 'Tên kinh đô Đại Việt do vua Lý Thái Tổ định đô năm 1010 – không dấu',
    answer: 'THANGLONG',
    highlightIndex: 0, // T
    eraNote: 'Năm 1010, vua Lý Thái Tổ ban Chiếu dời đô từ Hoa Lư ra Đại La và đổi tên thành Thăng Long.',
  },
  {
    clue: 'Dòng sông lịch sử gắn liền với hai đại thắng năm 938 và 1288 – không dấu',
    answer: 'BACHDANG',
    highlightIndex: 6, // N
    eraNote: 'Sông Bạch Đằng ghi dấu trận địa cọc ngầm của Ngô Quyền (938) và Trần Quốc Tuấn (1288).',
  },
  {
    clue: 'Quảng trường nơi Chủ tịch Hồ Chí Minh đọc Tuyên ngôn Độc lập (02/9/1945) – không dấu',
    answer: 'BADINH',
    highlightIndex: 1, // A
    eraNote: 'Ngày 02/9/1945 tại Quảng trường Ba Đình (Hà Nội), nước Việt Nam Dân chủ Cộng hòa ra đời.',
  },
  {
    clue: 'Tên chiến dịch lịch sử giải phóng Sài Gòn – Gia Định toàn thắng ngày 30/4/1975 – không dấu',
    answer: 'HOCHIMINH',
    highlightIndex: 5, // M
    eraNote: 'Chiến dịch Hồ Chí Minh (26–30/4/1975) giải phóng hoàn toàn miền Nam Việt Nam.',
  },
];

// ==================== GEOGRAPHIC MAP TARGETS (REAL LNG/LAT COORDINATES) ====================
export interface MapQuizTarget {
  id: string;
  name: string;
  coordinates: [number, number]; // [lng, lat]
  /** Legacy 0..100 fallback coordinates preserved for compatibility */
  x: number;
  y: number;
  era: string;
  hint: string;
  explanation: string;
}

export const MAP_QUIZ_TARGETS: MapQuizTarget[] = [
  {
    id: 'mq-dbp',
    name: 'Điện Biên Phủ (1954)',
    coordinates: [103.02, 21.39],
    x: 24,
    y: 16,
    era: 'Kháng chiến chống Pháp',
    hint: 'Thung lũng lòng chảo Mường Thanh ở vùng núi Tây Bắc – nơi quân ta làm nên chiến thắng 07/5/1954.',
    explanation: 'Điện Biên Phủ thuộc tỉnh Điện Biên (Tây Bắc), trận quyết chiến chiến lược kết thúc thắng lợi cuộc kháng chiến chống Pháp.',
  },
  {
    id: 'mq-thanglong',
    name: 'Hoàng thành Thăng Long (Hà Nội)',
    coordinates: [105.84, 21.03],
    x: 42,
    y: 21,
    era: 'Thế kỉ XI – nay',
    hint: 'Trung tâm châu thổ sông Hồng – kinh đô Đại Việt từ năm 1010 và thủ đô nước Việt Nam.',
    explanation: 'Kinh thành Thăng Long được vua Lý Thái Tổ định đô năm 1010, là Di sản Văn hóa Thế giới UNESCO (2010).',
  },
  {
    id: 'mq-bachdang',
    name: 'Sông Bạch Đằng (Quảng Ninh – Hải Phòng)',
    coordinates: [106.76, 20.92],
    x: 52,
    y: 22,
    era: 'Năm 938 & 1288',
    hint: 'Cửa sông chiến lược vùng Đông Bắc – nơi bố trí bãi cọc ngầm đánh tan quân Nam Hán và quân Nguyên.',
    explanation: 'Cửa sông Bạch Đằng nối Quảng Ninh với Hải Phòng là chiến trường lẫy lừng gắn với Ngô Quyền (938), Lê Hoàn (981) và Trần Quốc Tuấn (1288).',
  },
  {
    id: 'mq-hue',
    name: 'Cố đô Huế',
    coordinates: [107.58, 16.47],
    x: 54,
    y: 47,
    era: '1802 – 1945',
    hint: 'Kinh đô triều Nguyễn nằm bên dòng sông Hương ở dải đất Bắc Trung Bộ.',
    explanation: 'Quần thể Di tích Cố đô Huế là trung tâm chính trị triều Nguyễn và là Di sản Văn hóa Thế giới UNESCO đầu tiên của Việt Nam (1993).',
  },
  {
    id: 'mq-hoangsa',
    name: 'Quần đảo Hoàng Sa (Việt Nam)',
    coordinates: [112.0, 16.5],
    x: 76,
    y: 48,
    era: 'Chủ quyền Biển Đông',
    hint: 'Quần đảo tiền tiêu của Việt Nam trên khu vực Bắc Biển Đông, trực thuộc TP. Đà Nẵng.',
    explanation: 'Nhà nước Việt Nam qua các triều đại (Chúa Nguyễn, Tây Sơn, nhà Nguyễn) đã xác lập và thực thi chủ quyền liên tục đối với quần đảo Hoàng Sa.',
  },
  {
    id: 'mq-saigon',
    name: 'TP. Hồ Chí Minh (Dinh Độc Lập – 30/4/1975)',
    coordinates: [106.7, 10.78],
    x: 48,
    y: 80,
    era: '30/04/1975',
    hint: 'Đô thị trung tâm vùng Đông Nam Bộ – mục tiêu quyết định của 5 cánh quân Chiến dịch Hồ Chí Minh.',
    explanation: '11 giờ 30 phút ngày 30/04/1975, lá cờ cách mạng tung bay trên nóc Dinh Độc Lập, giải phóng hoàn toàn miền Nam.',
  },
];

export const RELIC_MAP_TARGETS: MapQuizTarget[] = [
  {
    id: 'rm-coloa',
    name: 'Thành Cổ Loa (Đông Anh, Hà Nội)',
    coordinates: [105.87, 21.11],
    x: 43,
    y: 20,
    era: 'Thế kỉ III TCN',
    hint: 'Kinh đô nước Âu Lạc với 3 vòng thành đất đắp xoáy trôn ốc và dấu tích hàng vạn mũi tên đồng.',
    explanation: 'Cổ Loa (Đông Anh, Hà Nội) là tòa thành cổ lớn nhất và có cấu trúc quân sự độc đáo bậc nhất thời Âu Lạc.',
  },
  {
    id: 'rm-hoalu',
    name: 'Cố đô Hoa Lư (Ninh Bình)',
    coordinates: [105.91, 20.28],
    x: 44,
    y: 26,
    era: 'Thế kỉ X (968 – 1010)',
    hint: 'Kinh đô đầu tiên của nhà nước phong kiến tập quyền Đại Cồ Việt thời Đinh – Tiền Lê ở phía Nam châu thổ sông Hồng.',
    explanation: 'Hoa Lư tận dụng địa thế núi đá vôi Tràng An làm tường thành tự nhiên bảo vệ kinh đô Đại Cồ Việt.',
  },
  {
    id: 'rm-myson',
    name: 'Thánh địa Mỹ Sơn (Quảng Nam)',
    coordinates: [108.12, 15.76],
    x: 57,
    y: 52,
    era: 'Thế kỉ IV – XIII',
    hint: 'Quần thể hơn 70 đền tháp gạch nung Chăm-pa nằm trong thung lũng núi ở miền Trung.',
    explanation: 'Thánh địa Mỹ Sơn là trung tâm tôn giáo quan trọng nhất của vương quốc Chăm-pa cổ, được UNESCO công nhận năm 1999.',
  },
  {
    id: 'rm-buonmathuot',
    name: 'Buôn Ma Thuột (Đắk Lắk)',
    coordinates: [108.04, 12.67],
    x: 56,
    y: 68,
    era: '10/03/1975',
    hint: 'Thị xã chiến lược vùng Tây Nguyên – điểm mở màn đột phá của cuộc Tổng tiến công Xuân 1975.',
    explanation: 'Chiến thắng Buôn Ma Thuột (10–11/3/1975) làm rung chuyển hệ thống phòng thủ địch, tạo bước ngoặt giải phóng miền Nam.',
  },
  {
    id: 'rm-cuchi',
    name: 'Địa đạo Củ Chi (TP. Hồ Chí Minh)',
    coordinates: [106.46, 11.14],
    x: 46,
    y: 77,
    era: 'Kháng chiến chống Pháp & Mỹ',
    hint: 'Hệ thống đường hầm dài hơn 200 km trong lòng đất vùng Tây Bắc Sài Gòn – "Đất thép thành đồng".',
    explanation: 'Địa đạo Củ Chi là kì tích nghệ thuật chiến tranh nhân dân độc đáo trong hai cuộc kháng chiến cứu nước.',
  },
  {
    id: 'rm-truongsa',
    name: 'Quần đảo Trường Sa (Việt Nam)',
    coordinates: [114.2, 9.8],
    x: 80,
    y: 76,
    era: 'Chủ quyền Biển Đông',
    hint: 'Quần đảo thiêng liêng của Việt Nam nằm ở phía Nam Biển Đông, trực thuộc tỉnh Khánh Hòa.',
    explanation: 'Quần đảo Trường Sa có vị trí chiến lược đặc biệt quan trọng về kinh tế biển và quốc phòng – an ninh của Tổ quốc.',
  },
];

// ==================== ODD ONE OUT (5 SETS = 100 PTS) ====================
export const ODD_ONE_OUT_SETS = [
  {
    prompt: 'Chọn yếu tố KHÔNG thuộc nền văn minh Đại Việt:',
    items: ['Hoàng thành Thăng Long', 'Quốc triều hình luật', 'Kim tự tháp Khê-ốp', 'Bia Tiến sĩ Văn Miếu'],
    oddIndex: 2,
    explanation: 'Kim tự tháp Khê-ốp thuộc văn minh Ai Cập cổ đại, không thuộc văn minh Đại Việt.',
  },
  {
    prompt: 'Chọn chiến dịch KHÔNG thuộc cuộc Tổng tiến công và nổi dậy Xuân 1975:',
    items: ['Chiến dịch Tây Nguyên', 'Chiến dịch Huế – Đà Nẵng', 'Chiến dịch Việt Bắc Thu – Đông', 'Chiến dịch Hồ Chí Minh'],
    oddIndex: 2,
    explanation: 'Chiến dịch Việt Bắc diễn ra năm 1947 trong kháng chiến chống thực dân Pháp.',
  },
  {
    prompt: 'Chọn quốc gia KHÔNG nằm trong 5 nước sáng lập ASEAN (1967):',
    items: ['Thái Lan', 'Xin-ga-po', 'Việt Nam', 'In-đô-nê-xi-a'],
    oddIndex: 2,
    explanation: '5 nước sáng lập ASEAN năm 1967 là Thái Lan, Xin-ga-po, In-đô-nê-xi-a, Ma-lai-xi-a, Phi-líp-pin. Việt Nam gia nhập ngày 28/7/1995.',
  },
  {
    prompt: 'Chọn sự kiện KHÔNG diễn ra trong thế kỉ XX:',
    items: ['Cách mạng tháng Tám (1945)', 'Chiến thắng Ngọc Hồi – Đống Đa (1789)', 'Khởi đầu công cuộc Đổi mới (1986)', 'Thành lập Liên hợp quốc (1945)'],
    oddIndex: 1,
    explanation: 'Chiến thắng Ngọc Hồi – Đống Đa diễn ra năm 1789 (thế kỉ XVIII).',
  },
  {
    prompt: 'Chọn thành tựu KHÔNG thuộc cuộc Cách mạng công nghiệp lần thứ nhất (thế kỉ XVIII – đầu XIX):',
    items: ['Máy kéo sợi Gien-ni', 'Máy hơi nước Giêm Oát', 'Đầu máy xe lửa chạy bằng hơi nước', 'Mạng Internet và trí tuệ nhân tạo'],
    oddIndex: 3,
    explanation: 'Internet và trí tuệ nhân tạo là thành tựu của Cách mạng công nghiệp lần thứ ba và thứ tư (cuối TK XX – XXI).',
  },
];

// ==================== BUCKET SORT SETS (2 THEMATIC ROUNDS) ====================
export interface BucketSortDeck {
  id: string;
  title: string;
  bucketA: string;
  bucketASub: string;
  bucketB: string;
  bucketBSub: string;
  items: Array<{ id: string; text: string; target: 'A' | 'B'; explanation: string }>;
}

export const BUCKET_SORT_DECKS: BucketSortDeck[] = [
  {
    id: 'deck-resistance',
    title: 'So sánh Hai cuộc kháng chiến (1945 – 1975)',
    bucketA: 'Kháng chiến chống Pháp (1945 – 1954)',
    bucketASub: 'Từ Toàn quốc kháng chiến đến Điện Biên Phủ & Hiệp định Giơ-ne-vơ',
    bucketB: 'Kháng chiến chống Mỹ (1954 – 1975)',
    bucketBSub: 'Từ Đồng khởi đến Đại thắng mùa Xuân 30/04/1975',
    items: [
      { id: 'bs1', text: 'Chiến dịch Biên giới Thu – Đông 1950', target: 'A', explanation: 'Mở thông biên giới Việt – Trung, giành thế chủ động trên chiến trường chính Bắc Bộ (1950).' },
      { id: 'bs2', text: 'Phong trào Đồng khởi (1959 – 1960)', target: 'B', explanation: 'Chuyển cách mạng miền Nam từ thế giữ gìn lực lượng sang thế tiến công.' },
      { id: 'bs3', text: 'Chiến dịch Điện Biên Phủ (07/5/1954)', target: 'A', explanation: 'Đập tan tập đoàn cứ điểm mạnh nhất của Pháp ở Đông Dương.' },
      { id: 'bs4', text: 'Trận Điện Biên Phủ trên không (12/1972)', target: 'B', explanation: 'Đánh bại cuộc tập kích B-52 của Mỹ vào Hà Nội, Hải Phòng, buộc Mỹ kí Hiệp định Pa-ri (1973).' },
      { id: 'bs5', text: 'Hiệp định Giơ-ne-vơ về Đông Dương (21/7/1954)', target: 'A', explanation: 'Chấm dứt chiến tranh xâm lược của thực dân Pháp, công nhận độc lập, chủ quyền ba nước Đông Dương.' },
      { id: 'bs6', text: 'Chiến dịch Hồ Chí Minh (26 – 30/4/1975)', target: 'B', explanation: 'Giải phóng Sài Gòn – Gia Định, hoàn thành sự nghiệp giải phóng miền Nam.' },
    ],
  },
  {
    id: 'deck-civilizations',
    title: 'So sánh Văn minh phương Đông & phương Tây cổ đại',
    bucketA: 'Văn minh phương Đông cổ đại',
    bucketASub: 'Ai Cập, Lưỡng Hà, Ấn Độ, Trung Hoa trên lưu vực sông lớn',
    bucketB: 'Văn minh Hy Lạp – La Mã cổ đại',
    bucketBSub: 'Hình thành ven Địa Trung Hải, gắn với thương mại hàng hải',
    items: [
      { id: 'cv1', text: 'Kim tự tháp Gi-za và chữ tượng hình trên giấy papyrus', target: 'A', explanation: 'Thành tựu tiêu biểu của văn minh Ai Cập cổ đại ven sông Nin.' },
      { id: 'cv2', text: 'Đền Parthenon và thức cột Đô-rích tại A-ten', target: 'B', explanation: 'Tuyệt tác kiến trúc cổ điển của thành bang A-ten (Hy Lạp cổ đại).' },
      { id: 'cv3', text: 'Chữ số 0–9 và hệ thập phân của người Ấn Độ cổ đại', target: 'A', explanation: 'Người Ấn Độ cổ đại sáng tạo chữ số 0 và hệ đếm thập phân dùng phổ biến ngày nay.' },
      { id: 'cv4', text: 'Hệ thống chữ cái La-tinh và đấu trường Cô-li-dê', target: 'B', explanation: 'Di sản chữ viết và kiến trúc nổi tiếng của văn minh La Mã cổ đại.' },
      { id: 'cv5', text: 'Tứ đại phát minh: giấy, kĩ thuật in, thuốc súng, la bàn', target: 'A', explanation: 'Bốn phát minh kĩ thuật vĩ đại của văn minh Trung Hoa.' },
      { id: 'cv6', text: 'Thế vận hội Ô-lim-pích và định lí Pi-ta-go, Ta-lét', target: 'B', explanation: 'Nền tảng khoa học và văn hóa thể thao xuất phát từ Hy Lạp cổ đại.' },
    ],
  },
];

export const BUCKET_SORT_SET = BUCKET_SORT_DECKS[0];

// ==================== HISTORIAN CRITIC CASES (4 CASES = 100 PTS) ====================
export const HISTORIAN_CRITIC_CASES = [
  {
    headline: 'Bản tin số 01 · Hồ sơ Cách mạng tháng Tám',
    statement:
      '“Ngày 02/9/1945, Chủ tịch Hồ Chí Minh đọc Tuyên ngôn Độc lập tại Quảng trường Ba Đình, ngay sau khi quân ta giành thắng lợi ở Điện Biên Phủ.”',
    suspectSpan: 'ngay sau khi quân ta giành thắng lợi ở Điện Biên Phủ',
    errorOptions: [
      'Điện Biên Phủ diễn ra năm 1954, gần 9 năm sau ngày 02/9/1945.',
      'Tuyên ngôn Độc lập không được đọc tại Quảng trường Ba Đình.',
      'Tuyên ngôn Độc lập được đọc vào năm 1954.',
      'Đoạn văn hoàn toàn chính xác, không có lỗi.',
    ],
    correctIndex: 0,
    explanation:
      'Cách mạng tháng Tám và Tuyên ngôn Độc lập diễn ra năm 1945, còn Chiến dịch Điện Biên Phủ thắng lợi ngày 07/5/1954.',
  },
  {
    headline: 'Bản tin số 02 · Hồ sơ Định đô Thăng Long',
    statement:
      '“Năm 1010, vua Lê Thánh Tông ban hành Chiếu dời đô, chuyển kinh đô từ Hoa Lư ra thành Đại La và đổi tên thành Thăng Long.”',
    suspectSpan: 'vua Lê Thánh Tông',
    errorOptions: [
      'Người ban hành Chiếu dời đô năm 1010 là vua Lý Công Uẩn (Lý Thái Tổ), không phải Lê Thánh Tông.',
      'Kinh đô cũ không phải là Hoa Lư.',
      'Năm 1010 không phải thời nhà Lý.',
      'Đoạn văn hoàn toàn chính xác.',
    ],
    correctIndex: 0,
    explanation:
      'Vua Lý Thái Tổ (Lý Công Uẩn) dời đô năm 1010; vua Lê Thánh Tông trị vì thế kỉ XV thời Lê sơ.',
  },
  {
    headline: 'Bản tin số 03 · Hồ sơ Công cuộc Đổi mới',
    statement:
      '“Công cuộc Đổi mới ở Việt Nam được đề ra từ Đại hội VI (1986) nhằm xây dựng kinh tế kế hoạch hóa tập trung bao cấp chặt chẽ hơn.”',
    suspectSpan: 'xây dựng kinh tế kế hoạch hóa tập trung bao cấp chặt chẽ hơn',
    errorOptions: [
      'Đổi mới nhằm XÓA BỎ cơ chế bao cấp, chuyển sang kinh tế thị trường định hướng XHCN.',
      'Đại hội VI không diễn ra năm 1986.',
      'Công cuộc Đổi mới chỉ diễn ra trong lĩnh vực giáo dục.',
      'Đoạn văn hoàn toàn chính xác.',
    ],
    correctIndex: 0,
    explanation:
      'Trọng tâm đổi mới kinh tế từ Đại hội VI (12/1986) là xóa bỏ cơ chế tập trung quan liêu bao cấp, phát triển nền kinh tế hàng hóa nhiều thành phần.',
  },
  {
    headline: 'Bản tin số 04 · Hồ sơ Đại thắng mùa Xuân 1975 & Thống nhất đất nước',
    statement:
      '“Ngày 30/4/1975 đánh dấu việc hoàn thành thống nhất đất nước về mặt nhà nước, lập tức đổi tên nước thành Cộng hòa Xã hội Chủ nghĩa Việt Nam.”',
    suspectSpan: 'hoàn thành thống nhất đất nước về mặt nhà nước, lập tức đổi tên nước',
    errorOptions: [
      'Ngày 30/4/1975 hoàn thành giải phóng miền Nam; việc thống nhất về mặt nhà nước và đổi tên nước diễn ra tại kì họp Quốc hội khóa VI (tháng 7/1976).',
      'Chiến dịch Hồ Chí Minh kết thúc vào tháng 5/1976.',
      'Tên nước Cộng hòa Xã hội Chủ nghĩa Việt Nam ra đời năm 1945.',
      'Đoạn văn hoàn toàn chính xác.',
    ],
    correctIndex: 0,
    explanation:
      'Cần phân biệt rõ hai mốc: 30/4/1975 hoàn thành giải phóng miền Nam; kì họp thứ nhất Quốc hội khóa VI (24/6 – 03/7/1976) hoàn thành thống nhất đất nước về mặt nhà nước.',
  },
];

// ==================== HERITAGE PUZZLE PLATES (GAME 13) ====================
export interface HeritagePuzzlePlate {
  id: string;
  title: string;
  era: string;
  imageUrl: string;
  fact: string;
  sourceRef: string;
}

export const HERITAGE_PUZZLE_PLATES: HeritagePuzzlePlate[] = [
  {
    id: 'pz-dong-son',
    title: 'Trống đồng Đông Sơn',
    era: 'Thế kỉ III – II TCN · Văn minh Văn Lang – Âu Lạc',
    imageUrl: imgDongSonDrum,
    fact: 'Bảo vật quốc gia tiêu biểu cho kĩ thuật đúc đồng đỉnh cao với ngôi sao Mặt Trời 14 cánh và 18 chim Lạc bay ngược chiều kim đồng hồ.',
    sourceRef: 'Bảo tàng Lịch sử Quốc gia Việt Nam; SGK Lịch sử 10.',
  },
  {
    id: 'pz-thang-long',
    title: 'Hoàng thành Thăng Long',
    era: 'Thế kỉ XI – XIX · Di sản Thế giới UNESCO (2010)',
    imageUrl: imgThangLong,
    fact: 'Trung tâm quyền lực liên tục suốt 13 thế kỉ từ Đại La đến Lý – Trần – Lê – Nguyễn với tầng khảo cổ 18 Hoàng Diệu độc đáo.',
    sourceRef: 'Hồ sơ Di sản Thế giới UNESCO (2010); SGK Lịch sử 10.',
  },
  {
    id: 'pz-hue',
    title: 'Quần thể Di tích Cố đô Huế',
    era: '1802 – 1945 · Di sản Thế giới UNESCO (1993)',
    imageUrl: imgVietnamHeritage,
    fact: 'Kinh đô triều Nguyễn kết hợp hài hòa giữa kiến trúc phòng thủ kiểu Vauban và mỹ thuật cung đình phương Đông.',
    sourceRef: 'Trung tâm Bảo tồn Di tích Cố đô Huế; SGK Lịch sử 10 & 11.',
  },
  {
    id: 'pz-dien-bien-phu',
    title: 'Chiến trường Điện Biên Phủ',
    era: '13/3 – 07/5/1954 · Chiến thắng lừng lẫy năm châu',
    imageUrl: imgDienBienPhu,
    fact: '56 ngày đêm khoét núi, ngủ hầm, mưa dầm, cơm vắt tạo nên thắng lợi quân sự đỉnh cao kết thúc ách thống trị thực dân Pháp.',
    sourceRef: 'Bảo tàng Chiến thắng Lịch sử Điện Biên Phủ; SGK Lịch sử 12.',
  },
];
