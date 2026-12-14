import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, Download, FileSpreadsheet, FileText, RefreshCw, Save } from 'lucide-react';
import { MatrixEngine, SpecificationEngine } from '../engines/assessmentEngines';
import { ExportEngine } from '../engines/exportEngine';
import { ExamPolicyRegistry } from '../exams/examPolicyRegistry';
import { db } from '../storage/db';
import { useAppStore } from '../store/useAppStore';
import type { ExamDocument, ExamMatrix, GradeLevel, MatrixRow } from '../types/history';

export function MatrixSpecPage({ defaultTab = 'matrix' }: { defaultTab?: 'matrix' | 'specification' }) {
  const { navigate } = useAppStore();
  const [tab, setTab] = useState<'matrix' | 'specification'>(defaultTab);
  const [matrix, setMatrix] = useState<ExamMatrix>(() => MatrixEngine.createDefaultMatrix(12, 'tot_nghiep'));
  const [savedExams, setSavedExams] = useState<ExamDocument[]>([]);
  const [linkedExam, setLinkedExam] = useState<ExamDocument | undefined>(undefined);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    db.exams.toArray().then((list) => setSavedExams(list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))));
  }, []);

  const summary = useMemo(() => MatrixEngine.summarizeMatrix(matrix), [matrix]);
  const specRows = useMemo(() => SpecificationEngine.buildFromMatrix(matrix, linkedExam), [matrix, linkedExam]);
  const policy = ExamPolicyRegistry.getById(matrix.policyId);

  const updateRow = (rowId: string, field: keyof MatrixRow, value: number | string) => {
    setMatrix((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      rows: prev.rows.map((r) => (r.id === rowId ? { ...r, [field]: value } : r)),
    }));
  };

  const applyTemplate = (grade: GradeLevel, mode: 'tot_nghiep' | 'dinh_ki') => {
    setMatrix(MatrixEngine.createDefaultMatrix(grade, mode));
    setLinkedExam(undefined);
    setSavedNotice(null);
  };

  const handleSave = async () => {
    await db.matrices.put(matrix);
    setSavedNotice('Đã lưu Ma trận và Bản đặc tả. Thầy cô có thể chuyển sang mục Tạo đề để sinh đề ngay.');
  };

  return (
    <div className="space-y-6">
      <header className="bg-white border border-stone-200/90 rounded-2xl p-5 sm:p-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex-content space-y-1.5">
          <h1 className="app-heading text-[24px] sm:text-[28px] lg:text-[30px] font-bold text-[#15294B] leading-[1.35]">
            MA TRẬN VÀ BẢN ĐẶC TẢ ĐỀ THI
          </h1>
          <p className="app-paragraph text-base text-slate-600">
            Thiết lập cấu trúc đề kiểm tra chuẩn Công văn 7991 và Tốt nghiệp THPT, đồng bộ tự động hai chiều.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab('matrix')}
            className={`app-button px-5 rounded-xl text-base font-semibold border cursor-pointer ${
              tab === 'matrix'
                ? 'bg-[#15294B] text-white border-[#15294B]'
                : 'bg-[#FAF8F4] text-[#15294B] border-stone-200'
            }`}
          >
            Ma trận đề thi
          </button>
          <button
            type="button"
            onClick={() => setTab('specification')}
            className={`app-button px-5 rounded-xl text-base font-semibold border cursor-pointer ${
              tab === 'specification'
                ? 'bg-[#15294B] text-white border-[#15294B]'
                : 'bg-[#FAF8F4] text-[#15294B] border-stone-200'
            }`}
          >
            Bản đặc tả
          </button>
        </div>
      </header>

      {/* Templates & Actions */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => applyTemplate(12, 'tot_nghiep')}
            className="min-h-[44px] px-4 rounded-xl text-[15px] font-semibold bg-[#FAF8F4] border border-stone-200 hover:border-[#B4883E] text-[#15294B] cursor-pointer"
          >
            TN THPT lớp 12
          </button>
          <button
            type="button"
            onClick={() => applyTemplate(12, 'dinh_ki')}
            className="min-h-[44px] px-4 rounded-xl text-[15px] font-semibold bg-[#FAF8F4] border border-stone-200 hover:border-[#B4883E] text-[#15294B] cursor-pointer"
          >
            Định kì lớp 12
          </button>
          <button
            type="button"
            onClick={() => applyTemplate(11, 'dinh_ki')}
            className="min-h-[44px] px-4 rounded-xl text-[15px] font-semibold bg-[#FAF8F4] border border-stone-200 hover:border-[#B4883E] text-[#15294B] cursor-pointer"
          >
            Định kì lớp 11
          </button>
          <button
            type="button"
            onClick={() => applyTemplate(10, 'dinh_ki')}
            className="min-h-[44px] px-4 rounded-xl text-[15px] font-semibold bg-[#FAF8F4] border border-stone-200 hover:border-[#B4883E] text-[#15294B] cursor-pointer"
          >
            Định kì lớp 10
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedExams.length > 0 && (
            <div className="inline-flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-[#B4883E]" />
              <select
                aria-label="Đồng bộ từ đề thi đã lưu"
                value={linkedExam?.id ?? ''}
                onChange={(e) => {
                  const found = savedExams.find((ex) => ex.id === e.target.value);
                  setLinkedExam(found);
                  if (found) {
                    setMatrix(MatrixEngine.syncMatrixFromExam(found));
                    setSavedNotice(`Đã đồng bộ Ma trận và Bản đặc tả từ đề "${found.title}".`);
                  }
                }}
                className="min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-[15px] font-medium text-[#15294B] max-w-[230px]"
              >
                <option value="">Đồng bộ từ Đề đã lưu...</option>
                {savedExams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    [Lớp {ex.grade}] {ex.title}
                  </option>
                ))}
              </select>
            </div>
          )}
          <button
            type="button"
            onClick={handleSave}
            className="min-h-[44px] px-4 rounded-xl bg-[#15294B] text-white text-[15px] font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4 text-[#E8CB91]" />
            Lưu ma trận
          </button>
          <button
            type="button"
            onClick={() => ExportEngine.exportMatrixWord(matrix)}
            className="min-h-[44px] px-4 rounded-xl border border-stone-300 bg-white text-[#15294B] text-[15px] font-semibold hover:bg-[#FAF8F4] flex items-center gap-2 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#15294B]" />
            Ma trận Word
          </button>
          <button
            type="button"
            onClick={() => ExportEngine.exportSpecificationWord(matrix, linkedExam)}
            className="min-h-[44px] px-4 rounded-xl border border-stone-300 bg-white text-[#15294B] text-[15px] font-semibold hover:bg-[#FAF8F4] flex items-center gap-2 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#B4883E]" />
            Đặc tả Word
          </button>
          <button
            type="button"
            onClick={() => ExportEngine.exportMatrixExcel(matrix, linkedExam)}
            className="min-h-[44px] px-4 rounded-xl border border-stone-300 bg-white text-[#15294B] text-[15px] font-semibold hover:bg-[#FAF8F4] flex items-center gap-2 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            Xuất Excel
          </button>
        </div>
      </div>

      {/* 4 Clean Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-stone-200/90 rounded-2xl p-5">
          <p className="text-[15px] text-slate-600">Tổng điểm hiện tại</p>
          <p className="text-2xl font-bold text-[#15294B] tabular-nums mt-1">
            {summary.totalPoints} / {matrix.totalPoints} điểm
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-5">
          <p className="text-[15px] text-slate-600">Trắc nghiệm 4 lựa chọn</p>
          <p className="text-2xl font-bold text-[#15294B] tabular-nums mt-1">
            {summary.totalMcq} câu <span className="text-base font-normal text-slate-500">({summary.totalMcqPoints}đ)</span>
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-5">
          <p className="text-[15px] text-slate-600">Đúng – Sai &amp; Tự luận</p>
          <p className="text-2xl font-bold text-[#15294B] tabular-nums mt-1">
            {summary.tfQuestions} Đ/S · {summary.essayCount} TL
          </p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-5">
          <p className="text-[15px] text-slate-600">Tỉ lệ NB – TH – VD</p>
          <p className="text-2xl font-bold text-[#B4883E] tabular-nums mt-1">
            {summary.nbPercent}% – {summary.thPercent}% – {summary.vdPercent}%
          </p>
        </div>
      </div>

      {summary.warnings.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5 text-[15px] text-amber-950">
          {summary.warnings.map((w, i) => (
            <p key={i} className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0 text-amber-700" /> {w}
            </p>
          ))}
        </div>
      )}

      {savedNotice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-[15px] text-emerald-950 flex flex-wrap items-center justify-between gap-2">
          <span>{savedNotice}</span>
          <button
            type="button"
            onClick={() => navigate('exam-builder')}
            className="font-bold text-[#15294B] hover:underline flex items-center gap-1 cursor-pointer"
          >
            Mở trình Tạo đề ngay <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="bg-[#FAF8F4] border border-stone-200 rounded-xl p-4 text-[15px] text-slate-700 space-y-1">
        <p className="font-bold text-[#15294B]">
          Căn cứ: {policy.documentName} ({policy.documentNumber})
        </p>
        <p>{matrix.scoringConventionNote}</p>
      </div>

      {tab === 'matrix' ? (
        <div className="bg-white border border-stone-200/90 rounded-2xl overflow-x-auto">
          <table className="w-full border-collapse text-[15px]">
            <thead>
              <tr className="bg-[#15294B] text-white text-sm">
                <th className="p-3.5 text-left">Chủ đề / Đơn vị kiến thức</th>
                <th className="p-2.5 text-center">TN NB</th>
                <th className="p-2.5 text-center">TN TH</th>
                <th className="p-2.5 text-center">TN VD</th>
                <th className="p-2.5 text-center bg-[#233d6b]">Số câu Đ/S</th>
                <th className="p-2.5 text-center bg-[#233d6b]">Ý NB</th>
                <th className="p-2.5 text-center bg-[#233d6b]">Ý TH</th>
                <th className="p-2.5 text-center bg-[#233d6b]">Ý VD</th>
                <th className="p-2.5 text-center">Tự luận</th>
                <th className="p-2.5 text-center">Điểm TL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {matrix.rows.map((r) => (
                <tr key={r.id} className="hover:bg-[#FAF8F4]/70">
                  <td className="p-3.5 min-w-[240px]">
                    <p className="font-semibold text-[#15294B]">{r.themeTitle}</p>
                    <p className="text-sm text-slate-600 mt-0.5">{r.knowledgeUnit}</p>
                  </td>
                  {(['mcqNB', 'mcqTH', 'mcqVD', 'tfQuestionCount', 'tfStmtNB', 'tfStmtTH', 'tfStmtVD', 'essayVD', 'essayPoints'] as const).map(
                    (field) => (
                      <td key={field} className="p-2 text-center">
                        <input
                          type="number"
                          min={0}
                          step={field === 'essayPoints' ? 0.5 : 1}
                          value={r[field]}
                          onChange={(e) => updateRow(r.id, field, Math.max(0, Number(e.target.value)))}
                          className="w-16 min-h-[40px] text-center rounded-lg border border-stone-300 tabular-nums font-semibold"
                        />
                      </td>
                    ),
                  )}
                </tr>
              ))}
              <tr className="bg-[#FAF8F4] font-bold text-[#15294B] tabular-nums">
                <td className="p-3.5">TỔNG CỘNG</td>
                <td className="p-2.5 text-center">{summary.mcqNB}</td>
                <td className="p-2.5 text-center">{summary.mcqTH}</td>
                <td className="p-2.5 text-center">{summary.mcqVD}</td>
                <td className="p-2.5 text-center">{summary.tfQuestions} câu</td>
                <td className="p-2.5 text-center">{summary.tfStmtNB}</td>
                <td className="p-2.5 text-center">{summary.tfStmtTH}</td>
                <td className="p-2.5 text-center">{summary.tfStmtVD}</td>
                <td className="p-2.5 text-center">{summary.essayCount}</td>
                <td className="p-2.5 text-center">{summary.essayPoints}đ</td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white border border-stone-200/90 rounded-2xl overflow-x-auto">
          <table className="w-full border-collapse text-[15px]">
            <thead>
              <tr className="bg-[#15294B] text-white text-sm">
                <th className="p-3.5 text-left">TT</th>
                <th className="p-3.5 text-left">Chủ đề &amp; Nội dung</th>
                <th className="p-3.5 text-left">Yêu cầu cần đạt</th>
                <th className="p-3.5 text-left">Năng lực lịch sử</th>
                <th className="p-3 text-center">Trắc nghiệm</th>
                <th className="p-3 text-center">Đúng – Sai</th>
                <th className="p-3 text-center">Tự luận</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {specRows.map((s, idx) => (
                <tr key={s.rowId}>
                  <td className="p-3.5 font-bold tabular-nums">{idx + 1}</td>
                  <td className="p-3.5 min-w-[200px]">
                    <p className="font-semibold text-[#15294B]">{s.themeTitle}</p>
                    <p className="text-sm text-slate-600 mt-0.5">{s.knowledgeUnit}</p>
                  </td>
                  <td className="p-3.5 min-w-[260px]">
                    <textarea
                      rows={2}
                      value={s.learningOutcome}
                      onChange={(e) => updateRow(s.rowId, 'learningOutcome', e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-stone-300 text-sm"
                    />
                  </td>
                  <td className="p-3.5 text-sm font-medium text-[#15294B]">{s.competencyLabel}</td>
                  <td className="p-3 text-center tabular-nums font-semibold">
                    {s.mcqNB} / {s.mcqTH} / {s.mcqVD}
                  </td>
                  <td className="p-3 text-center tabular-nums">
                    <span className="font-semibold">{s.tfQuestionCount} câu</span>
                    <span className="block text-sm text-slate-500">{s.tfStmtBreakdown}</span>
                  </td>
                  <td className="p-3 text-center tabular-nums">
                    {s.essayCount} câu ({s.essayPoints}đ)
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="p-4 border-t border-stone-100 flex justify-end">
            <button
              type="button"
              onClick={() => ExportEngine.exportMatrixExcel(matrix, linkedExam)}
              className="min-h-[44px] px-5 rounded-xl bg-[#15294B] text-white text-base font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-5 h-5 text-[#E8CB91]" />
              Tải Bản đặc tả và Ma trận (.xlsx)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
