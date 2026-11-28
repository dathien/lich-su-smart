import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BookOpen,
  ChevronDown,
  Compass,
  Download,
  FileCheck2,
  HelpCircle,
  Home,
  Menu,
  MonitorPlay,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import {
  TypographySystem,
  type FontScaleLevel,
} from '../engines/universalHistoryEngine';
import type { AppRoute } from '../types/history';

interface NavDropdownItem {
  label: string;
  route: AppRoute;
  desc: string;
}

const NAV_GROUPS: Array<{
  id: string;
  label: string;
  icon: typeof BookOpen;
  items: NavDropdownItem[];
}> = [
  {
    id: 'hoc-tap',
    label: 'Học tập',
    icon: BookOpen,
    items: [
      { label: 'Lịch sử lớp 10', route: 'grade-10', desc: 'SGK Kết nối tri thức – 7 chủ đề' },
      { label: 'Lịch sử lớp 11', route: 'grade-11', desc: 'SGK Kết nối tri thức – 6 chủ đề' },
      { label: 'Lịch sử lớp 12', route: 'grade-12', desc: 'SGK Kết nối tri thức – 6 chủ đề' },
      { label: 'Chuyên đề học tập 10–11–12', route: 'topics', desc: '9 chuyên đề tự chọn GDPT 2018' },
      { label: 'Sơ đồ tư duy & Flashcard', route: 'mindmap', desc: 'Hệ thống hóa & ôn lặp cách quãng' },
      { label: 'Ôn tập & Luyện thi TN THPT', route: 'graduation-prep', desc: 'Định dạng chuẩn 2025 – 2026' },
    ],
  },
  {
    id: 'kham-pha',
    label: 'Khám phá',
    icon: Compass,
    items: [
      { label: 'Phòng khám phá 2D', route: 'explore-2d', desc: 'Tương tác mốc thời gian, nối sự kiện' },
      { label: 'Phòng khám phá 3D', route: 'explore-3d', desc: 'Công trình, hiện vật & di sản 3D' },
      { label: 'Sa bàn lịch sử 3D', route: 'sandtable', desc: 'Bạch Đằng, Điện Biên Phủ, Xuân 1975' },
      { label: 'Atlas Lịch sử & Địa cầu 3D', route: 'atlas', desc: 'Bản đồ Việt Nam, Biển Đông & Thế giới' },
      { label: 'Dòng thời gian lịch sử', route: 'timeline', desc: 'Tiến trình TCN – SCN đa chiều' },
      { label: 'Bảo tàng lịch sử ảo', route: 'museum', desc: '8 phòng trưng bày hiện vật & di sản' },
      { label: 'Thư viện Nhân vật lịch sử', route: 'characters', desc: 'Tiểu sử, đóng góp & so sánh' },
      { label: 'Kho tư liệu lịch sử', route: 'sources', desc: 'Tư liệu gốc, thứ cấp & phân tích 5 bước' },
      { label: '20 Trò chơi lịch sử', route: 'games', desc: 'Ô chữ, lật thẻ, ghép di sản, thử thách 60s' },
    ],
  },
  {
    id: 'kiem-tra',
    label: 'Kiểm tra – Đánh giá',
    icon: FileCheck2,
    items: [
      { label: 'Ngân hàng câu hỏi', route: 'question-bank', desc: 'Lọc theo lớp, năng lực, mức độ, nhập Excel' },
      { label: 'Ma trận & Bản đặc tả', route: 'matrix', desc: 'Đồng bộ 2 chiều chuẩn Công văn 7991' },
      { label: 'Tạo đề kiểm tra (3 cách)', route: 'exam-builder', desc: 'Từ ma trận, soạn trực tiếp, nhập Word/Excel' },
      { label: 'Trộn đề thi (2–100 mã đề)', route: 'exam-shuffle', desc: 'Giữ nhóm ngữ liệu, xuất Word/Excel/ZIP' },
      { label: 'Luyện thi Tốt nghiệp THPT', route: 'graduation-prep', desc: '24 MCQ + 4 Đúng/Sai chuẩn 50 phút' },
      { label: 'Chấm điểm & Thống kê', route: 'grading-stats', desc: 'Thang điểm Đúng/Sai chuẩn & phổ điểm' },
    ],
  },
  {
    id: 'lop-hoc',
    label: 'Quản lý lớp',
    icon: Users,
    items: [
      { label: 'Lớp học, Học sinh & Giao bài', route: 'classroom', desc: 'Quản lý lớp, nhập Excel, gói bài offline' },
      { label: 'Chấm bài & Báo cáo kết quả', route: 'grading-stats', desc: 'Chấm tự luận rubric & xuất bảng điểm Excel' },
      { label: 'Cài đặt Offline & Sao lưu', route: 'offline-settings', desc: 'Lưu gói bài học, sao lưu/khôi phục JSON' },
    ],
  },
];

export function AppShell({ children }: { children: ReactNode }) {
  const {
    route,
    navigate,
    showInstallModal,
    setShowInstallModal,
    presentationMode,
    setPresentationMode,
  } = useAppStore();
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const isOnline = useOnlineStatus();

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [fontScale, setFontScale] = useState<FontScaleLevel>(() => TypographySystem.load().scale);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const initial = TypographySystem.load();
    setFontScale(initial.scale);
    setPresentationMode(initial.presentationMode);
    TypographySystem.apply(initial);
  }, [setPresentationMode]);

  const updateTypography = (nextScale: FontScaleLevel, nextPresentation: boolean) => {
    setFontScale(nextScale);
    setPresentationMode(nextPresentation);
    TypographySystem.apply({ scale: nextScale, presentationMode: nextPresentation });
  };

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileDrawerOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleGo = (target: AppRoute) => {
    navigate(target);
    setOpenMenu(null);
    setMobileDrawerOpen(false);
  };

  const handleInstallAction = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowInstallModal(true);
  };

  const primaryGroups = NAV_GROUPS.slice(0, 3);
  const classGroup = NAV_GROUPS[3];
  const isClassActive = classGroup.items.some((i) => i.route === route);
  const isOverflowActive = isClassActive || route === 'guide';

  const navItemClass = (active: boolean) =>
    `relative h-16 px-2.5 xl:px-3.5 text-[15px] whitespace-nowrap shrink-0 flex items-center gap-1 transition-colors border-b-2 ${
      active
        ? 'border-[#B4883E] text-[#15294B] font-semibold'
        : 'border-transparent text-slate-700 font-medium hover:text-[#15294B] hover:border-stone-300'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-slate-900 overflow-x-clip">
      {/* Top Header Bar: Single-Row Balanced Layout */}
      <header className="sticky top-0 z-40 bg-white/98 border-b border-stone-200/90 shadow-[0_1px_2px_rgba(21,41,75,0.04)] no-print">
        <div
          ref={navRef}
          className="max-w-[1440px] mx-auto px-3 sm:px-5 xl:px-6 h-16 flex items-center justify-between gap-3"
        >
          {/* Left: Compact Balanced Brand Identity */}
          <button
            type="button"
            onClick={() => handleGo('home')}
            className="flex items-center gap-2.5 text-left shrink-0 group whitespace-nowrap"
          >
            <div className="w-9 h-9 rounded-lg bg-[#15294B] border border-[#C49A4C]/60 flex items-center justify-center shadow-xs shrink-0">
              <span className="font-serif font-bold text-[#E5C57B] text-[15px] tracking-tight">HS</span>
            </div>
            <span className="text-[15px] sm:text-[16px] xl:text-[17px] font-bold tracking-tight text-[#15294B] group-hover:text-[#2A527A] transition-colors whitespace-nowrap">
              HISTORY SMART 3D
            </span>
          </button>

          {/* Center: Single-Row Desktop Navigation */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden lg:flex items-center gap-0.5 xl:gap-1.5 min-w-0"
          >
            <button
              type="button"
              onClick={() => handleGo('home')}
              className={navItemClass(route === 'home')}
            >
              <Home className="w-4 h-4 shrink-0 text-slate-500" />
              <span>Trang chủ</span>
            </button>

            {primaryGroups.map((group) => {
              const isOpen = openMenu === group.id;
              const isGroupActive = group.items.some((i) => i.route === route);
              return (
                <div key={group.id} className="relative shrink-0">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenMenu(isOpen ? null : group.id)}
                    className={navItemClass(isGroupActive || isOpen)}
                  >
                    <span>{group.label}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 shrink-0 text-slate-400 transition-transform ${
                        isOpen ? 'rotate-180 text-[#15294B]' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="absolute left-0 top-full mt-1 w-[310px] bg-white border border-stone-200 rounded-xl shadow-lg py-1.5 z-50">
                      {group.items.map((item) => (
                        <button
                          key={item.route + item.label}
                          type="button"
                          onClick={() => handleGo(item.route)}
                          className={`w-full text-left px-4 py-2.5 transition-colors flex flex-col border-l-2 ${
                            route === item.route
                              ? 'border-[#B4883E] bg-[#FAF8F4] text-[#15294B]'
                              : 'border-transparent hover:bg-[#FAF8F4] text-slate-800'
                          }`}
                        >
                          <span className="text-[15px] font-semibold text-[#15294B] leading-snug">
                            {item.label}
                          </span>
                          <span className="text-xs text-slate-500 mt-0.5">{item.desc}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Full XL Desktop: Quản lý lớp & Hướng dẫn directly visible on row */}
            <div className="hidden xl:block relative shrink-0">
              <button
                type="button"
                aria-expanded={openMenu === classGroup.id}
                onClick={() => setOpenMenu(openMenu === classGroup.id ? null : classGroup.id)}
                className={navItemClass(isClassActive || openMenu === classGroup.id)}
              >
                <span>{classGroup.label}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 text-slate-400 transition-transform ${
                    openMenu === classGroup.id ? 'rotate-180 text-[#15294B]' : ''
                  }`}
                />
              </button>

              {openMenu === classGroup.id && (
                <div className="absolute right-0 top-full mt-1 w-[300px] bg-white border border-stone-200 rounded-xl shadow-lg py-1.5 z-50">
                  {classGroup.items.map((item) => (
                    <button
                      key={item.route + item.label}
                      type="button"
                      onClick={() => handleGo(item.route)}
                      className={`w-full text-left px-4 py-2.5 transition-colors flex flex-col border-l-2 ${
                        route === item.route
                          ? 'border-[#B4883E] bg-[#FAF8F4] text-[#15294B]'
                          : 'border-transparent hover:bg-[#FAF8F4] text-slate-800'
                      }`}
                    >
                      <span className="text-[15px] font-semibold text-[#15294B] leading-snug">
                        {item.label}
                      </span>
                      <span className="text-xs text-slate-500 mt-0.5">{item.desc}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleGo('guide')}
              className={`hidden xl:flex ${navItemClass(route === 'guide')}`}
            >
              <HelpCircle className="w-4 h-4 shrink-0 text-slate-500" />
              <span>Hướng dẫn</span>
            </button>

            {/* Medium-Desktop (lg..xl): Overflow menu prevents wrapping or horizontal overflow */}
            <div className="relative xl:hidden shrink-0">
              <button
                type="button"
                aria-expanded={openMenu === 'more-overflow'}
                onClick={() => setOpenMenu(openMenu === 'more-overflow' ? null : 'more-overflow')}
                className={navItemClass(isOverflowActive || openMenu === 'more-overflow')}
              >
                <span>Thêm</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 text-slate-400 transition-transform ${
                    openMenu === 'more-overflow' ? 'rotate-180 text-[#15294B]' : ''
                  }`}
                />
              </button>

              {openMenu === 'more-overflow' && (
                <div className="absolute right-0 top-full mt-1 w-[290px] bg-white border border-stone-200 rounded-xl shadow-lg py-2 z-50">
                  <p className="px-4 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#A67C37]">
                    Quản lý lớp
                  </p>
                  {classGroup.items.map((item) => (
                    <button
                      key={item.route + item.label}
                      type="button"
                      onClick={() => handleGo(item.route)}
                      className={`w-full text-left px-4 py-2 transition-colors flex flex-col border-l-2 ${
                        route === item.route
                          ? 'border-[#B4883E] bg-[#FAF8F4]'
                          : 'border-transparent hover:bg-[#FAF8F4]'
                      }`}
                    >
                      <span className="text-[15px] font-semibold text-[#15294B]">{item.label}</span>
                      <span className="text-xs text-slate-500">{item.desc}</span>
                    </button>
                  ))}
                  <div className="my-1.5 border-t border-stone-100" />
                  <button
                    type="button"
                    onClick={() => handleGo('guide')}
                    className={`w-full text-left px-4 py-2 transition-colors flex items-center gap-2 border-l-2 ${
                      route === 'guide'
                        ? 'border-[#B4883E] bg-[#FAF8F4]'
                        : 'border-transparent hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <HelpCircle className="w-4 h-4 text-[#15294B]" />
                    <span className="text-[15px] font-semibold text-[#15294B]">Hướng dẫn sử dụng</span>
                  </button>
                </div>
              )}
            </div>
          </nav>

          {/* Right: Compact Typography A-/A/A+, Presentation Toggle, Offline Install CTA & Mobile Menu */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div
              className="hidden 2xl:flex items-center border border-stone-200 rounded-lg bg-[#FAF8F4] p-0.5 shrink-0"
              title="Điều chỉnh cỡ chữ học tập & trình chiếu (100% – 150%)"
            >
              <button
                type="button"
                onClick={() => updateTypography(TypographySystem.stepScale(fontScale, -1), presentationMode)}
                disabled={fontScale <= 100}
                className="px-1.5 py-1 text-xs font-bold text-[#15294B] hover:bg-white rounded disabled:opacity-35"
                aria-label="Giảm cỡ chữ"
              >
                A−
              </button>
              <button
                type="button"
                onClick={() => updateTypography(100, false)}
                className="px-1.5 py-1 text-xs font-semibold text-slate-600 hover:bg-white rounded"
                title="Đặt lại cỡ chữ chuẩn 100%"
              >
                {fontScale}%
              </button>
              <button
                type="button"
                onClick={() => updateTypography(TypographySystem.stepScale(fontScale, 1), presentationMode)}
                disabled={fontScale >= 150}
                className="px-1.5 py-1 text-xs font-bold text-[#15294B] hover:bg-white rounded disabled:opacity-35"
                aria-label="Tăng cỡ chữ"
              >
                A+
              </button>
              <button
                type="button"
                onClick={() => updateTypography(fontScale, !presentationMode)}
                className={`ml-0.5 p-1 rounded transition-colors ${
                  presentationMode
                    ? 'bg-[#B4883E] text-white'
                    : 'text-slate-600 hover:bg-white hover:text-[#15294B]'
                }`}
                title={
                  presentationMode
                    ? 'Tắt chế độ trình chiếu lớp học'
                    : 'Bật chế độ trình chiếu bảng tương tác (chữ lớn ≥ 20px)'
                }
                aria-label="Chế độ trình chiếu"
              >
                <MonitorPlay className="w-3.5 h-3.5" />
              </button>
            </div>

            {!isOnline && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900 whitespace-nowrap">
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
                Ngoại tuyến
              </span>
            )}

            <button
              type="button"
              onClick={handleInstallAction}
              className="px-3 py-1.5 rounded-lg bg-[#15294B] hover:bg-[#1f3a68] text-white text-[14px] font-semibold flex items-center gap-1.5 shadow-xs transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4 text-[#E5C57B] shrink-0" />
              <span className="hidden sm:inline">
                {isInstalled ? 'Đã cài offline' : 'Cài app offline'}
              </span>
              <span className="sm:hidden">Cài app</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-stone-200 text-[#15294B] hover:bg-stone-100 shrink-0"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Compact Accessibility & Presentation Bar on Tablet/Desktop (< 2xl) */}
      <div className="2xl:hidden bg-[#FAF8F4] border-b border-stone-200/80 no-print">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-1.5 flex items-center justify-between gap-2 text-xs">
          <span className="text-slate-600 font-medium truncate">
            {presentationMode ? 'Đang bật chế độ trình chiếu lớp học (cỡ chữ lớn)' : 'Hiển thị học tập THPT 10–11–12'}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => updateTypography(TypographySystem.stepScale(fontScale, -1), presentationMode)}
              disabled={fontScale <= 100}
              className="px-2 py-0.5 rounded border border-stone-200 bg-white font-bold text-[#15294B] disabled:opacity-40"
            >
              A−
            </button>
            <button
              type="button"
              onClick={() => updateTypography(100, false)}
              className="px-2 py-0.5 rounded border border-stone-200 bg-white font-semibold text-slate-700"
            >
              {fontScale}%
            </button>
            <button
              type="button"
              onClick={() => updateTypography(TypographySystem.stepScale(fontScale, 1), presentationMode)}
              disabled={fontScale >= 150}
              className="px-2 py-0.5 rounded border border-stone-200 bg-white font-bold text-[#15294B] disabled:opacity-40"
            >
              A+
            </button>
            <button
              type="button"
              onClick={() => updateTypography(fontScale, !presentationMode)}
              className={`px-2.5 py-0.5 rounded border font-semibold flex items-center gap-1 ${
                presentationMode
                  ? 'bg-[#B4883E] text-white border-[#B4883E]'
                  : 'bg-white text-[#15294B] border-stone-200'
              }`}
            >
              <MonitorPlay className="w-3.5 h-3.5" />
              <span>Trình chiếu</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileDrawerOpen(false)} />
          <div className="relative ml-auto w-[320px] max-w-[88vw] bg-white h-full overflow-y-auto p-5 shadow-xl flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <span className="font-bold text-[#15294B] text-base">HISTORY SMART 3D</span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1.5 rounded-lg hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => handleGo('home')}
              className="text-left px-3 py-2.5 rounded-lg bg-[#FAF8F4] font-semibold text-[#15294B]"
            >
              Trang chủ
            </button>
            {NAV_GROUPS.map((g) => (
              <div key={g.id} className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#A67C37] px-2">
                  {g.label}
                </p>
                {g.items.map((item) => (
                  <button
                    key={item.route + item.label}
                    type="button"
                    onClick={() => handleGo(item.route)}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-stone-100 text-[15px] text-slate-800 block"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ))}
            <button
              type="button"
              onClick={() => handleGo('guide')}
              className="text-left px-3 py-2.5 rounded-lg border border-stone-200 font-semibold text-[#15294B]"
            >
              Hướng dẫn sử dụng (17 mục)
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {children}
      </main>

      {/* Mandatory Footer */}
      <footer className="bg-white border-t border-stone-200 mt-12 no-print">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-6 border-b border-stone-100">
            <div>
              <h4 className="font-bold text-[#15294B] text-base">HISTORY SMART 3D</h4>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                Lịch sử thông minh – Khám phá lịch sử 2D & 3D. Bám sát Chương trình GDPT 2018 và SGK Lịch sử THPT lớp 10–11–12 bộ Kết nối tri thức với cuộc sống.
              </p>
            </div>
            <div>
              <h5 className="font-semibold text-[#15294B] text-sm mb-2">Truy cập nhanh</h5>
              <div className="grid grid-cols-2 gap-1.5 text-sm text-slate-600">
                <button type="button" onClick={() => handleGo('grade-10')} className="text-left hover:text-[#15294B]">Lịch sử lớp 10</button>
                <button type="button" onClick={() => handleGo('explore-3d')} className="text-left hover:text-[#15294B]">Khám phá 3D</button>
                <button type="button" onClick={() => handleGo('grade-11')} className="text-left hover:text-[#15294B]">Lịch sử lớp 11</button>
                <button type="button" onClick={() => handleGo('atlas')} className="text-left hover:text-[#15294B]">Atlas & Địa cầu</button>
                <button type="button" onClick={() => handleGo('grade-12')} className="text-left hover:text-[#15294B]">Lịch sử lớp 12</button>
                <button type="button" onClick={() => handleGo('exam-builder')} className="text-left hover:text-[#15294B]">Biên soạn & Trộn đề</button>
              </div>
            </div>
            <div>
              <h5 className="font-semibold text-[#15294B] text-sm mb-2">Hoạt động ngoại tuyến (PWA)</h5>
              <p className="text-sm text-slate-600 leading-relaxed">
                Hỗ trợ cài đặt trực tiếp trên Windows, macOS, Android và iOS. Dữ liệu học tập, ngân hàng câu hỏi và bảng điểm được lưu an toàn trên thiết bị.
              </p>
              <button
                type="button"
                onClick={() => handleGo('offline-settings')}
                className="mt-2 text-sm font-semibold text-[#2A527A] hover:underline"
              >
                Mở trung tâm cài đặt & sao lưu offline →
              </button>
            </div>
          </div>
          <div className="pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-slate-600">
            <p className="font-semibold text-[#15294B]">
              Copyright © 2026 – Phát triển bởi Thầy Hồ Nguyễn Đa Thiện
            </p>
            <p className="text-xs text-slate-500">
              Khám phá quá khứ – Hiểu hiện tại – Kiến tạo tương lai
            </p>
          </div>
        </div>
      </footer>

      {/* PWA Install Instructions Modal */}
      {showInstallModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
                  Ứng dụng Web tiến bộ (PWA)
                </p>
                <h3 className="text-xl font-bold text-[#15294B] mt-0.5">
                  Cài đặt HISTORY SMART 3D dùng offline
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallModal(false)}
                className="p-1.5 rounded-lg hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isInstalled ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
                Ứng dụng đã được cài đặt trên thiết bị của bạn và sẵn sàng hoạt động ngoại tuyến.
              </div>
            ) : (
              <div className="space-y-3 text-[15px] text-slate-700">
                {platform === 'ios' && (
                  <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-1.5">
                    <p className="font-bold text-[#15294B]">Hướng dẫn trên iPhone / iPad (Safari):</p>
                    <p>1. Nhấn biểu tượng <strong>Chia sẻ (Share)</strong> ở thanh dưới Safari.</p>
                    <p>2. Cuộn xuống chọn <strong>Thêm vào Màn hình chính (Add to Home Screen)</strong>.</p>
                    <p>3. Nhấn <strong>Thêm</strong> để mở như ứng dụng độc lập.</p>
                  </div>
                )}
                {platform === 'macos-safari' && (
                  <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-1.5">
                    <p className="font-bold text-[#15294B]">Hướng dẫn trên macOS Safari:</p>
                    <p>1. Trên thanh menu Safari, chọn <strong>Tệp (File) → Thêm vào Dock (Add to Dock)</strong>.</p>
                    <p>2. Hoặc nhấn biểu tượng Chia sẻ ở góc phải thanh địa chỉ → <strong>Thêm vào Dock</strong>.</p>
                  </div>
                )}
                {(platform === 'windows' || platform === 'macos-chromium' || platform === 'android' || platform === 'other') && (
                  <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-1.5">
                    <p className="font-bold text-[#15294B]">Hướng dẫn trên Chrome / Edge (Windows, macOS, Android):</p>
                    <p>1. Nhấn biểu tượng <strong>Cài đặt ứng dụng (Install)</strong> trên thanh địa chỉ trình duyệt.</p>
                    <p>2. Hoặc mở menu <strong>⋮ → Cài đặt HISTORY SMART 3D</strong> (Android: <strong>Thêm vào Màn hình chính</strong>).</p>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowInstallModal(false);
                  navigate('offline-settings');
                }}
                className="px-4 py-2 text-sm font-semibold rounded-xl border border-stone-200 text-[#15294B] hover:bg-stone-50"
              >
                Quản lý dữ liệu Offline
              </button>
              <button
                type="button"
                onClick={() => setShowInstallModal(false)}
                className="px-4 py-2 text-sm font-semibold rounded-xl bg-[#15294B] text-white hover:bg-[#1f3b6b]"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
