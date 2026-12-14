import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, MapPin, RotateCcw, Trophy, XCircle } from 'lucide-react';
import type { HistoricalMapChallenge, HistoricalMapLandmark, HistoricalMapStory } from '../../types/history';
import { normalizeVietnameseText } from '../../utils/vietnameseText';

interface MapChallengeRunnerProps {
  story: HistoricalMapStory;
  clickedLandmarkForChallenge: HistoricalMapLandmark | null;
  onRequestMapPinpointMode: (active: boolean) => void;
  onClearClickedLandmark: () => void;
  onCompleteChallengeSet: (score: number, maxScore: number) => void;
}

export function MapChallengeRunner({
  story,
  clickedLandmarkForChallenge,
  onRequestMapPinpointMode,
  onClearClickedLandmark,
  onCompleteChallengeSet,
}: MapChallengeRunnerProps) {
  const challenges = story.challenges;
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string } | null>(null);
  const [finished, setFinished] = useState(false);

  // State for Match pairs
  const [matchSelections, setMatchSelections] = useState<Record<string, string>>({});
  // State for Stage ordering
  const [orderIds, setOrderIds] = useState<string[]>([]);
  // State for Source analysis MCQ
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  const current: HistoricalMapChallenge | undefined = challenges[idx];
  const maxScore = useMemo(() => challenges.reduce((acc, c) => acc + c.points, 0), [challenges]);

  // Reset on story change
  useEffect(() => {
    setIdx(0);
    setScore(0);
    setFeedback(null);
    setFinished(false);
    setMatchSelections({});
    setSelectedOption(null);
  }, [story.id]);

  // Setup per-challenge state & notify parent when map pinpoint mode is active
  useEffect(() => {
    setFeedback(null);
    setMatchSelections({});
    setSelectedOption(null);
    if (current?.kind === 'order_stages' && current.orderedStageIds) {
      // Deterministic reversed/shuffled starting order so learner actually reorders
      const rev = [...current.orderedStageIds].reverse();
      setOrderIds(rev);
    } else {
      setOrderIds([]);
    }
    onRequestMapPinpointMode(!finished && current?.kind === 'pinpoint_landmark');
    return () => onRequestMapPinpointMode(false);
  }, [current?.id, current?.kind, finished, onRequestMapPinpointMode]);

  // Handle user clicking a landmark on the 2D/3D map during pinpoint challenge
  useEffect(() => {
    if (!clickedLandmarkForChallenge || !current || current.kind !== 'pinpoint_landmark' || feedback) return;
    const isCorrect = clickedLandmarkForChallenge.id === current.targetLandmarkId;
    if (isCorrect) {
      setScore((s) => s + current.points);
    }
    setFeedback({
      correct: isCorrect,
      message: isCorrect
        ? `Chính xác! Bạn đã xác định đúng ${normalizeVietnameseText(clickedLandmarkForChallenge.name)}. ${normalizeVietnameseText(current.explanation)}`
        : `Chưa chính xác (bạn vừa chọn: ${normalizeVietnameseText(clickedLandmarkForChallenge.name)}). ${normalizeVietnameseText(current.explanation)}`,
    });
    onClearClickedLandmark();
  }, [clickedLandmarkForChallenge, current, feedback, onClearClickedLandmark]);

  const shuffledEvents = useMemo(() => {
    if (!current?.pairs) return [];
    return [...current.pairs].sort((a, b) => a.event.localeCompare(b.event, 'vi'));
  }, [current]);

  if (challenges.length === 0) {
    return (
      <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 text-[15px] text-slate-600">
        Bản đồ này chưa có thử thách luyện tập. Giáo viên có thể bổ sung trực tiếp trong mục Tạo bản đồ lịch sử.
      </div>
    );
  }

  const submitMatch = () => {
    if (!current?.pairs) return;
    const allRight = current.pairs.every((p) => matchSelections[p.id] === p.event);
    if (allRight) setScore((s) => s + current.points);
    const pairLabel =
      current.kind === 'match_event_date' ? 'cặp mốc thời gian – sự kiện' : 'cặp địa danh – sự kiện';
    setFeedback({
      correct: allRight,
      message: allRight
        ? `Xuất sắc! Bạn đã ghép đúng tất cả các ${pairLabel}. ${normalizeVietnameseText(current.explanation)}`
        : `Một số ${pairLabel} chưa chính xác. ${normalizeVietnameseText(current.explanation)}`,
    });
  };

  const submitOrder = () => {
    if (!current?.orderedStageIds) return;
    const allRight = current.orderedStageIds.every((id, i) => orderIds[i] === id);
    if (allRight) setScore((s) => s + current.points);
    setFeedback({
      correct: allRight,
      message: allRight
        ? `Chính xác! Trình tự diễn biến hoàn toàn chuẩn xác. ${normalizeVietnameseText(current.explanation)}`
        : `Thứ tự giai đoạn chưa chính xác. ${normalizeVietnameseText(current.explanation)}`,
    });
  };

  const submitSourceOption = (optIdx: number) => {
    if (feedback || !current) return;
    setSelectedOption(optIdx);
    const isCorrect = optIdx === current.correctOptionIndex;
    if (isCorrect) setScore((s) => s + current.points);
    setFeedback({
      correct: isCorrect,
      message: `${isCorrect ? 'Chính xác! ' : 'Chưa chính xác. '}${normalizeVietnameseText(current.explanation)}`,
    });
  };

  const handleNext = () => {
    if (idx < challenges.length - 1) {
      setIdx((i) => i + 1);
    } else {
      setFinished(true);
      onRequestMapPinpointMode(false);
      onCompleteChallengeSet(score, maxScore);
    }
  };

  const handleRestart = () => {
    setIdx(0);
    setScore(0);
    setFeedback(null);
    setFinished(false);
  };

  if (finished) {
    const pct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 100;
    return (
      <div className="p-5 rounded-2xl bg-[#FAF8F4] border border-stone-200 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-[#15294B] text-[#E6C57B] mx-auto flex items-center justify-center">
          <Trophy className="w-6 h-6" />
        </div>
        <h3 className="text-[19px] font-bold text-[#15294B]">Hoàn thành thử thách bản đồ!</h3>
        <p className="text-[16px] text-slate-700">
          Điểm số: <strong className="text-[#15294B]">{score}/{maxScore}</strong> ({pct}%)
        </p>
        <p className="text-[14.5px] text-slate-600">
          Kết quả đã được lưu vào tiến độ học tập của bạn.
        </p>
        <button
          type="button"
          onClick={handleRestart}
          className="min-h-[44px] px-5 py-2 rounded-xl bg-[#15294B] text-white text-[15px] font-semibold inline-flex items-center gap-2 hover:bg-[#1f3b6b]"
        >
          <RotateCcw className="w-4 h-4" />
          Làm lại thử thách
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between text-[14px] text-slate-600">
        <span className="font-bold text-[#15294B]">
          Thử thách {idx + 1}/{challenges.length}
        </span>
        <span className="font-semibold text-[#A67C37]">Điểm: {score}/{maxScore}</span>
      </div>

      <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-3">
        <span className="inline-block px-2.5 py-0.5 rounded-md bg-white border border-stone-200 text-[12px] font-bold uppercase text-[#A67C37]">
          {current.kind === 'pinpoint_landmark' && 'Xác định vị trí trên bản đồ'}
          {current.kind === 'match_landmark_event' && 'Ghép địa danh với sự kiện'}
          {current.kind === 'match_event_date' && 'Ghép sự kiện với niên đại'}
          {current.kind === 'order_stages' && 'Sắp xếp thứ tự diễn biến'}
          {current.kind === 'analyze_source' && 'Phân tích tư liệu lịch sử'}
          {current.kind === 'result_significance' && 'Xác định kết quả & ý nghĩa'}
        </span>
        <p className="text-[15.5px] font-semibold text-[#15294B] leading-snug">
          {normalizeVietnameseText(current.prompt)}
        </p>

        {/* 1. Pinpoint on Map */}
        {current.kind === 'pinpoint_landmark' && (
          <div className="p-3 rounded-xl bg-white border border-dashed border-[#A67C37] flex items-start gap-2.5 text-[14.5px] text-slate-700">
            <MapPin className="w-5 h-5 text-[#B83227] shrink-0 mt-0.5" />
            <span>
              Nhãn tên trên bản đồ đang tạm ẩn. Hãy <strong>nhấn trực tiếp vào điểm số trên bản đồ 2D hoặc 3D</strong> bên cạnh để trả lời.
            </span>
          </div>
        )}

        {/* 2. Match Landmark – Event or Match Event – Date */}
        {(current.kind === 'match_landmark_event' || current.kind === 'match_event_date') && current.pairs && (
          <div className="space-y-2.5">
            {current.pairs.map((pair) => (
              <div key={pair.id} className="p-2.5 rounded-xl bg-white border border-stone-200 space-y-1.5">
                <p className="text-[14.5px] font-bold text-[#15294B]">{normalizeVietnameseText(pair.landmark)}</p>
                <select
                  disabled={Boolean(feedback)}
                  value={matchSelections[pair.id] ?? ''}
                  onChange={(e) => setMatchSelections((prev) => ({ ...prev, [pair.id]: e.target.value }))}
                  className="w-full min-h-[42px] px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-[14.5px] text-slate-800"
                >
                  <option value="">
                    {current.kind === 'match_event_date'
                      ? '-- Chọn sự kiện lịch sử tương ứng với mốc thời gian --'
                      : '-- Chọn sự kiện / thành tựu tương ứng --'}
                  </option>
                  {shuffledEvents.map((ev) => (
                    <option key={ev.id} value={ev.event}>
                      {normalizeVietnameseText(ev.event)}
                    </option>
                  ))}
                </select>
              </div>
            ))}
            {!feedback && (
              <button
                type="button"
                disabled={current.pairs.some((p) => !matchSelections[p.id])}
                onClick={submitMatch}
                className="w-full min-h-[44px] rounded-xl bg-[#15294B] text-white text-[15px] font-semibold disabled:opacity-45 hover:bg-[#1f3b6b]"
              >
                Kiểm tra kết quả ghép
              </button>
            )}
          </div>
        )}

        {/* 3. Order Stages Chronologically */}
        {current.kind === 'order_stages' && (
          <div className="space-y-2">
            {orderIds.map((stId, position) => {
              const st = story.stages.find((s) => s.id === stId);
              if (!st) return null;
              return (
                <div
                  key={stId}
                  className="p-2.5 rounded-xl bg-white border border-stone-200 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-[14.5px] font-semibold text-[#15294B] leading-snug">
                      {position + 1}. {normalizeVietnameseText(st.title.replace(/^Giai đoạn \d+:\s*/i, ''))}
                    </p>
                  </div>
                  {!feedback && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={position === 0}
                        onClick={() => {
                          const next = [...orderIds];
                          [next[position - 1], next[position]] = [next[position], next[position - 1]];
                          setOrderIds(next);
                        }}
                        aria-label="Di chuyển lên"
                        className="w-9 h-9 rounded-lg border border-stone-300 bg-[#FAF8F4] flex items-center justify-center disabled:opacity-35"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={position === orderIds.length - 1}
                        onClick={() => {
                          const next = [...orderIds];
                          [next[position + 1], next[position]] = [next[position], next[position + 1]];
                          setOrderIds(next);
                        }}
                        aria-label="Di chuyển xuống"
                        className="w-9 h-9 rounded-lg border border-stone-300 bg-[#FAF8F4] flex items-center justify-center disabled:opacity-35"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            {!feedback && (
              <button
                type="button"
                onClick={submitOrder}
                className="w-full min-h-[44px] rounded-xl bg-[#15294B] text-white text-[15px] font-semibold hover:bg-[#1f3b6b]"
              >
                Xác nhận thứ tự thời gian
              </button>
            )}
          </div>
        )}

        {/* 4. Analyze Source or Result & Significance MCQ */}
        {(current.kind === 'analyze_source' || current.kind === 'result_significance') && current.options && (
          <div className="space-y-2.5">
            {current.sourceQuote && (
              <blockquote className="p-3 rounded-xl bg-white border-l-4 border-[#A67C37] text-[14.5px] italic text-slate-700">
                {normalizeVietnameseText(current.sourceQuote)}
              </blockquote>
            )}
            <div className="space-y-2">
              {current.options.map((opt, optIdx) => {
                const isChosen = selectedOption === optIdx;
                const isRight = optIdx === current.correctOptionIndex;
                let cls = 'bg-white border-stone-200 text-slate-800 hover:border-[#A67C37]';
                if (feedback) {
                  if (isRight) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
                  else if (isChosen) cls = 'bg-rose-50 border-rose-500 text-rose-900';
                }
                return (
                  <button
                    key={optIdx}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => submitSourceOption(optIdx)}
                    className={`w-full text-left min-h-[44px] px-3.5 py-2.5 rounded-xl border text-[14.5px] transition-colors ${cls}`}
                  >
                    {normalizeVietnameseText(opt)}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Immediate Feedback */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-[14.5px] space-y-2.5 ${
            feedback.correct
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-rose-50 border-rose-300 text-rose-950'
          }`}
        >
          <div className="flex items-start gap-2">
            {feedback.correct ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <p className="leading-relaxed">{feedback.message}</p>
          </div>
          <div className="flex gap-2">
            {!feedback.correct && (
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="flex-1 min-h-[42px] px-3 py-1.5 rounded-lg bg-white border border-stone-300 text-[#15294B] font-semibold text-[14.5px]"
              >
                Thử lại câu này
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="flex-1 min-h-[42px] px-3 py-1.5 rounded-lg bg-[#15294B] text-white font-semibold text-[14.5px]"
            >
              {idx < challenges.length - 1 ? 'Thử thách tiếp theo →' : 'Xem tổng kết điểm'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
