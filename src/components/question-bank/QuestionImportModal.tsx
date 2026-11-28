import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardPaste,
  FileSpreadsheet,
  FileText,
  FileUp,
  Upload,
  X,
} from 'lucide-react';
import type { GradeLevel, QuestionItem } from '../../types/history';
import { QuestionImportEngine, type ImportedQuestionDraft } from '../../questions/questionImportEngine';
import { QuestionQualityEngine } from '../../questions/questionQualityEngine';
import { QuestionStorageManager } from '../../questions/questionStorageManager';
import { SafeRichHtml } from '../../questions/htmlSanitizer';
import { TYPE_LABELS } from '../../questions/questionDisplayUtils';

interface QuestionImportModalProps {
  defaultGrade?: GradeLevel;
  onClose: () => void;
  onImported: (summaryText: string) => Promise<void> | void;
}

export const QuestionImportModal: React.FC<QuestionImportModalProps> = ({
  defaultGrade = 12,
  onClose,
  onImported,
}) => {
  const [grade, setGrade] = useState<GradeLevel>(defaultGrade);
  const [pasteText, setPasteText] = useState('');
  const [drafts, setDrafts] = useState<ImportedQuestionDraft[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [warnings, setWarnings] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>, format: 'docx' | 'pdf' | 'xlsx') => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      const res =
        format === 'docx'
          ? await QuestionImportEngine.importFromDocx(file, grade)
          : format === 'pdf'
            ? await QuestionImportEngine.importFromPdf(file, grade)
            : await QuestionImportEngine.importFromExcel(file, grade);
      setDrafts(res.drafts);
      setSelectedIds(new Set(res.drafts.map((d) => d.question.id)));
      setWarnings(res.warnings);
      setStatusMessage(
        `Đã đọc ${res.drafts.length} câu hỏi từ "${res.sourceFileName}"${res.extractedImagesCount > 0 ? ` (giữ nguyên ${res.extractedImagesCount} hình ảnh)` : ''}.`,
      );
    } catch (err) {
      setWarnings([`Không thể đọc tệp: ${err instanceof Error ? err.message : 'Định dạng không hợp lệ.'}`]);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handlePaste = () => {
    if (!pasteText.trim()) return;
    const res = QuestionImportEngine.importFromPastedText(pasteText, grade);
    setDrafts(res.drafts);
    setSelectedIds(new Set(res.drafts.map((d) => d.question.id)));
    setWarnings(res.warnings);
    setStatusMessage(`Đã tách được ${res.drafts.length} câu hỏi từ văn bản dán.`);
  };

  const handleConfirmMcqAnswer = (draftId: string, ans: 'A' | 'B' | 'C' | 'D') => {
    setDrafts((prev) =>
      prev.map((d) => {
        if (d.question.id !== draftId) return d;
        const optId = d.question.options?.find((o) => o.key === ans)?.id;
        const updated: QuestionItem = {
          ...d.question,
          correctOption: ans,
          correctOptionId: optId,
          answerUnverified: false,
          lifecycleStatus: 'active',
          verificationStatus: 'verified',
        };
        return {
          ...d,
          question: updated,
          quality: QuestionQualityEngine.validateQuestion(updated),
          importWarnings: d.importWarnings.filter((w) => !w.includes('đáp án')),
        };
      }),
    );
  };

  const handleCommit = async () => {
    const chosen = drafts.filter((d) => selectedIds.has(d.question.id)).map((d) => d.question);
    if (chosen.length === 0) return;
    setBusy(true);
    try {
      const dedupRes = await QuestionStorageManager.saveMany(chosen, 'Nhập câu hỏi từ tài liệu');
      const unverifiedCount = chosen.filter((q) => q.lifecycleStatus === 'quarantined' || q.answerUnverified).length;
      const parts = [`Đã nhập ${chosen.length} câu hỏi vào ngân hàng.`];
      if (unverifiedCount > 0) {
        parts.push(`${unverifiedCount} câu chưa có đáp án đã được chuyển vào mục Quản lý nâng cao → Đang cách ly để thầy cô xác nhận sau.`);
      }
      if (dedupRes.autoResolved > 0 || dedupRes.quarantined > 0) {
        parts.push(`Hệ thống đã tự động kiểm tra và sắp xếp các câu trùng lặp.`);
      }
      await onImported(parts.join(' '));
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="bg-[#FAF8F4] w-full max-w-4xl max-h-[92vh] rounded-2xl border border-stone-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 bg-[#15294B] text-white shrink-0">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold">Nhập câu hỏi</h2>
            <p className="text-sm text-slate-200 mt-0.5">
              Chọn tệp Word, PDF, Excel hoặc dán trực tiếp nội dung câu hỏi.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            title="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Step 1: Choose Grade & File Source */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="text-base font-semibold text-[#15294B]">
                Áp dụng cho khối lớp:
              </label>
              <div className="flex items-center gap-2">
                {([10, 11, 12] as GradeLevel[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGrade(g)}
                    className={`min-h-[44px] px-5 rounded-xl text-base font-semibold border transition-colors cursor-pointer ${
                      grade === g
                        ? 'bg-[#15294B] text-white border-[#15294B]'
                        : 'bg-white text-[#15294B] border-stone-300 hover:bg-stone-50'
                    }`}
                  >
                    Lớp {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="flex items-center justify-center gap-2.5 min-h-[56px] px-4 rounded-xl border border-stone-300 bg-[#FAF8F4] hover:border-[#15294B] text-[#15294B] text-base font-semibold cursor-pointer transition-colors">
                <FileText className="w-5 h-5 text-[#15294B]" />
                Chọn file Word (.docx)
                <input
                  type="file"
                  accept=".docx"
                  disabled={busy}
                  onChange={(e) => handleFile(e, 'docx')}
                  className="hidden"
                />
              </label>

              <label className="flex items-center justify-center gap-2.5 min-h-[56px] px-4 rounded-xl border border-stone-300 bg-[#FAF8F4] hover:border-[#15294B] text-[#15294B] text-base font-semibold cursor-pointer transition-colors">
                <FileUp className="w-5 h-5 text-[#B4883E]" />
                Chọn file PDF (.pdf)
                <input
                  type="file"
                  accept=".pdf"
                  disabled={busy}
                  onChange={(e) => handleFile(e, 'pdf')}
                  className="hidden"
                />
              </label>

              <label className="flex items-center justify-center gap-2.5 min-h-[56px] px-4 rounded-xl border border-stone-300 bg-[#FAF8F4] hover:border-[#15294B] text-[#15294B] text-base font-semibold cursor-pointer transition-colors">
                <FileSpreadsheet className="w-5 h-5 text-emerald-700" />
                Chọn file Excel (.xlsx)
                <input
                  type="file"
                  accept=".xlsx"
                  disabled={busy}
                  onChange={(e) => handleFile(e, 'xlsx')}
                  className="hidden"
                />
              </label>
            </div>

            <div className="pt-2 border-t border-stone-100 space-y-3">
              <label className="flex items-center gap-2 text-base font-semibold text-[#15294B]">
                <ClipboardPaste className="w-5 h-5 text-[#B4883E]" />
                Hoặc dán trực tiếp văn bản câu hỏi
              </label>
              <textarea
                rows={4}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={'Ví dụ:\nCâu 1. Nội dung câu hỏi...\nA. Phương án 1\nB. Phương án 2\nC. Phương án 3\nD. Phương án 4\nĐáp án: A'}
                className="w-full rounded-xl border border-stone-300 p-3.5 text-base leading-relaxed focus:border-[#15294B] focus:outline-none"
              />
              <button
                type="button"
                disabled={!pasteText.trim() || busy}
                onClick={handlePaste}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#15294B] text-white text-base font-semibold hover:bg-[#1f3b6b] disabled:opacity-45 cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#E8CB91]" /> Phân tích văn bản
              </button>
            </div>
          </div>

          {statusMessage && (
            <div className="flex items-center gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-[15px] font-medium text-emerald-950">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {warnings.length > 0 && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-1.5 text-[15px] text-amber-950">
              {warnings.map((w, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Step 2: Review & Confirm Drafts */}
          {drafts.length > 0 && (
            <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">
                <h3 className="text-lg font-bold text-[#15294B]">
                  Xem trước câu hỏi sẽ nhập ({selectedIds.size}/{drafts.length} câu đã chọn)
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIds(
                      selectedIds.size === drafts.length
                        ? new Set()
                        : new Set(drafts.map((d) => d.question.id)),
                    )
                  }
                  className="min-h-[40px] px-3 text-[15px] font-semibold text-[#15294B] hover:underline cursor-pointer"
                >
                  {selectedIds.size === drafts.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                </button>
              </div>

              <div className="space-y-3">
                {drafts.map((d, idx) => {
                  const q = d.question;
                  const checked = selectedIds.has(q.id);
                  return (
                    <div
                      key={q.id}
                      className={`rounded-xl border p-4 space-y-2.5 ${
                        checked ? 'border-[#15294B]/40 bg-[#FAF8F4]/60' : 'border-stone-200 bg-white opacity-70'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <label className="flex items-start gap-3 cursor-pointer flex-1">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              setSelectedIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(q.id)) next.delete(q.id);
                                else next.add(q.id);
                                return next;
                              });
                            }}
                            className="w-5 h-5 mt-1 accent-[#15294B]"
                          />
                          <div className="flex-1 space-y-1">
                            <div className="text-[15px] text-slate-600">
                              <strong className="text-[#15294B]">Câu {idx + 1}</strong> · Lớp {q.grade} · {TYPE_LABELS[q.type]}
                            </div>
                            <div className="text-[17px] font-semibold text-[#15294B]">
                              <SafeRichHtml html={q.contentHtml} fallbackText={q.content} />
                            </div>
                          </div>
                        </label>
                      </div>

                      {q.options && (
                        <div className="pl-8 grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[16px] text-slate-800">
                          {q.options.map((o) => (
                            <div
                              key={o.id || o.key}
                              className={o.key === q.correctOption ? 'font-semibold text-emerald-800' : ''}
                            >
                              <strong>{o.key}.</strong> <SafeRichHtml html={o.html} fallbackText={o.text} className="inline" />
                            </div>
                          ))}
                        </div>
                      )}

                      {q.answerUnverified && q.options && (
                        <div className="pl-8 pt-1 flex flex-wrap items-center gap-2 text-[15px]">
                          <span className="font-semibold text-amber-800">
                            Chưa có đáp án trong tệp — chọn đáp án đúng:
                          </span>
                          {(['A', 'B', 'C', 'D'] as const).map((letter) => (
                            <button
                              key={letter}
                              type="button"
                              onClick={() => handleConfirmMcqAnswer(q.id, letter)}
                              className="min-w-[44px] min-h-[40px] px-3 rounded-lg border border-stone-300 bg-white hover:bg-[#15294B] hover:text-white font-bold cursor-pointer"
                            >
                              {letter}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-3 px-6 py-4 bg-white border-t border-stone-200 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 rounded-xl border border-stone-300 bg-white text-base font-semibold text-slate-700 hover:bg-stone-50 cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            disabled={selectedIds.size === 0 || busy}
            onClick={handleCommit}
            className="min-h-[44px] px-6 rounded-xl bg-[#15294B] text-white text-base font-semibold hover:bg-[#1f3b6b] disabled:opacity-45 cursor-pointer"
          >
            {busy ? 'Đang lưu...' : `Lưu ${selectedIds.size} câu vào ngân hàng`}
          </button>
        </div>
      </div>
    </div>
  );
};
