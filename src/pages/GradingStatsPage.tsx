import { useEffect, useMemo, useState } from 'react';
import { BarChart3, CheckCircle2, Compass, FileSpreadsheet, Save } from 'lucide-react';
import { db } from '../storage/db';
import { ExportEngine } from '../engines/exportEngine';
import type {
  ClassroomRecord,
  ExamDocument,
  MapLearningProgressRecord,
  SubmissionRecord,
} from '../types/history';

export function GradingStatsPage() {
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [classes, setClasses] = useState<ClassroomRecord[]>([]);
  const [exams, setExams] = useState<ExamDocument[]>([]);
  const [mapProgressList, setMapProgressList] = useState<MapLearningProgressRecord[]>([]);
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [essayInput, setEssayInput] = useState<Record<string, number>>({});
  const [commentInput, setCommentInput] = useState('');
  const [savedMsg, setSavedMsg] = useState(false);

  const reload = async () => {
    const [subs, cls, ex, mProg] = await Promise.all([
      db.submissions.toArray(),
      db.classrooms.toArray(),
      db.exams.toArray(),
      db.mapProgress.toArray(),
    ]);
    setSubmissions(subs);
    setClasses(cls);
    setExams(ex);
    setMapProgressList(mProg.sort((a, b) => b.lastStudiedAt.localeCompare(a.lastStudiedAt)));
    if (subs.length > 0 && !selectedSubId) {
      setSelectedSubId(subs[0].id);
      setEssayInput(subs[0].essayScores);
      setCommentInput(subs[0].teacherComment);
    }
  };

  useEffect(() => {
    reload();
  }, []);

  const activeSub = submissions.find((s) => s.id === selectedSubId) ?? submissions[0];
  const activeExam = activeSub ? exams.find((e) => e.id === activeSub.examId) : undefined;

  const stats = useMemo(() => {
    if (submissions.length === 0) {
      return { avg: 0, max: 0, min: 0, passRate: 0, bins: [0, 0, 0, 0, 0] };
    }
    const scores = submissions.map((s) => s.totalScore);
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    const max = Math.max(...scores);
    const min = Math.min(...scores);
    const passRate = Math.round((scores.filter((s) => s >= 5).length / scores.length) * 100);
    // 5 histogram buckets: <3.5, 3.5-5, 5-6.5, 6.5-8, 8-10
    const bins = [0, 0, 0, 0, 0];
    scores.forEach((sc) => {
      if (sc < 3.5) bins[0]++;
      else if (sc < 5) bins[1]++;
      else if (sc < 6.5) bins[2]++;
      else if (sc < 8) bins[3]++;
      else bins[4]++;
    });
    return { avg, max, min, passRate, bins };
  }, [submissions]);

  const handleSaveGrade = async () => {
    if (!activeSub) return;
    const essaySum = Object.values(essayInput).reduce((a, b) => a + Number(b || 0), 0);
    const updated: SubmissionRecord = {
      ...activeSub,
      essayScores: essayInput,
      teacherComment: commentInput,
      totalScore: Number((activeSub.autoScore + essaySum).toFixed(2)),
      graded: true,
    };
    await db.submissions.put(updated);
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2000);
    reload();
  };

  const binLabels = ['Dưới 3,5', '3,5 – 4,9', '5,0 – 6,4', '6,5 – 7,9', '8,0 – 10'];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex-content">
          <p className="text-xs font-semibold uppercase text-[#A67C37]">
            Chấm điểm tự động Trắc nghiệm + Rubric Tự luận & Phân tích phổ điểm
          </p>
          <h1 className="app-heading text-2xl sm:text-3xl font-bold text-[#15294B] mt-1">
            Chấm điểm & Thống kê Kết quả Học tập
          </h1>
        </div>
        {submissions.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const cls = classes[0] ?? {
                id: 'default',
                name: 'TongHop',
                grade: 12 as const,
                schoolYear: '2025 – 2026',
                teacherName: 'Giáo viên Lịch sử',
                createdAt: '',
              };
              ExportEngine.exportClassroomReportExcel(cls, submissions);
            }}
            className="app-button px-4 py-2.5 rounded-xl bg-[#15294B] text-white text-[15px] font-semibold flex items-center gap-2 self-start xl:self-center"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#E5C57B] shrink-0" />
            Xuất Bảng điểm Excel (.xlsx)
          </button>
        )}
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-stone-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Tổng bài đã nộp</p>
          <p className="text-2xl font-bold text-[#15294B] tabular-nums mt-1">{submissions.length}</p>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Điểm trung bình</p>
          <p className="text-2xl font-bold text-[#15294B] tabular-nums mt-1">{stats.avg.toFixed(2)}</p>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Cao nhất / Thấp nhất</p>
          <p className="text-2xl font-bold text-[#15294B] tabular-nums mt-1">
            {stats.max.toFixed(2)} / {stats.min.toFixed(2)}
          </p>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Tỉ lệ đạt từ 5,0 trở lên</p>
          <p className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">{stats.passRate}%</p>
        </div>
      </div>

      {/* Score Distribution Chart */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#15294B] flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[#A67C37]" />
          Phổ điểm kiểm tra
        </h2>
        <div className="grid grid-cols-5 gap-3 items-end h-40 pt-4">
          {stats.bins.map((count, idx) => {
            const maxBin = Math.max(1, ...stats.bins);
            const pct = Math.round((count / maxBin) * 100);
            return (
              <div key={idx} className="flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-xs font-bold text-[#15294B] tabular-nums">{count}</span>
                <div className="w-full max-w-[64px] bg-[#FAF8F4] border border-stone-200 rounded-t-lg flex items-end h-28 overflow-hidden">
                  <div
                    style={{ height: `${Math.max(count > 0 ? 12 : 0, pct)}%` }}
                    className="w-full bg-[#15294B] transition-all"
                  />
                </div>
                <span className="text-xs text-slate-600 text-center">{binLabels[idx]}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Historical Map Learning Progress Summary */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#15294B] flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#A67C37]" />
            Tiến độ khám phá Bản đồ diễn biến lịch sử 2D/3D
          </h2>
          <span className="text-sm text-slate-600">
            Đã theo dõi: <strong className="text-[#15294B]">{mapProgressList.length}</strong> bản đồ
          </span>
        </div>
        {mapProgressList.length === 0 ? (
          <p className="text-[15px] text-slate-600">
            Chưa có dữ liệu khám phá bản đồ. Học sinh mở mục <strong>Atlas & Bản đồ 2D/3D</strong>, tương tác các địa danh, giai đoạn và thử thách để hệ thống ghi nhận tiến độ.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[14.5px]">
              <thead>
                <tr className="border-b border-stone-200 text-slate-600">
                  <th className="py-2.5 pr-3 font-bold">Bản đồ sự kiện</th>
                  <th className="py-2.5 px-3 font-bold">Khối</th>
                  <th className="py-2.5 px-3 font-bold">Địa danh / Giai đoạn</th>
                  <th className="py-2.5 px-3 font-bold">Thử thách</th>
                  <th className="py-2.5 px-3 font-bold">Thời lượng</th>
                  <th className="py-2.5 pl-3 font-bold text-right">Tiến độ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {mapProgressList.map((mp) => (
                  <tr key={mp.mapId}>
                    <td className="py-2.5 pr-3 font-semibold text-[#15294B]">{mp.mapTitle}</td>
                    <td className="py-2.5 px-3">Lớp {mp.grade}</td>
                    <td className="py-2.5 px-3 tabular-nums">
                      {mp.exploredLandmarkIds.length} địa danh · {mp.completedStageIds.length} giai đoạn
                    </td>
                    <td className="py-2.5 px-3 tabular-nums">
                      {mp.challengeMaxScore > 0 ? `${mp.challengeScore}/${mp.challengeMaxScore}đ` : '—'}
                    </td>
                    <td className="py-2.5 px-3 tabular-nums">
                      {Math.max(1, Math.round(mp.studySeconds / 60))} phút
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          mp.completed
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {mp.progressPercent}% {mp.completed ? '· Hoàn thành' : '· Đang học'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Submissions & Essay Rubric Grader */}
      {submissions.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center text-slate-600">
          Chưa có bài nộp nào trên thiết bị. Giáo viên và học sinh có thể vào mục <strong>Quản lý lớp học → Khu vực Học sinh</strong> để làm và nộp bài kiểm tra.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <aside className="lg:col-span-4 bg-white border border-stone-200 rounded-2xl divide-y divide-stone-100 lg:max-h-[560px] lg:overflow-y-auto">
            {submissions.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => {
                  setSelectedSubId(sub.id);
                  setEssayInput(sub.essayScores);
                  setCommentInput(sub.teacherComment);
                }}
                className={`w-full text-left p-4 flex items-center justify-between gap-2 ${
sub.id === activeSub?.id ? 'bg-[#15294B]/8' : 'hover:bg-[#FAF8F4]'
}`}
              >
                <div>
                  <p className="font-bold text-[#15294B] text-sm">{sub.studentName}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(sub.submittedAt).toLocaleString('vi-VN')}
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="font-bold text-[#15294B]">{sub.totalScore.toFixed(2)}đ</p>
                  <p className={`text-xs ${sub.graded ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {sub.graded ? 'Đã chấm' : 'Chờ chấm TL'}
                  </p>
                </div>
              </button>
            ))}
          </aside>

          {activeSub && (
            <div className="lg:col-span-8 bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
                <div>
                  <h3 className="text-xl font-bold text-[#15294B]">{activeSub.studentName}</h3>
                  <p className="text-sm text-slate-600 tabular-nums">
                    Điểm Trắc nghiệm tự động: <strong>{activeSub.autoScore.toFixed(2)}đ</strong> · Tổng điểm hiện tại:{' '}
                    <strong className="text-[#A67C37]">{activeSub.totalScore.toFixed(2)}đ</strong>
                  </p>
                </div>
              </div>

              {/* Essay questions rubric grading */}
              {activeExam?.questions
                .filter((q) => q.type === 'essay')
                .map((q, idx) => (
                  <div key={q.id} className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-3">
                    <p className="font-bold text-[#15294B] text-sm">
                      Tự luận {idx + 1} (Tối đa {q.points}đ): {q.content}
                    </p>
                    <div className="p-3 rounded-lg bg-white border border-stone-200 text-sm text-slate-800 whitespace-pre-line">
                      <strong>Bài làm học sinh:</strong>{' '}
                      {activeSub.essayAnswers[q.id] || '(Học sinh bỏ trống)'}
                    </div>
                    {q.essayRubric && (
                      <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200 text-xs text-slate-700 whitespace-pre-line">
                        <strong>Rubric chấm:</strong> {q.essayRubric}
                      </div>
                    )}
                    <div className="flex items-center gap-3">
                      <label className="text-sm font-semibold text-[#15294B]">Điểm chấm câu này:</label>
                      <input
                        type="number"
                        min={0}
                        max={q.points}
                        step={0.25}
                        value={essayInput[q.id] ?? 0}
                        onChange={(e) =>
                          setEssayInput((p) => ({
                            ...p,
                            [q.id]: Math.min(q.points, Math.max(0, Number(e.target.value))),
                          }))
                        }
                        className="w-24 px-3 py-1.5 rounded-lg border border-stone-300 text-sm font-bold tabular-nums bg-white"
                      />
                    </div>
                  </div>
                ))}

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-[#15294B]">Nhận xét của Giáo viên</label>
                <textarea
                  rows={3}
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="Nhập lời phê và định hướng ôn tập cho học sinh..."
                  className="w-full p-3 rounded-xl border border-stone-300 text-sm"
                />
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleSaveGrade}
                  className="px-5 py-2.5 rounded-xl bg-[#15294B] text-white font-semibold text-sm flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  Lưu điểm & Hoàn tất chấm bài
                </button>
                {savedMsg && (
                  <span className="text-sm font-semibold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Đã cập nhật điểm số!
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
