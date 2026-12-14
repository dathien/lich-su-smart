import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Box,
  Clock,
  Compass,
  FileCheck2,
  Gamepad2,
  Globe2,
  GraduationCap,
  Landmark,
  Layers,
  Map,
  ScrollText,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { CurriculumRegistry } from '../curriculum/CurriculumRegistry';
import { SCENES_3D } from '../data/scenes3DData';
import { preventVietnameseOrphan } from '../utils/vietnameseText';
import imgThangLong from '../assets/images/hero_thang_long_1795784431159.jpg';
import imgWorldCiv from '../assets/images/hero_world_civilizations_1795784431887.jpg';
import imgHueNgoMon from '../assets/images/plate_hue_ngo_mon_1795857698869.jpg';
import imgDongSon from '../assets/images/museum_dong_son_drum_1795784435163.jpg';
import imgMaritime from '../assets/images/atlas_maritime_heritage_1795784435313.jpg';

const HERO_SLIDES = [
  {
    image: imgThangLong,
    caption: 'Hoàng thành Thăng Long – Di sản văn hóa thế giới',
    sub: 'Khám phá di sản và tiến trình lịch sử Việt Nam qua mô hình 3D trực quan',
  },
  {
    image: imgWorldCiv,
    caption: 'Các nền văn minh lớn của nhân loại',
    sub: 'Từ Ai Cập, Hy Lạp – La Mã cổ đại đến các cuộc cách mạng công nghiệp',
  },
  {
    image: imgHueNgoMon,
    caption: 'Quần thể di tích Cố đô Huế – Ngọ Môn',
    sub: 'Bám sát SGK Lịch sử THPT 10 – 11 – 12 bộ Kết nối tri thức với cuộc sống',
  },
];

export function HomePage() {
  const { navigate, progressMap, lastVisitedLessonId } = useAppStore();
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(id);
  }, []);

  const stats = CurriculumRegistry.getStats();
  const completedCount = Object.values(progressMap).filter((p) => p.completed).length;
  const lastLesson = lastVisitedLessonId ? CurriculumRegistry.getLessonById(lastVisitedLessonId) : null;
  const activeSlide = HERO_SLIDES[slideIdx];

  return (
    <div className="space-y-10">
      {/* 1. Compact Atmospheric Historical Banner */}
      <section className="relative rounded-2xl overflow-hidden border border-stone-200 bg-[#15294B] min-h-[340px] sm:min-h-[380px] flex items-end">
        <img
          src={activeSlide.image}
          alt={activeSlide.caption}
          className="absolute inset-0 w-full h-full object-cover opacity-55 transition-opacity duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#10203b]/92 via-[#15294B]/78 to-[#15294B]/35" />

        <div className="relative z-10 w-full p-6 sm:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl min-w-0 space-y-3.5 text-white">
            <p className="text-xs sm:text-sm font-semibold uppercase text-[#E5C57B]">
              Chương trình GDPT 2018 · SGK Lịch sử Kết nối tri thức 10 – 11 – 12
            </p>
            <h1 className="app-heading hero-title text-[30px] sm:text-[36px] lg:text-[40px] font-bold leading-[1.35]">
              {preventVietnameseOrphan('Khám phá quá khứ – Hiểu hiện tại – Kiến tạo tương lai')}
            </h1>
            <p className="app-paragraph text-[16px] text-slate-200 leading-relaxed max-w-xl">
              {preventVietnameseOrphan('Hệ sinh thái học tập Lịch sử THPT toàn diện: bài học tương tác 2D – 3D, sa bàn chiến dịch, bảo tàng ảo, Atlas Biển Đông & Thế giới, cùng bộ công cụ biên soạn – trộn đề chuẩn Bộ GD&ĐT.')}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('grade-12')}
                className="app-button px-5 py-3 rounded-xl bg-[#C49A4C] hover:bg-[#b58a3d] text-[#10203b] font-bold text-[16px] flex items-center gap-2 transition-colors"
              >
                Bắt đầu học ngay
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => navigate('explore-3d')}
                className="app-button px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-[16px] flex items-center gap-2 transition-colors"
              >
                <Box className="w-4 h-4 text-[#E5C57B] shrink-0" />
                Phòng khám phá 3D
              </button>
              <button
                type="button"
                onClick={() => navigate('graduation-prep')}
                className="app-button px-4 py-3 rounded-xl bg-transparent hover:bg-white/10 text-white/95 font-medium text-[16px] underline underline-offset-4"
              >
                Luyện thi TN THPT 2025–2026
              </button>
            </div>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-2 text-white/90">
            <p className="text-xs font-medium text-[#E5C57B]">{activeSlide.caption}</p>
            <div className="flex items-center gap-1.5">
              {HERO_SLIDES.map((s, idx) => (
                <button
                  key={s.caption}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Chuyển ảnh ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
idx === slideIdx ? 'w-7 bg-[#E5C57B]' : 'w-2.5 bg-white/40 hover:bg-white/70'
}`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Continue Learning & Quick Progress Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 content-card bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-content">
            <p className="text-xs font-semibold uppercase text-[#A67C37]">
              Tiếp tục bài học gần nhất
            </p>
            <h2 className="app-heading text-lg font-bold text-[#15294B] mt-1">
              {preventVietnameseOrphan(
                lastLesson
                  ? `Lớp ${lastLesson.grade} · ${lastLesson.title}`
                  : 'Lớp 10 · Bài 1: Hiện thực lịch sử và lịch sử được con người nhận thức',
              )}
            </h2>
            <p className="text-[15px] text-slate-600 mt-1 leading-relaxed">
              {lastLesson ? lastLesson.themeTitle : 'Mở bài học đầy đủ 17 phần kèm hoạt động 2D, mô hình 3D và sơ đồ tư duy.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('lesson', { lessonId: lastLesson?.id ?? 'ls10-b1' })}
            className="app-button px-4 py-2.5 rounded-xl bg-[#15294B] text-white text-[15px] font-semibold hover:bg-[#1f3b6b] flex items-center gap-2 self-start sm:self-center"
          >
            Mở bài học
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>

        <div className="lg:col-span-4 bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">
              Tiến độ học tập trên máy
            </p>
            <p className="text-2xl font-bold text-[#15294B] tabular-nums mt-1">
              {completedCount} / {stats.total} <span className="text-sm font-normal text-slate-500">bài & chuyên đề</span>
            </p>
            <p className="text-xs text-slate-500 mt-1">Lưu tự động trong IndexedDB ngoại tuyến</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#FAF8F4] border border-stone-200 flex items-center justify-center text-[#A67C37]">
            <GraduationCap className="w-6 h-6" />
          </div>
        </div>
      </section>

      {/* 2. Grade 10 - 11 - 12 Selector Cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase text-[#A67C37]">
              Chương trình SGK Kết nối tri thức
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#15294B] mt-0.5">
              Chọn khối lớp học tập
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('topics')}
            className="text-sm font-semibold text-[#2A527A] hover:underline flex items-center gap-1"
          >
            Xem cả 9 Chuyên đề học tập 10–11–12
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              grade: 10 as const,
              route: 'grade-10' as const,
              lessons: stats.grade10Core,
              title: 'Lịch sử lớp 10',
              focus: 'Lịch sử & Sử học · Các nền văn minh Thế giới & Việt Nam · Cách mạng công nghiệp · Cộng đồng các dân tộc Việt Nam.',
            },
            {
              grade: 11 as const,
              route: 'grade-11' as const,
              lessons: stats.grade11Core,
              title: 'Lịch sử lớp 11',
              focus: 'Cách mạng tư sản · Chủ nghĩa xã hội · Độc lập dân tộc ở Đông Nam Á · Chiến tranh bảo vệ Tổ quốc · Cải cách lớn & Chủ quyền Biển Đông.',
            },
            {
              grade: 12 as const,
              route: 'grade-12' as const,
              lessons: stats.grade12Core,
              title: 'Lịch sử lớp 12',
              focus: 'Liên hợp quốc & Trật tự thế giới · ASEAN · Cách mạng tháng Tám, Kháng chiến chống Pháp & chống Mỹ · Đổi mới 1986 · Đối ngoại & Hồ Chí Minh.',
            },
          ].map((card) => (
            <button
              key={card.grade}
              type="button"
              onClick={() => navigate(card.route)}
              className="group text-left bg-white border border-stone-200 hover:border-[#A67C37] rounded-2xl p-6 transition-all shadow-2xs hover:shadow-md flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span className="uppercase text-[#A67C37]">Khối THPT</span>
                  <span className="tabular-nums">{card.lessons} bài chính khóa · 3 chuyên đề</span>
                </div>
                <h3 className="text-xl font-bold text-[#15294B] mt-2 group-hover:text-[#2A527A]">
                  {card.title}
                </h3>
                <p className="text-[15px] text-slate-600 mt-2 leading-relaxed">{card.focus}</p>
              </div>
              <div className="flex items-center gap-1.5 text-sm font-semibold text-[#15294B] group-hover:translate-x-1 transition-transform">
                Mở mục lục bài học
                <ArrowRight className="w-4 h-4 text-[#A67C37]" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Visual Showcase: 3D Discovery, Virtual Museum & Historical Atlas */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Museum & 3D Heritage */}
        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden flex flex-col sm:flex-row">
          <div className="sm:w-2/5 min-h-[220px] bg-stone-100">
            <img
              src={imgDongSon}
              alt="Trống đồng Đông Sơn trong bảo tàng lịch sử ảo"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 flex-1 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase text-[#A67C37]">
                Bảo tàng ảo & Khám phá 3D
              </p>
              <h3 className="text-xl font-bold text-[#15294B] mt-1">
                {SCENES_3D.length} mô hình 3D & Sa bàn chiến dịch
              </h3>
              <p className="text-[15px] text-slate-600 mt-2 leading-relaxed">
                Xoay 360°, phóng to từng điểm di sản (Trống đồng Đông Sơn, Thành Cổ Loa, Hoàng thành Thăng Long, Điện Biên Phủ...) kèm thuyết minh tiếng Việt và chế độ 2D nhẹ.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate('explore-3d')}
                className="px-4 py-2 rounded-xl bg-[#15294B] text-white text-sm font-semibold hover:bg-[#1f3b6b]"
              >
                Mở phòng 3D
              </button>
              <button
                type="button"
                onClick={() => navigate('museum')}
                className="px-4 py-2 rounded-xl border border-stone-200 text-[#15294B] text-sm font-semibold hover:bg-stone-50"
              >
                Bảo tàng 8 chủ đề
              </button>
            </div>
          </div>
        </div>

        {/* Atlas & 3D Globe */}
        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden flex flex-col sm:flex-row">
          <div className="sm:w-2/5 min-h-[220px] bg-stone-100">
            <img
              src={imgMaritime}
              alt="Atlas lịch sử Việt Nam, Biển Đông và Quả địa cầu 3D"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 flex-1 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase text-[#A67C37]">
                Atlas Lịch sử & Địa cầu 3D
              </p>
              <h3 className="text-xl font-bold text-[#15294B] mt-1">
                Bản đồ chuẩn xác có Hoàng Sa – Trường Sa
              </h3>
              <p className="text-[15px] text-slate-600 mt-2 leading-relaxed">
                Khám phá không gian lịch sử Việt Nam, Đông Nam Á và Thế giới với thanh trượt thời gian, so sánh 2 giai đoạn và quả địa cầu 3D tương tác.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate('atlas')}
                className="px-4 py-2 rounded-xl bg-[#15294B] text-white text-sm font-semibold hover:bg-[#1f3b6b]"
              >
                Mở Atlas & Địa cầu 3D
              </button>
              <button
                type="button"
                onClick={() => navigate('timeline')}
                className="px-4 py-2 rounded-xl border border-stone-200 text-[#15294B] text-sm font-semibold hover:bg-stone-50"
              >
                Dòng thời gian
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Role-Based Workspaces: Teacher Suite vs Student Corner */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Teacher Workspace */}
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#15294B] text-[#E5C57B] flex items-center justify-center">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-[#A67C37]">Dành cho Giáo viên</p>
              <h3 className="text-xl font-bold text-[#15294B]">Khảo thí, Biên soạn đề & Lớp học</h3>
            </div>
          </div>
          <p className="text-[15px] text-slate-600 leading-relaxed">
            Thiết kế chuẩn theo Thông tư 22, Công văn 7991 và cấu trúc đề Tốt nghiệp THPT 2025–2026. Mọi tệp Word (.docx), Excel (.xlsx), PDF và gói ZIP được tạo trực tiếp trên máy không cần API trả phí.
          </p>
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => navigate('question-bank')}
              className="p-3 rounded-xl bg-[#FAF8F4] hover:bg-stone-100 border border-stone-200 text-left text-sm font-semibold text-[#15294B]"
            >
              Ngân hàng câu hỏi
            </button>
            <button
              type="button"
              onClick={() => navigate('matrix')}
              className="p-3 rounded-xl bg-[#FAF8F4] hover:bg-stone-100 border border-stone-200 text-left text-sm font-semibold text-[#15294B]"
            >
              Ma trận & Bản đặc tả
            </button>
            <button
              type="button"
              onClick={() => navigate('exam-builder')}
              className="p-3 rounded-xl bg-[#FAF8F4] hover:bg-stone-100 border border-stone-200 text-left text-sm font-semibold text-[#15294B]"
            >
              Tạo đề (3 phương thức)
            </button>
            <button
              type="button"
              onClick={() => navigate('exam-shuffle')}
              className="p-3 rounded-xl bg-[#FAF8F4] hover:bg-stone-100 border border-stone-200 text-left text-sm font-semibold text-[#15294B]"
            >
              Trộn đề (2–100 mã đề)
            </button>
            <button
              type="button"
              onClick={() => navigate('classroom')}
              className="p-3 rounded-xl bg-[#FAF8F4] hover:bg-stone-100 border border-stone-200 text-left text-sm font-semibold text-[#15294B]"
            >
              Quản lý lớp & Giao bài
            </button>
            <button
              type="button"
              onClick={() => navigate('grading-stats')}
              className="p-3 rounded-xl bg-[#FAF8F4] hover:bg-stone-100 border border-stone-200 text-left text-sm font-semibold text-[#15294B]"
            >
              Chấm điểm & Thống kê
            </button>
          </div>
        </div>

        {/* Student Corner */}
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#A67C37] text-white flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-[#A67C37]">Góc Học sinh THPT</p>
              <h3 className="text-xl font-bold text-[#15294B]">Khám phá, Luyện đề & Trò chơi</h3>
            </div>
          </div>
          <p className="text-[15px] text-slate-600 leading-relaxed">
            Học sâu nhớ lâu qua 20 trò chơi lịch sử khác nhau, thẻ ghi nhớ lặp lại cách quãng (Flashcard SRS), sơ đồ tư duy, thư viện nhân vật, kho tư liệu gốc và phòng luyện thi bấm giờ 50 phút.
          </p>
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => navigate('games')}
              className="p-3 rounded-xl bg-[#FAF8F4] hover:bg-stone-100 border border-stone-200 text-left text-sm font-semibold text-[#15294B] flex items-center gap-2"
            >
              <Gamepad2 className="w-4 h-4 text-[#A67C37]" />
              20 Trò chơi lịch sử
            </button>
            <button
              type="button"
              onClick={() => navigate('graduation-prep')}
              className="p-3 rounded-xl bg-[#FAF8F4] hover:bg-stone-100 border border-stone-200 text-left text-sm font-semibold text-[#15294B] flex items-center gap-2"
            >
              <Clock className="w-4 h-4 text-[#A67C37]" />
              Thi thử TN THPT 50p
            </button>
            <button
              type="button"
              onClick={() => navigate('characters')}
              className="p-3 rounded-xl bg-[#FAF8F4] hover:bg-stone-100 border border-stone-200 text-left text-sm font-semibold text-[#15294B] flex items-center gap-2"
            >
              <Users className="w-4 h-4 text-[#A67C37]" />
              Nhân vật lịch sử
            </button>
            <button
              type="button"
              onClick={() => navigate('sources')}
              className="p-3 rounded-xl bg-[#FAF8F4] hover:bg-stone-100 border border-stone-200 text-left text-sm font-semibold text-[#15294B] flex items-center gap-2"
            >
              <ScrollText className="w-4 h-4 text-[#A67C37]" />
              Kho tư liệu gốc
            </button>
            <button
              type="button"
              onClick={() => navigate('mindmap')}
              className="p-3 rounded-xl bg-[#FAF8F4] hover:bg-stone-100 border border-stone-200 text-left text-sm font-semibold text-[#15294B] flex items-center gap-2"
            >
              <Layers className="w-4 h-4 text-[#A67C37]" />
              Sơ đồ tư duy & Flashcard
            </button>
            <button
              type="button"
              onClick={() => navigate('explore-2d')}
              className="p-3 rounded-xl bg-[#FAF8F4] hover:bg-stone-100 border border-stone-200 text-left text-sm font-semibold text-[#15294B] flex items-center gap-2"
            >
              <Compass className="w-4 h-4 text-[#A67C37]" />
              Phòng khám phá 2D
            </button>
          </div>
        </div>
      </section>

      {/* 5. Quick Access Ecosystem Strip */}
      <section className="bg-white border border-stone-200 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="text-lg font-bold text-[#15294B]">Toàn bộ phân hệ trong HISTORY SMART 3D</h3>
          <button
            type="button"
            onClick={() => navigate('guide')}
            className="text-sm font-semibold text-[#2A527A] hover:underline"
          >
            Xem Hướng dẫn sử dụng nhanh (17 mục) →
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { icon: BookOpen, label: 'SGK 10–11–12', route: 'grade-10' as const },
            { icon: Landmark, label: 'Bảo tàng ảo', route: 'museum' as const },
            { icon: Globe2, label: 'Địa cầu 3D', route: 'atlas' as const },
            { icon: Map, label: 'Sa bàn 3D', route: 'sandtable' as const },
            { icon: Gamepad2, label: '20 Trò chơi', route: 'games' as const },
            { icon: FileCheck2, label: 'Tạo & Trộn đề', route: 'exam-builder' as const },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => navigate(item.route)}
                className="p-4 rounded-xl bg-[#FAF8F4] hover:bg-[#15294B] hover:text-white border border-stone-200 transition-colors flex flex-col items-center text-center gap-2 group"
              >
                <Icon className="w-5 h-5 text-[#A67C37] group-hover:text-[#E5C57B]" />
                <span className="text-sm font-semibold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
