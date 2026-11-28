import { useEffect, useState } from 'react';
import { Archive, CheckCircle2, FileText, ShieldCheck, Shuffle } from 'lucide-react';
import { ExamGenerator, ExamShuffleEngine, MatrixEngine, QuestionBankEngine } from '../engines/assessmentEngines';
import { ExportEngine } from '../engines/exportEngine';
import { SafeRichHtml } from '../questions/htmlSanitizer';
import { shouldUseSingleColumnOptions } from '../questions/questionDisplayUtils';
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
          title: 'Đề luyện thi Tốt nghiệp THPT môn Lịch sử',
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
      <header className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-1.5">
        <h1 className="text-[26px] sm:text-[30px] font-bold text-[#15294B] tracking-tight leading-tight">
          TRỘN ĐỀ THI LỊCH SỬ
        </h1>
        <p className="text-base text-slate-600">
          Tạo từ 2 đến 100 mã đề tự động, giữ nguyên tư liệu dẫn và đối chiếu đáp án chuẩn xác.
        </p>
      </header>

      {/* Configuration Panel */}
      <section className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-[15px] font-semibold text-slate-700 mb-1.5">Chọn đề gốc để trộn</label>
            <select
              value={selectedExam?.id ?? ''}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-stone-300 text-base bg-white text-[#15294B]"
            >
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title} ({ex.questions.length} câu – Lớp {ex.grade})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[15px] font-semibold text-slate-700 mb-1.5">Số mã đề (2–100)</label>
            <input
              type="number"
              min={2}
              max={100}
              value={variantCount}
              onChange={(e) => setVariantCount(Math.max(2, Math.min(100, Number(e.target.value))))}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-stone-300 text-base tabular-nums font-bold text-[#15294B]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[15px] font-semibold text-slate-700 mb-1.5">Mã bắt đầu</label>
              <input
                type="number"
                value={startCode}
                onChange={(e) => setStartCode(Number(e.target.value))}
                className="w-full min-h-[46px] px-3 rounded-xl border border-stone-300 text-base tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[15px] font-semibold text-slate-700 mb-1.5">Mã cố định</label>
              <input
                type="number"
                value={seed}
                onChange={(e) => setSeed(Number(e.target.value))}
                className="w-full min-h-[46px] px-3 rounded-xl border border-stone-300 text-base tabular-nums"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-[15px] text-slate-800 pt-1">
          <label className="flex items-center gap-2.5 cursor-pointer min-h-[40px]">
            <input
              type="checkbox"
              checked={shuffleQuestionOrder}
              onChange={(e) => setShuffleQuestionOrder(e.target.checked)}
              className="w-5 h-5 accent-[#15294B]"
            />
            Trộn thứ tự câu hỏi (giữ nguyên nhóm chung tư liệu)
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer min-h-[40px]">
            <input
              type="checkbox"
              checked={shuffleMcqOptions}
              onChange={(e) => setShuffleMcqOptions(e.target.checked)}
              className="w-5 h-5 accent-[#15294B]"
            />
            Hoán vị phương án A, B, C, D và tự cập nhật đáp án
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer min-h-[40px]">
            <input
              type="checkbox"
              checked={shuffleTfStatements}
              onChange={(e) => setShuffleTfStatements(e.target.checked)}
              className="w-5 h-5 accent-[#15294B]"
            />
            Hoán vị các ý a, b, c, d trong câu Đúng – Sai
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleShuffle}
            className="min-h-[46px] px-6 rounded-xl bg-[#15294B] hover:bg-[#1f3b6b] text-white font-semibold text-base flex items-center gap-2 cursor-pointer"
          >
            <Shuffle className="w-5 h-5 text-[#E8CB91]" />
            Trộn {variantCount} mã đề
          </button>

          {variants.length > 0 && (
            <button
              type="button"
              disabled={exporting}
              onClick={handleExportZip}
              className="min-h-[46px] px-6 rounded-xl bg-[#B4883E] hover:bg-[#9b7330] text-white font-semibold text-base flex items-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <Archive className="w-5 h-5" />
              {exporting ? 'Đang đóng gói...' : `Tải trọn bộ ${variants.length} mã đề (.zip)`}
            </button>
          )}
        </div>
      </section>

      {/* Results */}
      {variants.length > 0 && (
        <div className="space-y-6">
          <div className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-[#15294B]">
              Bảng đáp án tổng hợp ({variants.length} mã đề)
            </h2>
            <div className="overflow-x-auto max-h-[360px]">
              <table className="w-full border-collapse text-[15px] tabular-nums">
                <thead>
                  <tr className="bg-[#15294B] text-white sticky top-0">
                    <th className="p-3 text-left">Câu</th>
                    {variants.slice(0, 10).map((v) => (
                      <th key={v.examCode} className="p-3 text-center">
                        Mã {v.examCode}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {variants[0].answerKey.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-[#FAF8F4]">
                      <td className="p-2.5 font-bold text-[#15294B]">Câu {row.questionNumber}</td>
                      {variants.slice(0, 10).map((v) => (
                        <td key={v.examCode} className="p-2.5 text-center text-slate-800">
                          {v.answerKey[rIdx]?.correctAnswer}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {variants.length > 10 && (
              <p className="text-[15px] text-slate-600">
                Đang hiển thị 10 mã đề đầu tiên. Toàn bộ {variants.length} mã đề nằm đầy đủ trong gói ZIP khi tải về.
              </p>
            )}
          </div>

          {activeVariant && selectedExam && (
            <div className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-bold text-[#15294B]">Chọn mã đề xem:</span>
                  {variants.slice(0, 12).map((v) => (
                    <button
                      key={v.examCode}
                      type="button"
                      onClick={() => setPreviewCode(v.examCode)}
                      className={`min-h-[44px] px-4 rounded-xl text-[15px] font-bold tabular-nums border cursor-pointer ${
                        v.examCode === activeVariant.examCode
                          ? 'bg-[#15294B] text-white border-[#15294B]'
                          : 'bg-[#FAF8F4] text-[#15294B] border-stone-200'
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
                    className="min-h-[44px] px-4 rounded-xl border border-stone-300 text-[15px] font-semibold text-[#15294B] hover:bg-[#FAF8F4] flex items-center gap-2 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-[#15294B]" />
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
                    className="min-h-[44px] px-4 rounded-xl border border-stone-300 text-[15px] font-semibold text-emerald-800 hover:bg-emerald-50 flex items-center gap-2 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-emerald-700" />
                    Đáp án Mã {activeVariant.examCode} (.docx)
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-[15px] font-semibold text-emerald-800">
                  <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" />
                  {allVerifiedOk
                    ? `Mã ${activeVariant.examCode}: Đáp án khớp chính xác 100% với đề gốc.`
                    : `Cần xem lại một số dòng trong Mã ${activeVariant.examCode}.`}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewTab('verify')}
                    className={`min-h-[44px] px-4 rounded-xl text-[15px] font-semibold border whitespace-nowrap cursor-pointer ${
                      previewTab === 'verify'
                        ? 'bg-[#15294B] text-white border-[#15294B]'
                        : 'bg-white text-[#15294B] border-stone-200'
                    }`}
                  >
                    Bảng đối chiếu đáp án
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('questions')}
                    className={`min-h-[44px] px-4 rounded-xl text-[15px] font-semibold border whitespace-nowrap cursor-pointer ${
                      previewTab === 'questions'
                        ? 'bg-[#15294B] text-white border-[#15294B]'
                        : 'bg-white text-[#15294B] border-stone-200'
                    }`}
                  >
                    Nội dung Mã {activeVariant.examCode}
                  </button>
                </div>
              </div>

              {previewTab === 'verify' && activeVariant.verificationRows ? (
                <div className="overflow-x-auto max-h-[420px]">
                  <table className="w-full border-collapse text-[15px] tabular-nums">
                    <thead>
                      <tr className="bg-stone-100 text-[#15294B] sticky top-0">
                        <th className="p-3 text-left">Câu mới (Mã {activeVariant.examCode})</th>
                        <th className="p-3 text-left">Câu gốc</th>
                        <th className="p-3 text-center">Đáp án gốc</th>
                        <th className="p-3 text-center">Đáp án sau trộn</th>
                        <th className="p-3 text-center">Kết quả đối chiếu</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {activeVariant.verificationRows.map((row) => (
                        <tr key={row.questionNumber} className="hover:bg-[#FAF8F4]">
                          <td className="p-3 font-bold text-[#15294B]">Câu {row.questionNumber}</td>
                          <td className="p-3 text-slate-700">Câu {row.originalQuestionNumber}</td>
                          <td className="p-3 text-center text-slate-600">{row.originalAnswer}</td>
                          <td className="p-3 text-center font-bold text-[#15294B]">{row.shuffledAnswer}</td>
                          <td className="p-3 text-center">
                            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                              <CheckCircle2 className="w-4 h-4" /> {row.answerIntegrityOk ? 'Khớp 100%' : 'Sai lệch'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="space-y-4 max-h-[520px] overflow-y-auto pr-1">
                  {activeVariant.questions.map((q, idx) => {
                    const singleCol = shouldUseSingleColumnOptions(q.options);
                    return (
                      <div key={q.id + idx} className="p-5 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-2.5">
                        {(q.sourcePassage || q.sourcePassageHtml) && (
                          <div className="text-[16px] italic text-slate-800 bg-white border border-stone-200 rounded-xl p-4">
                            <SafeRichHtml html={q.sourcePassageHtml} fallbackText={q.sourcePassage} />
                          </div>
                        )}
                        <div className="text-[18px] font-semibold text-[#15294B] leading-relaxed">
                          <span className="mr-1.5">Câu {idx + 1}.</span>
                          <SafeRichHtml html={q.contentHtml} fallbackText={q.content} className="inline" />
                        </div>
                        {q.options && (
                          <div className={`grid gap-2 pl-2 text-[16px] sm:text-[17px] text-slate-800 ${singleCol ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
                            {q.options.map((o) => (
                              <div key={o.key} className={o.key === q.correctOption ? 'font-semibold text-emerald-800' : ''}>
                                <strong>{o.key}.</strong> <SafeRichHtml html={o.html} fallbackText={o.text} className="inline" />
                              </div>
                            ))}
                          </div>
                        )}
                        {q.statements && (
                          <div className="space-y-1.5 pl-2 text-[16px] sm:text-[17px] text-slate-800">
                            {q.statements.map((st) => (
                              <p key={st.key}>
                                <strong>{st.key})</strong> {st.text} ({st.isTrue ? 'Đúng' : 'Sai'})
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
