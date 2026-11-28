import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Crown,
  Flame,
  Gem,
  Landmark,
  Map as MapIcon,
  Play,
  Presentation,
  RotateCcw,
  Search,
  Star,
  Trophy,
  Users,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
  GAMES_CATALOG,
  type GameCategory,
  type GameDefinition,
  type GameDifficulty,
} from '../games/gamesCatalog';
import {
  AchievementManager,
  GAME_BADGES,
  GameAudioManager,
  GameStorageManager,
  type GameBadgeDefinition,
  type GamePlayMode,
  type GameResultPayload,
} from '../games/gameEngine';
import { GameCard } from '../games/components/GameCard';
import { GameResultScreen } from '../games/components/GameResultScreen';
import type { GameScoreRecord } from '../storage/db';
import type { GradeLevel } from '../types/history';

// Lazy-loaded interactive play engines for fast initial catalog render
const ConnectionPastGame = lazy(() =>
  import('../games/play/ConnectionPastGame').then((m) => ({ default: m.ConnectionPastGame })),
);
const PortraitMysteryGame = lazy(() =>
  import('../games/play/PortraitMysteryGame').then((m) => ({ default: m.PortraitMysteryGame })),
);
const TimelineDragGame = lazy(() =>
  import('../games/play/TimelineDragGame').then((m) => ({ default: m.TimelineDragGame })),
);
const HistoricalMapGame = lazy(() =>
  import('../games/play/HistoricalMapGame').then((m) => ({ default: m.HistoricalMapGame })),
);
const CrosswordAndMemoryGame = lazy(() =>
  import('../games/play/CrosswordAndMemoryGame').then((m) => ({ default: m.CrosswordAndMemoryGame })),
);
const ClassificationAndSourceGame = lazy(() =>
  import('../games/play/ClassificationAndSourceGame').then((m) => ({
    default: m.ClassificationAndSourceGame,
  })),
);
const ArenaQuizGames = lazy(() =>
  import('../games/play/ArenaQuizGames').then((m) => ({ default: m.ArenaQuizGames })),
);

const BADGE_ICON_MAP: Record<GameBadgeDefinition['iconKey'], typeof Award> = {
  award: Award,
  clock: Clock,
  map: MapIcon,
  gem: Gem,
  users: Users,
  landmark: Landmark,
  crown: Crown,
};

const MODE_OPTIONS: {
  id: GamePlayMode;
  label: string;
  desc: string;
  icon: typeof BookOpen;
}[] = [
  {
    id: 'study',
    label: 'Học tập cá nhân',
    desc: 'Không áp lực thời gian, hiển thị giải thích đầy đủ sau mỗi lượt.',
    icon: BookOpen,
  },
  {
    id: 'challenge',
    label: 'Thử thách',
    desc: 'Bật đồng hồ bấm giờ, tính chuỗi thắng và lưu kỷ lục cá nhân.',
    icon: Flame,
  },
  {
    id: 'classroom',
    label: 'Trình chiếu lớp học',
    desc: 'Phóng to chữ 28–36px rõ nét trên máy chiếu kèm bảng điểm Đội A / Đội B.',
    icon: Presentation,
  },
];

function GameStageLoader() {
  return (
    <div className="bg-[#F8F6F0] border border-[#795C3A]/25 rounded-2xl p-12 text-center space-y-3">
      <div className="w-12 h-12 rounded-2xl bg-[#142644] text-[#E8CB91] flex items-center justify-center mx-auto">
        <Compass className="w-6 h-6 animate-spin" />
      </div>
      <p className="font-serif text-xl font-bold text-[#142644]">Đang khởi tạo không gian trò chơi lịch sử...</p>
      <p className="text-sm text-slate-600">Đang nạp tư liệu, đồ họa tương tác và học liệu SGK GDPT 2018.</p>
    </div>
  );
}

export function GamesPage() {
  const [scores, setScores] = useState<GameScoreRecord[]>([]);
  const [playMode, setPlayMode] = useState<GamePlayMode>('study');
  const [activeGame, setActiveGame] = useState<GameDefinition | null>(null);
  const [playKey, setPlayKey] = useState(0);
  const [lastResult, setLastResult] = useState<GameResultPayload | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Catalog Filters
  const [gradeFilter, setGradeFilter] = useState<'all' | GradeLevel>('all');
  const [catFilter, setCatFilter] = useState<'all' | GameCategory>('all');
  const [diffFilter, setDiffFilter] = useState<'all' | GameDifficulty>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showBadges, setShowBadges] = useState(false);
  const [showAuditTable, setShowAuditTable] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    void GameStorageManager.loadAllScores().then(setScores);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = stageRef.current;
    if (!document.fullscreenElement) {
      if (el && typeof el.requestFullscreen === 'function') {
        el.requestFullscreen()
          .then(() => setIsFullscreen(true))
          .catch(() => setIsFullscreen((prev) => !prev));
      } else {
        setIsFullscreen((prev) => !prev);
      }
    } else {
      document
        .exitFullscreen()
        .then(() => setIsFullscreen(false))
        .catch(() => setIsFullscreen(false));
    }
  }, []);

  const exitGame = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    setIsFullscreen(false);
    setActiveGame(null);
    setLastResult(null);
  }, []);

  const statsMap = useMemo(() => AchievementManager.buildStatsMap(scores), [scores]);
  const unlockedBadges = useMemo(
    () => AchievementManager.getUnlockedBadges(statsMap, scores),
    [statsMap, scores],
  );

  const conqueredCount = useMemo(
    () => GAMES_CATALOG.filter((g) => (statsMap[g.id]?.playCount ?? 0) > 0).length,
    [statsMap],
  );
  const totalStars = useMemo(
    () => GAMES_CATALOG.reduce((sum, g) => sum + (statsMap[g.id]?.stars ?? 0), 0),
    [statsMap],
  );

  const distinctGameTypes = useMemo(() => {
    const unique = new Set<string>();
    for (const g of GAMES_CATALOG) unique.add(g.gameTypeLabel);
    return Array.from(unique);
  }, []);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GAMES_CATALOG.filter((g) => {
      if (gradeFilter !== 'all' && !g.grades.includes(gradeFilter)) return false;
      if (catFilter !== 'all' && g.category !== catFilter) return false;
      if (diffFilter !== 'all' && g.difficulty !== diffFilter) return false;
      if (typeFilter !== 'all' && g.gameTypeLabel !== typeFilter) return false;
      if (q) {
        const hay = `${g.title} ${g.subtitle} ${g.topicLabel} ${g.gameTypeLabel} ${g.rulesSummary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [gradeFilter, catFilter, diffFilter, typeFilter, searchQuery]);

  const hasActiveFilters =
    gradeFilter !== 'all' ||
    catFilter !== 'all' ||
    diffFilter !== 'all' ||
    typeFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const resetFilters = () => {
    setGradeFilter('all');
    setCatFilter('all');
    setDiffFilter('all');
    setTypeFilter('all');
    setSearchQuery('');
  };

  const handleStartGame = (game: GameDefinition) => {
    setActiveGame(game);
    setLastResult(null);
    setPlayKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGameComplete = async (result: GameResultPayload) => {
    if (!activeGame) return;
    GameAudioManager.playVictory();
    setLastResult(result);
    try {
      const saved = await GameStorageManager.saveScore(activeGame, result);
      setScores((prev) => [...prev, saved]);
    } catch {
      // Still display result screen even if storage quota is constrained
    }
  };

  // ==================== ACTIVE PLAY OR RESULT VIEW ====================
  if (activeGame) {
    const currentIdx = GAMES_CATALOG.findIndex((g) => g.id === activeGame.id);
    const nextGame = GAMES_CATALOG[(currentIdx + 1) % GAMES_CATALOG.length];

    const renderEngine = () => {
      const commonProps = {
        game: activeGame,
        playMode,
        isFullscreen,
        onToggleFullscreen: toggleFullscreen,
        onExit: exitGame,
        onComplete: handleGameComplete,
      };

      switch (activeGame.mechanic) {
        case 'pair_match':
          return <ConnectionPastGame key={`${activeGame.id}-${playKey}`} {...commonProps} />;
        case 'clue_deduction':
          return <PortraitMysteryGame key={`${activeGame.id}-${playKey}`} {...commonProps} />;
        case 'timeline_sort':
          return <TimelineDragGame key={`${activeGame.id}-${playKey}`} {...commonProps} />;
        case 'map_click':
          return <HistoricalMapGame key={`${activeGame.id}-${playKey}`} {...commonProps} />;
        case 'crossword':
        case 'memory_flip':
        case 'image_puzzle':
          return <CrosswordAndMemoryGame key={`${activeGame.id}-${playKey}`} {...commonProps} />;
        case 'source_decode':
        case 'odd_one_out':
        case 'bucket_sort':
        case 'historian_critic':
          return <ClassificationAndSourceGame key={`${activeGame.id}-${playKey}`} {...commonProps} />;
        case 'blitz_60s':
        case 'true_false':
        case 'speed_streak':
        case 'mixed_gauntlet':
        default:
          return <ArenaQuizGames key={`${activeGame.id}-${playKey}`} {...commonProps} />;
      }
    };

    return (
      <div
        ref={stageRef}
        className={
          isFullscreen
            ? 'fixed inset-0 z-50 bg-[#F8F6F0] overflow-y-auto p-3 sm:p-6'
            : 'space-y-4'
        }
      >
        {lastResult ? (
          <GameResultScreen
            game={activeGame}
            result={lastResult}
            unlockedBadges={unlockedBadges}
            nextGame={nextGame}
            onReplay={() => {
              setLastResult(null);
              setPlayKey((k) => k + 1);
            }}
            onNextGame={() => {
              setActiveGame(nextGame);
              setLastResult(null);
              setPlayKey((k) => k + 1);
            }}
            onExit={exitGame}
          />
        ) : (
          <Suspense fallback={<GameStageLoader />}>{renderEngine()}</Suspense>
        )}
      </div>
    );
  }

  // ==================== 20-GAME MUSEUM CATALOG HUB ====================
  return (
    <div className="space-y-6">
      {/* 1. Museum Gamification Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-[#142644] text-white border border-[#B28A43]/40 p-6 sm:p-8">
        {/* Subtle Dong Son compass ornament */}
        <svg
          viewBox="0 0 260 260"
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 w-64 h-64 opacity-15 text-[#E8CB91]"
        >
          <circle cx="130" cy="130" r="112" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="6 6" />
          <circle cx="130" cy="130" r="78" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <polygon points="130,22 142,118 238,130 142,142 130,238 118,142 22,130 118,118" fill="currentColor" opacity="0.5" />
          <circle cx="130" cy="130" r="18" fill="none" stroke="currentColor" strokeWidth="2.5" />
        </svg>

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-end justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] text-[#E8CB91]">
              Không gian Gamification Lịch sử THPT · Chương trình GDPT 2018
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
              20 Trò chơi Lịch sử Tương tác
            </h1>
            <p className="text-base text-slate-200 leading-relaxed max-w-2xl">
              Hệ thống 20 trò chơi giáo dục chuyên biệt với đồ họa bảo tàng, cơ chế kéo – thả – nối dây – định vị bản đồ – xoay mô hình 3D và chế độ trình chiếu lớp học.
            </p>
          </div>

          {/* Real Personal Progress Metrics (Strictly Computed from Local Records) */}
          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-3 tabular-nums">
              <p className="text-xs text-slate-300">Đã chinh phục</p>
              <p className="text-2xl font-bold text-white mt-0.5">
                {conqueredCount}
                <span className="text-sm font-normal text-[#E8CB91]">/20</span>
              </p>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-3 tabular-nums">
              <p className="text-xs text-slate-300">Sao tích lũy</p>
              <p className="text-2xl font-bold text-white mt-0.5 flex items-center gap-1">
                {totalStars}
                <Star className="w-4 h-4 text-[#E8CB91] fill-[#E8CB91]" />
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowBadges((s) => !s)}
              className="text-left bg-white/10 hover:bg-white/15 border border-[#E8CB91]/40 rounded-xl px-4 py-3 tabular-nums transition-colors cursor-pointer"
            >
              <p className="text-xs text-[#E8CB91]">Huy hiệu đạt</p>
              <p className="text-2xl font-bold text-white mt-0.5">
                {unlockedBadges.length}
                <span className="text-sm font-normal text-slate-300">/{GAME_BADGES.length}</span>
              </p>
            </button>
          </div>
        </div>

        {/* 3-Way Play Mode Selector */}
        <div className="relative z-10 mt-6 pt-5 border-t border-white/15 grid grid-cols-1 md:grid-cols-3 gap-3">
          {MODE_OPTIONS.map((m) => {
            const Icon = m.icon;
            const active = playMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setPlayMode(m.id)}
                className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                  active
                    ? 'bg-[#F8F6F0] text-[#142644] border-[#E8CB91] shadow-sm'
                    : 'bg-white/5 hover:bg-white/10 text-white border-white/15'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                    active ? 'bg-[#142644] text-[#E8CB91]' : 'bg-white/10 text-[#E8CB91]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm sm:text-base">{m.label}</p>
                  <p className={`text-xs mt-0.5 leading-relaxed ${active ? 'text-slate-600' : 'text-slate-300'}`}>
                    {m.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Real 7-Badge Achievement Showcase (Collapsible) */}
      <section className="bg-white border border-[#795C3A]/20 rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowBadges((s) => !s)}
          className="w-full px-5 py-4 flex flex-wrap items-center justify-between gap-3 hover:bg-[#F8F6F0]/70 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 text-left">
            <div className="w-10 h-10 rounded-xl bg-[#F8F6F0] border border-[#B28A43]/35 flex items-center justify-center text-[#B28A43]">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-[#142644]">
                Bộ sưu tập 7 Huy hiệu Sử học ({unlockedBadges.length}/{GAME_BADGES.length} đã mở khóa)
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Huy hiệu được tự động cấp dựa trên thành tích thực tế của bạn trên thiết bị.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#142644]">
            {showBadges ? 'Thu gọn' : 'Xem huy hiệu'}
            {showBadges ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {showBadges && (
          <div className="px-5 pb-5 pt-2 border-t border-stone-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-[#F8F6F0]/60">
            {GAME_BADGES.map((badge) => {
              const Icon = BADGE_ICON_MAP[badge.iconKey] ?? Award;
              const isUnlocked = unlockedBadges.some((u) => u.id === badge.id);
              return (
                <div
                  key={badge.id}
                  className={`p-4 rounded-xl border flex items-start gap-3 ${
                    isUnlocked
                      ? 'bg-white border-[#B28A43] shadow-xs'
                      : 'bg-stone-50/70 border-stone-200 opacity-75'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isUnlocked
                        ? 'bg-[#142644] text-[#E8CB91]'
                        : 'bg-stone-200 text-slate-400'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#142644] flex items-center gap-1.5">
                      {badge.title}
                      {isUnlocked && <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{badge.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Multi-Dimensional Filter Bar */}
      <section className="bg-white border border-[#795C3A]/20 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          {/* Search */}
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm trò chơi theo tên, chủ đề, kỹ năng..."
              className="w-full min-h-[44px] pl-10 pr-3 py-2 rounded-xl border border-stone-300 bg-[#F8F6F0]/60 focus:bg-white focus:border-[#142644] focus:outline-none text-sm text-[#142644]"
            />
          </div>

          {/* Grade Filter */}
          <div className="lg:col-span-3 flex items-center gap-1.5 overflow-x-auto">
            {(['all', 10, 11, 12] as const).map((gr) => (
              <button
                key={String(gr)}
                type="button"
                onClick={() => setGradeFilter(gr)}
                className={`min-h-[44px] px-3.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  gradeFilter === gr
                    ? 'bg-[#142644] text-white border-[#142644]'
                    : 'bg-white text-slate-700 border-stone-200 hover:border-[#B28A43]'
                }`}
              >
                {gr === 'all' ? 'Cả 3 khối' : `Lớp ${gr}`}
              </button>
            ))}
          </div>

          {/* Difficulty Select */}
          <div className="lg:col-span-2">
            <select
              aria-label="Lọc theo mức độ khó"
              value={diffFilter}
              onChange={(e) => setDiffFilter(e.target.value as 'all' | GameDifficulty)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-stone-300 bg-white text-sm font-semibold text-[#142644]"
            >
              <option value="all">Mọi độ khó</option>
              <option value="co_ban">{DIFFICULTY_LABELS.co_ban}</option>
              <option value="trung_binh">{DIFFICULTY_LABELS.trung_binh}</option>
              <option value="nang_cao">{DIFFICULTY_LABELS.nang_cao}</option>
            </select>
          </div>

          {/* Game Type Select */}
          <div className="lg:col-span-3">
            <select
              aria-label="Lọc theo dạng trò chơi"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-stone-300 bg-white text-sm font-semibold text-[#142644]"
            >
              <option value="all">Tất cả dạng tương tác</option>
              {distinctGameTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category Row + Result Count */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-stone-100">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'Tất cả 20 trò chơi' },
                { id: 'tu_duy', label: CATEGORY_LABELS.tu_duy },
                { id: 'nien_dai', label: CATEGORY_LABELS.nien_dai },
                { id: 'di_san', label: CATEGORY_LABELS.di_san },
                { id: 'toc_do', label: CATEGORY_LABELS.toc_do },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCatFilter(cat.id)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  catFilter === cat.id
                    ? 'bg-[#B28A43] text-white border-[#B28A43]'
                    : 'bg-[#F8F6F0] text-[#142644] border-stone-200 hover:border-[#B28A43]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-sm text-slate-600 tabular-nums">
            <span>
              Đang hiển thị <strong className="text-[#142644]">{filteredGames.length}</strong> / 20 trò chơi
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-[#795C3A] hover:text-[#142644] font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Đặt lại lọc
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 4. Responsive 20-Game Museum Card Grid */}
      {filteredGames.length > 0 ? (
        <section
          aria-label="Danh sách 20 trò chơi lịch sử"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
        >
          {filteredGames.map((game) => (
            <GameCard
              key={game.id}
              game={game}
              stats={statsMap[game.id]}
              onStart={handleStartGame}
            />
          ))}
        </section>
      ) : (
        <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center space-y-3">
          <p className="font-serif text-xl font-bold text-[#142644]">
            Không tìm thấy trò chơi phù hợp với bộ lọc hiện tại
          </p>
          <p className="text-sm text-slate-600">
            Hãy thử đặt lại bộ lọc để xem toàn bộ 20 trò chơi lịch sử lớp 10 – 11 – 12.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#142644] text-white text-sm font-semibold cursor-pointer"
          >
            Xem toàn bộ 20 trò chơi
          </button>
        </div>
      )}

      {/* 5. Collapsible 20/20 Acceptance Audit Table */}
      <section className="bg-white border border-[#795C3A]/20 rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAuditTable((s) => !s)}
          className="w-full px-5 py-4 flex flex-wrap items-center justify-between gap-3 hover:bg-[#F8F6F0]/70 transition-colors cursor-pointer"
        >
          <div className="text-left">
            <h2 className="font-serif text-lg font-bold text-[#142644]">
              Bảng kiểm kê & Nghiệm thu chi tiết 20/20 trò chơi lịch sử
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Tra cứu đầy đủ khối lớp, cơ chế tương tác riêng, luật tính điểm, ảnh đại diện độc lập và kỷ lục của từng trò chơi.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#142644]">
            {showAuditTable ? 'Ẩn bảng kiểm kê' : 'Mở bảng kiểm kê 20/20'}
            {showAuditTable ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {showAuditTable && (
          <div className="border-t border-stone-200 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#142644] text-white">
                  <th className="py-3 px-4 font-semibold">#</th>
                  <th className="py-3 px-4 font-semibold">Tên trò chơi</th>
                  <th className="py-3 px-4 font-semibold">Khối</th>
                  <th className="py-3 px-4 font-semibold">Dạng tương tác</th>
                  <th className="py-3 px-4 font-semibold">Mức độ</th>
                  <th className="py-3 px-4 font-semibold">Cách tính điểm</th>
                  <th className="py-3 px-4 font-semibold">Kỷ lục</th>
                  <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {GAMES_CATALOG.map((g) => {
                  const st = statsMap[g.id];
                  return (
                    <tr key={g.id} className="hover:bg-[#F8F6F0]/70">
                      <td className="py-3 px-4 font-bold text-[#B28A43] tabular-nums">
                        {g.number < 10 ? `0${g.number}` : g.number}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#142644]">{g.title}</p>
                        <p className="text-xs text-slate-500">{g.topicLabel}</p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-700">
                        Lớp {g.grades.join('–')}
                      </td>
                      <td className="py-3 px-4 text-slate-700">{g.gameTypeLabel}</td>
                      <td className="py-3 px-4 whitespace-nowrap text-[#795C3A] font-medium">
                        {DIFFICULTY_LABELS[g.difficulty]}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-xs">{g.scoringSummary}</td>
                      <td className="py-3 px-4 whitespace-nowrap tabular-nums">
                        {st && st.playCount > 0 ? (
                          <span className="font-bold text-emerald-700">
                            {st.bestScore}/{st.maxScore}đ ({st.stars}★)
                          </span>
                        ) : (
                          <span className="text-slate-400">Chưa chơi</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleStartGame(g)}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#142644] hover:bg-[#1e3761] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 text-[#E8CB91]" />
                          Chơi
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
