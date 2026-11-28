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

export interface GameDefinition {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  mechanic: GameMechanic;
  grades: Array<10 | 11 | 12>;
  category: 'tu_duy' | 'nien_dai' | 'di_san' | 'toc_do';
}

export const GAMES_CATALOG: GameDefinition[] = [
  { id: 'g01-ai-la-nhan-vat', number: 1, title: 'Ai là nhân vật lịch sử?', subtitle: 'Đoán danh nhân qua 3 gợi ý tăng dần', mechanic: 'clue_deduction', grades: [10, 11, 12], category: 'tu_duy' },
  { id: 'g02-giai-ma-hien-vat', number: 2, title: 'Giải mã hiện vật', subtitle: 'Quan sát tư liệu & nhận diện bảo vật', mechanic: 'clue_deduction', grades: [10, 11], category: 'di_san' },
  { id: 'g03-ghep-su-kien-nien-dai', number: 3, title: 'Ghép sự kiện với niên đại', subtitle: 'Nối chính xác 5 cặp sự kiện – mốc năm', mechanic: 'pair_match', grades: [10, 11, 12], category: 'nien_dai' },
  { id: 'g04-sap-xep-dong-thoi-gian', number: 4, title: 'Sắp xếp dòng thời gian', subtitle: 'Xếp trình tự lịch sử từ sớm đến muộn', mechanic: 'timeline_sort', grades: [10, 11, 12], category: 'nien_dai' },
  { id: 'g05-tim-dia-danh-ban-do', number: 5, title: 'Tìm địa danh trên bản đồ', subtitle: 'Định vị địa danh lịch sử Việt Nam', mechanic: 'map_click', grades: [10, 11, 12], category: 'di_san' },
  { id: 'g06-o-chu-lich-su', number: 6, title: 'Ô chữ lịch sử', subtitle: 'Giải ô chữ hàng ngang tìm từ khóa dọc', mechanic: 'crossword', grades: [10, 11, 12], category: 'tu_duy' },
  { id: 'g07-lat-the-kien-thuc', number: 7, title: 'Lật thẻ kiến thức', subtitle: 'Ghi nhớ lật cặp thẻ sự kiện – ý nghĩa', mechanic: 'memory_flip', grades: [10, 11, 12], category: 'tu_duy' },
  { id: 'g08-noi-nhan-vat-su-kien', number: 8, title: 'Nối nhân vật với sự kiện', subtitle: 'Kết nối đúng danh nhân và chiến công', mechanic: 'pair_match', grades: [11, 12], category: 'nien_dai' },
  { id: 'g09-thu-thach-60-giay', number: 9, title: 'Thử thách 60 giây', subtitle: 'Trả lời tối đa câu hỏi trong 60 giây', mechanic: 'blitz_60s', grades: [10, 11, 12], category: 'toc_do' },
  { id: 'g10-kham-pha-bao-tang', number: 10, title: 'Khám phá bảo tàng', subtitle: 'Truy tìm thông tin hiện vật bảo tàng', mechanic: 'clue_deduction', grades: [10, 11, 12], category: 'di_san' },
  { id: 'g11-giai-ma-tu-lieu', number: 11, title: 'Giải mã tư liệu', subtitle: 'Đọc đoạn sử liệu gốc tìm xuất xứ', mechanic: 'source_decode', grades: [10, 11, 12], category: 'tu_duy' },
  { id: 'g12-hanh-trinh-xuyen-thoi-gian', number: 12, title: 'Hành trình xuyên thời gian', subtitle: 'Vượt qua 5 trạm từ Cổ đại đến Hiện đại', mechanic: 'timeline_sort', grades: [10, 11, 12], category: 'nien_dai' },
  { id: 'g13-ghep-hinh-di-san', number: 13, title: 'Ghép hình di sản', subtitle: 'Hoán đổi 9 mảnh ghép bức ảnh di sản', mechanic: 'image_puzzle', grades: [10, 11, 12], category: 'di_san' },
  { id: 'g14-dung-hay-sai', number: 14, title: 'Đúng hay sai', subtitle: 'Phán đoán nhanh 8 nhận định lịch sử', mechanic: 'true_false', grades: [10, 11, 12], category: 'toc_do' },
  { id: 'g15-ai-nhanh-hon', number: 15, title: 'Ai nhanh hơn?', subtitle: 'Chuỗi combo nhân điểm tốc độ', mechanic: 'speed_streak', grades: [10, 11, 12], category: 'toc_do' },
  { id: 'g16-tim-su-kien-khong-cung-nhom', number: 16, title: 'Tìm sự kiện không cùng nhóm', subtitle: 'Phát hiện yếu tố lạc thời kì / nhóm', mechanic: 'odd_one_out', grades: [10, 11, 12], category: 'tu_duy' },
  { id: 'g17-so-sanh-hai-thoi-ky', number: 17, title: 'So sánh hai thời kỳ', subtitle: 'Phân loại đặc điểm vào đúng giai đoạn', mechanic: 'bucket_sort', grades: [10, 11, 12], category: 'tu_duy' },
  { id: 'g18-nha-su-hoc-nhi', number: 18, title: 'Nhà sử học nhí', subtitle: 'Phát hiện lỗi sai niên đại trong bản tin', mechanic: 'historian_critic', grades: [10, 11, 12], category: 'tu_duy' },
  { id: 'g19-truy-tim-dau-tich', number: 19, title: 'Truy tìm dấu tích lịch sử', subtitle: 'Định vị di tích trên bản đồ Tổ quốc', mechanic: 'map_click', grades: [10, 11, 12], category: 'di_san' },
  { id: 'g20-thu-thach-tong-hop', number: 20, title: 'Thử thách tổng hợp', subtitle: 'Đấu trường 4 chặng tổng ôn toàn cấp', mechanic: 'mixed_gauntlet', grades: [10, 11, 12], category: 'toc_do' },
];

export const CROSSWORD_ROWS = [
  { clue: 'Nơi Chủ tịch Hồ Chí Minh đọc Tuyên ngôn Độc lập (02/9/1945) – không dấu', answer: 'BADINH', highlightIndex: 1 },
  { clue: 'Dòng sông gắn với chiến thắng lẫy lừng năm 938 và 1288 – không dấu', answer: 'BACHDANG', highlightIndex: 1 },
  { clue: 'Kinh đô nước Âu Lạc có 3 vòng thành xoáy trôn ốc – không dấu', answer: 'COLOA', highlightIndex: 0 },
  { clue: 'Nền văn hóa luyện kim nổi tiếng với trống đồng Ngọc Lũ – không dấu', answer: 'DONGSON', highlightIndex: 1 },
  { clue: 'Tên gọi tắt của Hiệp hội các quốc gia Đông Nam Á', answer: 'ASEAN', highlightIndex: 0 },
];

export const MAP_QUIZ_TARGETS = [
  { name: 'Điện Biên Phủ (1954)', x: 24, y: 16, hint: 'Lòng chảo Tây Bắc – nơi diễn ra chiến thắng lừng lẫy năm châu 7/5/1954.' },
  { name: 'Hoàng thành Thăng Long (Hà Nội)', x: 42, y: 21, hint: 'Trung tâm châu thổ sông Hồng – kinh đô từ năm 1010.' },
  { name: 'Sông Bạch Đằng (Quảng Ninh – Hải Phòng)', x: 52, y: 22, hint: 'Cửa ngõ Đông Bắc – trận địa cọc ngầm năm 938 và 1288.' },
  { name: 'Cố đô Huế', x: 54, y: 47, hint: 'Kinh đô triều Nguyễn ở dải đất miền Trung.' },
  { name: 'Quần đảo Hoàng Sa (Việt Nam)', x: 76, y: 48, hint: 'Quần đảo tiền tiêu trên Biển Đông thuộc TP. Đà Nẵng.' },
  { name: 'TP. Hồ Chí Minh (Dinh Độc Lập – 30/4/1975)', x: 48, y: 80, hint: 'Mục tiêu cuối cùng của Chiến dịch Hồ Chí Minh lịch sử.' },
];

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
];

export const BUCKET_SORT_SET = {
  bucketA: 'Kháng chiến chống Pháp (1945 – 1954)',
  bucketB: 'Kháng chiến chống Mỹ (1954 – 1975)',
  items: [
    { id: 'bs1', text: 'Chiến dịch Biên giới Thu – Đông 1950', target: 'A' as const },
    { id: 'bs2', text: 'Phong trào Đồng khởi (1959 – 1960)', target: 'B' as const },
    { id: 'bs3', text: 'Chiến dịch Điện Biên Phủ (7/5/1954)', target: 'A' as const },
    { id: 'bs4', text: 'Trận Điện Biên Phủ trên không (12/1972)', target: 'B' as const },
    { id: 'bs5', text: 'Hiệp định Giơ-ne-vơ về Đông Dương (21/7/1954)', target: 'A' as const },
    { id: 'bs6', text: 'Chiến dịch Hồ Chí Minh (30/4/1975)', target: 'B' as const },
  ],
};

export const HISTORIAN_CRITIC_CASES = [
  {
    statement: '“Ngày 02/9/1945, Chủ tịch Hồ Chí Minh đọc Tuyên ngôn Độc lập tại Quảng trường Ba Đình, ngay sau khi quân ta giành thắng lợi ở Điện Biên Phủ.”',
    errorOptions: [
      'Điện Biên Phủ diễn ra năm 1954, gần 9 năm sau ngày 02/9/1945.',
      'Tuyên ngôn Độc lập không được đọc tại Quảng trường Ba Đình.',
      'Tuyên ngôn Độc lập được đọc vào năm 1954.',
      'Đoạn văn hoàn toàn chính xác, không có lỗi.',
    ],
    correctIndex: 0,
    explanation: 'Cách mạng tháng Tám và Tuyên ngôn Độc lập diễn ra năm 1945, còn Chiến dịch Điện Biên Phủ thắng lợi ngày 7/5/1954.',
  },
  {
    statement: '“Năm 1010, vua Lê Thánh Tông ban hành Chiếu dời đô, chuyển kinh đô từ Hoa Lư ra thành Đại La và đổi tên thành Thăng Long.”',
    errorOptions: [
      'Người ban hành Chiếu dời đô năm 1010 là vua Lý Công Uẩn (Lý Thái Tổ), không phải Lê Thánh Tông.',
      'Kinh đô cũ không phải là Hoa Lư.',
      'Năm 1010 không phải thời nhà Lý.',
      'Đoạn văn hoàn toàn chính xác.',
    ],
    correctIndex: 0,
    explanation: 'Vua Lý Thái Tổ (Lý Công Uẩn) dời đô năm 1010; vua Lê Thánh Tông trị vì thế kỉ XV thời Lê sơ.',
  },
  {
    statement: '“Công cuộc Đổi mới ở Việt Nam được đề ra từ Đại hội VI (1986) nhằm xây dựng kinh tế kế hoạch hóa tập trung bao cấp chặt chẽ hơn.”',
    errorOptions: [
      'Đổi mới nhằm XÓA BỎ cơ chế bao cấp, chuyển sang kinh tế thị trường định hướng XHCN.',
      'Đại hội VI không diễn ra năm 1986.',
      'Công cuộc Đổi mới chỉ diễn ra trong lĩnh vực giáo dục.',
      'Đoạn văn hoàn toàn chính xác.',
    ],
    correctIndex: 0,
    explanation: 'Trọng tâm đổi mới kinh tế từ Đại hội VI (12/1986) là xóa bỏ cơ chế tập trung quan liêu bao cấp, phát triển nền kinh tế hàng hóa nhiều thành phần.',
  },
];
