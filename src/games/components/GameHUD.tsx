import { useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flag,
  HelpCircle,
  Lightbulb,
  Maximize2,
  Minimize2,
  RotateCcw,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { GameDefinition } from '../gamesCatalog';
import { GameAudioManager, type GamePlayMode } from '../gameEngine';

export interface GameHUDProps {
  game: GameDefinition;
  playMode: GamePlayMode;
  score: number;
  maxScore: number;
  roundLabel: string;
  progressPercent: number;
  timerSeconds?: number | null;
  streak?: number;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onExit: () => void;
  onRestart: () => void;
  onHint?: () => void;
  hintDisabled?: boolean;
  hintLabel?: string;
  onCheck?: () => void;
  checkLabel?: string;
  checkDisabled?: boolean;
  onNext?: () => void;
  nextLabel?: string;
  showNext?: boolean;
  onFinishEarly?: () => void;
  // Classroom team support
  activeTeam?: 'A' | 'B';
  teamScores?: { teamA: number; teamB: number };
  onSwitchTeam?: (team: 'A' | 'B') => void;
  children: ReactNode;
}

const MODE_LABELS: Record<GamePlayMode, string> = {
  study: 'Học tập cá nhân',
  challenge: 'Chế độ Thử thách',
  classroom: 'Trình chiếu lớp học',
};

export function GameHUD({
  game,
  playMode,
  score,
  maxScore,
  roundLabel,
  progressPercent,
  timerSeconds,
  streak = 0,
  isFullscreen,
  onToggleFullscreen,
  onExit,
  onRestart,
  onHint,
  hintDisabled = false,
  hintLabel = 'Gợi ý',
  onCheck,
  checkLabel = 'Kiểm tra',
  checkDisabled = false,
  onNext,
  nextLabel = 'Tiếp tục',
  showNext = false,
  onFinishEarly,
  activeTeam = 'A',
  teamScores,
  onSwitchTeam,
  children,
}: GameHUDProps) {
  const [soundOn, setSoundOn] = useState(() => GameAudioManager.isEnabled());
  const [showGuide, setShowGuide] = useState(false);

  const toggleSound = () => {
    const next = !soundOn;
    GameAudioManager.setEnabled(next);
    setSoundOn(next);
  };

  const isPresentation = playMode === 'classroom';

  return (
    <div
      className={`bg-[#F8F6F0] border border-[#795C3A]/25 rounded-2xl overflow-hidden flex flex-col ${
        isFullscreen ? 'min-h-screen rounded-none border-0' : ''
      }`}
    >
      {/* ZONE A: TOP INFORMATION BAR */}
      <header className="bg-[#142644] text-white px-4 sm:px-6 py-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onExit}
              aria-label="Quay lại danh mục trò chơi"
              className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center gap-1.5 text-base font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="hidden sm:inline">Danh mục</span>
            </button>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-medium text-[#E8CB91] truncate">
                Trò chơi #{game.number} · {MODE_LABELS[playMode]} · {roundLabel}
              </p>
              <h1
                className={`font-serif font-bold text-white leading-tight truncate ${
                  isPresentation ? 'text-2xl sm:text-4xl' : 'text-xl sm:text-[28px]'
                }`}
              >
                {game.title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
            {/* Timer if active */}
            {timerSeconds !== undefined && timerSeconds !== null && (
              <div
                className={`px-3.5 py-2 rounded-xl border flex items-center gap-1.5 font-bold tabular-nums ${
                  timerSeconds <= 15
                    ? 'bg-[#EF4444]/20 border-[#EF4444] text-red-100'
                    : 'bg-white/10 border-[#E8CB91]/40 text-[#E8CB91]'
                } text-lg sm:text-xl`}
              >
                <Clock className="w-5 h-5" />
                <span>{timerSeconds}s</span>
              </div>
            )}

            {/* Streak indicator */}
            {streak >= 2 && (
              <div className="px-3 py-2 rounded-xl bg-[#B28A43]/25 border border-[#E8CB91]/60 text-[#E8CB91] font-bold text-base tabular-nums whitespace-nowrap">
                Chuỗi ×{streak}
              </div>
            )}

            {/* Live Score */}
            <div className="px-4 py-1.5 rounded-xl bg-white/10 border border-[#E8CB91]/40 text-right tabular-nums">
              <span className="block text-[11px] text-[#E8CB91] font-medium leading-none">Điểm số</span>
              <span className="text-xl sm:text-2xl font-bold text-white leading-tight">
                {Math.round(score)}
                <span className="text-sm font-normal text-slate-300">/{maxScore}</span>
              </span>
            </div>

            {/* Audio toggle */}
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundOn ? 'Tắt âm thanh hiệu ứng' : 'Bật âm thanh hiệu ứng'}
              title={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              {soundOn ? <Volume2 className="w-5 h-5 text-[#E8CB91]" /> : <VolumeX className="w-5 h-5 text-slate-300" />}
            </button>

            {/* Fullscreen toggle */}
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Thu nhỏ màn hình' : 'Toàn màn hình'}
              title={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-5 h-5 text-[#E8CB91]" /> : <Maximize2 className="w-5 h-5 text-[#E8CB91]" />}
            </button>
          </div>
        </div>

        {/* Classroom Team Scoreboard Strip (only in classroom presentation mode) */}
        {playMode === 'classroom' && teamScores && onSwitchTeam && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/15">
            <div className="flex items-center gap-2 text-sm text-[#E8CB91] font-semibold">
              <Users className="w-4 h-4" />
              <span>Điều khiển đội chơi trên thiết bị giáo viên:</span>
            </div>
            <div className="flex items-center gap-2">
              {(['A', 'B'] as const).map((t) => {
                const isAct = activeTeam === t;
                const val = t === 'A' ? teamScores.teamA : teamScores.teamB;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onSwitchTeam(t)}
                    className={`min-h-[44px] px-4 py-1.5 rounded-xl border text-base font-bold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                      isAct
                        ? 'bg-[#E8CB91] text-[#142644] border-[#E8CB91]'
                        : 'bg-white/10 text-white border-white/25 hover:bg-white/20'
                    }`}
                  >
                    Đội {t}: {val}đ {isAct ? '· Lượt đang chơi' : ''}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Dynamic Progress Bar */}
        <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#B28A43] via-[#E8CB91] to-[#22C55E] transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
          />
        </div>
      </header>

      {/* ZONE B: MAIN INTERACTION STAGE */}
      <main
        className={`flex-1 p-4 sm:p-6 lg:p-8 ${
          isPresentation ? 'text-xl leading-relaxed' : 'text-base'
        }`}
      >
        {children}
      </main>

      {/* ZONE C: STANDARDIZED BOTTOM CONTROL BAR */}
      <footer className="bg-white border-t border-[#795C3A]/20 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 bg-[#F8F6F0] hover:border-[#B28A43] text-[#142644] text-base font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <HelpCircle className="w-4 h-4 text-[#B28A43]" />
            Hướng dẫn
          </button>

          {onHint && (
            <button
              type="button"
              onClick={onHint}
              disabled={hintDisabled}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#B28A43]/60 bg-[#E8CB91]/25 hover:bg-[#E8CB91]/45 disabled:opacity-45 disabled:cursor-not-allowed text-[#142644] text-base font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Lightbulb className="w-4 h-4 text-[#795C3A]" />
              {hintLabel}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onCheck && !showNext && (
            <button
              type="button"
              onClick={onCheck}
              disabled={checkDisabled}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#142644] hover:bg-[#1e3761] disabled:opacity-45 disabled:cursor-not-allowed text-white text-base font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 className="w-4 h-4 text-[#E8CB91]" />
              {checkLabel}
            </button>
          )}

          {showNext && onNext && (
            <button
              type="button"
              onClick={onNext}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#22C55E] hover:bg-emerald-600 text-white text-base font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              {nextLabel}
              <ChevronRight className="w-5 h-5" />
            </button>
          )}

          <button
            type="button"
            onClick={onRestart}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 bg-white hover:bg-[#F8F6F0] text-[#142644] text-base font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 text-[#795C3A]" />
            Làm lại
          </button>

          {onFinishEarly && (
            <button
              type="button"
              onClick={onFinishEarly}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 bg-white hover:border-[#EF4444] hover:text-[#EF4444] text-slate-700 text-base font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Flag className="w-4 h-4" />
              Kết thúc
            </button>
          )}
        </div>
      </footer>

      {/* Guide Modal */}
      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="bg-white border border-[#B28A43]/40 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#B28A43]">Luật chơi & Cách tính điểm</p>
                <h2 className="font-serif text-2xl font-bold text-[#142644] mt-0.5">{game.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Đóng hướng dẫn"
                className="min-w-[44px] min-h-[44px] rounded-xl border border-stone-200 flex items-center justify-center text-slate-600 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-base text-slate-700 leading-relaxed">{game.rulesSummary}</p>
            <div className="p-4 rounded-xl bg-[#F8F6F0] border border-[#B28A43]/30 text-[15px] text-[#142644]">
              <strong>Quy tắc tính điểm:</strong> {game.scoringSummary}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#142644] text-white text-base font-semibold hover:bg-[#1e3761] cursor-pointer"
              >
                Đã hiểu, tiếp tục chơi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
