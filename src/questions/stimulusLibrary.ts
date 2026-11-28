import type { HistoricalStimulus } from '../types/history';
import { db } from '../storage/db';
import imgDongSon from '../assets/images/museum_dong_son_drum_1795784435163.jpg';
import imgThangLong from '../assets/images/hero_thang_long_1795784431159.jpg';
import imgMaritime from '../assets/images/atlas_maritime_heritage_1795784435313.jpg';
import imgDienBienPhu from '../assets/images/plate_dien_bien_phu_1795791733887.jpg';
import imgCartography from '../assets/images/game_cover_vietnam_cartography_1795848699485.jpg';

export const STIMULUS_KIND_LABELS: Record<HistoricalStimulus['kind'], string> = {
  van_kien: 'Đoạn trích văn kiện',
  tu_lieu: 'Tư liệu lịch sử',
  hinh_anh: 'Hình ảnh tư liệu',
  ban_do: 'Bản đồ lịch sử',
  luoc_do: 'Lược đồ chiến dịch',
  bang_so_lieu: 'Bảng số liệu',
  dong_thoi_gian: 'Dòng thời gian',
  tranh_minh_hoa: 'Tranh minh họa',
  hien_vat: 'Tư liệu hiện vật',
};

const NOW_ISO = '2026-01-15T08:00:00.000Z';

export const DEFAULT_STIMULUS_LIBRARY: HistoricalStimulus[] = [
  {
    id: 'stim-ls10-vanbia-1484',
    title: 'Văn bia Tiến sĩ khoa Nhâm Tuất (1442) – Tư tưởng trọng hiền tài',
    kind: 'van_kien',
    grade: 10,
    themeTitle: 'Chủ đề 6: Một số nền văn minh trên đất nước Việt Nam',
    lessonId: 'ls10-b12',
    contentText:
      'Tư liệu văn bia năm 1484 tại Văn Miếu – Quốc Tử Giám do Thân Nhân Trung soạn nêu rõ vai trò của đội ngũ hiền tài là nguyên khí quốc gia, quyết định sự hưng thịnh của đất nước và khẳng định chủ trương giáo dục, kén chọn kẻ sĩ của các triều đại Đại Việt.',
    imageUrl: imgThangLong,
    sourceAuthor: 'Thân Nhân Trung',
    sourceTime: 'Năm 1484 (triều Lê Thánh Tông)',
    sourcePublication: 'Bia Tiến sĩ Văn Miếu – Quốc Tử Giám; tóm lược học liệu Lịch sử 10',
    verificationStatus: 'verified',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: 'stim-ls10-dongson',
    title: 'Hiện vật Trống đồng Đông Sơn và văn minh Văn Lang – Âu Lạc',
    kind: 'hien_vat',
    grade: 10,
    themeTitle: 'Chủ đề 6: Một số nền văn minh trên đất nước Việt Nam',
    lessonId: 'ls10-b10',
    contentText:
      'Trống đồng Ngọc Lũ có đường kính mặt gần 79 cm, chạm khắc hình ngôi sao nhiều cánh ở trung tâm cùng cảnh sinh hoạt nông nghiệp, giã gạo, chèo thuyền và đàn chim Lạc bay ngược chiều kim đồng hồ, phản ánh trình độ đúc đồng thau cao của cư dân Việt cổ.',
    imageUrl: imgDongSon,
    sourceAuthor: 'Hồ sơ hiện vật Bảo tàng Lịch sử Quốc gia',
    sourceTime: 'Thế kỉ III – II TCN',
    sourcePublication: 'Danh mục Bảo vật Quốc gia Việt Nam; Lịch sử 10',
    verificationStatus: 'verified',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: 'stim-ls11-biendong-unclos',
    title: 'Căn cứ lịch sử, pháp lí và chủ trương hòa bình ở Biển Đông',
    kind: 'ban_do',
    grade: 11,
    themeTitle: 'Chủ đề 6: Lịch sử bảo vệ chủ quyền, các quyền và lợi ích hợp pháp của Việt Nam ở Biển Đông',
    lessonId: 'ls11-b13',
    contentText:
      'Từ thế kỉ XVII, các chúa Nguyễn lập Hải đội Hoàng Sa và Đội Bắc Hải thực thi chủ quyền liên tục, hòa bình trên hai quần đảo Hoàng Sa và Trường Sa. Ngày nay, Việt Nam kiên trì giải quyết tranh chấp trên Biển Đông bằng biện pháp hòa bình dựa trên luật pháp quốc tế và Công ước UNCLOS 1982.',
    imageUrl: imgMaritime,
    sourceAuthor: 'Tư liệu địa – lịch sử Biển Đông',
    sourceTime: 'Thế kỉ XVII – nay',
    sourcePublication: 'Chương trình GDPT 2018 môn Lịch sử lớp 11',
    verificationStatus: 'verified',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: 'stim-ls12-lhq-1977',
    title: 'Tiến trình Việt Nam gia nhập và đóng góp tại Liên hợp quốc',
    kind: 'tu_lieu',
    grade: 12,
    themeTitle: 'Chủ đề 1: Thế giới trong và sau Chiến tranh lạnh',
    lessonId: 'ls12-b1',
    contentText:
      'Ngày 20/9/1977, Việt Nam trở thành thành viên thứ 149 của Liên hợp quốc. Từ vị thế tiếp nhận hỗ trợ tái thiết sau chiến tranh, Việt Nam đã hai lần giữ cương vị Ủy viên không thường trực Hội đồng Bảo an (2008–2009 và 2020–2021) và cử lực lượng tham gia gìn giữ hòa bình từ năm 2014.',
    sourceAuthor: 'Tư liệu đối ngoại đa phương Việt Nam',
    sourceTime: '1977 – nay',
    sourcePublication: 'Chương trình GDPT 2018 môn Lịch sử lớp 12',
    verificationStatus: 'verified',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: 'stim-ls12-asean-2015',
    title: 'Hiến chương ASEAN (2007) và sự hình thành Cộng đồng ASEAN (2015)',
    kind: 'tu_lieu',
    grade: 12,
    themeTitle: 'Chủ đề 2: ASEAN: Những chặng đường lịch sử',
    lessonId: 'ls12-b5',
    contentText:
      'Hiến chương ASEAN thông qua năm 2007 và có hiệu lực năm 2008 đã tạo khuôn khổ pháp lí cho việc thành lập Cộng đồng ASEAN ngày 31/12/2015 với ba trụ cột: Chính trị – An ninh (APSC), Kinh tế (AEC) và Văn hóa – Xã hội (ASCC).',
    sourceAuthor: 'Tư liệu khu vực Đông Nam Á',
    sourceTime: '2007 – 2015',
    sourcePublication: 'Học liệu Lịch sử 12 – Chủ đề ASEAN',
    verificationStatus: 'verified',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: 'stim-ls12-tuyenngon-1945',
    title: 'Ý nghĩa lịch sử và pháp lí của Tuyên ngôn Độc lập (02/9/1945)',
    kind: 'van_kien',
    grade: 12,
    themeTitle: 'Chủ đề 3: Cách mạng tháng Tám năm 1945, chiến tranh giải phóng dân tộc và chiến tranh bảo vệ Tổ quốc trong lịch sử Việt Nam',
    lessonId: 'ls12-b6',
    contentText:
      'Ngày 02/9/1945 tại Quảng trường Ba Đình, Chủ tịch Hồ Chí Minh đọc bản Tuyên ngôn Độc lập, trịnh trọng khẳng định quyền tự do, độc lập của nước Việt Nam Dân chủ Cộng hòa và ý chí toàn dân quyết đem tinh thần, lực lượng bảo vệ nền độc lập dân tộc.',
    imageUrl: imgDienBienPhu,
    sourceAuthor: 'Chủ tịch Hồ Chí Minh',
    sourceTime: '02/9/1945',
    sourcePublication: 'Văn kiện lịch sử khai sinh nước Việt Nam Dân chủ Cộng hòa',
    verificationStatus: 'verified',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: 'stim-ls12-doimoi-1986',
    title: 'Chặng đường gần 40 năm Đổi mới và hội nhập quốc tế (1986 – nay)',
    kind: 'bang_so_lieu',
    grade: 12,
    themeTitle: 'Chủ đề 4: Công cuộc Đổi mới ở Việt Nam từ năm 1986 đến nay',
    lessonId: 'ls12-b11',
    contentText:
      'Từ Đại hội VI (12/1986), Việt Nam chuyển đổi từ cơ chế kế hoạch hóa tập trung bao cấp sang kinh tế thị trường định hướng xã hội chủ nghĩa có sự quản lí của Nhà nước, mở rộng quan hệ ngoại giao với hơn 190 quốc gia và tham gia nhiều hiệp định thương mại tự do thế hệ mới.',
    sourceAuthor: 'Tổng hợp số liệu phát triển kinh tế – đối ngoại',
    sourceTime: '1986 – nay',
    sourcePublication: 'Học liệu Lịch sử 12 – Chủ đề Công cuộc Đổi mới',
    verificationStatus: 'verified',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: 'stim-ls12-hcm-1911',
    title: 'Hành trình tìm đường cứu nước của Nguyễn Tất Thành – Nguyễn Ái Quốc (1911 – 1920)',
    kind: 'luoc_do',
    grade: 12,
    themeTitle: 'Chủ đề 6: Hồ Chí Minh trong lịch sử Việt Nam',
    lessonId: 'ls12-b15',
    contentText:
      'Ngày 05/6/1911, từ bến cảng Nhà Rồng (Sài Gòn), Nguyễn Tất Thành ra đi tìm đường cứu nước hướng sang phương Tây. Sau gần 10 năm lao động và khảo sát thực tiễn ở nhiều châu lục, tháng 7/1920 Người tiếp cận Luận cương của V.I. Lê-nin và xác định con đường cách mạng vô sản.',
    imageUrl: imgCartography,
    sourceAuthor: 'Hồ sơ tư liệu lịch sử Chủ tịch Hồ Chí Minh',
    sourceTime: '1911 – 1920',
    sourcePublication: 'Học liệu Lịch sử 12 – Chủ đề Hồ Chí Minh',
    verificationStatus: 'verified',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
];

export const HistoricalStimulusLibrary = {
  async getAll(): Promise<HistoricalStimulus[]> {
    const custom = await db.stimulusLibrary.toArray();
    const map = new Map<string, HistoricalStimulus>();
    for (const s of DEFAULT_STIMULUS_LIBRARY) map.set(s.id, s);
    for (const s of custom) map.set(s.id, s);
    return Array.from(map.values()).sort((a, b) => a.grade - b.grade || a.title.localeCompare(b.title, 'vi'));
  },

  async save(item: HistoricalStimulus): Promise<HistoricalStimulus> {
    const now = new Date().toISOString();
    const record: HistoricalStimulus = {
      ...item,
      updatedAt: now,
      createdAt: item.createdAt || now,
    };
    await db.stimulusLibrary.put(record);
    return record;
  },

  async remove(id: string): Promise<void> {
    await db.stimulusLibrary.delete(id);
  },

  getByIdSync(list: HistoricalStimulus[], id?: string): HistoricalStimulus | undefined {
    if (!id) return undefined;
    return list.find((s) => s.id === id);
  },
};
