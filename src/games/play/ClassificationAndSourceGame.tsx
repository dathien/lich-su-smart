import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Columns2,
  Filter,
  GripVertical,
  Highlighter,
  ScrollText,
  SearchCheck,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BUCKET_SORT_DECKS,
  HISTORIAN_CRITIC_CASES,
  ODD_ONE_OUT_SETS,
  type GameDefinition,
} from '../gamesCatalog';
import {
  GameAudioManager,
  shuffleArray,
  type GamePlayMode,
  type GameResultPayload,
  type GameReviewItem,
} from '../gameEngine';
import { HISTORICAL_SOURCES } from '../../data/sourcesData';
import { GameHUD } from '../components/GameHUD';

export function ClassificationAndSourceGame({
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
  const [seed, setSeed] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [reviewItems, setReviewItems] = useState<GameReviewItem[]>([]);
  const [startTime, setStartTime] = useState(() => Date.now());
  const [activeTeam, setActiveTeam] = useState<'A' | 'B'>('A');
  const [teamScores, setTeamScores] = useState({ teamA: 0, teamB: 0 });

  // Source Decode specific (Game 11)
  const [textZoom, setTextZoom] = useState<100 | 120 | 140>(100);
  const [highlightedWords, setHighlightedWords] = useState<number[]>([]);
  const [showClueHint, setShowClueHint] = useState(false);

  // Bucket Sort specific (Game 17)
  const [deckIdx, setDeckIdx] = useState(0);
  const activeDeck = BUCKET_SORT_DECKS[deckIdx];
  const [bucketMap, setBucketMap] = useState<Record<string, 'A' | 'B'>>({});
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragHoverBucket, setDragHoverBucket] = useState<'A' | 'B' | null>(null);
  const [bucketChecked, setBucketChecked] = useState(false);

  const isPresentation = playMode === 'classroom';

  const sourceCases = useMemo(() => {
    const picked = HISTORICAL_SOURCES.slice(0, 4);
    return picked.map((s) => {
      const correctLabel = `${s.title} — ${s.authorOrOrg}`;
      const others = shuffleArray(HISTORICAL_SOURCES.filter((o) => o.id !== s.id))
        .slice(0, 3)
        .map((o) => `${o.title} — ${o.authorOrOrg}`);
      const options = shuffleArray([correctLabel, ...others]);
      return {
        id: s.id,
        era: s.era,
        excerpt: s.excerpt,
        hint: `Tư liệu thuộc giai đoạn: ${s.era} · Định hướng: ${s.analysisPrompts.period}`,
        options,
        correctIndex: options.indexOf(correctLabel),
        explanation: `${s.analysisPrompts.reflects} (${s.analysisPrompts.origin})`,
      };
    });
  }, [seed]);

  const resetAll = () => {
    setSeed((s) => s + 1);
    setStepIdx(0);
    setSelectedIdx(null);
    setScore(0);
    setCorrectCount(0);
    setWrongCount(0);
    setStreak(0);
    setBestStreak(0);
    setReviewItems([]);
    setHighlightedWords([]);
    setShowClueHint(false);
    setBucketMap({});
    setBucketChecked(false);
    setStartTime(Date.now());
  };

  // ==================== GAME 17: BUCKET SORT DRAG & DROP ====================
  if (game.mechanic === 'bucket_sort') {
    const assignedCount = Object.keys(bucketMap).length;
    const unassignedItems = activeDeck.items.filter((i) => !bucketMap[i.id]);
    const bucketAItems = activeDeck.items.filter((i) => bucketMap[i.id] === 'A');
    const bucketBItems = activeDeck.items.filter((i) => bucketMap[i.id] === 'B');

    const assignItem = (itemId: string, target: 'A' | 'B') => {
      if (bucketChecked) return;
      GameAudioManager.playFlip();
      setBucketMap((prev) => ({ ...prev, [itemId]: target }));
    };

    const unassignItem = (itemId: string) => {
      if (bucketChecked) return;
      setBucketMap((prev) => {
        const next = { ...prev };
        delete next[itemId];
        return next;
      });
    };

    const handleBucketHint = () => {
      if (bucketChecked) return;
      const item = activeDeck.items.find((i) => bucketMap[i.id] !== i.target);
      if (!item) return;
      GameAudioManager.playReveal();
      setBucketMap((prev) => ({ ...prev, [item.id]: item.target }));
    };

    const handleCheckBuckets = () => {
      const ok = activeDeck.items.filter((i) => bucketMap[i.id] === i.target).length;
      const pctScore = Math.round((ok / activeDeck.items.length) * 100);
      setScore(pctScore);
      setCorrectCount(ok);
      setWrongCount(activeDeck.items.length - ok);
      setBucketChecked(true);
      if (ok === activeDeck.items.length) GameAudioManager.playVictory();
      else if (ok >= 4) GameAudioManager.playCorrect();
      else GameAudioManager.playWrong();
      if (playMode === 'classroom') {
        setTeamScores((ts) => ({
          teamA: activeTeam === 'A' ? ts.teamA + pctScore : ts.teamA,
          teamB: activeTeam === 'B' ? ts.teamB + pctScore : ts.teamB,
        }));
      }
    };

    const handleFinishBuckets = () => {
      const durationSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      const review: GameReviewItem[] = activeDeck.items.map((it) => {
        const chosen = bucketMap[it.id];
        const ok = chosen === it.target;
        return {
          id: it.id,
          prompt: it.text,
          userAnswer:
            chosen === 'A'
              ? activeDeck.bucketA
              : chosen === 'B'
                ? activeDeck.bucketB
                : 'Chưa phân loại',
          correctAnswer: it.target === 'A' ? activeDeck.bucketA : activeDeck.bucketB,
          isCorrect: ok,
          explanation: it.explanation,
        };
      });
      onComplete({
        score,
        maxScore: 100,
        correctCount,
        wrongCount,
        bestStreak: correctCount,
        durationSec,
        reviewItems: review,
        teamScores: playMode === 'classroom' ? teamScores : undefined,
      });
    };

    return (
      <GameHUD
        game={game}
        playMode={playMode}
        score={score}
        maxScore={100}
        roundLabel={`Đã phân loại ${assignedCount}/${activeDeck.items.length} thẻ`}
        progressPercent={bucketChecked ? 100 : (assignedCount / activeDeck.items.length) * 100}
        isFullscreen={isFullscreen}
        onToggleFullscreen={onToggleFullscreen}
        onExit={onExit}
        onRestart={resetAll}
        onHint={handleBucketHint}
        hintDisabled={bucketChecked}
        hintLabel="Đặt hộ 1 thẻ mẫu"
        onCheck={handleCheckBuckets}
        checkLabel="Kiểm tra phân loại"
        checkDisabled={assignedCount === 0}
        showNext={bucketChecked}
        onNext={handleFinishBuckets}
        nextLabel="Xem tổng kết & lưu điểm"
        activeTeam={activeTeam}
        teamScores={teamScores}
        onSwitchTeam={setActiveTeam}
      >
        <div className="space-y-5 max-w-5xl mx-auto">
          {/* Deck Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#B28A43]/35 rounded-2xl p-4">
            <div className="flex items-center gap-2 text-[#142644]">
              <Columns2 className="w-5 h-5 text-[#B28A43]" />
              <span className="font-bold text-base">Chọn bộ chủ đề so sánh:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {BUCKET_SORT_DECKS.map((dk, i) => (
                <button
                  key={dk.id}
                  type="button"
                  onClick={() => {
                    setDeckIdx(i);
                    setBucketMap({});
                    setBucketChecked(false);
                    setScore(0);
                  }}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-sm font-semibold border cursor-pointer ${
                    i === deckIdx
                      ? 'bg-[#142644] text-white border-[#142644]'
                      : 'bg-[#F8F6F0] text-[#142644] border-stone-300 hover:border-[#B28A43]'
                  }`}
                >
                  {dk.title}
                </button>
              ))}
            </div>
          </div>

          {/* Unassigned Cards Tray */}
          {unassignedItems.length > 0 && (
            <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
              <p className="text-sm font-bold text-[#795C3A]">
                Kho thẻ chờ phân loại ({unassignedItems.length}) — Kéo thẻ vào 1 trong 2 nhóm bên dưới hoặc nhấn nút chọn nhanh:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {unassignedItems.map((it) => (
                  <div
                    key={it.id}
                    draggable={!bucketChecked}
                    onDragStart={() => setDraggingId(it.id)}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDragHoverBucket(null);
                    }}
                    className="p-3.5 rounded-xl bg-[#F8F6F0] border border-stone-300 hover:border-[#B28A43] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 cursor-grab active:cursor-grabbing"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <GripVertical className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                      <span className={`font-semibold text-[#142644] ${isPresentation ? 'text-xl' : 'text-[16px]'}`}>
                        {it.text}
                      </span>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => assignItem(it.id, 'A')}
                        className="min-h-[38px] px-3 py-1 rounded-lg bg-[#142644] text-white text-xs font-bold hover:bg-[#1e3761] cursor-pointer whitespace-nowrap"
                      >
                        → Nhóm A
                      </button>
                      <button
                        type="button"
                        onClick={() => assignItem(it.id, 'B')}
                        className="min-h-[38px] px-3 py-1 rounded-lg bg-[#B28A43] text-white text-xs font-bold hover:bg-[#997331] cursor-pointer whitespace-nowrap"
                      >
                        → Nhóm B
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Two Thematic Drop Zones */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {([
              { key: 'A' as const, title: activeDeck.bucketA, sub: activeDeck.bucketASub, items: bucketAItems, tone: 'border-[#142644]' },
              { key: 'B' as const, title: activeDeck.bucketB, sub: activeDeck.bucketBSub, items: bucketBItems, tone: 'border-[#B28A43]' },
            ]).map((zone) => (
              <div
                key={zone.key}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragHoverBucket(zone.key);
                }}
                onDragLeave={() => setDragHoverBucket(null)}
                onDrop={() => {
                  if (draggingId) assignItem(draggingId, zone.key);
                  setDraggingId(null);
                  setDragHoverBucket(null);
                }}
                className={`rounded-2xl border-2 p-5 min-h-[260px] flex flex-col gap-3 transition-all ${
                  dragHoverBucket === zone.key
                    ? 'bg-[#E8CB91]/25 border-[#B28A43] scale-[1.01]'
                    : `bg-white ${zone.tone}/40`
                }`}
              >
                <div className="pb-3 border-b border-stone-200">
                  <p className="text-xs font-bold text-[#B28A43]">Nhóm {zone.key} ({zone.items.length} thẻ)</p>
                  <h3 className="font-serif text-xl font-bold text-[#142644] mt-0.5">{zone.title}</h3>
                  <p className="text-sm text-slate-500 mt-0.5">{zone.sub}</p>
                </div>

                {zone.items.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center rounded-xl border border-dashed border-stone-300 text-sm text-slate-400 p-6 text-center">
                    Thả thẻ sự kiện thuộc nhóm này vào đây
                  </div>
                ) : (
                  <div className="space-y-2">
                    {zone.items.map((it) => {
                      const ok = bucketChecked && it.target === zone.key;
                      const wrong = bucketChecked && it.target !== zone.key;
                      return (
                        <div
                          key={it.id}
                          className={`p-3.5 rounded-xl border-2 flex items-start justify-between gap-2 hs-pop ${
                            ok
                              ? 'bg-emerald-50 border-[#22C55E] text-emerald-950'
                              : wrong
                                ? 'bg-red-50 border-[#EF4444] text-red-950'
                                : 'bg-[#F8F6F0] border-stone-200 text-[#142644]'
                          }`}
                        >
                          <div className="space-y-1">
                            <p className="font-semibold text-[15px]">{it.text}</p>
                            {bucketChecked && (
                              <p className="text-xs text-slate-600">{it.explanation}</p>
                            )}
                          </div>
                          {!bucketChecked ? (
                            <button
                              type="button"
                              onClick={() => unassignItem(it.id)}
                              className="text-xs font-semibold text-slate-500 hover:text-[#EF4444] shrink-0 cursor-pointer"
                            >
                              Gỡ ra
                            </button>
                          ) : ok ? (
                            <CheckCircle2 className="w-5 h-5 text-[#22C55E] shrink-0" />
                          ) : (
                            <XCircle className="w-5 h-5 text-[#EF4444] shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </GameHUD>
    );
  }

  // ==================== GAMES 11 (SOURCE DECODE), 16 (ODD ONE OUT), 18 (HISTORIAN CRITIC) ====================
  const isSourceDecode = game.mechanic === 'source_decode';
  const isHistorianCritic = game.mechanic === 'historian_critic';
  const isOddOneOut = game.mechanic === 'odd_one_out';

  const totalSteps = isSourceDecode
    ? sourceCases.length
    : isHistorianCritic
      ? HISTORIAN_CRITIC_CASES.length
      : ODD_ONE_OUT_SETS.length;

  const ptsPerStep = Math.round(100 / totalSteps);
  const answered = selectedIdx !== null;

  const currentData = isSourceDecode
    ? {
        id: sourceCases[stepIdx].id,
        kicker: `Tư liệu gốc #${stepIdx + 1} · ${sourceCases[stepIdx].era}`,
        title: 'Đọc đoạn sử liệu và xác định đúng xuất xứ văn kiện / tác phẩm',
        bodyText: sourceCases[stepIdx].excerpt,
        hintText: sourceCases[stepIdx].hint,
        options: sourceCases[stepIdx].options,
        correctIndex: sourceCases[stepIdx].correctIndex,
        explanation: sourceCases[stepIdx].explanation,
        suspectSpan: undefined as string | undefined,
      }
    : isHistorianCritic
      ? {
          id: `hc-${stepIdx}`,
          kicker: HISTORIAN_CRITIC_CASES[stepIdx].headline,
          title: 'Rà soát bản tin lịch sử dưới đây và chỉ ra điểm sai thực tế:',
          bodyText: HISTORIAN_CRITIC_CASES[stepIdx].statement,
          hintText: `Chú ý cụm từ nghi vấn: "${HISTORIAN_CRITIC_CASES[stepIdx].suspectSpan}"`,
          options: HISTORIAN_CRITIC_CASES[stepIdx].errorOptions,
          correctIndex: HISTORIAN_CRITIC_CASES[stepIdx].correctIndex,
          explanation: HISTORIAN_CRITIC_CASES[stepIdx].explanation,
          suspectSpan: HISTORIAN_CRITIC_CASES[stepIdx].suspectSpan,
        }
      : {
          id: `odd-${stepIdx}`,
          kicker: `Bộ dữ kiện #${stepIdx + 1}/${ODD_ONE_OUT_SETS.length}`,
          title: ODD_ONE_OUT_SETS[stepIdx].prompt,
          bodyText: '',
          hintText: 'Hãy đối chiếu mốc thế kỉ hoặc không gian nền văn minh của từng dữ kiện.',
          options: ODD_ONE_OUT_SETS[stepIdx].items,
          correctIndex: ODD_ONE_OUT_SETS[stepIdx].oddIndex,
          explanation: ODD_ONE_OUT_SETS[stepIdx].explanation,
          suspectSpan: undefined as string | undefined,
        };

  const handleChoose = (idx: number) => {
    if (answered) return;
    setSelectedIdx(idx);
    const ok = idx === currentData.correctIndex;
    if (ok) {
      GameAudioManager.playCorrect();
      setScore((s) => s + ptsPerStep);
      setCorrectCount((c) => c + 1);
      const ns = streak + 1;
      setStreak(ns);
      setBestStreak((b) => Math.max(b, ns));
      if (playMode === 'classroom') {
        setTeamScores((ts) => ({
          teamA: activeTeam === 'A' ? ts.teamA + ptsPerStep : ts.teamA,
          teamB: activeTeam === 'B' ? ts.teamB + ptsPerStep : ts.teamB,
        }));
      }
    } else {
      GameAudioManager.playWrong();
      setWrongCount((w) => w + 1);
      setStreak(0);
    }

    setReviewItems((prev) => [
      ...prev,
      {
        id: currentData.id,
        prompt: currentData.bodyText ? `${currentData.kicker}: ${currentData.bodyText.slice(0, 90)}...` : currentData.title,
        userAnswer: currentData.options[idx],
        correctAnswer: currentData.options[currentData.correctIndex],
        isCorrect: ok,
        explanation: currentData.explanation,
      },
    ]);
  };

  const handleNext = () => {
    if (stepIdx + 1 >= totalSteps) {
      GameAudioManager.playVictory();
      const durationSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      onComplete({
        score,
        maxScore: totalSteps * ptsPerStep,
        correctCount,
        wrongCount,
        bestStreak,
        durationSec,
        reviewItems,
        teamScores: playMode === 'classroom' ? teamScores : undefined,
      });
    } else {
      setStepIdx((s) => s + 1);
      setSelectedIdx(null);
      setHighlightedWords([]);
      setShowClueHint(false);
    }
  };

  const sourceTokens = isSourceDecode ? currentData.bodyText.split(/\s+/) : [];

  return (
    <GameHUD
      game={game}
      playMode={playMode}
      score={score}
      maxScore={totalSteps * ptsPerStep}
      roundLabel={`Hồ sơ ${stepIdx + 1}/${totalSteps}`}
      progressPercent={((stepIdx + (answered ? 1 : 0)) / totalSteps) * 100}
      streak={streak}
      isFullscreen={isFullscreen}
      onToggleFullscreen={onToggleFullscreen}
      onExit={onExit}
      onRestart={resetAll}
      onHint={() => {
        if (!showClueHint) {
          GameAudioManager.playReveal();
          setShowClueHint(true);
        }
      }}
      hintDisabled={showClueHint}
      hintLabel={isHistorianCritic ? 'Khoanh vùng cụm nghi vấn' : 'Xem gợi ý bối cảnh'}
      showNext={answered}
      onNext={handleNext}
      nextLabel={stepIdx + 1 >= totalSteps ? 'Xem kết quả' : 'Hồ sơ tiếp theo'}
      activeTeam={activeTeam}
      teamScores={teamScores}
      onSwitchTeam={setActiveTeam}
    >
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Document / Prompt Stage */}
        <div className="bg-white border border-[#B28A43]/40 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-[#B28A43] flex items-center gap-1.5">
              {isSourceDecode ? (
                <ScrollText className="w-4 h-4" />
              ) : isHistorianCritic ? (
                <SearchCheck className="w-4 h-4" />
              ) : (
                <Filter className="w-4 h-4" />
              )}
              {currentData.kicker}
            </p>

            {isSourceDecode && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-500 flex items-center gap-1 mr-1">
                  <Highlighter className="w-3.5 h-3.5 text-[#B28A43]" />
                  Nhấn từ để đánh dấu
                </span>
                <button
                  type="button"
                  onClick={() => setTextZoom((z) => (z === 140 ? 120 : 100))}
                  aria-label="Thu nhỏ chữ tư liệu"
                  className="min-w-[38px] min-h-[38px] rounded-lg border border-stone-300 bg-[#F8F6F0] flex items-center justify-center cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4 text-[#142644]" />
                </button>
                <button
                  type="button"
                  onClick={() => setTextZoom((z) => (z === 100 ? 120 : 140))}
                  aria-label="Phóng to chữ tư liệu"
                  className="min-w-[38px] min-h-[38px] rounded-lg border border-stone-300 bg-[#F8F6F0] flex items-center justify-center cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4 text-[#142644]" />
                </button>
              </div>
            )}
          </div>

          <h2 className={`font-serif font-bold text-[#142644] ${isPresentation ? 'text-3xl' : 'text-2xl'}`}>
            {currentData.title}
          </h2>

          {/* Interactive Manuscript Excerpt (Game 11) */}
          {isSourceDecode && (
            <div
              style={{ fontSize: `${textZoom}%` }}
              className="p-5 rounded-xl bg-[#F5ECD7]/65 border border-[#B28A43]/40 leading-relaxed text-[#142644] font-serif transition-all"
            >
              “
              {sourceTokens.map((tok, i) => {
                const isHl = highlightedWords.includes(i);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() =>
                      setHighlightedWords((prev) =>
                        prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i],
                      )
                    }
                    className={`inline mx-0.5 px-0.5 rounded transition-colors cursor-pointer ${
                      isHl ? 'bg-[#E8CB91] text-[#142644] font-semibold' : 'hover:bg-[#E8CB91]/40'
                    }`}
                  >
                    {tok}
                  </button>
                );
              })}
              ”
            </div>
          )}

          {/* Historical Newsroom Dispatch (Game 18) */}
          {isHistorianCritic && (
            <div className="p-5 rounded-xl bg-[#F8F6F0] border border-[#795C3A]/35 text-[#142644] leading-relaxed font-serif text-lg sm:text-xl relative">
              {showClueHint && currentData.suspectSpan && currentData.bodyText.includes(currentData.suspectSpan) ? (
                <>
                  {currentData.bodyText.split(currentData.suspectSpan)[0]}
                  <mark className="bg-amber-200 text-[#142644] px-1.5 py-0.5 rounded font-bold">
                    {currentData.suspectSpan}
                  </mark>
                  {currentData.bodyText.split(currentData.suspectSpan)[1]}
                </>
              ) : (
                currentData.bodyText
              )}
            </div>
          )}

          {showClueHint && (
            <div className="p-3.5 rounded-xl bg-[#E8CB91]/25 border border-[#B28A43]/45 text-sm sm:text-base text-[#142644] font-medium">
              <strong>Gợi ý phân tích:</strong> {currentData.hintText}
            </div>
          )}
        </div>

        {/* Options Grid */}
        <div className={`grid gap-3 ${isOddOneOut ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
          {currentData.options.map((opt, idx) => {
            const chosen = selectedIdx === idx;
            const right = idx === currentData.correctIndex;
            let cls =
              'bg-white border-stone-300 text-[#142644] hover:border-[#B28A43] hover:bg-[#F8F6F0]';
            if (answered) {
              if (right) cls = 'bg-emerald-50 border-[#22C55E] text-emerald-950 font-bold';
              else if (chosen) cls = 'bg-red-50 border-[#EF4444] text-red-950';
              else cls = 'bg-white border-stone-200 text-slate-400';
            }
            return (
              <button
                key={idx}
                type="button"
                disabled={answered}
                onClick={() => handleChoose(idx)}
                className={`min-h-[60px] p-4 rounded-xl border-2 text-left transition-all flex items-start gap-3 cursor-pointer disabled:cursor-default ${cls}`}
              >
                <span className="w-8 h-8 rounded-lg bg-[#F8F6F0] border border-stone-300 text-[#142644] font-bold flex items-center justify-center shrink-0">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span className={isPresentation ? 'text-2xl leading-snug' : 'text-lg leading-snug'}>
                  {opt}
                </span>
              </button>
            );
          })}
        </div>

        {/* Source-grounded Explanation */}
        {answered && (
          <div
            className={`rounded-2xl border-2 p-5 flex items-start gap-3 hs-pop ${
              selectedIdx === currentData.correctIndex
                ? 'bg-emerald-50 border-[#22C55E]'
                : 'bg-amber-50 border-[#B28A43]'
            }`}
          >
            {selectedIdx === currentData.correctIndex ? (
              <CheckCircle2 className="w-6 h-6 text-[#22C55E] shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-6 h-6 text-[#EF4444] shrink-0 mt-0.5" />
            )}
            <div className="space-y-1 text-base text-slate-800">
              <p className="font-bold text-[#142644]">
                {selectedIdx === currentData.correctIndex
                  ? `Chính xác! +${ptsPerStep} điểm`
                  : 'Chưa chuẩn xác — Xem đính chính sử liệu:'}
              </p>
              <p className="leading-relaxed">{currentData.explanation}</p>
            </div>
          </div>
        )}
      </div>
    </GameHUD>
  );
}
