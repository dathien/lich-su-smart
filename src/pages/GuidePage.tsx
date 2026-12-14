import { ArrowRight, BookOpen } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { AppRoute } from '../types/history';

const GUIDE_SECTIONS: Array<{
  num: number;
  title: string;
  summary: string;
  steps: string[];
  route: AppRoute;
  cta: string;
}> = [
  {
    num: 1,
    title: 'Giới thiệu nhanh HISTORY SMART 3D',
    summary: 'Hệ sinh thái học tập Lịch sử THPT 10–11–12 tích hợp 2D–3D, Atlas, Bảo tàng ảo và bộ khảo thí chuẩn GDPT 2018.',
    steps: ['Chọn khối lớp ở thanh menu Học tập để xem đủ mục lục SGK Kết nối tri thức.', 'Mọi tính năng học tập và biên soạn đề hoạt động trực tiếp trên thiết bị, không cần API trả phí.'],
    route: 'home',
    cta: 'Về Trang chủ',
  },
  {
    num: 2,
    title: 'Học bài theo SGK lớp 10, 11, 12',
    summary: 'Mỗi bài học có đủ 17 phần: mục tiêu, yêu cầu cần đạt, kiến thức trọng tâm, tư liệu, bản đồ, 2D, 3D, sơ đồ tư duy, flashcard và ghi chú.',
    steps: ['Vào Học tập → chọn Lớp 10, 11 hoặc 12.', 'Nhấn “Học bài”, chuyển tab giữa Kiến thức, Tư liệu, 2D, 3D, Sơ đồ và Luyện tập nhanh.'],
    route: 'grade-12',
    cta: 'Mở Lịch sử lớp 12',
  },
  {
    num: 3,
    title: 'Học các Chuyên đề học tập (9 chuyên đề)',
    summary: 'Trọn bộ 3 chuyên đề mỗi khối 10, 11, 12 theo chương trình tự chọn GDPT 2018.',
    steps: ['Vào Học tập → Chuyên đề học tập 10–11–12.', 'Lọc theo khối lớp và mở trực tiếp chuyên đề cần giảng dạy hoặc ôn luyện.'],
    route: 'topics',
    cta: 'Mở Chuyên đề',
  },
  {
    num: 4,
    title: 'Sử dụng Phòng khám phá 2D',
    summary: 'Thực hành sắp xếp niên đại, ghép nhân vật – sự kiện, nguyên nhân – kết quả và so sánh thời kì.',
    steps: ['Vào Khám phá → Phòng khám phá 2D.', 'Chọn khối lớp hoặc dạng bài tập, kéo/chọn đáp án rồi nhấn Kiểm tra kết quả để xem giải thích.'],
    route: 'explore-2d',
    cta: 'Mở Phòng 2D',
  },
  {
    num: 5,
    title: 'Sử dụng Phòng khám phá mô phỏng (2D | 3D)',
    summary: 'Quan sát mô hình phục dựng xoay 360°, lược đồ và hình minh họa trực quan, nhấn từng điểm khám phá đánh số và nghe thuyết minh tiếng Việt.',
    steps: ['Kéo chuột/chạm tay để xoay mô hình; nhấn các nhãn được đánh số (1, 2, 3...) để tự động phóng tới chi tiết.', 'Nhấn cụm nút “2D | 3D” ở góc trên bên phải để chuyển tức thời giữa chế độ 2D và 3D mà vẫn giữ nguyên giai đoạn và điểm đang xem.'],
    route: 'explore-3d',
    cta: 'Mở Phòng khám phá',
  },
  {
    num: 6,
    title: 'Sử dụng Sa bàn chiến dịch lịch sử',
    summary: 'Tái hiện diễn biến trận Bạch Đằng, Chi Lăng, Ngọc Hồi – Đống Đa, Điện Biên Phủ và Xuân 1975 theo từng giai đoạn.',
    steps: ['Vào Khám phá → Sa bàn lịch sử.', 'Dùng nút Giai đoạn trước / Giai đoạn tiếp theo trên thanh dưới để quan sát diễn tiến (ví dụ: thủy triều rút lộ bãi cọc Bạch Đằng).'],
    route: 'sandtable',
    cta: 'Mở Sa bàn lịch sử',
  },
  {
    num: 7,
    title: 'Sử dụng Atlas Lịch sử & Địa cầu trực quan',
    summary: 'Tra cứu không gian lịch sử Việt Nam (hiển thị rõ Hoàng Sa, Trường Sa), Đông Nam Á, Thế giới và so sánh 2 giai đoạn.',
    steps: ['Chọn vùng bản đồ (Việt Nam, Đông Nam Á, Châu Á, Châu Âu, Thế giới) và kéo Thanh trượt giai đoạn.', 'Nhấn “So sánh 2 thời kì” hoặc chuyển cụm nút “2D | 3D” sang 3D để xoay Quả địa cầu tương tác.'],
    route: 'atlas',
    cta: 'Mở Atlas & Địa cầu',
  },
  {
    num: 8,
    title: 'Sử dụng Dòng thời gian lịch sử',
    summary: 'Xem trục thời gian TCN – SCN, đối chiếu song song Việt Nam – Thế giới và làm bài tập sắp xếp niên đại.',
    steps: ['Chuyển đổi giữa chế độ Trục thời gian, Song song VN – Thế giới và Bài tập sắp xếp.', 'Bật nút Trình chiếu khi dạy học trên màn hình lớn hoặc bảng tương tác.'],
    route: 'timeline',
    cta: 'Mở Dòng thời gian',
  },
  {
    num: 9,
    title: 'Tham quan Bảo tàng Lịch sử ảo',
    summary: '8 phòng trưng bày chuyên đề kết nối trực tiếp tới mô phỏng trực quan, lời bình thuyết minh và câu hỏi khám phá.',
    steps: ['Chọn phòng trưng bày theo chủ đề.', 'Nhấn “Nghe thuyết minh” hoặc “Khám phá tại chỗ” để xoay mô phỏng ngay trong bảo tàng và trả lời Câu hỏi khám phá hiện vật.'],
    route: 'museum',
    cta: 'Vào Bảo tàng ảo',
  },
  {
    num: 10,
    title: 'Tra cứu Nhân vật & Phân tích Tư liệu 5 bước',
    summary: 'So sánh 2 nhân vật lịch sử song song và rèn kĩ năng phân tích sử liệu theo 5 bước chuẩn Sử học.',
    steps: ['Vào Nhân vật lịch sử để xem tiểu sử hoặc bật “So sánh 2 nhân vật”.', 'Vào Kho tư liệu để luyện phân tích 5 bước hoặc thêm tư liệu giảng dạy mới.'],
    route: 'sources',
    cta: 'Mở Kho tư liệu',
  },
  {
    num: 11,
    title: 'Học với Sơ đồ tư duy, Flashcard SRS & 20 Trò chơi',
    summary: 'Chỉnh sửa nhánh sơ đồ tư duy, lật thẻ ghi nhớ theo thuật toán Leitner 5 hộp và chinh phục 20 trò chơi.',
    steps: ['Trong Sơ đồ tư duy, nhấn dấu + để thêm ý ghi nhớ riêng và xuất tệp JSON.', 'Vào 20 Trò chơi lịch sử để giải ô chữ, ghép ảnh di sản 3×3, lật thẻ, thử thách 60 giây...'],
    route: 'games',
    cta: 'Chơi 20 Trò chơi',
  },
  {
    num: 12,
    title: 'Quản lý Ngân hàng câu hỏi',
    summary: 'Tìm kiếm, lọc câu hỏi theo lớp/mức độ/năng lực, phát hiện câu trùng lặp và nhập/xuất hàng loạt qua Excel.',
    steps: ['Nhấn “Thêm câu hỏi” để soạn mới MCQ, Đúng/Sai 4 ý hoặc Tự luận kèm rubric.', 'Dùng nút “Nhập Excel (.xlsx)” hoặc “Xuất Excel” để chia sẻ trong tổ chuyên môn.'],
    route: 'question-bank',
    cta: 'Mở Ngân hàng câu hỏi',
  },
  {
    num: 13,
    title: 'Xây dựng Ma trận & Bản đặc tả (Công văn 7991)',
    summary: 'Chỉnh số câu theo từng ô kiến thức, tự động đồng bộ sang Bản đặc tả, kiểm tra tổng điểm và xuất Word/Excel.',
    steps: ['Chọn mẫu sẵn (TN THPT 2025–2026 hoặc Định kì CV 7991) và tinh chỉnh số câu trên bảng.', 'Lưu ma trận để dùng sinh đề tự động, hoặc xuất Word (.docx) / Excel (.xlsx).'],
    route: 'matrix',
    cta: 'Mở Ma trận & Đặc tả',
  },
  {
    num: 14,
    title: 'Tạo đề kiểm tra theo 3 phương thức & Xuất Word/PDF',
    summary: 'Sinh đề tự động từ ma trận, tự chọn câu hỏi trực quan hoặc nhập từ tệp Word (.docx) / dán văn bản.',
    steps: ['Chọn 1 trong 3 phương thức tạo đề và kiểm tra bản xem trước khổ A4.', 'Nhấn Xuất Word (.docx), Word Đáp án hoặc Xuất PDF chuẩn tiếng Việt để in ngay.'],
    route: 'exam-builder',
    cta: 'Mở trình Tạo đề',
  },
  {
    num: 15,
    title: 'Trộn đề thi (2 – 100 mã đề) & Tải gói ZIP',
    summary: 'Đảo thứ tự câu và phương án A/B/C/D theo seed cố định, tự bảo toàn nhóm ngữ liệu chung và xuất trọn bộ ZIP.',
    steps: ['Chọn đề gốc, nhập số lượng mã đề (2–100) và các tùy chọn trộn.', 'Nhấn Thực hiện trộn, xem bảng đối chiếu đáp án và tải trọn bộ tệp Word + bảng đáp án Excel (.zip).'],
    route: 'exam-shuffle',
    cta: 'Mở trình Trộn đề',
  },
  {
    num: 16,
    title: 'Luyện thi TN THPT, Lớp học Offline & Chấm điểm',
    summary: 'Thi thử 50 phút chuẩn 2025–2026 (24 MCQ + 4 Đúng/Sai phi tuyến), quản lý lớp học và chấm tự luận rubric.',
    steps: ['Học sinh vào Luyện thi TN THPT để bấm giờ 50 phút và xem gợi ý ôn tập chủ đề yếu.', 'Giáo viên vào Quản lý lớp học để tạo lớp, nhập danh sách Excel, giao đề và xuất bảng điểm Excel.'],
    route: 'graduation-prep',
    cta: 'Luyện thi TN THPT',
  },
  {
    num: 17,
    title: 'Cài đặt ứng dụng Offline (PWA) & Sao lưu dữ liệu',
    summary: 'Cài HISTORY SMART 3D lên Windows, macOS, Android, iOS để dùng không cần mạng và sao lưu toàn bộ dữ liệu JSON.',
    steps: ['Nhấn nút “Cài app dùng offline” trên thanh tiêu đề để cài đặt biểu tượng ứng dụng lên máy.', 'Định kì vào Cài đặt Offline → Sao lưu dữ liệu (.json) để bảo toàn ngân hàng câu hỏi và bảng điểm.'],
    route: 'offline-settings',
    cta: 'Mở Cài đặt Offline',
  },
];

export function GuidePage() {
  const { navigate } = useAppStore();

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase text-[#A67C37]">
          Tài liệu hướng dẫn nhanh cho Giáo viên & Học sinh
        </p>
        <h1 className="app-heading text-2xl sm:text-3xl font-bold text-[#15294B] mt-1">
          Hướng dẫn sử dụng HISTORY SMART 3D (17 chuyên mục)
        </h1>
        <p className="app-paragraph text-base text-slate-600 mt-1.5">
          Ngắn gọn, dễ làm theo từng bước. Giáo viên không chuyên công nghệ cũng có thể khai thác hiệu quả ngay từ lần đầu mở ứng dụng.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {GUIDE_SECTIONS.map((g) => (
          <div
            key={g.num}
            className="content-card bg-white border border-stone-200 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#A67C37] transition-colors"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase text-[#A67C37]">
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                Mục {g.num} / 17
              </div>
              <h2 className="app-heading text-lg font-bold text-[#15294B]">{g.title}</h2>
              <p className="text-[15px] text-slate-600 leading-relaxed">{g.summary}</p>
              <ul className="text-[15px] text-slate-700 list-disc pl-5 space-y-1 pt-1 leading-relaxed">
                {g.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => navigate(g.route)}
              className="app-button self-start px-4 py-2 rounded-xl bg-[#FAF8F4] hover:bg-[#15294B] hover:text-white border border-stone-200 text-[#15294B] text-[15px] font-semibold transition-colors flex items-center gap-1.5"
            >
              {g.cta}
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
