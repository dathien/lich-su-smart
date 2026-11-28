import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Clock,
  Gamepad2,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import {
  BUCKET_SORT_SET,
  CROSSWORD_ROWS,
  GAMES_CATALOG,
  HISTORIAN_CRITIC_CASES,
  MAP_QUIZ_TARGETS,
  ODD_ONE_OUT_SETS,
  type GameDefinition,
} from '../games/gamesCatalog';
import { HISTORICAL_CHARACTERS } from '../data/charactersData';
import { TIMELINE_EVENTS } from '../data/timelineData';
import { MUSEUM_EXHIBITS } from '../data/museumData';
import { HISTORICAL_SOURCES } from '../data/sourcesData';
import { DEFAULT_QUESTION_BANK } from '../questions/questionBankData';
import { db, type GameScoreRecord } from '../storage/db';

function GamePlayer({
  game,
  onExit,
  onSaveScore,
}: {
  game: GameDefinition;
  onExit: () => void;
  onSaveScore: (score: number, maxScore: number, durationSec: number) => void;
}) {
  const [startTime] = useState(() => Date.now());
  const [finished, setFinished] = useState(false);
  const [finalScore, setFinalScore] = useState({ score: 0, max: 100 });

  const finishGame = (score: number, max: number) => {
    const dur = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    setFinalScore({ score, max });
    setFinished(true);
    onSaveScore(score, max, dur);
  };

  // ---- MECHANIC 1: CLUE DEDUCTION (Games 1, 2, 10) ----
  const cluePool = useMemo(() => {
    if (game.id === 'g01-ai-la-nhan-vat') {
      return HISTORICAL_CHARACTERS.slice(0, 5).map((c) => ({
        title: c.name,
        clues: [
          `Thời kì: ${c.period} (${c.years})`,
          `Vai trò: ${c.role}`,
          `Đóng góp: ${c.contributions[0]}`,
        ],
        options: [
          c.name,
          ...HISTORICAL_CHARACTERS.filter((o) => o.id !== c.id)
            .slice(0, 3)
            .map((o) => o.name),
        ].sort(),
        explanation: c.historicalRole,
      }));
    }
    return MUSEUM_EXHIBITS.slice(0, 5).map((ex) => ({
      title: ex.name,
      clues: [
        `Niên đại: ${ex.era} · Chất liệu: ${ex.material}`,
        `Xuất xứ: ${ex.origin}`,
        `Đặc điểm: ${ex.characteristics}`,
      ],
      options: [
        ex.name,
        ...MUSEUM_EXHIBITS.filter((o) => o.id !== ex.id)
          .slice(0, 3)
          .map((o) => o.name),
      ].sort(),
      explanation: ex.historicalValue,
    }));
  }, [game.id]);

  const [stepIdx, setStepIdx] = useState(0);
  const [revealedClues, setRevealedClues] = useState(1);
  const [runningScore, setRunningScore] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  // ---- MECHANIC 2: PAIR MATCH (Games 3, 8) ----
  const pairItems = useMemo(() => {
    if (game.id === 'g08-noi-nhan-vat-su-kien') {
      return HISTORICAL_CHARACTERS.slice(0, 5).map((c) => ({
        id: c.id,
        left: c.name,
        right: c.contributions[0],
      }));
    }
    return TIMELINE_EVENTS.slice(0, 5).map((e) => ({
      id: e.id,
      left: e.title,
      right: e.yearDisplay,
    }));
  }, [game.id]);

  const shuffledRights = useMemo(
    () => [...pairItems].sort((a, b) => a.right.localeCompare(b.right, 'vi')),
    [pairItems],
  );
  const [pickedLeft, setPickedLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [pairMistakes, setPairMistakes] = useState(0);

  // ---- MECHANIC 3: TIMELINE SORT (Games 4, 12) ----
  const sortBase = useMemo(() => {
    const slice = game.id === 'g12-hanh-trinh-xuyen-thoi-gian' ? TIMELINE_EVENTS.slice(2, 7) : TIMELINE_EVENTS.slice(6, 11);
    return [...slice].sort((a, b) => a.year - b.year);
  }, [game.id]);
  const [sortArr, setSortArr] = useState(() =>
    [...sortBase].sort((a, b) => a.title.localeCompare(b.title, 'vi')),
  );

  // ---- MECHANIC 4: MAP CLICK (Games 5, 19) ----
  const [mapTargetIdx, setMapTargetIdx] = useState(0);
  const [lastClickPt, setLastClickPt] = useState<{ x: number; y: number; ok: boolean } | null>(null);

  // ---- MECHANIC 5: CROSSWORD (Game 6) ----
  const [cwInputs, setCwInputs] = useState<string[]>(() => CROSSWORD_ROWS.map(() => ''));

  // ---- MECHANIC 6: MEMORY FLIP (Game 7) ----
  const memDeck = useMemo(() => {
    const pairs = [
      { pairId: 'm1', a: 'Ngô Quyền', b: 'Bạch Đằng 938' },
      { pairId: 'm2', a: 'Lý Thái Tổ', b: 'Chiếu dời đô 1010' },
      { pairId: 'm3', a: 'Quang Trung', b: 'Ngọc Hồi – Đống Đa 1789' },
      { pairId: 'm4', a: 'Hồ Chí Minh', b: 'Tuyên ngôn Độc lập 1945' },
      { pairId: 'm5', a: 'Võ Nguyên Giáp', b: 'Điện Biên Phủ 1954' },
      { pairId: 'm6', a: 'Đại hội VI', b: 'Đổi mới 1986' },
    ];
    return pairs
      .flatMap((p) => [
        { uid: `${p.pairId}-a`, pairId: p.pairId, text: p.a },
        { uid: `${p.pairId}-b`, pairId: p.pairId, text: p.b },
      ])
      .sort((x, y) => x.text.localeCompare(y.text, 'vi'));
  }, []);
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [solvedPairs, setSolvedPairs] = useState<string[]>([]);
  const [flipMoves, setFlipMoves] = useState(0);

  // ---- MECHANIC 7: BLITZ 60S & SPEED STREAK (Games 9, 15, 20) ----
  const mcqPool = useMemo(
    () => DEFAULT_QUESTION_BANK.filter((q) => q.type === 'mcq' && q.options && q.correctOption),
    [],
  );
  const [timeLeft, setTimeLeft] = useState(60);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    if (game.mechanic !== 'blitz_60s' || finished) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          finishGame(runningScore, 100);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [game.mechanic, finished, runningScore]);

  // ---- MECHANIC 8: 3x3 HERITAGE IMAGE PUZZLE (Game 13) ----
  const [tiles, setTiles] = useState<number[]>([2, 0, 5, 3, 8, 1, 6, 4, 7]);
  const [pickedTileIdx, setPickedTileIdx] = useState<number | null>(null);
  const [puzzleMoves, setPuzzleMoves] = useState(0);

  // ---- MECHANIC 9: TRUE/FALSE (Game 14) ----
  const tfStatements = useMemo(
    () =>
      DEFAULT_QUESTION_BANK.filter((q) => q.type === 'true_false_4')
        .flatMap((q) => (q.statements ?? []).map((s) => ({ text: s.text, isTrue: s.isTrue, exp: q.explanation })))
        .slice(0, 8),
    [],
  );

  // ---- MECHANIC 10: BUCKET SORT (Game 17) ----
  const [bucketChoice, setBucketChoice] = useState<Record<string, 'A' | 'B'>>({});

  if (finished) {
    return (
      <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center max-w-xl mx-auto space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-[#FAF8F4] border border-[#C49A4C] mx-auto flex items-center justify-center text-[#A67C37]">
          <Trophy className="w-8 h-8" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">Hoàn thành trò chơi</p>
          <h2 className="font-serif text-2xl font-bold text-[#15294B] mt-1">{game.title}</h2>
          <p className="text-4xl font-bold text-[#15294B] tabular-nums mt-3">
            {finalScore.score} <span className="text-lg text-slate-500">/ {finalScore.max} điểm</span>
          </p>
          <p className="text-sm text-slate-600 mt-1">Điểm số đã được lưu tự động vào lịch sử trò chơi trên thiết bị.</p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="px-5 py-2.5 rounded-xl bg-[#15294B] text-white font-semibold text-sm hover:bg-[#1f3b6b]"
          >
            Chọn trò chơi khác
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
      {/* Top Game Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="p-2 rounded-lg border border-stone-200 text-slate-700 hover:bg-stone-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
              Trò chơi #{game.number} · {game.subtitle}
            </p>
            <h2 className="text-xl font-bold text-[#15294B]">{game.title}</h2>
          </div>
        </div>
        <div className="flex items-center gap-4 text-sm font-bold text-[#15294B] tabular-nums">
          {game.mechanic === 'blitz_60s' && (
            <span className="flex items-center gap-1 text-rose-700">
              <Clock className="w-4 h-4" /> {timeLeft}s
            </span>
          )}
          <span>Điểm: {runningScore}</span>
        </div>
      </div>

      {/* 1. CLUE DEDUCTION (Games 1, 2, 10) */}
      {game.mechanic === 'clue_deduction' && (() => {
        const cur = cluePool[stepIdx];
        const ptsForCurrent = revealedClues === 1 ? 20 : revealedClues === 2 ? 15 : 10;
        return (
          <div className="space-y-4 max-w-2xl">
            <p className="text-sm font-semibold text-slate-500 tabular-nums">
              Vòng {stepIdx + 1}/{cluePool.length} · Đoán đúng lúc này nhận <strong>+{ptsForCurrent} điểm</strong>
            </p>
            <div className="space-y-2">
              {cur.clues.slice(0, revealedClues).map((c, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-[#FAF8F4] border border-stone-200 text-[15px] text-slate-800">
                  <strong className="text-[#A67C37]">Gợi ý {idx + 1}:</strong> {c}
                </div>
              ))}
            </div>
            {revealedClues < 3 && (
              <button
                type="button"
                onClick={() => setRevealedClues((r) => Math.min(3, r + 1))}
                className="text-sm font-semibold text-[#2A527A] hover:underline"
              >
                + Mở thêm gợi ý tiếp theo
              </button>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              {cur.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    const ok = opt === cur.title;
                    const nextScore = runningScore + (ok ? ptsForCurrent : 0);
                    setRunningScore(nextScore);
                    setFeedback(ok ? `Chính xác! ${cur.explanation}` : `Chưa đúng. Đáp án là ${cur.title}. ${cur.explanation}`);
                    setTimeout(() => {
                      setFeedback(null);
                      setRevealedClues(1);
                      if (stepIdx + 1 >= cluePool.length) finishGame(nextScore, cluePool.length * 20);
                      else setStepIdx((s) => s + 1);
                    }, 1200);
                  }}
                  className="p-3.5 rounded-xl border border-stone-200 bg-white hover:border-[#15294B] text-left font-semibold text-sm text-[#15294B]"
                >
                  {opt}
                </button>
              ))}
            </div>
            {feedback && <p className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-sm text-slate-700">{feedback}</p>}
          </div>
        );
      })()}

      {/* 2. PAIR MATCH (Games 3, 8) */}
      {game.mechanic === 'pair_match' && (
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Chọn một thẻ cột trái rồi chọn thẻ tương ứng ở cột phải để ghép cặp. Đã ghép: <strong>{matchedIds.length}/{pairItems.length}</strong> (Sai: {pairMistakes})
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              {pairItems.map((it) => {
                const done = matchedIds.includes(it.id);
                return (
                  <button
                    key={it.id}
                    type="button"
                    disabled={done}
                    onClick={() => setPickedLeft(it.id)}
                    className={`w-full text-left p-3.5 rounded-xl border text-sm font-semibold ${
                      done
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800 opacity-60'
                        : pickedLeft === it.id
                          ? 'bg-[#15294B] text-white border-[#15294B]'
                          : 'bg-[#FAF8F4] border-stone-200 text-[#15294B]'
                    }`}
                  >
                    {it.left}
                  </button>
                );
              })}
            </div>
            <div className="space-y-2">
              {shuffledRights.map((it) => {
                const done = matchedIds.includes(it.id);
                return (
                  <button
                    key={it.id}
                    type="button"
                    disabled={done || !pickedLeft}
                    onClick={() => {
                      if (pickedLeft === it.id) {
                        const nextMatched = [...matchedIds, it.id];
                        const nextScore = runningScore + 20;
                        setMatchedIds(nextMatched);
                        setRunningScore(nextScore);
                        setPickedLeft(null);
                        if (nextMatched.length === pairItems.length) {
                          finishGame(Math.max(20, 100 - pairMistakes * 10), 100);
                        }
                      } else {
                        setPairMistakes((m) => m + 1);
                        setFeedback('Chưa khớp cặp! Thử lại nhé.');
                      }
                    }}
                    className={`w-full text-left p-3.5 rounded-xl border text-sm ${
                      done
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800 opacity-60'
                        : 'bg-white border-stone-200 hover:border-[#A67C37] text-slate-800'
                    }`}
                  >
                    {it.right}
                  </button>
                );
              })}
            </div>
          </div>
          {feedback && <p className="text-sm text-rose-700 font-medium">{feedback}</p>}
        </div>
      )}

      {/* 3. TIMELINE SORT (Games 4, 12) */}
      {game.mechanic === 'timeline_sort' && (
        <div className="space-y-4 max-w-2xl">
          <p className="text-sm text-slate-600">
            Sắp xếp 5 sự kiện theo đúng trình tự từ sớm nhất (1) đến muộn nhất (5):
          </p>
          <div className="space-y-2">
            {sortArr.map((ev, idx) => (
              <div key={ev.id} className="p-3.5 rounded-xl bg-[#FAF8F4] border border-stone-200 flex items-center justify-between gap-3">
                <span className="font-semibold text-[#15294B] text-[15px]">
                  {idx + 1}. {ev.title}
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      const next = [...sortArr];
                      [next[idx], next[idx - 1]] = [next[idx - 1], next[idx]];
                      setSortArr(next);
                    }}
                    className="p-2 rounded-lg bg-white border border-stone-200 disabled:opacity-35"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sortArr.length - 1}
                    onClick={() => {
                      const next = [...sortArr];
                      [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                      setSortArr(next);
                    }}
                    className="p-2 rounded-lg bg-white border border-stone-200 disabled:opacity-35"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              const ok = sortArr.filter((ev, i) => ev.id === sortBase[i].id).length;
              finishGame(ok * 20, sortBase.length * 20);
            }}
            className="px-5 py-2.5 rounded-xl bg-[#15294B] text-white font-semibold text-sm"
          >
            Chốt thứ tự & Chấm điểm
          </button>
        </div>
      )}

      {/* 4. MAP CLICK CHALLENGE (Games 5, 19) */}
      {game.mechanic === 'map_click' && (() => {
        const target = MAP_QUIZ_TARGETS[mapTargetIdx];
        return (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            <div className="md:col-span-5 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
                Địa danh {mapTargetIdx + 1}/{MAP_QUIZ_TARGETS.length}
              </p>
              <h3 className="text-xl font-bold text-[#15294B]">{target.name}</h3>
              <p className="text-[15px] text-slate-600">{target.hint}</p>
              <p className="text-xs text-slate-500">Nhấn trực tiếp lên vị trí tương ứng trên bản đồ lược đồ Việt Nam & Biển Đông.</p>
              {lastClickPt && (
                <p className={`text-sm font-semibold ${lastClickPt.ok ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {lastClickPt.ok ? 'Định vị chuẩn xác! +20 điểm' : 'Gần đúng khu vực! Đã hiển thị vị trí chuẩn.'}
                </p>
              )}
            </div>
            <div className="md:col-span-7">
              <svg
                viewBox="0 0 100 100"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = ((e.clientX - rect.left) / rect.width) * 100;
                  const y = ((e.clientY - rect.top) / rect.height) * 100;
                  const dist = Math.hypot(x - target.x, y - target.y);
                  const ok = dist <= 14;
                  const nextScore = runningScore + (ok ? 20 : dist <= 24 ? 10 : 0);
                  setRunningScore(nextScore);
                  setLastClickPt({ x, y, ok });
                  setTimeout(() => {
                    setLastClickPt(null);
                    if (mapTargetIdx + 1 >= MAP_QUIZ_TARGETS.length) {
                      finishGame(nextScore, MAP_QUIZ_TARGETS.length * 20);
                    } else {
                      setMapTargetIdx((i) => i + 1);
                    }
                  }, 950);
                }}
                className="w-full max-w-md mx-auto bg-[#d8e8f4] border border-stone-300 rounded-xl cursor-crosshair"
              >
                {/* Stylized Vietnam S-shape landmass & Hoang Sa / Truong Sa guides */}
                <path
                  d="M22,12 L48,14 L56,22 L46,28 L49,40 L58,52 L60,68 L52,84 L38,88 L35,76 L45,65 L48,50 L40,35 L26,24 Z"
                  fill="#e7d3a0"
                  stroke="#8b6523"
                  strokeWidth={1}
                />
                <circle cx={76} cy={48} r={3.5} fill="#c0392b" opacity={0.35} />
                <text x={68} y={55} fontSize={3.5} fill="#15294B">Hoàng Sa</text>
                <circle cx={80} cy={76} r={3.5} fill="#c0392b" opacity={0.35} />
                <text x={72} y={83} fontSize={3.5} fill="#15294B">Trường Sa</text>
                {lastClickPt && (
                  <>
                    <circle cx={lastClickPt.x} cy={lastClickPt.y} r={2.5} fill="#15294B" />
                    <circle cx={target.x} cy={target.y} r={3.2} fill="#16a34a" stroke="#fff" strokeWidth={0.8} />
                  </>
                )}
              </svg>
            </div>
          </div>
        );
      })()}

      {/* 5. CROSSWORD PUZZLE (Game 6) */}
      {game.mechanic === 'crossword' && (
        <div className="space-y-4 max-w-2xl">
          <p className="text-sm text-slate-600">
            Nhập từ khóa hàng ngang (viết liền không dấu). Ô tô màu vàng đồng ghép thành từ khóa dọc lịch sử!
          </p>
          <div className="space-y-3">
            {CROSSWORD_ROWS.map((row, rIdx) => (
              <div key={rIdx} className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-2">
                <p className="text-sm font-semibold text-[#15294B]">
                  Hàng ngang {rIdx + 1} ({row.answer.length} chữ cái): {row.clue}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    maxLength={row.answer.length}
                    value={cwInputs[rIdx]}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase().replace(/[^A-Z]/g, '');
                      setCwInputs((prev) => prev.map((x, i) => (i === rIdx ? val : x)));
                    }}
                    placeholder={`Nhập ${row.answer.length} chữ cái...`}
                    className="px-3 py-2 rounded-lg border border-stone-300 font-mono tracking-widest uppercase text-sm bg-white w-48"
                  />
                  <div className="flex gap-1">
                    {row.answer.split('').map((_ch, cIdx) => (
                      <span
                        key={cIdx}
                        className={`w-7 h-8 rounded border flex items-center justify-center font-mono font-bold text-sm ${
                          cIdx === row.highlightIndex
                            ? 'bg-[#C49A4C]/25 border-[#A67C37] text-[#15294B]'
                            : 'bg-white border-stone-300 text-slate-800'
                        }`}
                      >
                        {cwInputs[rIdx][cIdx] ?? ''}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              const ok = CROSSWORD_ROWS.filter((r, i) => cwInputs[i] === r.answer).length;
              finishGame(ok * 20, CROSSWORD_ROWS.length * 20);
            }}
            className="px-5 py-2.5 rounded-xl bg-[#15294B] text-white font-semibold text-sm"
          >
            Kiểm tra ô chữ
          </button>
        </div>
      )}

      {/* 6. MEMORY CARD FLIP (Game 7) */}
      {game.mechanic === 'memory_flip' && (
        <div className="space-y-4">
          <p className="text-sm text-slate-600 tabular-nums">
            Lật 2 thẻ để tìm cặp Nhân vật/Sự kiện khớp nhau. Đã mở: <strong>{solvedPairs.length}/6 cặp</strong> · Số lượt: {flipMoves}
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-w-2xl">
            {memDeck.map((card) => {
              const isOpen = flippedUids.includes(card.uid) || solvedPairs.includes(card.pairId);
              return (
                <button
                  key={card.uid}
                  type="button"
                  disabled={isOpen || flippedUids.length >= 2}
                  onClick={() => {
                    const nextFlipped = [...flippedUids, card.uid];
                    setFlippedUids(nextFlipped);
                    if (nextFlipped.length === 2) {
                      setFlipMoves((m) => m + 1);
                      const [c1, c2] = nextFlipped.map((u) => memDeck.find((d) => d.uid === u)!);
                      if (c1.pairId === c2.pairId) {
                        const nextSolved = [...solvedPairs, c1.pairId];
                        setSolvedPairs(nextSolved);
                        setRunningScore((s) => s + 15);
                        setFlippedUids([]);
                        if (nextSolved.length === 6) {
                          finishGame(Math.max(40, 100 - Math.max(0, flipMoves - 6) * 5), 100);
                        }
                      } else {
                        setTimeout(() => setFlippedUids([]), 750);
                      }
                    }
                  }}
                  className={`h-24 p-2 rounded-xl border text-xs sm:text-sm font-bold transition-all flex items-center justify-center text-center ${
                    solvedPairs.includes(card.pairId)
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                      : isOpen
                        ? 'bg-white border-[#15294B] text-[#15294B]'
                        : 'bg-[#15294B] border-[#15294B] text-[#E5C57B] hover:bg-[#1f3b6b]'
                  }`}
                >
                  {isOpen ? card.text : 'HS 3D'}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 7. 3x3 HERITAGE IMAGE PUZZLE (Game 13) */}
      {game.mechanic === 'image_puzzle' && (
        <div className="space-y-4 max-w-md">
          <p className="text-sm text-slate-600">
            Nhấn lần lượt 2 mảnh ảnh bất kì để hoán đổi vị trí cho đến khi bức ảnh <strong>Trống đồng Đông Sơn</strong> hoàn chỉnh! Số nước đi: <strong>{puzzleMoves}</strong>
          </p>
          <div className="grid grid-cols-3 gap-1.5 bg-stone-200 p-1.5 rounded-xl aspect-[4/3]">
            {tiles.map((tileNum, posIdx) => {
              const row = Math.floor(tileNum / 3);
              const col = tileNum % 3;
              const isSelected = pickedTileIdx === posIdx;
              const isRightPlace = tileNum === posIdx;
              return (
                <button
                  key={posIdx}
                  type="button"
                  onClick={() => {
                    if (pickedTileIdx === null) {
                      setPickedTileIdx(posIdx);
                    } else {
                      const next = [...tiles];
                      [next[pickedTileIdx], next[posIdx]] = [next[posIdx], next[pickedTileIdx]];
                      setTiles(next);
                      setPickedTileIdx(null);
                      setPuzzleMoves((m) => m + 1);
                      if (next.every((v, i) => v === i)) {
                        finishGame(Math.max(50, 100 - puzzleMoves * 3), 100);
                      }
                    }
                  }}
                  style={{
                    backgroundImage: 'url(/src/assets/images/museum_dong_son_drum_1795784435163.jpg)',
                    backgroundSize: '300% 300%',
                    backgroundPosition: `${col * 50}% ${row * 50}%`,
                  }}
                  className={`rounded-lg relative overflow-hidden border-2 transition-transform ${
                    isSelected ? 'border-[#C49A4C] scale-95' : isRightPlace ? 'border-emerald-400' : 'border-white'
                  }`}
                >
                  <span className="absolute top-1 left-1 bg-black/55 text-white text-[10px] font-bold px-1.5 rounded">
                    {tileNum + 1}
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setTiles([0, 1, 2, 3, 4, 5, 6, 7, 8])}
            className="text-xs text-slate-500 hover:underline flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Xem ảnh hoàn chỉnh
          </button>
        </div>
      )}

      {/* 8. TRUE / FALSE RAPID VERIFY (Game 14) */}
      {game.mechanic === 'true_false' && (() => {
        const cur = tfStatements[stepIdx];
        return (
          <div className="space-y-4 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
              Nhận định {stepIdx + 1}/{tfStatements.length}
            </p>
            <div className="p-5 rounded-xl bg-[#FAF8F4] border border-stone-200 text-lg font-bold text-[#15294B]">
              “{cur.text}”
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[true, false].map((val) => (
                <button
                  key={String(val)}
                  type="button"
                  onClick={() => {
                    const ok = val === cur.isTrue;
                    const nextScore = runningScore + (ok ? 12.5 : 0);
                    setRunningScore(nextScore);
                    setFeedback(ok ? `Chính xác! ${cur.exp}` : `Chưa đúng. Nhận định này là ${cur.isTrue ? 'ĐÚNG' : 'SAI'}. ${cur.exp}`);
                    setTimeout(() => {
                      setFeedback(null);
                      if (stepIdx + 1 >= tfStatements.length) finishGame(Math.round(nextScore), 100);
                      else setStepIdx((s) => s + 1);
                    }, 1100);
                  }}
                  className={`py-4 rounded-xl font-bold text-base border ${
                    val
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100'
                      : 'bg-rose-50 border-rose-300 text-rose-900 hover:bg-rose-100'
                  }`}
                >
                  {val ? 'ĐÚNG' : 'SAI'}
                </button>
              ))}
            </div>
            {feedback && <p className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-sm text-slate-700">{feedback}</p>}
          </div>
        );
      })()}

      {/* 9. ODD ONE OUT (Game 16) */}
      {game.mechanic === 'odd_one_out' && (() => {
        const cur = ODD_ONE_OUT_SETS[stepIdx];
        return (
          <div className="space-y-4 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
              Bộ {stepIdx + 1}/{ODD_ONE_OUT_SETS.length}
            </p>
            <h3 className="text-lg font-bold text-[#15294B]">{cur.prompt}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {cur.items.map((item, idx) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    const ok = idx === cur.oddIndex;
                    const nextScore = runningScore + (ok ? 25 : 0);
                    setRunningScore(nextScore);
                    setFeedback(ok ? `Chuẩn xác! ${cur.explanation}` : `Chưa đúng. ${cur.explanation}`);
                    setTimeout(() => {
                      setFeedback(null);
                      if (stepIdx + 1 >= ODD_ONE_OUT_SETS.length) finishGame(nextScore, 100);
                      else setStepIdx((s) => s + 1);
                    }, 1200);
                  }}
                  className="p-4 rounded-xl bg-[#FAF8F4] hover:border-[#15294B] border border-stone-200 text-left font-semibold text-[#15294B]"
                >
                  {item}
                </button>
              ))}
            </div>
            {feedback && <p className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-sm">{feedback}</p>}
          </div>
        );
      })()}

      {/* 10. BUCKET SORT PERIOD COMPARISON (Game 17) */}
      {game.mechanic === 'bucket_sort' && (
        <div className="space-y-4 max-w-3xl">
          <p className="text-sm text-slate-600">Phân loại từng sự kiện dưới đây vào đúng cuộc kháng chiến:</p>
          <div className="space-y-2.5">
            {BUCKET_SORT_SET.items.map((it) => (
              <div key={it.id} className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="font-semibold text-[#15294B] text-[15px]">{it.text}</span>
                <div className="flex gap-2 shrink-0">
                  {(['A', 'B'] as const).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBucketChoice((p) => ({ ...p, [it.id]: b }))}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        bucketChoice[it.id] === b
                          ? 'bg-[#15294B] text-white border-[#15294B]'
                          : 'bg-white text-slate-700 border-stone-300'
                      }`}
                    >
                      {b === 'A' ? 'Chống Pháp (45–54)' : 'Chống Mỹ (54–75)'}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              const ok = BUCKET_SORT_SET.items.filter((i) => bucketChoice[i.id] === i.target).length;
              finishGame(Math.round((ok / BUCKET_SORT_SET.items.length) * 100), 100);
            }}
            className="px-5 py-2.5 rounded-xl bg-[#15294B] text-white font-semibold text-sm"
          >
            Kiểm tra phân loại
          </button>
        </div>
      )}

      {/* 11. HISTORIAN CRITIC & SOURCE DECODE (Games 11, 18) */}
      {(game.mechanic === 'historian_critic' || game.mechanic === 'source_decode') && (() => {
        const cases =
          game.mechanic === 'historian_critic'
            ? HISTORIAN_CRITIC_CASES
            : HISTORICAL_SOURCES.slice(0, 4).map((s) => ({
                statement: `“${s.excerpt}”`,
                errorOptions: [
                  `${s.title} (${s.authorOrOrg})`,
                  ...HISTORICAL_SOURCES.filter((o) => o.id !== s.id)
                    .slice(0, 3)
                    .map((o) => `${o.title} (${o.authorOrOrg})`),
                ].sort(),
                correctIndex: -1, // compute below
                correctText: `${s.title} (${s.authorOrOrg})`,
                explanation: s.analysisPrompts.reflects,
              }));
        const cur = cases[stepIdx];
        const rightIdx =
          cur.correctIndex >= 0
            ? cur.correctIndex
            : cur.errorOptions.indexOf((cur as { correctText?: string }).correctText ?? '');

        return (
          <div className="space-y-4 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
              Hồ sơ {stepIdx + 1}/{cases.length}
            </p>
            <blockquote className="p-5 rounded-xl bg-[#FAF8F4] border border-stone-200 italic text-[15px] text-slate-800 leading-relaxed">
              {cur.statement}
            </blockquote>
            <div className="space-y-2">
              {cur.errorOptions.map((opt, idx) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    const ok = idx === rightIdx;
                    const nextScore = runningScore + (ok ? 25 : 0);
                    setRunningScore(nextScore);
                    setFeedback(ok ? `Chính xác! ${cur.explanation}` : `Chưa đúng. ${cur.explanation}`);
                    setTimeout(() => {
                      setFeedback(null);
                      if (stepIdx + 1 >= cases.length) finishGame(nextScore, cases.length * 25);
                      else setStepIdx((s) => s + 1);
                    }, 1200);
                  }}
                  className="w-full text-left p-3.5 rounded-xl bg-white hover:border-[#15294B] border border-stone-200 text-sm font-medium text-slate-800"
                >
                  {String.fromCharCode(65 + idx)}. {opt}
                </button>
              ))}
            </div>
            {feedback && <p className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-sm">{feedback}</p>}
          </div>
        );
      })()}

      {/* 12. BLITZ 60S / SPEED STREAK / MIXED GAUNTLET (Games 9, 15, 20) */}
      {(game.mechanic === 'blitz_60s' || game.mechanic === 'speed_streak' || game.mechanic === 'mixed_gauntlet') && (() => {
        const q = mcqPool[stepIdx % mcqPool.length];
        const totalRounds = game.mechanic === 'blitz_60s' ? 12 : 8;
        return (
          <div className="space-y-4 max-w-2xl">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Câu {stepIdx + 1}/{totalRounds} · Lớp {q.grade}</span>
              {streak >= 2 && <span className="text-[#A67C37]">Chuỗi đúng liên tiếp: x{streak}</span>}
            </div>
            <p className="text-lg font-bold text-[#15294B]">{q.content}</p>
            <div className="grid grid-cols-1 gap-2.5">
              {q.options?.map((o) => (
                <button
                  key={o.key}
                  type="button"
                  onClick={() => {
                    const ok = o.key === q.correctOption;
                    const nextStreak = ok ? streak + 1 : 0;
                    const pts = ok ? (game.mechanic === 'speed_streak' ? 10 + nextStreak * 5 : 12) : 0;
                    const nextScore = runningScore + pts;
                    setStreak(nextStreak);
                    setRunningScore(nextScore);
                    setFeedback(ok ? `Đúng (+${pts}đ)! ${q.explanation}` : `Đáp án đúng là ${q.correctOption}. ${q.explanation}`);
                    setTimeout(() => {
                      setFeedback(null);
                      if (stepIdx + 1 >= totalRounds) finishGame(Math.min(100, nextScore), 100);
                      else setStepIdx((s) => s + 1);
                    }, 850);
                  }}
                  className="text-left p-3.5 rounded-xl bg-[#FAF8F4] hover:border-[#15294B] border border-stone-200 text-sm text-slate-800"
                >
                  <strong>{o.key}.</strong> {o.text}
                </button>
              ))}
            </div>
            {feedback && <p className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-sm">{feedback}</p>}
          </div>
        );
      })()}
    </div>
  );
}

export function GamesPage() {
  const [activeGame, setActiveGame] = useState<GameDefinition | null>(null);
  const [catFilter, setCatFilter] = useState<string>('all');
  const [scores, setScores] = useState<GameScoreRecord[]>([]);

  useEffect(() => {
    db.gameScores.toArray().then(setScores).catch(() => {});
  }, []);

  const bestScoreMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of scores) {
      map[s.gameId] = Math.max(map[s.gameId] ?? 0, s.score);
    }
    return map;
  }, [scores]);

  const filtered = useMemo(() => {
    if (catFilter === 'all') return GAMES_CATALOG;
    return GAMES_CATALOG.filter((g) => g.category === catFilter);
  }, [catFilter]);

  const handleSaveScore = async (game: GameDefinition, score: number, maxScore: number, durationSec: number) => {
    const rec: GameScoreRecord = {
      gameId: game.id,
      gameName: game.title,
      grade: game.grades[0],
      score,
      maxScore,
      durationSec,
      playedAt: new Date().toISOString(),
    };
    await db.gameScores.add(rec);
    setScores((prev) => [...prev, rec]);
  };

  if (activeGame) {
    return (
      <GamePlayer
        game={activeGame}
        onExit={() => setActiveGame(null)}
        onSaveScore={(score, max, dur) => handleSaveScore(activeGame, score, max, dur)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
            Học mà chơi – Khắc sâu kiến thức lịch sử THPT
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#15294B] mt-1">
            20 Trò chơi Lịch sử Tương tác
          </h1>
          <p className="text-[15px] text-slate-600 mt-1">
            Mỗi trò chơi có cơ chế tương tác riêng (ô chữ, lật thẻ trí nhớ, ghép ảnh di sản 3×3, định vị bản đồ, thử thách 60s, nhà sử học nhí...) và tự động lưu kỷ lục điểm số.
          </p>
        </div>

        <div className="bg-[#FAF8F4] border border-stone-200 rounded-xl px-4 py-3 text-sm tabular-nums">
          <p className="text-xs text-slate-500">Đã chinh phục</p>
          <p className="text-xl font-bold text-[#15294B]">
            {Object.keys(bestScoreMap).length} / 20 trò chơi
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'Tất cả 20 trò chơi' },
          { id: 'tu_duy', label: 'Tư duy & Giải mã' },
          { id: 'nien_dai', label: 'Niên đại & Sự kiện' },
          { id: 'di_san', label: 'Di sản & Bản đồ' },
          { id: 'toc_do', label: 'Tốc độ & Tổng hợp' },
        ].map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCatFilter(c.id)}
            className={`px-3.5 py-2 rounded-xl text-sm font-semibold border ${
              catFilter === c.id ? 'bg-[#15294B] text-white border-[#15294B]' : 'bg-white text-slate-700 border-stone-200'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {filtered.map((game) => {
          const best = bestScoreMap[game.id];
          return (
            <button
              key={game.id}
              type="button"
              onClick={() => setActiveGame(game)}
              className="group text-left bg-white border border-stone-200 hover:border-[#A67C37] rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span className="text-[#A67C37]">Trò chơi #{game.number}</span>
                  {best !== undefined ? (
                    <span className="text-emerald-700 flex items-center gap-1 tabular-nums">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {best}đ
                    </span>
                  ) : (
                    <span>Lớp {game.grades.join('–')}</span>
                  )}
                </div>
                <h3 className="text-base font-bold text-[#15294B] mt-2 group-hover:text-[#2A527A]">
                  {game.title}
                </h3>
                <p className="text-sm text-slate-600 mt-1">{game.subtitle}</p>
              </div>
              <div className="flex items-center gap-1.5 text-sm font-semibold text-[#15294B]">
                <Gamepad2 className="w-4 h-4 text-[#A67C37]" />
                Chơi ngay
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
