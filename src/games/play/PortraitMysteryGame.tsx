import { useMemo, useState } from 'react';
import {
  BookOpen,
  Box,
  CheckCircle2,
  Eye,
  Landmark,
  Lock,
  ScrollText,
  UserCheck,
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
import { HISTORICAL_CHARACTERS } from '../../data/charactersData';
import { MUSEUM_EXHIBITS, MUSEUM_GALLERIES } from '../../data/museumData';
import { getScene3DById } from '../../data/scenes3DData';
import { History3DViewport } from '../../components/three/History3DViewport';
import { GameHUD } from '../components/GameHUD';

interface MysteryRound {
  id: string;
  answerTitle: string;
  era: string;
  clues: [string, string, string];
  options: string[];
  // Dossier fields shown when unlocked
  roleOrOrigin: string;
  contributionsOrCharacteristics: string[];
  relatedEventsOrValue: string;
  sourceRef: string;
  imageUrl?: string;
  scene3DId?: string;
  isPortraitSilhouette: boolean;
}

export function PortraitMysteryGame({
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
  const isCharacterGame = game.id === 'g01-ai-la-nhan-vat';
  const isMuseumCuratorGame = game.id === 'g10-kham-pha-bao-tang';
  const [seed, setSeed] = useState(0);

  const rounds = useMemo<MysteryRound[]>(() => {
    if (isCharacterGame) {
      const picked = shuffleArray(HISTORICAL_CHARACTERS).slice(0, 5);
      return picked.map((c) => {
        const distractors = shuffleArray(HISTORICAL_CHARACTERS.filter((o) => o.id !== c.id))
          .slice(0, 3)
          .map((o) => o.name);
        return {
          id: c.id,
          answerTitle: c.name,
          era: `${c.period} (${c.years})`,
          clues: [
            `Thời kì & Niên đại: ${c.period} (${c.years}).`,
            `Vai trò lịch sử: ${c.role}.`,
            `Đóng góp tiêu biểu: ${c.contributions[0]}`,
          ],
          options: shuffleArray([c.name, ...distractors]),
          roleOrOrigin: c.biography,
          contributionsOrCharacteristics: c.contributions,
          relatedEventsOrValue: `${c.historicalRole}${
            c.timeline[0] ? ` · Sự kiện tiêu biểu: ${c.timeline.map((t) => `${t.year}: ${t.detail}`).join(' | ')}` : ''
          }`,
          sourceRef: c.sourceNote,
          isPortraitSilhouette: true,
        };
      });
    }

    const galleryMap = new Map<string, string>(MUSEUM_GALLERIES.map((g) => [g.id, g.title]));
    const picked = shuffleArray(MUSEUM_EXHIBITS).slice(0, 5);
    return picked.map((ex) => {
      const distractors = shuffleArray(MUSEUM_EXHIBITS.filter((o) => o.id !== ex.id))
        .slice(0, 3)
        .map((o) => o.name);
      return {
        id: ex.id,
        answerTitle: ex.name,
        era: ex.era,
        clues: isMuseumCuratorGame
          ? [
              `Phòng trưng bày: ${galleryMap.get(ex.galleryId) ?? 'Bảo tàng lịch sử'} · Niên đại: ${ex.era}.`,
              `Địa điểm & Xuất xứ: ${ex.origin}.`,
              `Giá trị lịch sử – văn hóa: ${ex.historicalValue}`,
            ]
          : [
              `Chất liệu & Niên đại: ${ex.material} (${ex.era}).`,
              `Xuất xứ khai quật / lưu giữ: ${ex.origin}.`,
              `Đặc điểm nhận diện: ${ex.characteristics}`,
            ],
        options: shuffleArray([ex.name, ...distractors]),
        roleOrOrigin: `${ex.origin} · Chất liệu: ${ex.material}`,
        contributionsOrCharacteristics: [ex.characteristics, ex.narration],
        relatedEventsOrValue: ex.historicalValue,
        sourceRef: ex.sourceRef,
        imageUrl: ex.imageUrl,
        scene3DId: ex.scene3DId,
        isPortraitSilhouette: false,
      };
    });
  }, [isCharacterGame, isMuseumCuratorGame, seed]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [revealedClues, setRevealedClues] = useState(1);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [show3DModal, setShow3DModal] = useState(false);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [reviewItems, setReviewItems] = useState<GameReviewItem[]>([]);
  const [startTime, setStartTime] = useState(() => Date.now());
  const [activeTeam, setActiveTeam] = useState<'A' | 'B'>('A');
  const [teamScores, setTeamScores] = useState({ teamA: 0, teamB: 0 });

  const current = rounds[roundIdx];
  const answered = selectedOpt !== null;
  const isCorrect = selectedOpt === current.answerTitle;
  const potentialPts = revealedClues === 1 ? 20 : revealedClues === 2 ? 15 : 10;

  const handleRestart = () => {
    setSeed((s) => s + 1);
    setRoundIdx(0);
    setRevealedClues(1);
    setSelectedOpt(null);
    setShow3DModal(false);
    setScore(0);
    setCorrectCount(0);
    setWrongCount(0);
    setStreak(0);
    setBestStreak(0);
    setReviewItems([]);
    setTeamScores({ teamA: 0, teamB: 0 });
    setStartTime(Date.now());
  };

  const handleRevealNextClue = () => {
    if (answered || revealedClues >= 3) return;
    GameAudioManager.playReveal();
    setRevealedClues((c) => Math.min(3, c + 1));
  };

  const handleSelectOption = (opt: string) => {
    if (answered) return;
    setSelectedOpt(opt);
    const ok = opt === current.answerTitle;
    const pts = ok ? potentialPts : 0;

    if (ok) {
      GameAudioManager.playCorrect();
      setScore((s) => s + pts);
      setCorrectCount((c) => c + 1);
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      if (playMode === 'classroom') {
        setTeamScores((ts) => ({
          teamA: activeTeam === 'A' ? ts.teamA + pts : ts.teamA,
          teamB: activeTeam === 'B' ? ts.teamB + pts : ts.teamB,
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
        id: current.id,
        prompt: `Hồ sơ #${roundIdx + 1}: ${current.clues[0]}`,
        userAnswer: opt,
        correctAnswer: current.answerTitle,
        isCorrect: ok,
        explanation: current.relatedEventsOrValue,
      },
    ]);
  };

  const handleNext = () => {
    if (roundIdx + 1 >= rounds.length) {
      GameAudioManager.playVictory();
      const durationSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      onComplete({
        score,
        maxScore: rounds.length * 20,
        correctCount,
        wrongCount,
        bestStreak,
        durationSec,
        reviewItems,
        teamScores: playMode === 'classroom' ? teamScores : undefined,
      });
    } else {
      setRoundIdx((i) => i + 1);
      setRevealedClues(1);
      setSelectedOpt(null);
      setShow3DModal(false);
    }
  };

  const isPresentation = playMode === 'classroom';

  return (
    <GameHUD
      game={game}
      playMode={playMode}
      score={score}
      maxScore={rounds.length * 20}
      roundLabel={`Hồ sơ ${roundIdx + 1}/${rounds.length}`}
      progressPercent={((roundIdx + (answered ? 1 : 0)) / rounds.length) * 100}
      streak={streak}
      isFullscreen={isFullscreen}
      onToggleFullscreen={onToggleFullscreen}
      onExit={onExit}
      onRestart={handleRestart}
      onHint={handleRevealNextClue}
      hintDisabled={answered || revealedClues >= 3}
      hintLabel={revealedClues < 3 ? `Mở gợi ý ${revealedClues + 1}/3` : 'Đã mở đủ 3 gợi ý'}
      showNext={answered}
      onNext={handleNext}
      nextLabel={roundIdx + 1 >= rounds.length ? 'Xem kết quả' : 'Hồ sơ tiếp theo'}
      activeTeam={activeTeam}
      teamScores={teamScores}
      onSwitchTeam={setActiveTeam}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: MYSTERY PORTRAIT / ARTIFACT VITRINE */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#142644] text-white rounded-2xl border border-[#B28A43]/50 overflow-hidden shadow-sm">
            {current.isPortraitSilhouette ? (
              <div className="p-6 sm:p-8 text-center space-y-4 bg-gradient-to-b from-[#142644] via-[#1b3257] to-[#11203a]">
                <div className="w-40 h-40 mx-auto rounded-full border-4 border-[#E8CB91]/80 bg-[#0d1a30] flex items-center justify-center relative shadow-inner">
                  {/* Classical Bronze Silhouette SVG Medallion (no fake AI historical face!) */}
                  <svg viewBox="0 0 140 140" className="w-32 h-32" aria-label="Biểu tượng chân dung lịch sử">
                    <circle cx="70" cy="70" r="62" fill="none" stroke="#B28A43" strokeWidth="1.5" strokeDasharray="4 4" />
                    <circle
                      cx="70"
                      cy="52"
                      r="20"
                      fill={answered ? '#E8CB91' : '#324a72'}
                    />
                    <path
                      d="M32 114 C36 86, 52 78, 70 78 C88 78, 104 86, 108 114"
                      fill={answered ? '#E8CB91' : '#324a72'}
                    />
                  </svg>
                  {!answered && (
                    <span className="absolute -bottom-2 px-3 py-1 rounded-full bg-[#B28A43] text-[#142644] text-xs font-bold">
                      Ẩn danh
                    </span>
                  )}
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#E8CB91]">
                    {answered ? current.era : `Đoán đúng lúc này nhận +${potentialPts} điểm`}
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold mt-1">
                    {answered ? current.answerTitle : 'Danh nhân bí ẩn'}
                  </h2>
                  <p className="text-xs text-slate-300 mt-2">
                    Minh họa huy hiệu danh nhân (không sử dụng ảnh AI giả lập chân dung lịch sử xác thực).
                  </p>
                </div>
              </div>
            ) : (
              <div>
                <div className="relative h-64 sm:h-72 bg-[#0d1a30] overflow-hidden">
                  {current.imageUrl && (
                    <img
                      src={current.imageUrl}
                      alt={answered ? current.answerTitle : 'Hiện vật bảo tàng đang giải mã'}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover transition-all duration-500 ${
                        answered
                          ? 'blur-0 scale-100'
                          : revealedClues === 1
                            ? 'blur-[5px] scale-105 brightness-90'
                            : revealedClues === 2
                              ? 'blur-[2px] scale-102'
                              : 'blur-0'
                      }`}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#142644]/90 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-[#E8CB91]">
                        {answered ? current.era : `Thưởng hiện tại: +${potentialPts} điểm`}
                      </p>
                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">
                        {answered ? current.answerTitle : 'Hiện vật đang giám định'}
                      </h2>
                    </div>
                  </div>
                </div>
                {current.scene3DId && (
                  <div className="p-3 bg-[#0f1f3a] border-t border-white/10 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-300 flex items-center gap-1.5">
                      <Landmark className="w-4 h-4 text-[#E8CB91]" />
                      Có mô hình 3D đối chiếu trực quan
                    </span>
                    <button
                      type="button"
                      onClick={() => setShow3DModal((v) => !v)}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#B28A43] hover:bg-[#9d7734] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Box className="w-4 h-4" />
                      {show3DModal ? 'Đóng khung 3D' : 'Xoay mô hình 3D'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {show3DModal && current.scene3DId && (
            <div className="bg-white border border-[#B28A43]/40 rounded-2xl p-3">
              <History3DViewport sceneConfig={getScene3DById(current.scene3DId)} compact />
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: 3 PROGRESSIVE CLUES + 4 OPTIONS + UNLOCKED DOSSIER */}
        <div className="lg:col-span-7 space-y-5">
          {/* 3 Progressive Clue Envelopes */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-[#795C3A]">
                3 Thẻ gợi ý giải mã (mở dần theo nhu cầu)
              </p>
              <span className="text-sm font-semibold text-[#142644] tabular-nums">
                Đang mở {revealedClues}/3 · Điểm vòng này: +{potentialPts}đ
              </span>
            </div>

            {current.clues.map((clueText, idx) => {
              const isOpen = idx < revealedClues || answered;
              const ptsLabel = idx === 0 ? '+20đ' : idx === 1 ? '+15đ' : '+10đ';
              return (
                <div
                  key={idx}
                  className={`rounded-xl border p-4 transition-all ${
                    isOpen
                      ? 'bg-white border-[#B28A43]/45 text-[#142644] shadow-xs hs-pop'
                      : 'bg-stone-100/90 border-stone-200 text-slate-500'
                  }`}
                >
                  {isOpen ? (
                    <div className="flex items-start gap-3">
                      <span className="w-7 h-7 rounded-lg bg-[#142644] text-[#E8CB91] text-sm font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <p className={isPresentation ? 'text-2xl leading-relaxed' : 'text-[17px] leading-relaxed'}>
                        {clueText}
                      </p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (!answered && idx === revealedClues) handleRevealNextClue();
                      }}
                      disabled={idx > revealedClues}
                      className="w-full min-h-[44px] flex items-center justify-between gap-3 text-left cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <span className="flex items-center gap-2 text-base font-semibold">
                        <Lock className="w-4 h-4 text-[#795C3A]" />
                        Thẻ gợi ý #{idx + 1} đang niêm phong
                      </span>
                      <span className="text-sm font-semibold text-[#B28A43] flex items-center gap-1 whitespace-nowrap">
                        <Eye className="w-4 h-4" />
                        Mở gợi ý ({ptsLabel})
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* 4 Answer Choice Cards */}
          <div className="space-y-2.5">
            <p className={isPresentation ? 'text-xl font-bold text-[#142644]' : 'text-base font-bold text-[#142644]'}>
              {isCharacterGame
                ? 'Chọn danh nhân lịch sử tương ứng với hồ sơ trên:'
                : 'Chọn hiện vật / di sản lịch sử tương ứng:'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {current.options.map((opt, idx) => {
                const chosen = selectedOpt === opt;
                const right = opt === current.answerTitle;
                let cls =
                  'bg-white border-stone-300 text-[#142644] hover:border-[#B28A43] hover:bg-[#F8F6F0]';
                if (answered) {
                  if (right) cls = 'bg-emerald-50 border-[#22C55E] text-emerald-950 font-bold';
                  else if (chosen) cls = 'bg-red-50 border-[#EF4444] text-red-950';
                  else cls = 'bg-white border-stone-200 text-slate-400';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={answered}
                    onClick={() => handleSelectOption(opt)}
                    className={`min-h-[60px] p-4 rounded-xl border-2 text-left transition-all flex items-start gap-3 cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    <span className="w-8 h-8 rounded-lg bg-[#F8F6F0] border border-stone-300 text-[#142644] font-bold flex items-center justify-center shrink-0 text-base">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className={isPresentation ? 'text-2xl font-semibold leading-snug' : 'text-[18px] font-semibold leading-snug'}>
                      {opt}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* UNLOCKED FULL HISTORICAL DOSSIER */}
          {answered && (
            <div
              className={`rounded-2xl border-2 p-5 space-y-3 hs-pop ${
                isCorrect
                  ? 'bg-emerald-50/70 border-[#22C55E]'
                  : 'bg-amber-50/70 border-[#B28A43]'
              }`}
            >
              <div className="flex items-center gap-2">
                {isCorrect ? (
                  <CheckCircle2 className="w-6 h-6 text-[#22C55E] shrink-0" />
                ) : (
                  <XCircle className="w-6 h-6 text-[#EF4444] shrink-0" />
                )}
                <h3 className="font-serif text-xl font-bold text-[#142644]">
                  {isCorrect
                    ? `Giải mã chính xác (+${potentialPts} điểm)! Hồ sơ: ${current.answerTitle}`
                    : `Đáp án đúng: ${current.answerTitle}`}
                </h3>
              </div>

              <div className="bg-white rounded-xl border border-stone-200 p-4 space-y-2.5 text-[15px] text-slate-700">
                <p>
                  <strong className="text-[#142644] inline-flex items-center gap-1">
                    <UserCheck className="w-4 h-4 text-[#B28A43]" />
                    {isCharacterGame ? 'Tiểu sử & Thời kì:' : 'Xuất xứ & Chất liệu:'}
                  </strong>{' '}
                  {current.era} — {current.roleOrOrigin}
                </p>
                <div>
                  <strong className="text-[#142644] inline-flex items-center gap-1">
                    <BookOpen className="w-4 h-4 text-[#B28A43]" />
                    {isCharacterGame ? 'Đóng góp tiêu biểu:' : 'Đặc điểm hiện vật:'}
                  </strong>
                  <ul className="list-disc pl-5 mt-1 space-y-1">
                    {current.contributionsOrCharacteristics.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
                <p>
                  <strong className="text-[#142644]">Ý nghĩa lịch sử & Sự kiện liên quan:</strong>{' '}
                  {current.relatedEventsOrValue}
                </p>
                <p className="text-sm text-slate-500 flex items-center gap-1.5 pt-1 border-t border-stone-100">
                  <ScrollText className="w-4 h-4 text-[#795C3A] shrink-0" />
                  Nguồn tư liệu: {current.sourceRef}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </GameHUD>
  );
}
