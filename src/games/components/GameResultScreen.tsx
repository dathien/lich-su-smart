import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  LayoutGrid,
  RotateCcw,
  Star,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { GameDefinition } from '../gamesCatalog';
import {
  GameScoreManager,
  type GameBadgeDefinition,
  type GameResultPayload,
} from '../gameEngine';

export function GameResultScreen({
  game,
  result,
  unlockedBadges,
  nextGame,
  onReplay,
  onNextGame,
  onExit,
}: {
  game: GameDefinition;
  result: GameResultPayload;
  unlockedBadges: GameBadgeDefinition[];
  nextGame?: GameDefinition;
  onReplay: () => void;
  onNextGame?: () => void;
  onExit: () => void;
}) {
  const accuracy = GameScoreManager.computeAccuracy(
    result.correctCount,
    result.wrongCount,
    result.score,
    result.maxScore,
  );
  const stars = GameScoreManager.computeStars(result.score, result.maxScore);
  const wrongItems = result.reviewItems.filter((i) => !i.isCorrect);
  const rightItems = result.reviewItems.filter((i) => i.isCorrect);

  return (
    <div className="bg-white border border-[#795C3A]/25 rounded-2xl overflow-hidden max-w-4xl mx-auto shadow-sm hs-pop">
      {/* Header Banner */}
      <div className="bg-[#142644] text-white p-6 sm:p-8 text-center space-y-4">
        <div className="flex items-center justify-center gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center transition-transform ${
                s <= stars
                  ? 'bg-[#B28A43]/25 border-[#E8CB91] scale-105'
                  : 'bg-white/5 border-white/20 opacity-50'
              }`}
            >
              <Star
                className={`w-7 h-7 ${
                  s <= stars ? 'text-[#E8CB91] fill-[#E8CB91]' : 'text-slate-400'
                }`}
              />
            </div>
          ))}
        </div>

        <div>
          <p className="text-sm font-semibold text-[#E8CB91]">
            Kết quả hoàn thành · Trò chơi #{game.number}
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold mt-1">{game.title}</h2>
        </div>

        {/* 4 Key KPI Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto pt-2">
          <div className="bg-white/10 border border-white/15 rounded-xl p-3.5 tabular-nums">
            <Trophy className="w-5 h-5 text-[#E8CB91] mx-auto mb-1" />
            <p className="text-xs text-slate-300">Điểm tổng kết</p>
            <p className="text-2xl font-bold text-white">
              {Math.round(result.score)}
              <span className="text-sm font-normal text-slate-300">/{result.maxScore}</span>
            </p>
          </div>
          <div className="bg-white/10 border border-white/15 rounded-xl p-3.5 tabular-nums">
            <CheckCircle2 className="w-5 h-5 text-[#22C55E] mx-auto mb-1" />
            <p className="text-xs text-slate-300">Tỉ lệ chính xác</p>
            <p className="text-2xl font-bold text-white">{accuracy}%</p>
          </div>
          <div className="bg-white/10 border border-white/15 rounded-xl p-3.5 tabular-nums">
            <Clock className="w-5 h-5 text-[#E8CB91] mx-auto mb-1" />
            <p className="text-xs text-slate-300">Thời gian</p>
            <p className="text-lg sm:text-xl font-bold text-white mt-0.5">
              {GameScoreManager.formatDuration(result.durationSec)}
            </p>
          </div>
          <div className="bg-white/10 border border-white/15 rounded-xl p-3.5 tabular-nums">
            <Flame className="w-5 h-5 text-[#E8CB91] mx-auto mb-1" />
            <p className="text-xs text-slate-300">Chuỗi đúng cao nhất</p>
            <p className="text-2xl font-bold text-white">{result.bestStreak}</p>
          </div>
        </div>

        {/* Classroom team final tally if present */}
        {result.teamScores && (
          <div className="max-w-md mx-auto bg-white/10 border border-[#E8CB91]/50 rounded-xl p-4 flex items-center justify-around text-base font-bold tabular-nums">
            <span>Đội A: {result.teamScores.teamA} điểm</span>
            <span className="text-[#E8CB91]">vs</span>
            <span>Đội B: {result.teamScores.teamB} điểm</span>
          </div>
        )}
      </div>

      {/* Body: Badges + Detailed Review */}
      <div className="p-6 sm:p-8 space-y-6 bg-[#F8F6F0]">
        {/* Earned badges */}
        {unlockedBadges.length > 0 && (
          <div className="bg-white border border-[#B28A43]/35 rounded-2xl p-5 space-y-3">
            <p className="text-sm font-bold text-[#142644] flex items-center gap-2">
              <Award className="w-5 h-5 text-[#B28A43]" />
              Huy hiệu lịch sử đã đạt được ({unlockedBadges.length})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {unlockedBadges.map((b) => (
                <div
                  key={b.id}
                  className="p-3 rounded-xl bg-[#F8F6F0] border border-[#B28A43]/30 flex items-start gap-2.5"
                >
                  <Award className="w-5 h-5 text-[#B28A43] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-[#142644]">{b.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{b.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Itemized Review */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif text-xl font-bold text-[#142644]">
              Tổng kết & Giải thích kiến thức ({rightItems.length} đúng · {wrongItems.length} cần ôn lại)
            </h3>
            <span className="text-sm text-slate-600">
              Điểm số đã lưu vào lịch sử học tập trên thiết bị
            </span>
          </div>

          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {result.reviewItems.map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                className={`p-4 rounded-xl border bg-white space-y-1.5 ${
                  item.isCorrect ? 'border-[#22C55E]/45' : 'border-[#EF4444]/45'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {item.isCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-[#22C55E] shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-base font-bold text-[#142644]">{item.prompt}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
                      <span className={item.isCorrect ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
                        Bạn chọn: {item.userAnswer}
                      </span>
                      {!item.isCorrect && (
                        <span className="text-emerald-700 font-semibold">
                          Đáp án đúng: {item.correctAnswer}
                        </span>
                      )}
                    </div>
                    <p className="text-[15px] text-slate-700 leading-relaxed pt-0.5">
                      <strong className="text-[#795C3A]">Giải thích:</strong> {item.explanation}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onReplay}
            className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#142644] hover:bg-[#1e3761] text-white text-base font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 text-[#E8CB91]" />
            Chơi lại
          </button>

          {nextGame && onNextGame && (
            <button
              type="button"
              onClick={onNextGame}
              className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#B28A43] hover:bg-[#9c7634] text-white text-base font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              Thử thách tiếp theo: #{nextGame.number} {nextGame.title}
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onExit}
            className="min-h-[46px] px-5 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-[#142644] text-base font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LayoutGrid className="w-4 h-4 text-[#795C3A]" />
            Quay về danh mục
          </button>
        </div>
      </div>
    </div>
  );
}
