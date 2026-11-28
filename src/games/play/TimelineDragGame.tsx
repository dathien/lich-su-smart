import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Compass,
  GripVertical,
  History,
  XCircle,
} from 'lucide-react';
import type { GameDefinition } from '../gamesCatalog';
import {
  GameAudioManager,
  shuffleArray,
  type GamePlayMode,
  type GameResultPayload,
  type GameReviewItem,
} from '../gameEngine';
import { TIMELINE_EVENTS } from '../../data/timelineData';
import type { TimelineEvent } from '../../types/history';
import { GameHUD } from '../components/GameHUD';

export function TimelineDragGame({
  game,
  playMode,
  isFullscreen,
  onToggleFullscreen,
  onExit,
  onComplete,
}: {
  game: GameDefinition;
  playMode: GamePlayMode;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onExit: () => void;
  onComplete: (result: GameResultPayload) => void;
}) {
  const isTimeJourney = game.id === 'g12-hanh-trinh-xuyen-thoi-gian';
  const [seed, setSeed] = useState(0);

  const trueOrder = useMemo<TimelineEvent[]>(() => {
    let pool: TimelineEvent[];
    if (isTimeJourney) {
      // Pick 5 spanning distinct historical eras (Ancient -> Medieval -> Early Modern -> Modern -> Contemporary)
      const sortedAll = [...TIMELINE_EVENTS].sort((a, b) => a.year - b.year);
      const step = Math.max(1, Math.floor(sortedAll.length / 5));
      const picked: TimelineEvent[] = [];
      for (let i = 0; i < 5; i++) {
        const idx = Math.min(sortedAll.length - 1, i * step + (seed % Math.max(1, step)));
        if (!picked.some((p) => p.id === sortedAll[idx].id)) {
          picked.push(sortedAll[idx]);
        }
      }
      pool = picked.length === 5 ? picked : sortedAll.slice(0, 5);
    } else {
      const vnEvents = TIMELINE_EVENTS.filter((e) => e.scope === 'vietnam');
      const source = vnEvents.length >= 5 ? vnEvents : TIMELINE_EVENTS;
      // Ensure 5 distinct years so chronological ordering is unambiguous!
      const uniqueYearEvents: TimelineEvent[] = [];
      const seenYears = new Set<number>();
      for (const ev of shuffleArray(source)) {
        if (!seenYears.has(ev.year)) {
          seenYears.add(ev.year);
          uniqueYearEvents.push(ev);
          if (uniqueYearEvents.length === 5) break;
        }
      }
      pool = uniqueYearEvents;
    }
    return [...pool].sort((a, b) => a.year - b.year);
  }, [isTimeJourney, seed]);

  const [cards, setCards] = useState<TimelineEvent[]>(() => {
    const shuf = shuffleArray(trueOrder);
    // Avoid accidentally starting already 100% sorted
    if (shuf.every((e, i) => e.id === trueOrder[i]?.id) && shuf.length > 1) {
      [shuf[0], shuf[1]] = [shuf[1], shuf[0]];
    }
    return shuf;
  });

  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [hintedIds, setHintedIds] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [startTime, setStartTime] = useState(() => Date.now());
  const [activeTeam, setActiveTeam] = useState<'A' | 'B'>('A');
  const [teamScores, setTeamScores] = useState({ teamA: 0, teamB: 0 });

  useEffect(() => {
    const nextShuf = shuffleArray(trueOrder);
    if (nextShuf.every((e, i) => e.id === trueOrder[i]?.id) && nextShuf.length > 1) {
      [nextShuf[0], nextShuf[1]] = [nextShuf[1], nextShuf[0]];
    }
    setCards(nextShuf);
  }, [trueOrder]);

  const handleRestart = () => {
    setSeed((s) => s + 1);
    setHintedIds([]);
    setChecked(false);
    setScore(0);
    setStartTime(Date.now());
  };

  const moveCard = (from: number, to: number) => {
    if (checked || from === to || to < 0 || to >= cards.length) return;
    GameAudioManager.playFlip();
    const next = [...cards];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setCards(next);
  };

  const handleHint = () => {
    if (checked) return;
    const unhinted = cards.find((c) => !hintedIds.includes(c.id));
    if (!unhinted) return;
    GameAudioManager.playReveal();
    setHintedIds((prev) => [...prev, unhinted.id]);
  };

  const handleCheck = () => {
    if (checked) return;
    const okCount = cards.filter((c, i) => c.id === trueOrder[i]?.id).length;
    const computedScore = okCount * 20;
    setScore(computedScore);
    setChecked(true);
    if (okCount === cards.length) GameAudioManager.playVictory();
    else if (okCount >= 3) GameAudioManager.playCorrect();
    else GameAudioManager.playWrong();

    if (playMode === 'classroom') {
      setTeamScores((ts) => ({
        teamA: activeTeam === 'A' ? ts.teamA + computedScore : ts.teamA,
        teamB: activeTeam === 'B' ? ts.teamB + computedScore : ts.teamB,
      }));
    }
  };

  const handleComplete = () => {
    const durationSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    const okCount = cards.filter((c, i) => c.id === trueOrder[i]?.id).length;
    const reviewItems: GameReviewItem[] = trueOrder.map((ev, idx) => {
      const placed = cards[idx];
      const ok = placed?.id === ev.id;
      return {
        id: ev.id,
        prompt: `Vị trí số ${idx + 1} trên trục thời gian`,
        userAnswer: placed ? `${placed.title} (${placed.yearDisplay})` : '—',
        correctAnswer: `${ev.title} (${ev.yearDisplay})`,
        isCorrect: ok,
        explanation: `${ev.summary} ${ev.significance}`,
      };
    });
    onComplete({
      score,
      maxScore: trueOrder.length * 20,
      correctCount: okCount,
      wrongCount: trueOrder.length - okCount,
      bestStreak: okCount,
      durationSec,
      reviewItems,
      teamScores: playMode === 'classroom' ? teamScores : undefined,
    });
  };

  const isPresentation = playMode === 'classroom';

  return (
    <GameHUD
      game={game}
      playMode={playMode}
      score={score}
      maxScore={trueOrder.length * 20}
      roundLabel={isTimeJourney ? '5 Trạm xuyên thời gian' : 'Trục 5 mốc biên niên sử'}
      progressPercent={checked ? 100 : 35}
      isFullscreen={isFullscreen}
      onToggleFullscreen={onToggleFullscreen}
      onExit={onExit}
      onRestart={handleRestart}
      onHint={handleHint}
      hintDisabled={checked || hintedIds.length >= 2}
      hintLabel={`Hé lộ niên đại (${hintedIds.length}/2)`}
      onCheck={handleCheck}
      checkLabel="Kiểm tra trình tự"
      showNext={checked}
      onNext={handleComplete}
      nextLabel="Xem tổng kết & lưu điểm"
      activeTeam={activeTeam}
      teamScores={teamScores}
      onSwitchTeam={setActiveTeam}
    >
      <div className="space-y-6 max-w-4xl mx-auto">
        {/* Visual Header Prompt */}
        <div className="bg-white border border-[#B28A43]/35 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {isTimeJourney ? (
              <Compass className="w-6 h-6 text-[#B28A43] shrink-0" />
            ) : (
              <History className="w-6 h-6 text-[#B28A43] shrink-0" />
            )}
            <div>
              <h2 className={`font-serif font-bold text-[#142644] ${isPresentation ? 'text-2xl' : 'text-xl'}`}>
                {isTimeJourney
                  ? 'Sắp xếp 5 trạm hành trình từ Cổ đại đến Hiện đại'
                  : 'Kéo thả 5 sự kiện theo đúng trình tự từ sớm nhất (1) đến muộn nhất (5)'}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-0.5">
                Giữ và kéo thẻ sự kiện đến vị trí mong muốn hoặc sử dụng nút mũi tên lên / xuống.
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Drag-and-Drop Chronicle Track */}
        <div className="relative pl-6 sm:pl-10 space-y-3.5">
          {/* Vertical gilded timeline spine */}
          <div
            aria-hidden="true"
            className="absolute left-3 sm:left-5 top-4 bottom-4 w-1 rounded-full bg-gradient-to-b from-[#B28A43] via-[#E8CB91] to-[#142644]"
          />

          {cards.map((ev, idx) => {
            const isRightSlot = checked && ev.id === trueOrder[idx]?.id;
            const isWrongSlot = checked && !isRightSlot;
            const showYear = checked || hintedIds.includes(ev.id);

            return (
              <div
                key={ev.id}
                draggable={!checked}
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverIdx(idx);
                }}
                onDragLeave={() => setDragOverIdx(null)}
                onDrop={() => {
                  if (dragIdx !== null) moveCard(dragIdx, idx);
                  setDragIdx(null);
                  setDragOverIdx(null);
                }}
                onDragEnd={() => {
                  setDragIdx(null);
                  setDragOverIdx(null);
                }}
                className={`relative rounded-2xl border-2 p-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 transition-all ${
                  isRightSlot
                    ? 'bg-emerald-50 border-[#22C55E]'
                    : isWrongSlot
                      ? 'bg-red-50 border-[#EF4444]'
                      : dragOverIdx === idx
                        ? 'bg-[#E8CB91]/25 border-[#B28A43] scale-[1.01]'
                        : 'bg-white border-stone-200 hover:border-[#B28A43] cursor-grab active:cursor-grabbing'
                }`}
              >
                {/* Timeline node marker */}
                <div
                  className={`absolute -left-[22px] sm:-left-[30px] w-8 h-8 rounded-full border-2 flex items-center justify-center font-bold text-sm tabular-nums ${
                    isRightSlot
                      ? 'bg-[#22C55E] border-white text-white'
                      : isWrongSlot
                        ? 'bg-[#EF4444] border-white text-white'
                        : 'bg-[#142644] border-[#E8CB91] text-[#E8CB91]'
                  }`}
                >
                  {idx + 1}
                </div>

                <div className="flex items-start gap-3 min-w-0 flex-1">
                  {!checked && <GripVertical className="w-5 h-5 text-slate-400 shrink-0 mt-1" />}
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-[#795C3A]">
                      <span>{isTimeJourney ? `Trạm ${idx + 1}` : `Mốc #${idx + 1}`}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ev.locationName || ev.period}</span>
                      {showYear && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#142644] font-bold">{ev.yearDisplay}</span>
                        </>
                      )}
                    </div>
                    <h3 className={`font-bold text-[#142644] leading-snug ${isPresentation ? 'text-2xl' : 'text-lg sm:text-xl'}`}>
                      {ev.title}
                    </h3>
                    <p className="text-[15px] text-slate-600 line-clamp-2">{ev.summary}</p>
                  </div>
                </div>

                {!checked ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveCard(idx, idx - 1)}
                      aria-label={`Đưa ${ev.title} lên trên`}
                      className="min-w-[44px] min-h-[44px] rounded-xl bg-[#F8F6F0] border border-stone-300 hover:border-[#142644] disabled:opacity-35 flex items-center justify-center text-[#142644] cursor-pointer"
                    >
                      <ArrowUp className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === cards.length - 1}
                      onClick={() => moveCard(idx, idx + 1)}
                      aria-label={`Đưa ${ev.title} xuống dưới`}
                      className="min-w-[44px] min-h-[44px] rounded-xl bg-[#F8F6F0] border border-stone-300 hover:border-[#142644] disabled:opacity-35 flex items-center justify-center text-[#142644] cursor-pointer"
                    >
                      <ArrowDown className="w-5 h-5" />
                    </button>
                  </div>
                ) : (
                  <div className="shrink-0 flex items-center gap-1.5 text-sm font-bold">
                    {isRightSlot ? (
                      <span className="text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-5 h-5" /> Đúng vị trí
                      </span>
                    ) : (
                      <span className="text-rose-700 flex items-center gap-1">
                        <XCircle className="w-5 h-5" /> Đúng ở #{trueOrder.findIndex((t) => t.id === ev.id) + 1}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Auto-sorted Chronological Explanation Reference after Check */}
        {checked && (
          <div className="bg-white border border-[#B28A43]/45 rounded-2xl p-5 space-y-3 hs-pop">
            <h3 className="font-serif text-xl font-bold text-[#142644]">
              Trình tự biên niên sử chuẩn xác (tự động sắp xếp đối chiếu)
            </h3>
            <ol className="space-y-2.5">
              {trueOrder.map((ev, i) => (
                <li key={ev.id} className="p-3.5 rounded-xl bg-[#F8F6F0] border border-stone-200 text-[15px]">
                  <p className="font-bold text-[#142644]">
                    {i + 1}. {ev.yearDisplay} — {ev.title}
                  </p>
                  <p className="text-slate-700 mt-1">{ev.significance}</p>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </GameHUD>
  );
}
