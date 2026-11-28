import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Flag, RotateCcw, Trophy } from 'lucide-react';
import { DEFAULT_QUESTION_BANK } from '../questions/questionBankData';
import { ScoringEngine } from '../engines/assessmentEngines';
import { ExamPolicyRegistry } from '../exams/examPolicyRegistry';
import type { GradeLevel, QuestionItem } from '../types/history';

export function GraduationPrepPage() {
  const policy = ExamPolicyRegistry.getGraduationPolicy();

  const [mode, setMode] = useState<'lobby' | 'exam' | 'result'>('lobby');
  const [practiceScope, setPracticeScope] = useState<'tn_thpt_2025' | GradeLevel>('tn_thpt_2025');
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, string>>({});
  const [tfAnswers, setTfAnswers] = useState<Record<string, Record<'a' | 'b' | 'c' | 'd', boolean | null>>>({});
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(50 * 60);

  const startExam = (scope: 'tn_thpt_2025' | GradeLevel, retryWrongOnly?: QuestionItem[]) => {
    let selected: QuestionItem[] = [];
    if (retryWrongOnly && retryWrongOnly.length > 0) {
      selected = retryWrongOnly;
    } else if (scope === 'tn_thpt_2025') {
      const mcq12 = DEFAULT_QUESTION_BANK.filter((q) => q.grade === 12 && q.type === 'mcq').slice(0, 24);
      const tf12 = DEFAULT_QUESTION_BANK.filter((q) => q.grade === 12 && q.type === 'true_false_4').slice(0, 4);
      selected = [...mcq12, ...tf12];
    } else {
      selected = DEFAULT_QUESTION_BANK.filter((q) => q.grade === scope && q.type !== 'essay');
    }
    setQuestions(selected);
    setMcqAnswers({});
    setTfAnswers({});
    setFlaggedIds([]);
    setSecondsLeft(scope === 'tn_thpt_2025' ? 50 * 60 : 25 * 60);
    setMode('exam');
  };

  useEffect(() => {
    if (mode !== 'exam') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setMode('result');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [mode]);

  const grading = useMemo(() => {
    if (mode !== 'result') return null;
    return ScoringEngine.gradeSubmission(questions, mcqAnswers, tfAnswers);
  }, [mode, questions, mcqAnswers, tfAnswers]);

  const wrongQuestions = useMemo(() => {
    if (!grading) return [];
    const wrongIds = new Set(grading.perQuestion.filter((p) => !p.isFullCorrect).map((p) => p.questionId));
    return questions.filter((q) => wrongIds.has(q.id));
  }, [grading, questions]);

  const weakThemes = useMemo(() => {
    const counts: Record<string, number> = {};
    wrongQuestions.forEach((q) => {
      counts[q.themeTitle] = (counts[q.themeTitle] ?? 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [wrongQuestions]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const mcqList = questions.filter((q) => q.type !== 'true_false_4');
  const tfList = questions.filter((q) => q.type === 'true_false_4');

  if (mode === 'lobby') {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
            {policy.documentNumber} · Đề luyện tập chuẩn hóa
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#15294B]">
            Ôn tập & Luyện thi Tốt nghiệp THPT môn Lịch sử (2025 – 2026)
          </h1>
          <p className="text-[15px] text-slate-600 max-w-3xl leading-relaxed">
            {policy.structureSummary}
          </p>
        </div>

        {/* Non-Linear Scoring Table */}
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#15294B]">Quy tắc tính điểm Phần II (Trắc nghiệm Đúng/Sai 4 ý)</h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {ExamPolicyRegistry.getTrueFalseScoringTable().map((row) => (
              <div key={row.correctStatements} className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 text-center">
                <p className="text-xs font-semibold text-slate-500">{row.label}</p>
                <p className="text-2xl font-bold text-[#15294B] tabular-nums mt-1">{row.points.toFixed(2)}đ</p>
              </div>
            ))}
          </div>
        </div>

        {/* Practice Mode Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#15294B] text-white rounded-2xl p-6 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#E5C57B]">Chuẩn 2025 – 2026</p>
              <h3 className="text-xl font-bold mt-1">Thi thử TN THPT (50 phút)</h3>
              <p className="text-sm text-slate-200 mt-2">
                24 câu Trắc nghiệm nhiều lựa chọn (6,0đ) + 4 câu Đúng/Sai 4 ý (4,0đ) = 10,0 điểm.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setPracticeScope('tn_thpt_2025');
                startExam('tn_thpt_2025');
              }}
              className="w-full py-2.5 rounded-xl bg-[#C49A4C] hover:bg-[#b58a3d] text-[#10203b] font-bold text-sm"
            >
              Bắt đầu thi thử 50 phút
            </button>
          </div>

          {([12, 11, 10] as const).map((g) => (
            <div key={g} className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">Ôn tập theo khối</p>
                <h3 className="text-xl font-bold text-[#15294B] mt-1">Luyện đề Lịch sử lớp {g}</h3>
                <p className="text-sm text-slate-600 mt-2">
                  Tổng hợp câu hỏi trắc nghiệm nhiều lựa chọn và Đúng/Sai có giải thích chi tiết chuẩn SGK lớp {g}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPracticeScope(g);
                  startExam(g);
                }}
                className="w-full py-2.5 rounded-xl bg-[#FAF8F4] hover:bg-[#15294B] hover:text-white border border-stone-200 text-[#15294B] font-semibold text-sm transition-colors"
              >
                Luyện tập Lớp {g}
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'exam') {
    return (
      <div className="space-y-6">
        {/* Sticky Exam Timer Bar */}
        <div className="sticky top-[74px] z-30 bg-white border border-stone-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
              {practiceScope === 'tn_thpt_2025' ? 'Thi thử Tốt nghiệp THPT 2025–2026' : `Ôn tập Lịch sử lớp ${practiceScope}`}
            </p>
            <h2 className="text-base font-bold text-[#15294B]">
              Đã trả lời MCQ: {Object.keys(mcqAnswers).length}/{mcqList.length} · Đánh dấu xem lại: {flaggedIds.length}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="px-3.5 py-2 rounded-xl bg-[#FAF8F4] border border-stone-200 font-mono font-bold text-[#15294B] flex items-center gap-1.5 tabular-nums">
              <Clock className="w-4 h-4 text-[#A67C37]" />
              {formatTimer(secondsLeft)}
            </span>
            <button
              type="button"
              onClick={() => setMode('result')}
              className="px-5 py-2.5 rounded-xl bg-[#15294B] hover:bg-[#1f3b6b] text-white font-bold text-sm"
            >
              Nộp bài & Chấm điểm
            </button>
          </div>
        </div>

        {/* Part I: MCQ */}
        {mcqList.length > 0 && (
          <section className="space-y-4">
            <h3 className="font-serif text-xl font-bold text-[#15294B]">
              PHẦN I. Trắc nghiệm nhiều phương án lựa chọn ({mcqList.length} câu – 0,25 điểm/câu)
            </h3>
            {mcqList.map((q, idx) => {
              const flagged = flaggedIds.includes(q.id);
              return (
                <div key={q.id} className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[15px] font-bold text-[#15294B]">
                      Câu {idx + 1}. {q.content}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setFlaggedIds((p) => (p.includes(q.id) ? p.filter((x) => x !== q.id) : [...p, q.id]))
                      }
                      className={`p-1.5 rounded-lg border shrink-0 ${
                        flagged ? 'bg-amber-100 border-amber-400 text-amber-800' : 'border-stone-200 text-slate-400'
                      }`}
                      title="Đánh dấu xem lại"
                    >
                      <Flag className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {q.options?.map((o) => {
                      const picked = mcqAnswers[q.id] === o.key;
                      return (
                        <button
                          key={o.key}
                          type="button"
                          onClick={() => setMcqAnswers((p) => ({ ...p, [q.id]: o.key }))}
                          className={`text-left px-4 py-3 rounded-xl border text-sm transition-colors ${
                            picked
                              ? 'bg-[#15294B] text-white border-[#15294B] font-semibold'
                              : 'bg-[#FAF8F4] text-slate-800 border-stone-200 hover:border-[#A67C37]'
                          }`}
                        >
                          <strong>{o.key}.</strong> {o.text}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* Part II: True/False 4 statements */}
        {tfList.length > 0 && (
          <section className="space-y-4">
            <h3 className="font-serif text-xl font-bold text-[#15294B]">
              PHẦN II. Trắc nghiệm Đúng/Sai ({tfList.length} câu – tối đa 1,0 điểm/câu)
            </h3>
            {tfList.map((q, idx) => (
              <div key={q.id} className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
                <p className="text-[15px] font-bold text-[#15294B]">
                  Câu {idx + 1}. {q.content}
                </p>
                {q.sourcePassage && (
                  <blockquote className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 italic text-sm text-slate-800 leading-relaxed">
                    {q.sourcePassage}
                    {q.sourceCitation && <span className="block text-right text-xs mt-1">({q.sourceCitation})</span>}
                  </blockquote>
                )}
                <div className="space-y-2">
                  {q.statements?.map((st) => {
                    const currentVal = tfAnswers[q.id]?.[st.key] ?? null;
                    return (
                      <div
                        key={st.key}
                        className="p-3.5 rounded-xl bg-[#FAF8F4] border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <p className="text-sm text-slate-800">
                          <strong className="text-[#15294B]">{st.key})</strong> {st.text}
                        </p>
                        <div className="flex items-center gap-2 shrink-0">
                          {([true, false] as const).map((val) => (
                            <button
                              key={String(val)}
                              type="button"
                              onClick={() =>
                                setTfAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: {
                                    a: prev[q.id]?.a ?? null,
                                    b: prev[q.id]?.b ?? null,
                                    c: prev[q.id]?.c ?? null,
                                    d: prev[q.id]?.d ?? null,
                                    [st.key]: val,
                                  },
                                }))
                              }
                              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border ${
                                currentVal === val
                                  ? val
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-rose-600 text-white border-rose-600'
                                  : 'bg-white text-slate-700 border-stone-300'
                              }`}
                            >
                              {val ? 'Đúng' : 'Sai'}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>
        )}
      </div>
    );
  }

  // RESULT VIEW
  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#15294B] text-[#E5C57B] flex items-center justify-center shrink-0">
            <Trophy className="w-8 h-8" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
              Kết quả chấm tự động theo thang điểm Bộ GD&ĐT
            </p>
            <h2 className="text-3xl font-bold text-[#15294B] tabular-nums">
              {grading?.totalScore.toFixed(2)} <span className="text-base font-normal text-slate-500">điểm</span>
            </h2>
            <p className="text-sm text-slate-600 mt-0.5 tabular-nums">
              Phần I (MCQ): <strong>{grading?.mcqScore.toFixed(2)}đ</strong> ({grading?.mcqCorrectCount}/{mcqList.length} câu đúng) · Phần II (Đúng/Sai phi tuyến): <strong>{grading?.tfScore.toFixed(2)}đ</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {wrongQuestions.length > 0 && (
            <button
              type="button"
              onClick={() => startExam(practiceScope, wrongQuestions)}
              className="px-4 py-2.5 rounded-xl bg-[#A67C37] text-white font-semibold text-sm flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              Làm lại {wrongQuestions.length} câu chưa đạt tối đa
            </button>
          )}
          <button
            type="button"
            onClick={() => setMode('lobby')}
            className="px-4 py-2.5 rounded-xl bg-[#15294B] text-white font-semibold text-sm"
          >
            Chọn đề khác
          </button>
        </div>
      </div>

      {/* Rule-based local study recommendation (No paid AI) */}
      {weakThemes.length > 0 && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 space-y-2">
          <h3 className="text-base font-bold text-[#15294B]">Gợi ý ôn tập trọng tâm theo kết quả bài làm</h3>
          <p className="text-sm text-slate-700">
            Bạn cần củng cố thêm các chủ đề có câu trả lời chưa chính xác sau đây:
          </p>
          <ul className="list-disc pl-5 text-sm text-slate-800 space-y-1">
            {weakThemes.map(([theme, cnt]) => (
              <li key={theme}>
                <strong>{theme}</strong> ({cnt} câu chưa đạt điểm tối đa)
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Detailed Answer Review */}
      <div className="space-y-3">
        <h3 className="text-lg font-bold text-[#15294B]">Xem chi tiết đáp án và giải thích</h3>
        {questions.map((q, idx) => {
          const item = grading?.perQuestion.find((p) => p.questionId === q.id);
          return (
            <div key={q.id} className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span className="text-[#15294B]">
                  Câu {idx + 1} · {q.code} · {q.themeTitle}
                </span>
                <span className={`tabular-nums flex items-center gap-1 ${item?.isFullCorrect ? 'text-emerald-700' : 'text-rose-700'}`}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Đạt {item?.earned.toFixed(2)} / {item?.max.toFixed(2)}đ ({item?.correctDetail})
                </span>
              </div>
              <p className="text-[15px] font-bold text-[#15294B]">{q.content}</p>
              {q.type === 'true_false_4' && q.statements && (
                <div className="space-y-1 text-sm">
                  {q.statements.map((st) => {
                    const uVal = tfAnswers[q.id]?.[st.key];
                    return (
                      <p key={st.key} className="text-slate-700">
                        <strong>{st.key})</strong> {st.text} — Bạn chọn:{' '}
                        <strong>{uVal === true ? 'Đúng' : uVal === false ? 'Sai' : 'Chưa chọn'}</strong> · Đáp án:{' '}
                        <strong className="text-emerald-700">{st.isTrue ? 'Đúng' : 'Sai'}</strong>
                      </p>
                    );
                  })}
                </div>
              )}
              <p className="text-sm text-slate-600 bg-[#FAF8F4] p-3 rounded-lg border border-stone-200">
                <strong>Giải thích:</strong> {q.explanation}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
