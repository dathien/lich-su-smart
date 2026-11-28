import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Flame, Scale, Timer, Trophy, XCircle, Zap } from 'lucide-react';
import { ODD_ONE_OUT_SETS, type GameDefinition } from '../gamesCatalog';
import {
  GameAudioManager,
  shuffleArray,
  type GamePlayMode,
  type GameResultPayload,
  type GameReviewItem,
} from '../gameEngine';
import { DEFAULT_QUESTION_BANK } from '../../questions/questionBankData';
import { HISTORICAL_CHARACTERS } from '../../data/charactersData';
import { GameHUD } from '../components/GameHUD';

interface ArenaQuestion {
  id: string;
  stageTag: string;
  stageIndex?: number;
  gradeLabel: string;
  prompt: string;
  isTrueFalse?: boolean;
  options: Array<{ key: string; text: string }>;
  correctKey: string;
  explanation: string;
  hint: string;
}

export function ArenaQuizGames({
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
  const isBlitz = game.mechanic === 'blitz_60s';
  const isTrueFalse = game.mechanic === 'true_false';
  const isSpeedStreak = game.mechanic === 'speed_streak';
  const isGauntlet = game.mechanic === 'mixed_gauntlet';

  const [seed, setSeed] = useState(0);

  const questions = useMemo<ArenaQuestion[]>(() => {
    const mcqs = DEFAULT_QUESTION_BANK.filter((q) => q.type === 'mcq' && q.options && q.correctOption);
    const tfs = DEFAULT_QUESTION_BANK.filter((q) => q.type === 'true_false_4').flatMap((q) =>
      (q.statements ?? []).map((st, idx) => ({
        id: `${q.id}-${idx}`,
        grade: q.grade,
        text: st.text,
        isTrue: st.isTrue,
        explanation: q.explanation,
      })),
    );

    if (isTrueFalse) {
      return shuffleArray(tfs)
        .slice(0, 8)
        .map((st, idx) => ({
          id: st.id,
          stageTag: `Nhận định ${idx + 1}/8`,
          gradeLabel: `Lớp ${st.grade}`,
          prompt: st.text,
          isTrueFalse: true,
          options: [
            { key: 'TRUE', text: 'ĐÚNG' },
            { key: 'FALSE', text: 'SAI' },
          ],
          correctKey: st.isTrue ? 'TRUE' : 'FALSE',
          explanation: st.explanation,
          hint: 'Đọc kỹ mốc thời gian, chủ thể lịch sử và tính chất sự kiện trong nhận định.',
        }));
    }

    if (isGauntlet) {
      // Authentic 4-Stage Historical Olympiad (10 questions across 4 distinct formats!)
      const stage1 = shuffleArray(tfs)
        .slice(0, 3)
        .map((st) => ({
          id: `g-s1-${st.id}`,
          stageTag: 'Chặng 1 · Thẩm định Đúng / Sai',
          stageIndex: 0,
          gradeLabel: `Lớp ${st.grade}`,
          prompt: st.text,
          isTrueFalse: true,
          options: [
            { key: 'TRUE', text: 'ĐÚNG' },
            { key: 'FALSE', text: 'SAI' },
          ],
          correctKey: st.isTrue ? 'TRUE' : 'FALSE',
          explanation: st.explanation,
          hint: 'Kiểm chứng từng chi tiết niên đại và sự kiện theo SGK GDPT 2018.',
        }));

      const stage2 = shuffleArray(HISTORICAL_CHARACTERS)
        .slice(0, 2)
        .map((c) => {
          const others = shuffleArray(HISTORICAL_CHARACTERS.filter((o) => o.id !== c.id))
            .slice(0, 3)
            .map((o) => o.name);
          const opts = shuffleArray([c.name, ...others]);
          const correctLetter = String.fromCharCode(65 + opts.indexOf(c.name));
          return {
            id: `g-s2-${c.id}`,
            stageTag: 'Chặng 2 · Giải mã Danh nhân',
            stageIndex: 1,
            gradeLabel: `Lớp ${c.grade}`,
            prompt: `Nhân vật lịch sử nào gắn với vai trò: "${c.role}" (${c.period})?`,
            options: opts.map((t, i) => ({ key: String.fromCharCode(65 + i), text: t })),
            correctKey: correctLetter,
            explanation: c.historicalRole,
            hint: `Gợi ý đóng góp tiêu biểu: ${c.contributions[0]}`,
          };
        });

      const stage3 = shuffleArray(ODD_ONE_OUT_SETS)
        .slice(0, 2)
        .map((o, idx) => ({
          id: `g-s3-${idx}`,
          stageTag: 'Chặng 3 · Tìm yếu tố không cùng nhóm',
          stageIndex: 2,
          gradeLabel: 'Tư duy hệ thống',
          prompt: o.prompt,
          options: o.items.map((t, i) => ({ key: String.fromCharCode(65 + i), text: t })),
          correctKey: String.fromCharCode(65 + o.oddIndex),
          explanation: o.explanation,
          hint: 'So sánh thời kì hoặc không gian văn minh của 4 dữ kiện.',
        }));

      const stage4 = shuffleArray(mcqs)
        .slice(0, 3)
        .map((q) => ({
          id: `g-s4-${q.id}`,
          stageTag: 'Chặng 4 · Về đích Trắc nghiệm 10–12',
          stageIndex: 3,
          gradeLabel: `Lớp ${q.grade}`,
          prompt: q.content,
          options: (q.options ?? []).map((o) => ({ key: o.key, text: o.text })),
          correctKey: q.correctOption ?? 'A',
          explanation: q.explanation,
          hint: `Câu hỏi thuộc chương trình Lịch sử Lớp ${q.grade}.`,
        }));

      return [...stage1, ...stage2, ...stage3, ...stage4];
    }

    // Blitz 60s (10 questions) or Speed Streak (8 questions)
    const count = isBlitz ? 10 : 8;
    return shuffleArray(mcqs)
      .slice(0, count)
      .map((q, idx) => ({
        id: q.id,
        stageTag: isBlitz ? `Câu tốc độ ${idx + 1}/${count}` : `Câu Combo ${idx + 1}/${count}`,
        gradeLabel: `Lớp ${q.grade}`,
        prompt: q.content,
        options: (q.options ?? []).map((o) => ({ key: o.key, text: o.text })),
        correctKey: q.correctOption ?? 'A',
        explanation: q.explanation,
        hint: `Kiến thức trọng tâm Lịch sử Lớp ${q.grade}. Hãy loại trừ phương án sai niên đại trước.`,
      }));
  }, [isBlitz, isTrueFalse, isGauntlet, seed]);

  const [qIdx, setQIdx] = useState(0);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [eliminatedKey, setEliminatedKey] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [reviewItems, setReviewItems] = useState<GameReviewItem[]>([]);
  const [startTime, setStartTime] = useState(() => Date.now());
  const [timeLeft, setTimeLeft] = useState(60);
  const [activeTeam, setActiveTeam] = useState<'A' | 'B'>('A');
  const [teamScores, setTeamScores] = useState({ teamA: 0, teamB: 0 });
  const [finished, setFinished] = useState(false);

  const current = questions[qIdx];
  const answered = selectedKey !== null;
  const maxScore = isSpeedStreak ? 120 : 100;
  const useTimer = isBlitz && playMode !== 'study';

  const triggerFinish = useCallback(
    (finalScore: number, finalCorrect: number, finalWrong: number, finalBestStreak: number, items: GameReviewItem[]) => {
      if (finished) return;
      setFinished(true);
      GameAudioManager.playVictory();
      const durationSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      onComplete({
        score: Math.min(maxScore, Math.round(finalScore)),
        maxScore,
        correctCount: finalCorrect,
        wrongCount: finalWrong,
        bestStreak: finalBestStreak,
        durationSec,
        reviewItems: items,
        teamScores: playMode === 'classroom' ? teamScores : undefined,
      });
    },
    [finished, startTime, onComplete, maxScore, playMode, teamScores],
  );

  // 60s countdown timer (active in Challenge / Classroom modes for Blitz)
  useEffect(() => {
    if (!useTimer || finished) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          triggerFinish(score, correctCount, wrongCount, bestStreak, reviewItems);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [useTimer, finished, score, correctCount, wrongCount, bestStreak, reviewItems, triggerFinish]);

  const handleRestart = () => {
    setSeed((s) => s + 1);
    setQIdx(0);
    setSelectedKey(null);
    setEliminatedKey(null);
    setScore(0);
    setCorrectCount(0);
    setWrongCount(0);
    setStreak(0);
    setBestStreak(0);
    setReviewItems([]);
    setTimeLeft(60);
    setTeamScores({ teamA: 0, teamB: 0 });
    setFinished(false);
    setStartTime(Date.now());
  };

  const handleAnswer = useCallback(
    (key: string) => {
      if (answered || finished || !current) return;
      setSelectedKey(key);
      const ok = key === current.correctKey;
      const nextStreak = ok ? streak + 1 : 0;
      const nextBest = Math.max(bestStreak, nextStreak);
      const multiplier = Math.min(4, Math.max(1, nextStreak));
      const pts = !ok
        ? 0
        : isTrueFalse
          ? 12.5
          : isSpeedStreak
            ? 10 + (multiplier - 1) * 3
            : 10;

      const nextScore = Math.min(maxScore, score + pts);
      const nextCorrect = correctCount + (ok ? 1 : 0);
      const nextWrong = wrongCount + (ok ? 0 : 1);

      if (ok) {
        GameAudioManager.playCorrect();
        if (playMode === 'classroom') {
          setTeamScores((ts) => ({
            teamA: activeTeam === 'A' ? ts.teamA + Math.round(pts) : ts.teamA,
            teamB: activeTeam === 'B' ? ts.teamB + Math.round(pts) : ts.teamB,
          }));
        }
      } else {
        GameAudioManager.playWrong();
      }

      setScore(nextScore);
      setCorrectCount(nextCorrect);
      setWrongCount(nextWrong);
      setStreak(nextStreak);
      setBestStreak(nextBest);

      const userOptText = current.options.find((o) => o.key === key)?.text ?? key;
      const rightOptText = current.options.find((o) => o.key === current.correctKey)?.text ?? current.correctKey;
      setReviewItems((prev) => [
        ...prev,
        {
          id: current.id,
          prompt: current.prompt,
          userAnswer: userOptText,
          correctAnswer: rightOptText,
          isCorrect: ok,
          explanation: current.explanation,
        },
      ]);
    },
    [
      answered,
      finished,
      current,
      streak,
      bestStreak,
      isTrueFalse,
      isSpeedStreak,
      maxScore,
      score,
      correctCount,
      wrongCount,
      playMode,
      activeTeam,
    ],
  );

  // Keyboard shortcuts for True/False (D / S / ArrowLeft / ArrowRight)
  useEffect(() => {
    if (!current?.isTrueFalse || answered || finished) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowLeft') handleAnswer('TRUE');
      else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowRight') handleAnswer('FALSE');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current, answered, finished, handleAnswer]);

  const handleNext = () => {
    if (qIdx + 1 >= questions.length) {
      triggerFinish(score, correctCount, wrongCount, bestStreak, reviewItems);
    } else {
      setQIdx((i) => i + 1);
      setSelectedKey(null);
      setEliminatedKey(null);
    }
  };

  const handleHint = () => {
    if (answered || eliminatedKey || current.isTrueFalse) return;
    const wrongOpt = current.options.find((o) => o.key !== current.correctKey);
    if (wrongOpt) {
      GameAudioManager.playReveal();
      setEliminatedKey(wrongOpt.key);
    }
  };

  const isPresentation = playMode === 'classroom';
  const comboMultiplier = Math.min(4, Math.max(1, streak + 1));

  return (
    <GameHUD
      game={game}
      playMode={playMode}
      score={score}
      maxScore={maxScore}
      roundLabel={`Câu ${qIdx + 1}/${questions.length} · ${current.gradeLabel}`}
      progressPercent={((qIdx + (answered ? 1 : 0)) / questions.length) * 100}
      timerSeconds={useTimer ? timeLeft : null}
      streak={streak}
      isFullscreen={isFullscreen}
      onToggleFullscreen={onToggleFullscreen}
      onExit={onExit}
      onRestart={handleRestart}
      onHint={!current.isTrueFalse ? handleHint : undefined}
      hintDisabled={answered || Boolean(eliminatedKey)}
      hintLabel="Loại trừ 1 phương án sai"
      showNext={answered}
      onNext={handleNext}
      nextLabel={qIdx + 1 >= questions.length ? 'Xem kết quả' : 'Câu tiếp theo'}
      onFinishEarly={() => triggerFinish(score, correctCount, wrongCount, bestStreak, reviewItems)}
      activeTeam={activeTeam}
      teamScores={teamScores}
      onSwitchTeam={setActiveTeam}
    >
      <div className="max-w-4xl mx-auto space-y-5">
        {/* 4-Stage Olympiad Bar (Game 20) */}
        {isGauntlet && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              'Chặng 1: Đúng / Sai',
              'Chặng 2: Danh nhân',
              'Chặng 3: Lạc nhóm',
              'Chặng 4: Về đích',
            ].map((label, sIdx) => {
              const curStage = current.stageIndex ?? 0;
              const isActive = sIdx === curStage;
              const isPast = sIdx < curStage;
              return (
                <div
                  key={label}
                  className={`p-3 rounded-xl border text-center text-xs sm:text-sm font-bold transition-colors ${
                    isActive
                      ? 'bg-[#142644] text-[#E8CB91] border-[#B28A43]'
                      : isPast
                        ? 'bg-emerald-50 text-emerald-800 border-[#22C55E]/50'
                        : 'bg-white text-slate-500 border-stone-200'
                  }`}
                >
                  {label}
                </div>
              );
            })}
          </div>
        )}

        {/* Speed Streak Combo Gauge (Game 15) */}
        {isSpeedStreak && (
          <div className="bg-[#142644] text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Flame className="w-6 h-6 text-[#E8CB91]" />
              <div>
                <p className="text-xs text-[#E8CB91] font-semibold">Hệ số nhân chuỗi liên tiếp</p>
                <p className="text-xl font-bold tabular-nums">
                  Đúng câu này: +{10 + (comboMultiplier - 1) * 3} điểm (Combo ×{comboMultiplier})
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4].map((lv) => (
                <span
                  key={lv}
                  className={`px-3 py-1 rounded-lg text-sm font-bold tabular-nums ${
                    lv <= comboMultiplier
                      ? 'bg-[#E8CB91] text-[#142644]'
                      : 'bg-white/10 text-slate-400'
                  }`}
                >
                  ×{lv}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Blitz 60s Visual Gauge (Game 9) */}
        {isBlitz && (
          <div className="bg-white border border-[#B28A43]/40 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-[#142644]">
              <Timer className="w-5 h-5 text-[#B28A43]" />
              <span className="font-bold text-base">
                {useTimer
                  ? `Đồng hồ đếm ngược: còn ${timeLeft} giây`
                  : 'Chế độ Học tập (không giới hạn thời gian — tự do đọc giải thích)'}
              </span>
            </div>
            {useTimer && (
              <div className="w-48 h-2.5 rounded-full bg-stone-200 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    timeLeft <= 15 ? 'bg-[#EF4444]' : 'bg-[#B28A43]'
                  }`}
                  style={{ width: `${(timeLeft / 60) * 100}%` }}
                />
              </div>
            )}
          </div>
        )}

        {/* Question Card */}
        <div className="bg-white border border-[#B28A43]/40 rounded-2xl p-6 sm:p-7 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-[#B28A43]">
            <span className="flex items-center gap-1.5">
              {current.isTrueFalse ? (
                <Scale className="w-4 h-4" />
              ) : isGauntlet ? (
                <Trophy className="w-4 h-4" />
              ) : (
                <Zap className="w-4 h-4" />
              )}
              {current.stageTag}
            </span>
            <span className="text-slate-500 font-semibold">{current.gradeLabel}</span>
          </div>

          <h2
            className={`font-serif font-bold text-[#142644] leading-snug ${
              isPresentation ? 'text-3xl sm:text-4xl' : 'text-xl sm:text-2xl'
            }`}
          >
            {current.isTrueFalse ? `“${current.prompt}”` : current.prompt}
          </h2>

          {current.isTrueFalse && !answered && (
            <p className="text-sm text-slate-500">
              Chọn phán đoán của bạn (hỗ trợ phím tắt: <strong>D</strong> hoặc <strong>←</strong> = Đúng · <strong>S</strong> hoặc <strong>→</strong> = Sai).
            </p>
          )}
        </div>

        {/* Answer Deck */}
        {current.isTrueFalse ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {current.options.map((opt) => {
              const isTrueBtn = opt.key === 'TRUE';
              const chosen = selectedKey === opt.key;
              const right = opt.key === current.correctKey;
              let cls = isTrueBtn
                ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950 hover:bg-emerald-100 hover:border-[#22C55E]'
                : 'bg-rose-50/70 border-rose-300 text-rose-950 hover:bg-rose-100 hover:border-[#EF4444]';
              if (answered) {
                if (right) cls = 'bg-[#22C55E] border-[#22C55E] text-white shadow-md';
                else if (chosen) cls = 'bg-[#EF4444] border-[#EF4444] text-white';
                else cls = 'bg-white border-stone-200 text-slate-400 opacity-60';
              }
              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={answered}
                  onClick={() => handleAnswer(opt.key)}
                  className={`min-h-[84px] rounded-2xl border-2 font-serif font-bold transition-all flex items-center justify-center gap-3 cursor-pointer disabled:cursor-default ${
                    isPresentation ? 'text-3xl' : 'text-2xl'
                  } ${cls}`}
                >
                  {isTrueBtn ? <CheckCircle2 className="w-7 h-7" /> : <XCircle className="w-7 h-7" />}
                  {opt.text}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {current.options.map((opt) => {
              const chosen = selectedKey === opt.key;
              const right = opt.key === current.correctKey;
              const eliminated = eliminatedKey === opt.key && !answered;

              let cls =
                'bg-white border-stone-300 text-[#142644] hover:border-[#B28A43] hover:bg-[#F8F6F0]';
              if (eliminated) {
                cls = 'bg-stone-100 border-stone-200 text-slate-400 line-through opacity-50';
              } else if (answered) {
                if (right) cls = 'bg-emerald-50 border-[#22C55E] text-emerald-950 font-bold';
                else if (chosen) cls = 'bg-red-50 border-[#EF4444] text-red-950';
                else cls = 'bg-white border-stone-200 text-slate-400';
              }

              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={answered || eliminated}
                  onClick={() => handleAnswer(opt.key)}
                  className={`min-h-[64px] p-4 rounded-xl border-2 text-left transition-all flex items-start gap-3 cursor-pointer disabled:cursor-default ${cls}`}
                >
                  <span className="w-8 h-8 rounded-lg bg-[#F8F6F0] border border-stone-300 text-[#142644] font-bold flex items-center justify-center shrink-0">
                    {opt.key}
                  </span>
                  <span className={isPresentation ? 'text-2xl leading-snug' : 'text-[18px] leading-snug'}>
                    {opt.text}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Immediate Explanation Strip */}
        {answered && (
          <div
            className={`rounded-2xl border-2 p-5 flex items-start gap-3 hs-pop ${
              selectedKey === current.correctKey
                ? 'bg-emerald-50 border-[#22C55E]'
                : 'bg-amber-50 border-[#B28A43]'
            }`}
          >
            {selectedKey === current.correctKey ? (
              <CheckCircle2 className="w-6 h-6 text-[#22C55E] shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-6 h-6 text-[#EF4444] shrink-0 mt-0.5" />
            )}
            <div className="space-y-1 text-base text-slate-800">
              <p className="font-bold text-[#142644]">
                {selectedKey === current.correctKey
                  ? 'Chính xác!'
                  : `Chưa chính xác · Đáp án đúng: ${current.options.find((o) => o.key === current.correctKey)?.text}`}
              </p>
              <p className="leading-relaxed">{current.explanation}</p>
            </div>
          </div>
        )}
      </div>
    </GameHUD>
  );
}
