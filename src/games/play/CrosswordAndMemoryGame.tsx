import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Delete, Eye, Grid3X3, Image as ImageIcon, Layers, Sparkles } from 'lucide-react';
import {
  CROSSWORD_ROWS,
  CROSSWORD_VERTICAL_KEYWORD,
  HERITAGE_PUZZLE_PLATES,
  type GameDefinition,
} from '../gamesCatalog';
import {
  GameAudioManager,
  shuffleArray,
  type GamePlayMode,
  type GameResultPayload,
  type GameReviewItem,
} from '../gameEngine';
import { GameHUD } from '../components/GameHUD';

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

const MEMORY_PAIRS = [
  { pairId: 'm1', a: 'Ngô Quyền', b: 'Đại thắng Bạch Đằng (938)', exp: 'Ngô Quyền đánh tan quân Nam Hán trên sông Bạch Đằng năm 938, chấm dứt hơn 1.000 năm Bắc thuộc.' },
  { pairId: 'm2', a: 'Vua Lý Thái Tổ', b: 'Chiếu dời đô Thăng Long (1010)', exp: 'Năm 1010, vua Lý Công Uẩn dời đô từ Hoa Lư ra thành Đại La và đổi tên là Thăng Long.' },
  { pairId: 'm3', a: 'Quang Trung – Nguyễn Huệ', b: 'Ngọc Hồi – Đống Đa (1789)', exp: 'Mùa xuân Kỷ Dậu 1789, nghĩa quân Tây Sơn đại phá 29 vạn quân Thanh xâm lược.' },
  { pairId: 'm4', a: 'Chủ tịch Hồ Chí Minh', b: 'Tuyên ngôn Độc lập (02/9/1945)', exp: 'Tại Quảng trường Ba Đình ngày 02/9/1945, Chủ tịch Hồ Chí Minh khai sinh nước Việt Nam Dân chủ Cộng hòa.' },
  { pairId: 'm5', a: 'Đại tướng Võ Nguyên Giáp', b: 'Chiến thắng Điện Biên Phủ (1954)', exp: 'Chỉ huy chiến dịch Điện Biên Phủ (07/5/1954) với phương châm "Đánh chắc, tiến chắc".' },
  { pairId: 'm6', a: 'Đại hội VI của Đảng', b: 'Khởi đầu công cuộc Đổi mới (1986)', exp: 'Tháng 12/1986, Đại hội VI đề ra đường lối Đổi mới toàn diện đất nước.' },
];

export function CrosswordAndMemoryGame({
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
  // ==================== GAME 6: CROSSWORD ====================
  const maxHighlight = useMemo(
    () => Math.max(...CROSSWORD_ROWS.map((r) => r.highlightIndex)),
    [],
  );

  const [cwGrid, setCwGrid] = useState<string[][]>(() =>
    CROSSWORD_ROWS.map((r) => Array.from({ length: r.answer.length }, () => '')),
  );
  const [activeCell, setActiveCell] = useState<{ row: number; col: number }>({ row: 0, col: 0 });
  const [cwChecked, setCwChecked] = useState(false);
  const [cwScore, setCwScore] = useState(0);
  const [cwHintCount, setCwHintCount] = useState(0);

  // ==================== GAME 7: 3D MEMORY FLIP ====================
  const [memSeed, setMemSeed] = useState(0);
  const memDeck = useMemo(() => {
    const cards = MEMORY_PAIRS.flatMap((p) => [
      { uid: `${p.pairId}-a`, pairId: p.pairId, role: 'Chủ thể / Nhân vật', text: p.a },
      { uid: `${p.pairId}-b`, pairId: p.pairId, role: 'Sự kiện / Mốc năm', text: p.b },
    ]);
    return shuffleArray(cards);
  }, [memSeed]);

  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [solvedPairs, setSolvedPairs] = useState<string[]>([]);
  const [peekUids, setPeekUids] = useState<string[]>([]);
  const [flipMoves, setFlipMoves] = useState(0);
  const [memStreak, setMemStreak] = useState(0);
  const [memBestStreak, setMemBestStreak] = useState(0);
  const [memLock, setMemLock] = useState(false);

  // ==================== GAME 13: 3x3 HERITAGE PUZZLE ====================
  const [plateIdx, setPlateIdx] = useState(0);
  const activePlate = HERITAGE_PUZZLE_PLATES[plateIdx];
  const makeShuffledTiles = () => {
    const arr = shuffleArray([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    if (arr.every((v, i) => v === i)) [arr[0], arr[1]] = [arr[1], arr[0]];
    return arr;
  };
  const [tiles, setTiles] = useState<number[]>(() => makeShuffledTiles());
  const [pickedTileIdx, setPickedTileIdx] = useState<number | null>(null);
  const [puzzleMoves, setPuzzleMoves] = useState(0);
  const [showRefImage, setShowRefImage] = useState(false);
  const [puzzleHintPair, setPuzzleHintPair] = useState<[number, number] | null>(null);
  const [puzzleSolved, setPuzzleSolved] = useState(false);

  const [startTime, setStartTime] = useState(() => Date.now());
  const [activeTeam, setActiveTeam] = useState<'A' | 'B'>('A');
  const [teamScores, setTeamScores] = useState({ teamA: 0, teamB: 0 });
  const cwContainerRef = useRef<HTMLDivElement | null>(null);

  const isPresentation = playMode === 'classroom';

  // ---- CROSSWORD KEYBOARD HANDLER ----
  const writeLetterToActiveCell = (letter: string) => {
    if (cwChecked) return;
    const { row, col } = activeCell;
    const rowLen = CROSSWORD_ROWS[row].answer.length;
    setCwGrid((prev) =>
      prev.map((r, rIdx) => (rIdx === row ? r.map((c, cIdx) => (cIdx === col ? letter : c)) : r)),
    );
    GameAudioManager.playFlip();
    if (col + 1 < rowLen) {
      setActiveCell({ row, col: col + 1 });
    } else if (row + 1 < CROSSWORD_ROWS.length) {
      setActiveCell({ row: row + 1, col: 0 });
    }
  };

  const handleBackspaceCell = () => {
    if (cwChecked) return;
    const { row, col } = activeCell;
    setCwGrid((prev) => {
      const next = prev.map((r) => [...r]);
      if (next[row][col]) {
        next[row][col] = '';
      } else if (col > 0) {
        next[row][col - 1] = '';
        setActiveCell({ row, col: col - 1 });
      }
      return next;
    });
  };

  useEffect(() => {
    if (game.mechanic !== 'crossword' || cwChecked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        writeLetterToActiveCell(e.key.toUpperCase());
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspaceCell();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveCell((p) => ({
          row: p.row,
          col: Math.min(CROSSWORD_ROWS[p.row].answer.length - 1, p.col + 1),
        }));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveCell((p) => ({ row: p.row, col: Math.max(0, p.col - 1) }));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveCell((p) => {
          const nextRow = Math.min(CROSSWORD_ROWS.length - 1, p.row + 1);
          return { row: nextRow, col: Math.min(CROSSWORD_ROWS[nextRow].answer.length - 1, p.col) };
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveCell((p) => {
          const nextRow = Math.max(0, p.row - 1);
          return { row: nextRow, col: Math.min(CROSSWORD_ROWS[nextRow].answer.length - 1, p.col) };
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // ==================== RENDER GAME 6: CROSSWORD ====================
  if (game.mechanic === 'crossword') {
    const filledRows = cwGrid.filter((r) => r.every((c) => c !== '')).length;
    const maxScore = CROSSWORD_ROWS.length * 15;

    const handleCwHint = () => {
      if (cwChecked) return;
      const targetRow = activeCell.row;
      const ans = CROSSWORD_ROWS[targetRow].answer;
      const emptyCol = cwGrid[targetRow].findIndex((ch, i) => ch !== ans[i]);
      const colToFill = emptyCol >= 0 ? emptyCol : activeCell.col;
      setCwGrid((prev) =>
        prev.map((r, rIdx) =>
          rIdx === targetRow ? r.map((c, cIdx) => (cIdx === colToFill ? ans[colToFill] : c)) : r,
        ),
      );
      setCwHintCount((h) => h + 1);
      GameAudioManager.playReveal();
    };

    const handleCwCheck = () => {
      const okRows = CROSSWORD_ROWS.filter((r, i) => cwGrid[i].join('') === r.answer).length;
      const pts = okRows * 15;
      setCwScore(pts);
      setCwChecked(true);
      if (okRows === CROSSWORD_ROWS.length) GameAudioManager.playVictory();
      else if (okRows >= 4) GameAudioManager.playCorrect();
      else GameAudioManager.playWrong();
      if (playMode === 'classroom') {
        setTeamScores((ts) => ({
          teamA: activeTeam === 'A' ? ts.teamA + pts : ts.teamA,
          teamB: activeTeam === 'B' ? ts.teamB + pts : ts.teamB,
        }));
      }
    };

    const handleCwComplete = () => {
      const durationSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      const okRows = CROSSWORD_ROWS.filter((r, i) => cwGrid[i].join('') === r.answer).length;
      const reviewItems: GameReviewItem[] = CROSSWORD_ROWS.map((r, i) => {
        const typed = cwGrid[i].join('') || '(Chưa điền)';
        return {
          id: `cw-${i}`,
          prompt: `Hàng ngang ${i + 1}: ${r.clue}`,
          userAnswer: typed,
          correctAnswer: r.answer,
          isCorrect: typed === r.answer,
          explanation: r.eraNote,
        };
      });
      onComplete({
        score: cwScore,
        maxScore,
        correctCount: okRows,
        wrongCount: CROSSWORD_ROWS.length - okRows,
        bestStreak: okRows,
        durationSec,
        reviewItems,
        teamScores: playMode === 'classroom' ? teamScores : undefined,
      });
    };

    return (
      <GameHUD
        game={game}
        playMode={playMode}
        score={cwScore}
        maxScore={maxScore}
        roundLabel={`Đã điền ${filledRows}/${CROSSWORD_ROWS.length} hàng · Hàng dọc: ${CROSSWORD_VERTICAL_KEYWORD.length} chữ`}
        progressPercent={cwChecked ? 100 : (filledRows / CROSSWORD_ROWS.length) * 100}
        isFullscreen={isFullscreen}
        onToggleFullscreen={onToggleFullscreen}
        onExit={onExit}
        onRestart={() => {
          setCwGrid(CROSSWORD_ROWS.map((r) => Array.from({ length: r.answer.length }, () => '')));
          setActiveCell({ row: 0, col: 0 });
          setCwChecked(false);
          setCwScore(0);
          setCwHintCount(0);
          setStartTime(Date.now());
        }}
        onHint={handleCwHint}
        hintDisabled={cwChecked || cwHintCount >= 5}
        hintLabel={`Gợi ý 1 chữ cái (${cwHintCount}/5)`}
        onCheck={handleCwCheck}
        checkLabel="Kiểm tra ô chữ"
        showNext={cwChecked}
        onNext={handleCwComplete}
        nextLabel="Xem tổng kết & lưu điểm"
        activeTeam={activeTeam}
        teamScores={teamScores}
        onSwitchTeam={setActiveTeam}
      >
        <div ref={cwContainerRef} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: INTERACTIVE ALIGNED CROSSWORD GRID */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white border border-[#B28A43]/40 rounded-2xl p-4 sm:p-5 overflow-x-auto">
              <div className="flex items-center justify-between gap-2 mb-4">
                <p className="text-sm font-bold text-[#142644] flex items-center gap-1.5">
                  <Grid3X3 className="w-4 h-4 text-[#B28A43]" />
                  Lưới ô chữ (Cột vàng đồng ghép thành từ khóa dọc 7 chữ cái)
                </p>
                {cwChecked && (
                  <span className="text-sm font-bold text-[#B28A43]">
                    Từ khóa dọc: {CROSSWORD_VERTICAL_KEYWORD}
                  </span>
                )}
              </div>

              <div className="space-y-2 min-w-[440px]">
                {CROSSWORD_ROWS.map((row, rIdx) => {
                  const leftPad = maxHighlight - row.highlightIndex;
                  const rowWord = cwGrid[rIdx].join('');
                  const isRowCorrect = cwChecked && rowWord === row.answer;
                  const isRowWrong = cwChecked && rowWord !== row.answer;
                  const isSelectedRow = activeCell.row === rIdx;

                  return (
                    <div
                      key={rIdx}
                      className={`flex items-center gap-1.5 p-1.5 rounded-xl transition-colors ${
                        isSelectedRow ? 'bg-[#E8CB91]/20' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveCell({ row: rIdx, col: 0 })}
                        className={`w-8 h-10 rounded-lg text-sm font-bold shrink-0 cursor-pointer ${
                          isSelectedRow
                            ? 'bg-[#142644] text-[#E8CB91]'
                            : 'bg-[#F8F6F0] text-[#142644] border border-stone-300'
                        }`}
                      >
                        {rIdx + 1}
                      </button>

                      {/* Alignment spacers so all highlightIndex cells align in ONE vertical golden column */}
                      {Array.from({ length: leftPad }).map((_, spIdx) => (
                        <span key={`sp-${spIdx}`} className="w-9 h-10 sm:w-10 sm:h-11 shrink-0" />
                      ))}

                      {row.answer.split('').map((ansCh, cIdx) => {
                        const isHighlight = cIdx === row.highlightIndex;
                        const isFocused = activeCell.row === rIdx && activeCell.col === cIdx;
                        const val = cwGrid[rIdx][cIdx];
                        return (
                          <button
                            key={cIdx}
                            type="button"
                            onClick={() => setActiveCell({ row: rIdx, col: cIdx })}
                            aria-label={`Hàng ${rIdx + 1}, ô ${cIdx + 1}`}
                            className={`w-9 h-10 sm:w-10 sm:h-11 rounded-lg border-2 font-mono font-bold text-lg sm:text-xl flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                              isRowCorrect
                                ? 'bg-emerald-50 border-[#22C55E] text-emerald-900'
                                : isRowWrong
                                  ? 'bg-red-50 border-[#EF4444] text-red-900'
                                  : isFocused
                                    ? 'bg-[#142644] border-[#B28A43] text-white scale-105 shadow-sm'
                                    : isHighlight
                                      ? 'bg-[#E8CB91]/40 border-[#B28A43] text-[#142644]'
                                      : 'bg-white border-stone-300 text-[#142644] hover:border-[#B28A43]'
                            }`}
                          >
                            {cwChecked && isRowWrong ? ansCh : val}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* On-screen Touch & Classroom Keypad */}
            {!cwChecked && (
              <div className="bg-white border border-stone-200 rounded-2xl p-3.5 space-y-2">
                <p className="text-xs font-semibold text-slate-500 text-center">
                  Gõ trực tiếp từ bàn phím hoặc chạm phím chữ bên dưới (viết liền không dấu)
                </p>
                {KEYBOARD_ROWS.map((kRow, kIdx) => (
                  <div key={kIdx} className="flex justify-center gap-1.5 flex-wrap">
                    {kRow.map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => writeLetterToActiveCell(ch)}
                        className="min-w-[36px] sm:min-w-[42px] min-h-[42px] rounded-lg bg-[#F8F6F0] hover:bg-[#142644] hover:text-white border border-stone-300 font-bold text-base text-[#142644] transition-colors cursor-pointer"
                      >
                        {ch}
                      </button>
                    ))}
                    {kIdx === 2 && (
                      <button
                        type="button"
                        onClick={handleBackspaceCell}
                        aria-label="Xóa chữ"
                        className="px-3 min-h-[42px] rounded-lg bg-stone-200 hover:bg-stone-300 text-[#142644] font-semibold text-sm flex items-center gap-1 cursor-pointer"
                      >
                        <Delete className="w-4 h-4" /> Xóa
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: CLUES LIST */}
          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-serif text-xl font-bold text-[#142644]">
              Gợi ý 7 hàng ngang
            </h2>
            <div className="space-y-2">
              {CROSSWORD_ROWS.map((row, idx) => {
                const active = activeCell.row === idx;
                const done = cwChecked && cwGrid[idx].join('') === row.answer;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveCell({ row: idx, col: 0 })}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      done
                        ? 'bg-emerald-50 border-[#22C55E] text-emerald-950'
                        : active
                          ? 'bg-[#142644] border-[#142644] text-white'
                          : 'bg-[#F8F6F0] border-stone-200 hover:border-[#B28A43] text-[#142644]'
                    }`}
                  >
                    <p className={`text-xs font-bold ${active ? 'text-[#E8CB91]' : 'text-[#B28A43]'}`}>
                      Hàng ngang {idx + 1} · {row.answer.length} chữ cái
                    </p>
                    <p className={`mt-0.5 leading-snug ${isPresentation ? 'text-xl' : 'text-[15px]'}`}>
                      {row.clue}
                    </p>
                    {cwChecked && (
                      <p className={`text-xs mt-1 font-semibold ${active ? 'text-emerald-200' : 'text-emerald-700'}`}>
                        Đáp án: {row.answer} — {row.eraNote}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </GameHUD>
    );
  }

  // ==================== RENDER GAME 7: 3D MEMORY CARD FLIP ====================
  if (game.mechanic === 'memory_flip') {
    const liveScore = Math.max(0, Math.min(100, solvedPairs.length * 16 + (solvedPairs.length === 6 ? 4 : 0)));

    const handleFlipCard = (uid: string, pairId: string) => {
      if (memLock || flippedUids.includes(uid) || solvedPairs.includes(pairId)) return;
      GameAudioManager.playFlip();
      const nextFlipped = [...flippedUids, uid];
      setFlippedUids(nextFlipped);

      if (nextFlipped.length === 2) {
        setMemLock(true);
        const nextMoves = flipMoves + 1;
        setFlipMoves(nextMoves);
        const [c1, c2] = nextFlipped.map((id) => memDeck.find((d) => d.uid === id)!);
        if (c1.pairId === c2.pairId) {
          const nextSolved = [...solvedPairs, c1.pairId];
          const ns = memStreak + 1;
          setSolvedPairs(nextSolved);
          setMemStreak(ns);
          setMemBestStreak((b) => Math.max(b, ns));
          GameAudioManager.playCorrect();
          if (playMode === 'classroom') {
            setTeamScores((ts) => ({
              teamA: activeTeam === 'A' ? ts.teamA + 20 : ts.teamA,
              teamB: activeTeam === 'B' ? ts.teamB + 20 : ts.teamB,
            }));
          }
          window.setTimeout(() => {
            setFlippedUids([]);
            setMemLock(false);
            if (nextSolved.length === MEMORY_PAIRS.length) {
              GameAudioManager.playVictory();
              const finalPts = Math.max(40, 100 - Math.max(0, nextMoves - MEMORY_PAIRS.length) * 4);
              const durationSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
              onComplete({
                score: finalPts,
                maxScore: 100,
                correctCount: MEMORY_PAIRS.length,
                wrongCount: Math.max(0, nextMoves - MEMORY_PAIRS.length),
                bestStreak: Math.max(memBestStreak, ns),
                durationSec,
                reviewItems: MEMORY_PAIRS.map((p) => ({
                  id: p.pairId,
                  prompt: `${p.a} ↔ ${p.b}`,
                  userAnswer: 'Đã ghép cặp thành công',
                  correctAnswer: `${p.a} – ${p.b}`,
                  isCorrect: true,
                  explanation: p.exp,
                })),
                teamScores: playMode === 'classroom' ? teamScores : undefined,
              });
            }
          }, 420);
        } else {
          setMemStreak(0);
          GameAudioManager.playWrong();
          window.setTimeout(() => {
            setFlippedUids([]);
            setMemLock(false);
          }, 760);
        }
      }
    };

    const handleMemHint = () => {
      if (memLock || peekUids.length > 0) return;
      const unsolved = MEMORY_PAIRS.find((p) => !solvedPairs.includes(p.pairId));
      if (!unsolved) return;
      GameAudioManager.playReveal();
      const pairUids = memDeck.filter((c) => c.pairId === unsolved.pairId).map((c) => c.uid);
      setPeekUids(pairUids);
      window.setTimeout(() => setPeekUids([]), 1200);
    };

    return (
      <GameHUD
        game={game}
        playMode={playMode}
        score={liveScore}
        maxScore={100}
        roundLabel={`Đã ghép ${solvedPairs.length}/${MEMORY_PAIRS.length} cặp · ${flipMoves} lượt`}
        progressPercent={(solvedPairs.length / MEMORY_PAIRS.length) * 100}
        streak={memStreak}
        isFullscreen={isFullscreen}
        onToggleFullscreen={onToggleFullscreen}
        onExit={onExit}
        onRestart={() => {
          setMemSeed((s) => s + 1);
          setFlippedUids([]);
          setSolvedPairs([]);
          setPeekUids([]);
          setFlipMoves(0);
          setMemStreak(0);
          setMemBestStreak(0);
          setMemLock(false);
          setStartTime(Date.now());
        }}
        onHint={handleMemHint}
        hintDisabled={solvedPairs.length === MEMORY_PAIRS.length || peekUids.length > 0}
        hintLabel="Soi nhanh 1 cặp (1,2s)"
        activeTeam={activeTeam}
        teamScores={teamScores}
        onSwitchTeam={setActiveTeam}
      >
        <div className="space-y-5 max-w-4xl mx-auto">
          <div className="bg-white border border-[#B28A43]/35 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-base font-medium text-[#142644] flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#B28A43]" />
              Lật 2 thẻ bài 3D mỗi lượt để ghi nhớ vị trí và ghép 6 cặp Nhân vật – Sự kiện lịch sử.
            </p>
            <span className="text-sm font-bold text-[#795C3A] tabular-nums">
              Số lượt đã lật: {flipMoves}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 sm:gap-4">
            {memDeck.map((card) => {
              const isSolved = solvedPairs.includes(card.pairId);
              const isFlipped = isSolved || flippedUids.includes(card.uid) || peekUids.includes(card.uid);
              return (
                <button
                  key={card.uid}
                  type="button"
                  disabled={isSolved || memLock}
                  onClick={() => handleFlipCard(card.uid, card.pairId)}
                  className="hs-flip-scene h-32 sm:h-36 w-full text-left cursor-pointer disabled:cursor-default focus-visible:outline-2 focus-visible:outline-[#B28A43] rounded-2xl"
                >
                  <div className="hs-flip-card" data-flipped={isFlipped ? 'true' : 'false'}>
                    {/* CARD BACK: DONG SON BRONZE MEDALLION */}
                    <div className="hs-flip-face rounded-2xl bg-[#142644] border-2 border-[#B28A43] p-3 flex flex-col items-center justify-center text-center shadow-sm hover:bg-[#1b335a] transition-colors">
                      <svg viewBox="0 0 60 60" className="w-12 h-12" aria-hidden="true">
                        <circle cx="30" cy="30" r="24" fill="none" stroke="#E8CB91" strokeWidth="1.5" strokeDasharray="3 3" />
                        <circle cx="30" cy="30" r="14" fill="none" stroke="#B28A43" strokeWidth="1.5" />
                        <circle cx="30" cy="30" r="5" fill="#E8CB91" />
                      </svg>
                      <span className="text-xs font-bold tracking-wider text-[#E8CB91] mt-1">
                        HISTORY 3D
                      </span>
                    </div>

                    {/* CARD FRONT: HISTORICAL KNOWLEDGE */}
                    <div
                      className={`hs-flip-face hs-flip-back rounded-2xl border-2 p-3.5 flex flex-col justify-between shadow-sm ${
                        isSolved
                          ? 'bg-emerald-50 border-[#22C55E] text-emerald-950'
                          : 'bg-white border-[#142644] text-[#142644]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#B28A43]">
                        <span>{card.role}</span>
                        {isSolved && <CheckCircle2 className="w-4 h-4 text-[#22C55E]" />}
                      </div>
                      <p className={`font-bold leading-snug ${isPresentation ? 'text-xl' : 'text-sm sm:text-base'}`}>
                        {card.text}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </GameHUD>
    );
  }

  // ==================== RENDER GAME 13: 3x3 HERITAGE IMAGE PUZZLE ====================
  const correctTilesCount = tiles.filter((v, i) => v === i).length;
  const swapTiles = (idxA: number, idxB: number) => {
    if (puzzleSolved || idxA === idxB) return;
    GameAudioManager.playFlip();
    const next = [...tiles];
    [next[idxA], next[idxB]] = [next[idxB], next[idxA]];
    const nextMoves = puzzleMoves + 1;
    setTiles(next);
    setPuzzleMoves(nextMoves);
    setPickedTileIdx(null);
    setPuzzleHintPair(null);

    if (next.every((v, i) => v === i)) {
      setPuzzleSolved(true);
      GameAudioManager.playVictory();
    }
  };

  const handlePuzzleHint = () => {
    if (puzzleSolved) return;
    const misplacedIdx = tiles.findIndex((v, i) => v !== i);
    if (misplacedIdx < 0) return;
    const targetIdx = tiles.findIndex((v) => v === misplacedIdx);
    if (targetIdx >= 0) {
      GameAudioManager.playReveal();
      setPuzzleHintPair([misplacedIdx, targetIdx]);
    }
  };

  const handlePuzzleFinish = () => {
    const durationSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    const finalPts = puzzleSolved
      ? Math.max(55, 100 - Math.max(0, puzzleMoves - 6) * 3)
      : Math.round((correctTilesCount / 9) * 80);
    onComplete({
      score: finalPts,
      maxScore: 100,
      correctCount: correctTilesCount,
      wrongCount: 9 - correctTilesCount,
      bestStreak: correctTilesCount,
      durationSec,
      reviewItems: [
        {
          id: activePlate.id,
          prompt: `Phục dựng bức ảnh di sản: ${activePlate.title}`,
          userAnswer: puzzleSolved
            ? `Hoàn thành sau ${puzzleMoves} bước hoán đổi`
            : `Đúng ${correctTilesCount}/9 mảnh ghép`,
          correctAnswer: `${activePlate.title} (${activePlate.era})`,
          isCorrect: puzzleSolved,
          explanation: `${activePlate.fact} Nguồn: ${activePlate.sourceRef}`,
        },
      ],
      teamScores: playMode === 'classroom' ? teamScores : undefined,
    });
  };

  return (
    <GameHUD
      game={game}
      playMode={playMode}
      score={puzzleSolved ? Math.max(55, 100 - Math.max(0, puzzleMoves - 6) * 3) : Math.round((correctTilesCount / 9) * 80)}
      maxScore={100}
      roundLabel={`${activePlate.title} · Đúng ${correctTilesCount}/9 mảnh`}
      progressPercent={(correctTilesCount / 9) * 100}
      isFullscreen={isFullscreen}
      onToggleFullscreen={onToggleFullscreen}
      onExit={onExit}
      onRestart={() => {
        setTiles(makeShuffledTiles());
        setPickedTileIdx(null);
        setPuzzleMoves(0);
        setPuzzleHintPair(null);
        setPuzzleSolved(false);
        setStartTime(Date.now());
      }}
      onHint={handlePuzzleHint}
      hintDisabled={puzzleSolved}
      hintLabel="Chỉ 2 mảnh cần đổi"
      showNext={puzzleSolved}
      onNext={handlePuzzleFinish}
      nextLabel="Lưu kỷ lục & Xem kết quả"
      onFinishEarly={!puzzleSolved ? handlePuzzleFinish : undefined}
      activeTeam={activeTeam}
      teamScores={teamScores}
      onSwitchTeam={setActiveTeam}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start max-w-5xl mx-auto">
        <div className="lg:col-span-7 space-y-3">
          {/* Heritage Plate Switcher */}
          <div className="flex flex-wrap gap-2">
            {HERITAGE_PUZZLE_PLATES.map((pl, idx) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => {
                  setPlateIdx(idx);
                  setTiles(makeShuffledTiles());
                  setPickedTileIdx(null);
                  setPuzzleMoves(0);
                  setPuzzleHintPair(null);
                  setPuzzleSolved(false);
                }}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-sm font-semibold border cursor-pointer transition-colors ${
                  idx === plateIdx
                    ? 'bg-[#142644] text-white border-[#142644]'
                    : 'bg-white text-[#142644] border-stone-300 hover:border-[#B28A43]'
                }`}
              >
                {pl.title}
              </button>
            ))}
          </div>

          {/* 3x3 Interactive Swap Grid */}
          <div className="grid grid-cols-3 gap-2 bg-[#142644] p-2.5 rounded-2xl aspect-[4/3] shadow-md">
            {tiles.map((tileNum, posIdx) => {
              const row = Math.floor(tileNum / 3);
              const col = tileNum % 3;
              const isPicked = pickedTileIdx === posIdx;
              const isRight = tileNum === posIdx;
              const isHinted = puzzleHintPair?.includes(posIdx);

              return (
                <button
                  key={posIdx}
                  type="button"
                  draggable={!puzzleSolved}
                  onDragStart={() => setPickedTileIdx(posIdx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (pickedTileIdx !== null) swapTiles(pickedTileIdx, posIdx);
                  }}
                  onClick={() => {
                    if (puzzleSolved) return;
                    if (pickedTileIdx === null) setPickedTileIdx(posIdx);
                    else if (pickedTileIdx === posIdx) setPickedTileIdx(null);
                    else swapTiles(pickedTileIdx, posIdx);
                  }}
                  style={{
                    backgroundImage: `url(${activePlate.imageUrl})`,
                    backgroundSize: '300% 300%',
                    backgroundPosition: `${col * 50}% ${row * 50}%`,
                  }}
                  className={`rounded-xl relative overflow-hidden border-2 transition-transform cursor-pointer ${
                    isPicked
                      ? 'border-[#E8CB91] scale-95 ring-2 ring-[#E8CB91]'
                      : isHinted
                        ? 'border-amber-400 ring-2 ring-amber-300'
                        : isRight
                          ? 'border-[#22C55E]'
                          : 'border-white/75'
                  }`}
                >
                  <span className="absolute top-1.5 left-1.5 bg-[#142644]/80 text-[#E8CB91] text-xs font-bold px-2 py-0.5 rounded-md tabular-nums">
                    {tileNum + 1}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT: REFERENCE & HERITAGE DOSSIER */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif text-xl font-bold text-[#142644]">{activePlate.title}</h3>
              <span className="text-sm font-bold text-[#B28A43] tabular-nums">{puzzleMoves} bước</span>
            </div>
            <p className="text-sm text-[#795C3A] font-medium">{activePlate.era}</p>
            <p className="text-[15px] text-slate-600">
              Nhấn lần lượt 2 mảnh hoặc kéo thả trực tiếp 1 mảnh lên mảnh khác để hoán đổi vị trí.
            </p>
            <button
              type="button"
              onClick={() => setShowRefImage((v) => !v)}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 bg-[#F8F6F0] hover:border-[#B28A43] text-[#142644] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              {showRefImage ? <Eye className="w-4 h-4" /> : <ImageIcon className="w-4 h-4 text-[#B28A43]" />}
              {showRefImage ? 'Ẩn ảnh mẫu đối chiếu' : 'Xem ảnh mẫu đối chiếu'}
            </button>
            {showRefImage && (
              <img
                src={activePlate.imageUrl}
                alt={activePlate.title}
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover rounded-xl border border-stone-200"
              />
            )}
          </div>

          {puzzleSolved && (
            <div className="bg-emerald-50 border-2 border-[#22C55E] rounded-2xl p-5 space-y-2 hs-pop">
              <p className="font-bold text-lg text-emerald-950 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#22C55E]" />
                Phục dựng hoàn chỉnh di sản!
              </p>
              <p className="text-[15px] text-slate-700 leading-relaxed">{activePlate.fact}</p>
              <p className="text-xs text-slate-500">Nguồn: {activePlate.sourceRef}</p>
            </div>
          )}
        </div>
      </div>
    </GameHUD>
  );
}
