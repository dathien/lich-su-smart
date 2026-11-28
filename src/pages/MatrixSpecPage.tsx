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
    setSavedNotice(null);
  };

  const handleSave = async () => {
    await db.matrices.put(matrix);
    setSavedNotice('Đã lưu Ma trận & Bản đặc tả vào IndexedDB. Bạn có thể chuyển sang mục Tạo đề để sinh đề tự động từ ma trận này.');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
            Chuẩn Công văn 7991/BGDĐT-GDTrH & Cấu trúc TN THPT 2025 – 2026
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#15294B] mt-1">
            Xây dựng Ma trận & Bản đặc tả Đề kiểm tra
          </h1>
          <p className="text-[15px] text-slate-600 mt-1">
            Đồng bộ 2 chiều giữa Ma trận và Bản đặc tả; tách bạch rõ số câu Đúng/Sai với số ý nhận định theo thang điểm phi tuyến của Bộ GD&ĐT.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('matrix')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border ${
              tab === 'matrix' ? 'bg-[#15294B] text-white border-[#15294B]' : 'bg-[#FAF8F4] text-[#15294B] border-stone-200'
            }`}
          >
            Ma trận đề thi
          </button>
          <button
            type="button"
            onClick={() => setTab('specification')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border ${
              tab === 'specification' ? 'bg-[#15294B] text-white border-[#15294B]' : 'bg-[#FAF8F4] text-[#15294B] border-stone-200'
            }`}
          >
            Bản đặc tả (Đồng bộ)
          </button>
        </div>
      </div>

      {/* Templates & Actions Bar */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Mẫu chuẩn:</span>
          <button
            type="button"
            onClick={() => applyTemplate(12, 'tot_nghiep')}
            className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-[#FAF8F4] border border-stone-200 hover:border-[#A67C37] text-[#15294B]"
          >
            TN THPT 12 (50p – 24 MCQ + 4 Đ/S)
          </button>
          <button
            type="button"
            onClick={() => applyTemplate(12, 'dinh_ki')}
            className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-[#FAF8F4] border border-stone-200 hover:border-[#A67C37] text-[#15294B]"
          >
            Định kì Lớp 12 (CV 7991)
          </button>
          <button
            type="button"
            onClick={() => applyTemplate(11, 'dinh_ki')}
            className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-[#FAF8F4] border border-stone-200 hover:border-[#A67C37] text-[#15294B]"
          >
            Định kì Lớp 11
          </button>
          <button
            type="button"
            onClick={() => applyTemplate(10, 'dinh_ki')}
            className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-[#FAF8F4] border border-stone-200 hover:border-[#A67C37] text-[#15294B]"
          >
            Định kì Lớp 10
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedExams.length > 0 && (
            <div className="inline-flex items-center gap-1.5">
              <RefreshCw className="w-4 h-4 text-[#A67C37]" />
              <select
                aria-label="Đồng bộ từ đề thi đã lưu"
                value={linkedExam?.id ?? ''}
                onChange={(e) => {
                  const found = savedExams.find((ex) => ex.id === e.target.value);
                  setLinkedExam(found);
                  if (found) {
                    setMatrix(MatrixEngine.syncMatrixFromExam(found));
                    setSavedNotice(`Đã đồng bộ Ma trận & Bản đặc tả trực tiếp từ đề "${found.title}" (${found.questions.length} câu).`);
                  }
                }}
                className="h-10 rounded-xl border border-stone-300 bg-white px-3 text-sm font-medium text-[#15294B] max-w-[230px]"
              >
                <option value="">Đồng bộ từ Đề đã lưu...</option>
                {savedExams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    [L{ex.grade}] {ex.title}
                  </option>
                ))}
              </select>
            </div>
          )}
          <button
            type="button"
            onClick={handleSave}
            className="px-3.5 py-2 rounded-xl bg-[#15294B] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Lưu ma trận
          </button>
          <button
            type="button"
            onClick={() => ExportEngine.exportMatrixWord(matrix)}
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-[#15294B] text-sm font-semibold hover:bg-stone-50 flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#2A527A]" />
            Ma trận Word
          </button>
          <button
            type="button"
            onClick={() => ExportEngine.exportSpecificationWord(matrix, linkedExam)}
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-[#15294B] text-sm font-semibold hover:bg-stone-50 flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#A67C37]" />
            Đặc tả Word
          </button>
          <button
            type="button"
            onClick={() => ExportEngine.exportMatrixExcel(matrix, linkedExam)}
            className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-[#15294B] text-sm font-semibold hover:bg-stone-50 flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            Xuất Excel
          </button>
        </div>
      </div>

      {/* Live Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-stone-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Tổng điểm hiện tại</p>
          <p className="text-2xl font-bold text-[#15294B] tabular-nums mt-0.5">
            {summary.totalPoints} / {matrix.totalPoints}đ
          </p>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Phần I (MCQ)</p>
          <p className="text-2xl font-bold text-[#15294B] tabular-nums mt-0.5">
            {summary.totalMcq} câu <span className="text-sm font-normal text-slate-500">({summary.totalMcqPoints}đ)</span>
          </p>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Phần II (Đúng/Sai)</p>
          <p className="text-2xl font-bold text-[#15294B] tabular-nums mt-0.5">
            {summary.tfQuestions} câu <span className="text-sm font-normal text-slate-500">({summary.totalTfStmts} ý · {summary.totalTfPoints}đ)</span>
          </p>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Phần III (Tự luận)</p>
          <p className="text-2xl font-bold text-[#15294B] tabular-nums mt-0.5">
            {summary.essayCount} câu <span className="text-sm font-normal text-slate-500">({summary.essayPoints}đ)</span>
          </p>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Tỉ lệ NB – TH – VD</p>
          <p className="text-xl font-bold text-[#A67C37] tabular-nums mt-1">
            {summary.nbPercent}% – {summary.thPercent}% – {summary.vdPercent}%
          </p>
        </div>
      </div>

      {summary.warnings.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1 text-sm text-amber-900">
          {summary.warnings.map((w, i) => (
            <p key={i} className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" /> {w}
            </p>
          ))}
        </div>
      )}

      {savedNotice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex flex-wrap items-center justify-between gap-2">
          <span>{savedNotice}</span>
          <button
            type="button"
            onClick={() => navigate('exam-builder')}
            className="font-bold text-[#15294B] hover:underline flex items-center gap-1"
          >
            Mở trình Tạo đề ngay <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Scoring Convention & Policy Reference */}
      <div className="bg-[#FAF8F4] border border-stone-200 rounded-xl p-4 text-sm text-slate-700 space-y-1">
        <p className="font-bold text-[#15294B]">
          Căn cứ văn bản: {policy.documentName} ({policy.documentNumber})
        </p>
        <p>{matrix.scoringConventionNote}</p>
      </div>

      {/* Editable Matrix Table OR Synchronized Specification Table */}
      {tab === 'matrix' ? (
        <div className="bg-white border border-stone-200 rounded-2xl overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-[#15294B] text-white text-xs">
                <th className="p-3 text-left">Chủ đề / Đơn vị kiến thức</th>
                <th className="p-2 text-center">MCQ NB</th>
                <th className="p-2 text-center">MCQ TH</th>
                <th className="p-2 text-center">MCQ VD</th>
                <th className="p-2 text-center bg-[#2A527A]">Số câu Đ/S</th>
                <th className="p-2 text-center bg-[#2A527A]">Ý Đ/S NB</th>
                <th className="p-2 text-center bg-[#2A527A]">Ý Đ/S TH</th>
                <th className="p-2 text-center bg-[#2A527A]">Ý Đ/S VD</th>
                <th className="p-2 text-center">TL (VD)</th>
                <th className="p-2 text-center">Điểm TL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {matrix.rows.map((r) => (
                <tr key={r.id} className="hover:bg-[#FAF8F4]/70">
                  <td className="p-3 min-w-[240px]">
                    <p className="font-bold text-[#15294B]">{r.themeTitle}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{r.knowledgeUnit}</p>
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
                          className="w-14 text-center py-1 rounded border border-stone-300 tabular-nums font-semibold"
                        />
                      </td>
                    ),
                  )}
                </tr>
              ))}
              <tr className="bg-[#FAF8F4] font-bold text-[#15294B] tabular-nums">
                <td className="p-3">TỔNG CỘNG TOÀN ĐỀ</td>
                <td className="p-2 text-center">{summary.mcqNB}</td>
                <td className="p-2 text-center">{summary.mcqTH}</td>
                <td className="p-2 text-center">{summary.mcqVD}</td>
                <td className="p-2 text-center">{summary.tfQuestions} câu</td>
                <td className="p-2 text-center">{summary.tfStmtNB}</td>
                <td className="p-2 text-center">{summary.tfStmtTH}</td>
                <td className="p-2 text-center">{summary.tfStmtVD}</td>
                <td className="p-2 text-center">{summary.essayCount}</td>
                <td className="p-2 text-center">{summary.essayPoints}đ</td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white border border-stone-200 rounded-2xl overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-[#15294B] text-white text-xs">
                <th className="p-3 text-left">TT</th>
                <th className="p-3 text-left">Chủ đề & Nội dung</th>
                <th className="p-3 text-left">Yêu cầu cần đạt (GDPT 2018)</th>
                <th className="p-3 text-left">Năng lực lịch sử</th>
                <th className="p-3 text-center">MCQ (NB/TH/VD)</th>
                <th className="p-3 text-center">Đúng/Sai</th>
                <th className="p-3 text-center">Tự luận</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {specRows.map((s, idx) => (
                <tr key={s.rowId}>
                  <td className="p-3 font-bold tabular-nums">{idx + 1}</td>
                  <td className="p-3 min-w-[200px]">
                    <p className="font-bold text-[#15294B]">{s.themeTitle}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{s.knowledgeUnit}</p>
                  </td>
                  <td className="p-3 min-w-[260px]">
                    <textarea
                      rows={2}
                      value={s.learningOutcome}
                      onChange={(e) => updateRow(s.rowId, 'learningOutcome', e.target.value)}
                      className="w-full p-2 rounded border border-stone-200 text-xs"
                    />
                  </td>
                  <td className="p-3 text-xs font-medium text-[#2A527A]">{s.competencyLabel}</td>
                  <td className="p-3 text-center tabular-nums font-semibold">
                    {s.mcqNB} / {s.mcqTH} / {s.mcqVD}
                  </td>
                  <td className="p-3 text-center tabular-nums">
                    <span className="font-semibold">{s.tfQuestionCount} câu</span>
                    <span className="block text-xs text-slate-500">{s.tfStmtBreakdown}</span>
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
              onClick={() => ExportEngine.exportMatrixExcel(matrix)}
              className="px-4 py-2 rounded-xl bg-[#15294B] text-white text-sm font-semibold flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              Tải Bản đặc tả + Ma trận (.xlsx)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
