import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Printer,
  Save,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { ExamGenerator, MatrixEngine, QuestionBankEngine } from '../engines/assessmentEngines';
import { ExportEngine } from '../engines/exportEngine';
import { db } from '../storage/db';
import { useAppStore } from '../store/useAppStore';
import type { ExamDocument, ExamMatrix, GradeLevel, QuestionItem } from '../types/history';

type CreationMethod = 'from_matrix' | 'manual' | 'import_file';

export function ExamBuilderPage() {
  const { navigate } = useAppStore();
  const [method, setMethod] = useState<CreationMethod>('from_matrix');
  const [bank, setBank] = useState<QuestionItem[]>([]);
  const [savedMatrices, setSavedMatrices] = useState<ExamMatrix[]>([]);
  const [savedExams, setSavedExams] = useState<ExamDocument[]>([]);

  const [meta, setMeta] = useState({
    title: 'Đề luyện tập chuẩn Tốt nghiệp THPT môn Lịch sử (2025 – 2026)',
    schoolName: 'TRƯỜNG THPT',
    departmentName: 'SỞ GIÁO DỤC VÀ ĐÀO TẠO',
    schoolYear: '2025 – 2026',
    grade: 12 as GradeLevel,
    durationMinutes: 50,
    examCode: '101',
  });

  const [activeExam, setActiveExam] = useState<ExamDocument | null>(null);
  const [missingReport, setMissingReport] = useState<string[]>([]);
  const [pasteText, setPasteText] = useState('');
  const [importWarnings, setImportWarnings] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      QuestionBankEngine.getAllQuestions(),
      db.matrices.toArray(),
      db.exams.toArray(),
    ]).then(([qList, mList, eList]) => {
      setBank(qList);
      setSavedMatrices(mList);
      setSavedExams(eList);
      if (eList.length > 0 && !activeExam) {
        setActiveExam(eList[eList.length - 1]);
      }
    });
  }, []);

  const handleGenerateFromMatrix = (matrix: ExamMatrix) => {
    const { exam, missingReport: miss } = ExamGenerator.generateFromMatrix(matrix, bank, {
      title: meta.title,
      schoolName: meta.schoolName,
      departmentName: meta.departmentName,
      schoolYear: meta.schoolYear,
      examCode: meta.examCode,
    });
    setActiveExam(exam);
    setMissingReport(miss);
    setNotice(`Đã sinh đề gồm ${exam.questions.length} câu hỏi từ ma trận.`);
  };

  const handleParseText = () => {
    if (!pasteText.trim()) return;
    const { questions, warnings } = ExamGenerator.parsePlainTextExam(pasteText, meta.grade);
    setImportWarnings(warnings);
    if (questions.length > 0) {
      const now = new Date().toISOString();
      setActiveExam({
        id: `exam-imp-${Date.now()}`,
        title: meta.title,
        schoolName: meta.schoolName,
        departmentName: meta.departmentName,
        schoolYear: meta.schoolYear,
        semester: 'HK2',
        grade: meta.grade,
        policyId: 'policy-tuy-chinh',
        durationMinutes: meta.durationMinutes,
        totalPoints: 10,
        examCode: meta.examCode,
        questions,
        createdAt: now,
        updatedAt: now,
      });
      setNotice(`Đã bóc tách ${questions.length} câu hỏi. Vui lòng rà soát kỹ đáp án trước khi lưu.`);
    }
  };

  const handleImportDocx = async (file: File) => {
    const { questions, warnings } = await ExamGenerator.importFromDocx(file, meta.grade);
    setImportWarnings(warnings);
    if (questions.length > 0) {
      const now = new Date().toISOString();
      setActiveExam({
        id: `exam-docx-${Date.now()}`,
        title: file.name.replace(/\.docx$/i, ''),
        schoolName: meta.schoolName,
        departmentName: meta.departmentName,
        schoolYear: meta.schoolYear,
        semester: 'HK2',
        grade: meta.grade,
        policyId: 'policy-tuy-chinh',
        durationMinutes: meta.durationMinutes,
        totalPoints: 10,
        examCode: meta.examCode,
        questions,
        createdAt: now,
        updatedAt: now,
      });
      setNotice(`Đã nhập ${questions.length} câu hỏi từ tệp Word (.docx).`);
    }
  };

  const handleToggleQuestionManual = (q: QuestionItem) => {
    const now = new Date().toISOString();
    const base: ExamDocument = activeExam ?? {
      id: `exam-manual-${Date.now()}`,
      title: meta.title,
      schoolName: meta.schoolName,
      departmentName: meta.departmentName,
      schoolYear: meta.schoolYear,
      semester: 'HK2',
      grade: meta.grade,
      policyId: 'policy-tuy-chinh',
      durationMinutes: meta.durationMinutes,
      totalPoints: 10,
      examCode: meta.examCode,
      questions: [],
      createdAt: now,
      updatedAt: now,
    };

    const exists = base.questions.some((x) => x.id === q.id);
    const nextQuestions = exists
      ? base.questions.filter((x) => x.id !== q.id)
      : [...base.questions, q];

    setActiveExam({ ...base, questions: nextQuestions, updatedAt: now });
  };

  const handleSaveExam = async () => {
    if (!activeExam) return;
    const toSave: ExamDocument = {
      ...activeExam,
      title: meta.title || activeExam.title,
      schoolName: meta.schoolName,
      departmentName: meta.departmentName,
      schoolYear: meta.schoolYear,
      durationMinutes: meta.durationMinutes,
      examCode: meta.examCode,
      updatedAt: new Date().toISOString(),
    };
    await db.exams.put(toSave);
    setActiveExam(toSave);
    setSavedExams(await db.exams.toArray());
    setNotice('Đã lưu đề kiểm tra vào thiết bị. Bạn có thể xuất Word/PDF hoặc chuyển sang Trộn đề (2–100 mã đề).');
  };

  const gradeBank = bank.filter((q) => q.grade === meta.grade);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
            Hệ thống tạo đề kiểm tra & xuất bản chuẩn A4
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#15294B] mt-1">
            Biên soạn Đề kiểm tra Lịch sử (3 phương thức)
          </h1>
          <p className="text-[15px] text-slate-600 mt-1">
            Hỗ trợ sinh đề từ Ma trận, tự chọn câu hỏi trực quan hoặc nhập từ tệp Word (.docx) / văn bản dán trực tiếp, sau đó xuất Word, PDF hoặc chuyển sang Trộn đề.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {([
            { id: 'from_matrix', label: '1. Sinh từ Ma trận' },
            { id: 'manual', label: '2. Chọn & Soạn trực tiếp' },
            { id: 'import_file', label: '3. Nhập Word / Văn bản' },
          ] as const).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMethod(m.id)}
              className={`px-3.5 py-2 rounded-xl text-sm font-semibold border ${
                method === m.id ? 'bg-[#15294B] text-white border-[#15294B]' : 'bg-[#FAF8F4] text-[#15294B] border-stone-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Exam Metadata Row */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2">
          <label className="text-xs font-semibold text-slate-500">Tiêu đề đề kiểm tra</label>
          <input
            type="text"
            value={meta.title}
            onChange={(e) => setMeta({ ...meta, title: e.target.value })}
            className="w-full mt-1 px-3 py-2 rounded-lg border border-stone-300 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-500">Tên trường</label>
          <input
            type="text"
            value={meta.schoolName}
            onChange={(e) => setMeta({ ...meta, schoolName: e.target.value })}
            className="w-full mt-1 px-3 py-2 rounded-lg border border-stone-300 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-500">Khối lớp</label>
          <select
            value={meta.grade}
            onChange={(e) => setMeta({ ...meta, grade: Number(e.target.value) as GradeLevel })}
            className="w-full mt-1 px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
          >
            <option value={10}>Lớp 10</option>
            <option value={11}>Lớp 11</option>
            <option value={12}>Lớp 12</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-500">Thời gian (phút)</label>
          <input
            type="number"
            min={10}
            max={120}
            value={meta.durationMinutes}
            onChange={(e) => setMeta({ ...meta, durationMinutes: Number(e.target.value) })}
            className="w-full mt-1 px-3 py-2 rounded-lg border border-stone-300 text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-500">Mã đề gốc</label>
          <input
            type="text"
            value={meta.examCode}
            onChange={(e) => setMeta({ ...meta, examCode: e.target.value })}
            className="w-full mt-1 px-3 py-2 rounded-lg border border-stone-300 text-sm tabular-nums"
          />
        </div>
      </div>

      {/* Method 1: Generate from Matrix */}
      {method === 'from_matrix' && (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#15294B]">Chọn Ma trận để sinh đề tự động (đúng phạm vi khối lớp)</h2>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => handleGenerateFromMatrix(MatrixEngine.createDefaultMatrix(12, 'tot_nghiep'))}
              className="px-4 py-3 rounded-xl bg-[#15294B] text-white text-sm font-semibold hover:bg-[#1f3b6b] flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-[#E5C57B]" />
              Sinh Đề Luyện thi TN THPT 12 (24 MCQ + 4 Đ/S = 10đ)
            </button>
            <button
              type="button"
              onClick={() => handleGenerateFromMatrix(MatrixEngine.createDefaultMatrix(meta.grade, 'dinh_ki'))}
              className="px-4 py-3 rounded-xl border border-stone-200 bg-[#FAF8F4] hover:border-[#A67C37] text-[#15294B] text-sm font-semibold"
            >
              Sinh Đề Định kì Lớp {meta.grade} (Công văn 7991)
            </button>
            {savedMatrices.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleGenerateFromMatrix(m)}
                className="px-4 py-3 rounded-xl border border-[#C49A4C] bg-amber-50/50 text-[#15294B] text-sm font-semibold"
              >
                Dùng Ma trận đã lưu: {m.title}
              </button>
            ))}
          </div>

          {missingReport.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" /> Báo cáo ô kiến thức cần bổ sung câu hỏi:
              </p>
              {missingReport.map((m, i) => (
                <p key={i}>• {m}</p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Method 2: Manual Visual Picker */}
      {method === 'manual' && (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-3">
          <h2 className="text-lg font-bold text-[#15294B]">
            Chọn câu hỏi từ Ngân hàng Lớp {meta.grade} ({gradeBank.length} câu khả dụng)
          </h2>
          <div className="max-h-[340px] overflow-y-auto divide-y divide-stone-100 border border-stone-200 rounded-xl">
            {gradeBank.map((q) => {
              const checked = Boolean(activeExam?.questions.some((x) => x.id === q.id));
              return (
                <label
                  key={q.id}
                  className={`p-3.5 flex items-start gap-3 cursor-pointer ${checked ? 'bg-emerald-50/60' : 'hover:bg-[#FAF8F4]'}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleQuestionManual(q)}
                    className="mt-1 accent-[#15294B]"
                  />
                  <div className="text-sm">
                    <span className="font-bold text-[#15294B]">{q.code}</span>{' '}
                    <span className="text-xs text-[#A67C37]">({q.type === 'true_false_4' ? 'Đúng/Sai 4 ý' : q.type === 'essay' ? 'Tự luận' : 'MCQ'} · {q.points}đ)</span>
                    <p className="text-slate-700 mt-0.5">{q.content}</p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Method 3: Import Word (.docx) or Paste Text */}
      {method === 'import_file' && (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#15294B]">Nhập đề từ Word (.docx) hoặc dán văn bản</h2>
              <p className="text-sm text-slate-600">
                Hệ thống nhận diện định dạng “Câu 1: ... A. ... B. ... C. ... D. ... Đáp án: A” hoặc “a) ... b) ... c) ... d) ...” và đánh dấu câu chưa có đáp án để giáo viên kiểm tra.
              </p>
            </div>
            <label className="px-4 py-2.5 rounded-xl bg-[#15294B] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer">
              <Upload className="w-4 h-4 text-[#E5C57B]" />
              Tải tệp Word (.docx)
              <input
                type="file"
                accept=".docx"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImportDocx(f);
                }}
              />
            </label>
          </div>
          <textarea
            rows={6}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={'Ví dụ:\nCâu 1: Công cuộc Đổi mới ở Việt Nam bắt đầu từ năm nào?\nA. 1986\nB. 1975\nC. 1995\nD. 1945\nĐáp án: A'}
            className="w-full p-3.5 rounded-xl border border-stone-300 text-sm font-mono"
          />
          <button
            type="button"
            onClick={handleParseText}
            className="px-5 py-2.5 rounded-xl bg-[#A67C37] text-white text-sm font-semibold"
          >
            Phân tích văn bản thành đề thi
          </button>
          {importWarnings.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 space-y-1">
              {importWarnings.map((w, i) => (
                <p key={i}>• {w}</p>
              ))}
            </div>
          )}
        </div>
      )}

      {notice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}

      {/* Active Exam Live A4 Preview & Export Actions */}
      {activeExam && (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4 no-print">
            <div>
              <h2 className="text-lg font-bold text-[#15294B]">
                Xem trước Đề thi ({activeExam.questions.length} câu)
              </h2>
              <p className="text-xs text-slate-500">
                Tổng điểm dự kiến:{' '}
                <strong className="tabular-nums">
                  {activeExam.questions.reduce((s, q) => s + q.points, 0).toFixed(2)}
                </strong>{' '}
                điểm · Đã lưu: {savedExams.length} đề trên máy
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleSaveExam}
                className="px-3.5 py-2 rounded-xl bg-[#15294B] text-white text-sm font-semibold flex items-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                Lưu đề
              </button>
              <button
                type="button"
                onClick={() => ExportEngine.exportExamWord({ ...activeExam, title: meta.title, schoolName: meta.schoolName, examCode: meta.examCode }, false)}
                className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-[#15294B] text-sm font-semibold hover:bg-stone-50 flex items-center gap-1.5"
              >
                <FileText className="w-4 h-4 text-[#2A527A]" />
                Xuất Word (.docx)
              </button>
              <button
                type="button"
                onClick={() => ExportEngine.exportExamWord({ ...activeExam, title: meta.title, schoolName: meta.schoolName, examCode: meta.examCode }, true)}
                className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-[#15294B] text-sm font-semibold hover:bg-stone-50 flex items-center gap-1.5"
              >
                <Download className="w-4 h-4 text-emerald-700" />
                Word Đáp án
              </button>
              <button
                type="button"
                onClick={() => ExportEngine.exportExamPdf({ ...activeExam, title: meta.title, schoolName: meta.schoolName, examCode: meta.examCode }, false)}
                className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-[#15294B] text-sm font-semibold hover:bg-stone-50 flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4 text-[#A67C37]" />
                Xuất PDF chuẩn dấu
              </button>
              <button
                type="button"
                onClick={async () => {
                  await handleSaveExam();
                  navigate('exam-shuffle');
                }}
                className="px-3.5 py-2 rounded-xl bg-[#A67C37] text-white text-sm font-semibold flex items-center gap-1.5"
              >
                <Shuffle className="w-4 h-4" />
                Sang Trộn đề →
              </button>
            </div>
          </div>

          {/* Printable A4 Sheet Style */}
          <div className="max-w-4xl mx-auto p-6 sm:p-8 border border-stone-200 rounded-xl bg-[#FFFEFC] space-y-5">
            <div className="text-center border-b border-stone-200 pb-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                {meta.departmentName} · {meta.schoolName}
              </p>
              <h3 className="font-serif text-xl font-bold text-[#15294B] uppercase mt-1">{meta.title}</h3>
              <p className="text-sm italic text-slate-600 mt-1">
                Môn Lịch sử lớp {meta.grade} · Thời gian làm bài: {meta.durationMinutes} phút · Mã đề: {meta.examCode}
              </p>
            </div>

            <div className="space-y-4">
              {activeExam.questions.map((q, idx) => (
                <div key={q.id + idx} className="p-4 rounded-xl bg-white border border-stone-200 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[15px] text-slate-900">
                      <strong className="text-[#15294B]">Câu {idx + 1} ({q.points}đ).</strong> {q.content}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveExam((prev) =>
                          prev ? { ...prev, questions: prev.questions.filter((_, i) => i !== idx) } : null,
                        )
                      }
                      className="text-slate-400 hover:text-rose-600 p-1 shrink-0 no-print"
                      title="Gỡ câu hỏi khỏi đề"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {q.sourcePassage && (
                    <blockquote className="p-3 rounded-lg bg-[#FAF8F4] italic text-sm text-slate-700">
                      {q.sourcePassage}
                      {q.sourceCitation && <span className="block text-right text-xs mt-1">({q.sourceCitation})</span>}
                    </blockquote>
                  )}

                  {q.options && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-sm text-slate-700 pl-3">
                      {q.options.map((o) => (
                        <p key={o.key} className={o.key === q.correctOption ? 'font-semibold text-emerald-800' : ''}>
                          <strong>{o.key}.</strong> {o.text}
                        </p>
                      ))}
                    </div>
                  )}

                  {q.statements && (
                    <div className="space-y-1 text-sm text-slate-700 pl-3">
                      {q.statements.map((st) => (
                        <p key={st.key}>
                          <strong>{st.key})</strong> {st.text}{' '}
                          <span className="text-xs font-bold text-[#A67C37]">[{st.isTrue ? 'Đúng' : 'Sai'}]</span>
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
