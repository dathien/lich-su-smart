import {
  Clock,
  Columns2,
  Compass,
  Filter,
  Gem,
  Grid3X3,
  History,
  Landmark,
  Layers,
  Link2,
  Map as MapIcon,
  MapPin,
  Play,
  Puzzle,
  Scale,
  ScrollText,
  SearchCheck,
  Star,
  Timer,
  Trophy,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import { DIFFICULTY_LABELS, type GameDefinition } from '../gamesCatalog';
import type { GamePersonalStats } from '../gameEngine';
import { GameCoverArt } from './GameCoverArt';

const ICON_MAP: Record<GameDefinition['iconKey'], typeof Trophy> = {
  user: UserCheck,
  gem: Gem,
  link: Link2,
  clock_history: History,
  map: MapIcon,
  grid: Grid3X3,
  layers: Layers,
  users: Users,
  timer: Timer,
  landmark: Landmark,
  scroll: ScrollText,
  compass: Compass,
  puzzle: Puzzle,
  scale: Scale,
  zap: Zap,
  filter: Filter,
  columns: Columns2,
  search: SearchCheck,
  mappin: MapPin,
  trophy: Trophy,
};

export function GameCard({
  game,
  stats,
  onStart,
}: {
  game: GameDefinition;
  stats?: GamePersonalStats;
  onStart: (game: GameDefinition) => void;
}) {
  const Icon = ICON_MAP[game.iconKey] ?? Trophy;
  const hasPlayed = Boolean(stats && stats.playCount > 0);
  const stars = stats?.stars ?? 0;
  const progressPct = stats?.bestAccuracy ?? 0;

  return (
    <article className="group bg-white border border-[#795C3A]/20 hover:border-[#B28A43] rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      <div>
        <GameCoverArt game={game} className="h-44 w-full" />

        <div className="p-5 space-y-3">
          {/* Unboxed clean metadata line (zero pills) */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-[#795C3A]">
            <span>Lớp {game.grades.join('–')}</span>
            <span aria-hidden="true">·</span>
            <span>{DIFFICULTY_LABELS[game.difficulty]}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              {game.estimatedMin} phút
            </span>
          </div>

          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F8F6F0] border border-[#B28A43]/35 text-[#142644] flex items-center justify-center shrink-0 mt-0.5">
              <Icon className="w-4 h-4 text-[#B28A43]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-lg font-bold text-[#142644] leading-snug group-hover:text-[#795C3A] transition-colors">
                {game.title}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {game.topicLabel} · {game.gameTypeLabel}
              </p>
            </div>
          </div>

          <p className="text-[15px] text-slate-600 leading-relaxed line-clamp-2">
            {game.subtitle}
          </p>
        </div>
      </div>

      <div className="px-5 pb-5 pt-2 space-y-3.5 border-t border-stone-100">
        {/* Star rating + Best Score + Progress */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-0.5" aria-label={`Đạt ${stars} trên 3 sao`}>
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-4 h-4 ${
                    s <= stars
                      ? 'text-[#B28A43] fill-[#E8CB91]'
                      : 'text-stone-300'
                  }`}
                />
              ))}
            </div>
            <span className="font-semibold text-[#142644] tabular-nums">
              {hasPlayed
                ? `Cao nhất: ${stats!.bestScore}/${stats!.maxScore}đ (${progressPct}%)`
                : 'Chưa chinh phục'}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-stone-200/80 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#B28A43] to-[#142644] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onStart(game)}
          className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#142644] hover:bg-[#1e3761] text-white text-base font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Play className="w-4 h-4 text-[#E8CB91] fill-[#E8CB91]" />
          {hasPlayed ? 'Chơi tiếp' : 'Bắt đầu'}
        </button>
      </div>
    </article>
  );
}
