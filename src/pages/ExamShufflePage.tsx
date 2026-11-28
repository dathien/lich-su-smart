import { useEffect, useState } from 'react';
import { Archive, CheckCircle2, FileText, ShieldCheck, Shuffle } from 'lucide-react';
import { ExamGenerator, ExamShuffleEngine, MatrixEngine, QuestionBankEngine } from '../engines/assessmentEngines';
import { ExportEngine } from '../engines/exportEngine';
import { SafeRichHtml } from '../questions/htmlSanitizer';
import { db } from '../storage/db';
import type { ExamDocument, ShuffledExamVariant } from '../types/history';

export function ExamShufflePage() {
  const [exams, setExams] = useState<ExamDocument[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [variantCount, setVariantCount] = useState<number>(4);
  const [startCode, setStartCode] = useState<number>(101);
  const [seed, setSeed] = useState<number>(2026);
  const [shuffleQuestionOrder, setShuffleQuestionOrder] = useState(true);
  const [shuffleMcqOptions, setShuffleMcqOptions] = useState(true);
  const [shuffleTfStatements, setShuffleTfStatements] = useState(false);

  const [variants, setVariants] = useState<ShuffledExamVariant[]>([]);
  const [previewCode, setPreviewCode] = useState<string>('');
  const [previewTab, setPreviewTab] = useState<'questions' | 'verify'>('verify');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    (async () => {
      let list = await db.exams.toArray();
      if (list.length === 0) {
        const bank = await QuestionBankEngine.getAllQuestions();
        const defaultMatrix = MatrixEngine.createDefaultMatrix(12, 'tot_nghiep');
        const { exam } = ExamGenerator.generateFromMatrix(defaultMatrix, bank, {
          title: 'Đề luyện thi Tốt nghiệp THPT môn Lịch sử (Chuẩn 2025 – 2026)',
          schoolName: 'TRƯỜNG THPT',
          departmentName: 'SỞ GIÁO DỤC VÀ ĐÀO TẠO',
          schoolYear: '2025 – 2026',
          examCode: '101',
        });
        list = [exam];
      }
      setExams(list);
      setSelectedExamId(list[list.length - 1].id);
    })();
  }, []);

  const selectedExam = exams.find((e) => e.id === selectedExamId) ?? exams[0];

  const handleShuffle = () => {
    if (!selectedExam) return;
    const out = ExamShuffleEngine.generateVariants(selectedExam, {
      variantCount,
      startCode,
      seed,
      shuffleQuestionOrder,
      shuffleMcqOptions,
      shuffleTfStatements,
    });
    setVariants(out);
    setPreviewCode(out[0]?.examCode ?? '');
  };

  const activeVariant = variants.find((v) => v.examCode === previewCode) ?? variants[0];
  const allVerifiedOk =
    activeVariant?.verificationRows?.every((r) => r.answerIntegrityOk && r.stimulusIntact) ?? true;

  const handleExportZip = async () => {
    if (!selectedExam || variants.length === 0) return;
    setExporting(true);
    try {
      await ExportEngine.exportShuffledBundleZip(selectedExam, variants);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
          Đảo đề chuyên sâu theo seed cố định · Khóa đáp án theo ID phương án & Bảo toàn ngữ liệu
        </p>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#15294B] mt-1">
          Trộn đề thi thông minh & Bảng đối chiếu kiểm chứng (2 – 100 mã đề)
        </h1>
        <p className="text-[15px] text-slate-600 mt-1">
          Tự động giữ liền mạch các nhóm câu chung tư liệu, khóa phương án phụ thuộc vị trí (“Cả A và B”, “Tất cả đều đúng”), kiểm chứng đối chiếu đáp án 100% và xuất trọn bộ ZIP.
        </p>
      </div>

      {/* Configuration Panel */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Chọn đề gốc để trộn</label>
            <select
              value={selectedExam?.id ?? ''}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="w-full mt-1 px-3 py-2.5 rounded-lg border border-stone-300 text-sm bg-white"
            >
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title} ({ex.questions.length} câu – Lớp {ex.grade})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Số mã đề (2–100)</label>
            <input
              type="number"
              min={2}
              max={100}
              value={variantCount}
              onChange={(e) => setVariantCount(Math.max(2, Math.min(100, Number(e.target.value))))}
              className="w-full mt-1 px-3 py-2.5 rounded-lg border border-stone-300 text-sm tabular-nums font-bold"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Mã bắt đầu</label>
              <input
                type="number"
                value={startCode}
                onChange={(e) => setStartCode(Number(e.target.value))}
                className="w-full mt-1 px-3 py-2.5 rounded-lg border border-stone-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Seed trộn</label>
              <input
                type="number"
                value={seed}
                onChange={(e) => setSeed(Number(e.target.value))}
                className="w-full mt-1 px-3 py-2.5 rounded-lg border border-stone-300 text-sm tabular-nums"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm text-slate-700 pt-1">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={shuffleQuestionOrder}
              onChange={(e) => setShuffleQuestionOrder(e.target.checked)}
              className="accent-[#15294B]"
            />
            Trộn thứ tự câu hỏi trong từng phần (giữ nguyên nhóm chung tư liệu)
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={shuffleMcqOptions}
              onChange={(e) => setShuffleMcqOptions(e.target.checked)}
              className="accent-[#15294B]"
            />
            Hoán vị phương án A, B, C, D & cập nhật đáp án theo ID phương án
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={shuffleTfStatements}
              onChange={(e) => setShuffleTfStatements(e.target.checked)}
              className="accent-[#15294B]"
            />
            Hoán vị các ý a, b, c, d trong câu Đúng/Sai
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleShuffle}
            className="h-11 px-5 rounded-xl bg-[#15294B] hover:bg-[#1f3b6b] text-white font-semibold text-sm flex items-center gap-2 cursor-pointer"
          >
            <Shuffle className="w-4 h-4 text-[#E5C57B]" />
            Thực hiện trộn {variantCount} mã đề
          </button>

          {variants.length > 0 && (
            <button
              type="button"
              disabled={exporting}
              onClick={handleExportZip}
              className="h-11 px-5 rounded-xl bg-[#A67C37] hover:bg-[#8f6829] text-white font-semibold text-sm flex items-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <Archive className="w-4 h-4" />
              {exporting ? 'Đang đóng gói ZIP...' : `Tải trọn bộ ${variants.length} mã đề + Đáp án & Kiểm chứng (.zip)`}
            </button>
          )}
        </div>
      </div>

      {/* Results: Answer Comparison Matrix + Verification Comparison Table + Per-Code Preview */}
      {variants.length > 0 && (
        <div className="space-y-6">
          <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#15294B]">
              Bảng đáp án tổng hợp các mã đề ({variants.length} mã đề)
            </h2>
            <div className="overflow-x-auto max-h-[340px]">
              <table className="w-full border-collapse text-xs sm:text-sm tabular-nums">
                <thead>
                  <tr className="bg-[#15294B] text-white sticky top-0">
                    <th className="p-2.5 text-left">Câu</th>
                    {variants.slice(0, 10).map((v) => (
                      <th key={v.examCode} className="p-2.5 text-center">
                        Mã {v.examCode}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {variants[0].answerKey.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-[#FAF8F4]">
                      <td className="p-2 font-bold text-[#15294B]">Câu {row.questionNumber}</td>
                      {variants.slice(0, 10).map((v) => (
                        <td key={v.examCode} className="p-2 text-center text-slate-700">
                          {v.answerKey[rIdx]?.correctAnswer}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {variants.length > 10 && (
              <p className="text-xs text-slate-500">
                Đang hiển thị nhanh 10 mã đề đầu tiên trên bảng. Toàn bộ {variants.length} mã đề và sheet đối chiếu kiểm chứng có đầy đủ trong tệp Excel khi tải gói ZIP.
              </p>
            )}
          </div>

          {/* Individual Code Verification & Preview */}
          {activeVariant && selectedExam && (
            <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[#15294B]">Chọn mã đề kiểm chứng:</span>
                  {variants.slice(0, 12).map((v) => (
                    <button
                      key={v.examCode}
                      type="button"
                      onClick={() => setPreviewCode(v.examCode)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold tabular-nums border cursor-pointer ${
                        v.examCode === activeVariant.examCode
                          ? 'bg-[#15294B] text-white border-[#15294B]'
                          : 'bg-[#FAF8F4] text-slate-700 border-stone-200'
                      }`}
                    >
                      {v.examCode}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      ExportEngine.exportExamWord(
                        { ...selectedExam, examCode: activeVariant.examCode, questions: activeVariant.questions },
                        false,
                      )
                    }
                    className="px-3.5 py-2 rounded-xl border border-stone-200 text-sm font-semibold text-[#15294B] hover:bg-stone-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-[#2A527A]" />
                    Đề Mã {activeVariant.examCode} (.docx)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      ExportEngine.exportAnswerKeyWord({
                        ...selectedExam,
                        examCode: activeVariant.examCode,
                        questions: activeVariant.questions,
                      })
                    }
                    className="px-3.5 py-2 rounded-xl border border-stone-200 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-emerald-700" />
                    Đáp án Mã {activeVariant.examCode} (.docx)
                  </button>
                </div>
              </div>

              {/* Verification Status & View Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                  <ShieldCheck className="w-5 h-5 text-emerald-700" />
                  {allVerifiedOk
                    ? `Kiểm chứng Mã ${activeVariant.examCode}: 100% đáp án khớp phương án gốc & nguyên vẹn ngữ liệu dẫn.`
                    : `Cần rà soát lại một số dòng trong Mã ${activeVariant.examCode}.`}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewTab('verify')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                      previewTab === 'verify'
                        ? 'bg-[#15294B] text-white border-[#15294B]'
                        : 'bg-white text-slate-700 border-stone-200'
                    }`}
                  >
                    Bảng đối chiếu kiểm chứng
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('questions')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                      previewTab === 'questions'
                        ? 'bg-[#15294B] text-white border-[#15294B]'
                        : 'bg-white text-slate-700 border-stone-200'
                    }`}
                  >
                    Xem nội dung Mã {activeVariant.examCode}
                  </button>
                </div>
              </div>

              {previewTab === 'verify' && activeVariant.verificationRows ? (
                <div className="overflow-x-auto max-h-[420px]">
                  <table className="w-full border-collapse text-xs sm:text-sm tabular-nums">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800 sticky top-0">
                        <th className="p-2.5 text-left">Câu mới (Mã {activeVariant.examCode})</th>
                        <th className="p-2.5 text-left">Câu gốc</th>
                        <th className="p-2.5 text-left">Mã câu hỏi</th>
                        <th className="p-2.5 text-center">Đáp án gốc</th>
                        <th className="p-2.5 text-center">Đáp án sau trộn</th>
                        <th className="p-2.5 text-center">Tư liệu nguyên vẹn</th>
                        <th className="p-2.5 text-center">Khớp đáp án</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {activeVariant.verificationRows.map((row) => (
                        <tr key={row.questionNumber} className="hover:bg-[#FAF8F4]">
                          <td className="p-2.5 font-bold text-[#15294B]">Câu {row.questionNumber}</td>
                          <td className="p-2.5 text-slate-700">Câu {row.originalQuestionNumber}</td>
                          <td className="p-2.5 font-mono text-xs text-slate-700">{row.originalCode}</td>
                          <td className="p-2.5 text-center text-slate-600">{row.originalAnswer}</td>
                          <td className="p-2.5 text-center font-bold text-[#15294B]">{row.shuffledAnswer}</td>
                          <td className="p-2.5 text-center">
                            <span className={row.stimulusIntact ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}>
                              {row.stimulusIntact ? 'Đạt' : 'Lỗi'}
                            </span>
                          </td>
                          <td className="p-2.5 text-center">
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                              <CheckCircle2 className="w-4 h-4" /> {row.answerIntegrityOk ? 'Khớp 100%' : 'Sai lệch'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                  {activeVariant.questions.map((q, idx) => (
                    <div key={q.id + idx} className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 text-[16px] space-y-2">
                      {(q.sourcePassage || q.sourcePassageHtml) && (
                        <div className="text-sm italic text-slate-700 bg-white border border-stone-200 rounded-lg p-3">
                          <SafeRichHtml html={q.sourcePassageHtml} fallbackText={q.sourcePassage} />
                        </div>
                      )}
                      <div className="font-bold text-[#15294B]">
                        <span className="mr-1.5">Câu {idx + 1}.</span>
                        <SafeRichHtml html={q.contentHtml} fallbackText={q.content} className="inline" />
                      </div>
                      {q.options && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-2 text-slate-700">
                          {q.options.map((o) => (
                            <div key={o.key} className={o.key === q.correctOption ? 'font-semibold text-emerald-800' : ''}>
                              <strong>{o.key}.</strong> <SafeRichHtml html={o.html} fallbackText={o.text} className="inline" />
                            </div>
                          ))}
                        </div>
                      )}
                      {q.statements && (
                        <div className="space-y-1 pl-2 text-slate-700">
                          {q.statements.map((st) => (
                            <p key={st.key}>
                              <strong>{st.key})</strong> {st.text} ({st.isTrue ? 'Đ' : 'S'})
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

