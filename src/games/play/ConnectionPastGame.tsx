import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Link2, Sparkles, UserCheck, XCircle } from 'lucide-react';
import type { GameDefinition } from '../gamesCatalog';
import {
  GameAudioManager,
  shuffleArray,
  type GamePlayMode,
  type GameResultPayload,
  type GameReviewItem,
} from '../gameEngine';
import { TIMELINE_EVENTS } from '../../data/timelineData';
import { HISTORICAL_CHARACTERS } from '../../data/charactersData';
import { GameHUD } from '../components/GameHUD';
import imgDongSon from '../../assets/images/museum_dong_son_drum_1795784435163.jpg';
import imgThangLong from '../../assets/images/hero_thang_long_1795784431159.jpg';
import imgChiLang from '../../assets/images/plate_chi_lang_pass_1795791733680.jpg';
import imgDienBienPhu from '../../assets/images/plate_dien_bien_phu_1795791733887.jpg';
import imgVietnamHeritage from '../../assets/images/hero_vietnam_heritage_1795784433993.jpg';

interface ConnectionPairItem {
  id: string;
  leftTitle: string;
  leftMeta: string;
  rightText: string;
  explanation: string;
  thumbnailUrl?: string;
}

interface WireCoords {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  status: 'matched' | 'wrong' | 'hint';
}

const EVENT_THUMBS = [
  imgDongSon,
  imgThangLong,
  imgChiLang,
  imgDienBienPhu,
  imgVietnamHeritage,
];

function buildCurvedPath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = Math.max(48, Math.abs(x2 - x1) * 0.48);
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
}

export function ConnectionPastGame({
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
  const isCharacterMode = game.id === 'g08-noi-nhan-vat-su-kien';
  const [roundSeed, setRoundSeed] = useState(0);

  const pairs = useMemo<ConnectionPairItem[]>(() => {
    if (isCharacterMode) {
      const pool = shuffleArray(HISTORICAL_CHARACTERS).slice(0, 5);
      return pool.map((c) => ({
        id: c.id,
        leftTitle: c.name,
        leftMeta: `${c.period} · ${c.years}`,
        rightText: c.contributions[0],
        explanation: `${c.name} (${c.years}): ${c.historicalRole}`,
      }));
    }
    const vnPool = TIMELINE_EVENTS.filter((e) => e.scope === 'vietnam');
    const chosen = shuffleArray(vnPool.length >= 5 ? vnPool : TIMELINE_EVENTS).slice(0, 5);
    return chosen.map((ev, idx) => ({
      id: ev.id,
      leftTitle: ev.title,
      leftMeta: ev.locationName || ev.period,
      rightText: ev.yearDisplay,
      explanation: `${ev.title} (${ev.yearDisplay}): ${ev.significance}`,
      thumbnailUrl: EVENT_THUMBS[idx % EVENT_THUMBS.length],
    }));
  }, [isCharacterMode, roundSeed]);

  const [leftOrder, setLeftOrder] = useState<ConnectionPairItem[]>([]);
  const [rightOrder, setRightOrder] = useState<ConnectionPairItem[]>([]);
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongFlash, setWrongFlash] = useState<{ leftId: string; rightId: string } | null>(null);
  const [hintPairId, setHintPairId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [startTime, setStartTime] = useState(() => Date.now());
  const [activeTeam, setActiveTeam] = useState<'A' | 'B'>('A');
  const [teamScores, setTeamScores] = useState({ teamA: 0, teamB: 0 });
  const [reviewLog, setReviewLog] = useState<GameReviewItem[]>([]);
  const [finishedLock, setFinishedLock] = useState(false);

  // Drag-to-connect live pointer wire state
  const [dragWire, setDragWire] = useState<{
    leftId: string;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const leftPortRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const rightPortRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [wires, setWires] = useState<WireCoords[]>([]);
  const [boardSize, setBoardSize] = useState({ width: 1, height: 1 });

  // Reset state when roundSeed changes
  useEffect(() => {
    setLeftOrder(shuffleArray(pairs));
    setRightOrder(shuffleArray(pairs));
    setSelectedLeftId(null);
    setMatchedIds([]);
    setWrongFlash(null);
    setHintPairId(null);
    setScore(0);
    setMistakes(0);
    setStreak(0);
    setBestStreak(0);
    setStatusMsg(null);
    setReviewLog([]);
    setFinishedLock(false);
    setStartTime(Date.now());
  }, [pairs]);

  const recalcWires = useCallback(() => {
    const board = boardRef.current;
    if (!board) return;
    const rect = board.getBoundingClientRect();
    setBoardSize({ width: Math.max(1, rect.width), height: Math.max(1, rect.height) });

    const getCenter = (el: HTMLElement | null) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: r.left - rect.left + r.width / 2,
        y: r.top - rect.top + r.height / 2,
      };
    };

    const next: WireCoords[] = [];
    for (const id of matchedIds) {
      const a = getCenter(leftPortRefs.current[id]);
      const b = getCenter(rightPortRefs.current[id]);
      if (a && b) next.push({ id: `m-${id}`, x1: a.x, y1: a.y, x2: b.x, y2: b.y, status: 'matched' });
    }
    if (wrongFlash) {
      const a = getCenter(leftPortRefs.current[wrongFlash.leftId]);
      const b = getCenter(rightPortRefs.current[wrongFlash.rightId]);
      if (a && b) next.push({ id: 'wrong-wire', x1: a.x, y1: a.y, x2: b.x, y2: b.y, status: 'wrong' });
    }
    if (hintPairId && !matchedIds.includes(hintPairId)) {
      const a = getCenter(leftPortRefs.current[hintPairId]);
      const b = getCenter(rightPortRefs.current[hintPairId]);
      if (a && b) next.push({ id: 'hint-wire', x1: a.x, y1: a.y, x2: b.x, y2: b.y, status: 'hint' });
    }
    setWires(next);
  }, [matchedIds, wrongFlash, hintPairId]);

  useLayoutEffect(() => {
    recalcWires();
    const raf = requestAnimationFrame(recalcWires);
    return () => cancelAnimationFrame(raf);
  }, [recalcWires, leftOrder, rightOrder, isFullscreen]);

  useEffect(() => {
    const board = boardRef.current;
    const ro = board ? new ResizeObserver(() => recalcWires()) : null;
    if (board && ro) ro.observe(board);

    const onResizeOrScroll = () => recalcWires();
    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, true);
    document.addEventListener('fullscreenchange', onResizeOrScroll);

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll, true);
      document.removeEventListener('fullscreenchange', onResizeOrScroll);
    };
  }, [recalcWires]);

  const attemptConnect = useCallback(
    (leftId: string, rightId: string) => {
      if (finishedLock || matchedIds.includes(leftId) || matchedIds.includes(rightId)) return;

      const leftObj = pairs.find((p) => p.id === leftId);
      const rightObj = pairs.find((p) => p.id === rightId);
      if (!leftObj || !rightObj) return;

      if (leftId === rightId) {
        GameAudioManager.playConnect();
        const nextMatched = [...matchedIds, leftId];
        const nextStreak = streak + 1;
        const nextBest = Math.max(bestStreak, nextStreak);
        const nextScore = Math.min(100, Math.max(0, nextMatched.length * 20 - mistakes * 5));

        setMatchedIds(nextMatched);
        setSelectedLeftId(null);
        setHintPairId(null);
        setStreak(nextStreak);
        setBestStreak(nextBest);
        setScore(nextScore);
        if (playMode === 'classroom') {
          setTeamScores((ts) => ({
            teamA: activeTeam === 'A' ? ts.teamA + 20 : ts.teamA,
            teamB: activeTeam === 'B' ? ts.teamB + 20 : ts.teamB,
          }));
        }

        const itemReview: GameReviewItem = {
          id: leftObj.id,
          prompt: leftObj.leftTitle,
          userAnswer: rightObj.rightText,
          correctAnswer: leftObj.rightText,
          isCorrect: true,
          explanation: leftObj.explanation,
        };
        const updatedLog = [...reviewLog.filter((r) => r.id !== leftObj.id), itemReview];
        setReviewLog(updatedLog);
        setStatusMsg(`Chính xác! ${leftObj.leftTitle} ↔ ${leftObj.rightText}`);

        if (nextMatched.length === pairs.length) {
          setFinishedLock(true);
          GameAudioManager.playVictory();
          const durationSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
          window.setTimeout(() => {
            onComplete({
              score: Math.max(20, nextScore),
              maxScore: pairs.length * 20,
              correctCount: pairs.length,
              wrongCount: mistakes,
              bestStreak: nextBest,
              durationSec,
              reviewItems: updatedLog,
              teamScores: playMode === 'classroom' ? teamScores : undefined,
            });
          }, 700);
        }
      } else {
        GameAudioManager.playWrong();
        const nextMistakes = mistakes + 1;
        setMistakes(nextMistakes);
        setStreak(0);
        setScore(Math.max(0, matchedIds.length * 20 - nextMistakes * 5));
        setWrongFlash({ leftId, rightId });
        setStatusMsg(`Chưa khớp! "${leftObj.leftTitle}" không nối với "${rightObj.rightText}". Hãy thử lại.`);
        window.setTimeout(() => {
          setWrongFlash(null);
        }, 680);
      }
    },
    [
      finishedLock,
      matchedIds,
      pairs,
      streak,
      bestStreak,
      mistakes,
      playMode,
      activeTeam,
      reviewLog,
      startTime,
      onComplete,
      teamScores,
    ],
  );

  // Pointer drag wire handlers
  const handleStartDragFromLeft = (leftId: string, e: React.PointerEvent<HTMLButtonElement>) => {
    if (matchedIds.includes(leftId) || finishedLock) return;
    const board = boardRef.current;
    if (!board) return;
    e.preventDefault();
    setSelectedLeftId(leftId);
    const bRect = board.getBoundingClientRect();
    const portRect = e.currentTarget.getBoundingClientRect();
    const x1 = portRect.left - bRect.left + portRect.width / 2;
    const y1 = portRect.top - bRect.top + portRect.height / 2;
    setDragWire({
      leftId,
      x1,
      y1,
      x2: e.clientX - bRect.left,
      y2: e.clientY - bRect.top,
    });
  };

  useEffect(() => {
    if (!dragWire) return;
    const handleMove = (e: PointerEvent) => {
      const board = boardRef.current;
      if (!board) return;
      const bRect = board.getBoundingClientRect();
      setDragWire((prev) =>
        prev
          ? {
              ...prev,
              x2: e.clientX - bRect.left,
              y2: e.clientY - bRect.top,
            }
          : null,
      );
    };

    const handleUp = (e: PointerEvent) => {
      const els = document.elementsFromPoint(e.clientX, e.clientY);
      const rightCard = els.find((el) => el.getAttribute('data-right-card-id'));
      const rightId = rightCard?.getAttribute('data-right-card-id');
      if (rightId) {
        attemptConnect(dragWire.leftId, rightId);
      }
      setDragWire(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [dragWire, attemptConnect]);

  const handleHint = () => {
    const remaining = pairs.find((p) => !matchedIds.includes(p.id));
    if (!remaining) return;
    GameAudioManager.playReveal();
    setHintPairId(remaining.id);
    setSelectedLeftId(remaining.id);
    setStatusMsg(`Gợi ý: Hãy quan sát đường nối mờ vàng đồng gợi mở cặp của "${remaining.leftTitle}".`);
  };

  const handleFinishEarly = () => {
    const durationSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    const fullReview: GameReviewItem[] = pairs.map((p) => {
      const done = matchedIds.includes(p.id);
      return {
        id: p.id,
        prompt: p.leftTitle,
        userAnswer: done ? p.rightText : 'Chưa ghép',
        correctAnswer: p.rightText,
        isCorrect: done,
        explanation: p.explanation,
      };
    });
    onComplete({
      score,
      maxScore: pairs.length * 20,
      correctCount: matchedIds.length,
      wrongCount: pairs.length - matchedIds.length + mistakes,
      bestStreak,
      durationSec,
      reviewItems: fullReview,
      teamScores: playMode === 'classroom' ? teamScores : undefined,
    });
  };

  const isPresentation = playMode === 'classroom';

  return (
    <GameHUD
      game={game}
      playMode={playMode}
      score={score}
      maxScore={pairs.length * 20}
      roundLabel={`Đã nối ${matchedIds.length}/${pairs.length} cặp`}
      progressPercent={(matchedIds.length / pairs.length) * 100}
      streak={streak}
      isFullscreen={isFullscreen}
      onToggleFullscreen={onToggleFullscreen}
      onExit={onExit}
      onRestart={() => setRoundSeed((s) => s + 1)}
      onHint={handleHint}
      hintDisabled={matchedIds.length === pairs.length}
      onFinishEarly={handleFinishEarly}
      activeTeam={activeTeam}
      teamScores={teamScores}
      onSwitchTeam={setActiveTeam}
    >
      <div className="space-y-5">
        {/* Instruction Bar */}
        <div className="bg-white border border-[#B28A43]/35 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[#142644]">
            <Link2 className="w-5 h-5 text-[#B28A43] shrink-0" />
            <p className={isPresentation ? 'text-xl font-medium' : 'text-base font-medium'}>
              {isCharacterMode
                ? 'Kéo dây từ nút tròn bên Nhân vật sang Chiến công tương ứng, hoặc nhấn lần lượt hai thẻ.'
                : 'Kéo dây từ nút tròn bên Sự kiện sang Mốc niên đại tương ứng, hoặc nhấn lần lượt hai thẻ.'}
            </p>
          </div>
          <span className="text-sm font-semibold text-[#795C3A] tabular-nums">
            Số lần nối nhầm: {mistakes}
          </span>
        </div>

        {/* Live Feedback Strip */}
        {statusMsg && (
          <div
            className={`px-4 py-3 rounded-xl border text-base font-semibold flex items-center gap-2 ${
              wrongFlash
                ? 'bg-red-50 border-[#EF4444] text-red-900'
                : 'bg-emerald-50 border-[#22C55E] text-emerald-900'
            }`}
          >
            {wrongFlash ? (
              <XCircle className="w-5 h-5 text-[#EF4444] shrink-0" />
            ) : (
              <Sparkles className="w-5 h-5 text-[#22C55E] shrink-0" />
            )}
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Two-Column Interactive Board with Dynamic SVG Connection Overlay */}
        <div ref={boardRef} className="relative select-none">
          {/* Dynamic SVG Connection Layer */}
          <svg
            width={boardSize.width}
            height={boardSize.height}
            viewBox={`0 0 ${boardSize.width} ${boardSize.height}`}
            className="pointer-events-none absolute inset-0 z-10 overflow-visible hidden md:block"
            aria-hidden="true"
          >
            <defs>
              <filter id="hs-wire-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {wires.map((w) => {
              const d = buildCurvedPath(w.x1, w.y1, w.x2, w.y2);
              const stroke =
                w.status === 'matched'
                  ? '#22C55E'
                  : w.status === 'wrong'
                    ? '#EF4444'
                    : '#B28A43';
              return (
                <g key={w.id}>
                  <path
                    d={d}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={w.status === 'hint' ? 3 : 4}
                    strokeDasharray={w.status === 'hint' ? '7 6' : undefined}
                    strokeLinecap="round"
                    filter={w.status === 'matched' ? 'url(#hs-wire-glow)' : undefined}
                    opacity={w.status === 'hint' ? 0.78 : 0.95}
                  />
                  <circle cx={w.x1} cy={w.y1} r={5} fill={stroke} />
                  <circle cx={w.x2} cy={w.y2} r={5} fill={stroke} />
                </g>
              );
            })}

            {dragWire && (
              <g>
                <path
                  d={buildCurvedPath(dragWire.x1, dragWire.y1, dragWire.x2, dragWire.y2)}
                  fill="none"
                  stroke="#B28A43"
                  strokeWidth={4}
                  strokeDasharray="6 4"
                  strokeLinecap="round"
                  filter="url(#hs-wire-glow)"
                />
                <circle cx={dragWire.x2} cy={dragWire.y2} r={6} fill="#E8CB91" stroke="#142644" strokeWidth={2} />
              </g>
            )}
          </svg>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-20 lg:gap-28 items-stretch">
            {/* LEFT COLUMN: EVENTS OR CHARACTERS */}
            <div className="space-y-3.5 relative z-20">
              <p className="text-sm font-bold text-[#795C3A]">
                {isCharacterMode ? 'Cột 1 · Danh nhân lịch sử' : 'Cột 1 · Sự kiện lịch sử'}
              </p>
              {leftOrder.map((item) => {
                const isMatched = matchedIds.includes(item.id);
                const isSelected = selectedLeftId === item.id;
                const isWrong = wrongFlash?.leftId === item.id;
                const isHint = hintPairId === item.id && !isMatched;

                return (
                  <div
                    key={item.id}
                    className={`relative flex items-center gap-3 rounded-2xl border-2 p-3.5 transition-all ${
                      isMatched
                        ? 'bg-emerald-50/90 border-[#22C55E] text-emerald-950'
                        : isWrong
                          ? 'bg-red-50 border-[#EF4444] hs-shake'
                          : isSelected
                            ? 'bg-[#142644] border-[#B28A43] text-white shadow-md'
                            : isHint
                              ? 'bg-[#E8CB91]/25 border-[#B28A43] text-[#142644]'
                              : 'bg-white border-stone-200 hover:border-[#B28A43] text-[#142644]'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={isMatched}
                      onClick={() => {
                        if (!isMatched) setSelectedLeftId(item.id);
                      }}
                      className="flex-1 text-left flex items-center gap-3 min-h-[56px] cursor-pointer disabled:cursor-default"
                    >
                      {item.thumbnailUrl ? (
                        <img
                          src={item.thumbnailUrl}
                          alt={item.leftTitle}
                          referrerPolicy="no-referrer"
                          className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#B28A43]/40"
                        />
                      ) : (
                        <div
                          className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${
                            isSelected
                              ? 'bg-[#B28A43] border-[#E8CB91] text-[#142644]'
                              : 'bg-[#F8F6F0] border-[#B28A43]/40 text-[#795C3A]'
                          }`}
                        >
                          <UserCheck className="w-6 h-6" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p
                          className={`font-bold leading-snug ${
                            isPresentation ? 'text-2xl' : 'text-lg'
                          }`}
                        >
                          {item.leftTitle}
                        </p>
                        <p
                          className={`text-sm mt-0.5 truncate ${
                            isSelected ? 'text-[#E8CB91]' : 'text-slate-500'
                          }`}
                        >
                          {item.leftMeta}
                        </p>
                      </div>
                    </button>

                    {/* Connection Anchor Port (supports both click & pointer-drag) */}
                    <button
                      ref={(el) => {
                        leftPortRefs.current[item.id] = el;
                      }}
                      type="button"
                      disabled={isMatched}
                      onPointerDown={(e) => handleStartDragFromLeft(item.id, e)}
                      onClick={() => !isMatched && setSelectedLeftId(item.id)}
                      aria-label={`Điểm nối của ${item.leftTitle}`}
                      title="Kéo từ đây sang cột phải hoặc nhấn để chọn"
                      className={`w-11 h-11 rounded-full border-2 flex items-center justify-center shrink-0 transition-transform touch-none ${
                        isMatched
                          ? 'bg-[#22C55E] border-[#22C55E] text-white'
                          : isSelected
                            ? 'bg-[#E8CB91] border-white text-[#142644] scale-110 cursor-grab'
                            : 'bg-[#F8F6F0] border-[#B28A43] text-[#142644] hover:scale-105 cursor-grab'
                      }`}
                    >
                      {isMatched ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <span className="w-3.5 h-3.5 rounded-full bg-[#B28A43]" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* RIGHT COLUMN: DATES OR DEEDS */}
            <div className="space-y-3.5 relative z-20">
              <p className="text-sm font-bold text-[#795C3A]">
                {isCharacterMode ? 'Cột 2 · Đóng góp & Chiến công tiêu biểu' : 'Cột 2 · Mốc niên đại lịch sử'}
              </p>
              {rightOrder.map((item) => {
                const isMatched = matchedIds.includes(item.id);
                const isWrong = wrongFlash?.rightId === item.id;
                const isHint = hintPairId === item.id && !isMatched;

                return (
                  <div
                    key={item.id}
                    data-right-card-id={item.id}
                    className={`relative flex items-center gap-3 rounded-2xl border-2 p-3.5 transition-all ${
                      isMatched
                        ? 'bg-emerald-50/90 border-[#22C55E] text-emerald-950'
                        : isWrong
                          ? 'bg-red-50 border-[#EF4444] hs-shake'
                          : isHint
                            ? 'bg-[#E8CB91]/25 border-[#B28A43] text-[#142644]'
                            : selectedLeftId
                              ? 'bg-white border-[#142644]/40 hover:border-[#B28A43] hover:bg-[#F8F6F0] text-[#142644]'
                              : 'bg-white border-stone-200 text-[#142644]'
                    }`}
                  >
                    {/* Left Receiver Anchor Port */}
                    <button
                      ref={(el) => {
                        rightPortRefs.current[item.id] = el;
                      }}
                      type="button"
                      disabled={isMatched}
                      onClick={() => {
                        if (selectedLeftId && !isMatched) {
                          attemptConnect(selectedLeftId, item.id);
                        }
                      }}
                      aria-label={`Điểm kết nối của ${item.rightText}`}
                      className={`w-11 h-11 rounded-full border-2 flex items-center justify-center shrink-0 transition-transform ${
                        isMatched
                          ? 'bg-[#22C55E] border-[#22C55E] text-white'
                          : selectedLeftId
                            ? 'bg-[#142644] border-[#E8CB91] text-[#E8CB91] hover:scale-110 cursor-pointer'
                            : 'bg-[#F8F6F0] border-stone-300 text-slate-400'
                      }`}
                    >
                      {isMatched ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <span className="w-3.5 h-3.5 rounded-full bg-current" />
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isMatched}
                      onClick={() => {
                        if (selectedLeftId && !isMatched) {
                          attemptConnect(selectedLeftId, item.id);
                        }
                      }}
                      className="flex-1 text-left min-h-[56px] flex items-center cursor-pointer disabled:cursor-default"
                    >
                      <span
                        className={`font-bold leading-snug ${
                          isCharacterMode
                            ? isPresentation
                              ? 'text-xl'
                              : 'text-base sm:text-lg'
                            : isPresentation
                              ? 'text-2xl font-serif'
                              : 'text-xl font-serif'
                        }`}
                      >
                        {item.rightText}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </GameHUD>
  );
}
