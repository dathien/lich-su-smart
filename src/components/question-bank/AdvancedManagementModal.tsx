import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Database,
  Download,
  Edit3,
  History,
  Info,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type {
  DeduplicationAuditRecord,
  HistoricalStimulus,
  QuestionItem,
  QuestionVersionRecord,
} from '../../types/history';
import {
  DUPLICATE_GROUP_META,
  QuestionDeduplicationEngine,
  type DuplicateCandidate,
} from '../../questions/questionDeduplicationEngine';
import { QuestionQualityEngine } from '../../questions/questionQualityEngine';
import { QuestionStorageManager, QuestionVersionManager } from '../../questions/questionStorageManager';
import { LEVEL_LABELS, TYPE_LABELS } from '../../questions/questionDisplayUtils';

type AdvancedSection =
  | 'quality'
  | 'dedup_log'
  | 'history'
  | 'quarantined'
  | 'archived'
  | 'backup'
  | 'version_info';

interface AdvancedManagementModalProps {
  allQuestions: QuestionItem[];
  stimuli: HistoricalStimulus[];
  auditLog: DeduplicationAuditRecord[];
  onClose: () => void;
  onEditQuestion: (q: QuestionItem) => void;
  onRefresh: (toastMessage?: string) => Promise<void>;
}

export const AdvancedManagementModal: React.FC<AdvancedManagementModalProps> = ({
  allQuestions,
  stimuli,
  auditLog,
  onClose,
  onEditQuestion,
  onRefresh,
}) => {
  const [section, setSection] = useState<AdvancedSection>('quality');
  const [allVersions, setAllVersions] = useState<QuestionVersionRecord[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    QuestionVersionManager.getAllVersions().then(setAllVersions).catch(() => {});
  }, [allQuestions]);

  const activeQuestions = useMemo(
    () => allQuestions.filter((q) => (q.lifecycleStatus ?? 'active') === 'active'),
    [allQuestions],
  );
  const quarantinedQuestions = useMemo(
    () => allQuestions.filter((q) => q.lifecycleStatus === 'quarantined' || q.answerUnverified),
    [allQuestions],
  );
  const archivedQuestions = useMemo(
    () => allQuestions.filter((q) => q.lifecycleStatus === 'archived'),
    [allQuestions],
  );
  const trashedQuestions = useMemo(
    () => allQuestions.filter((q) => q.lifecycleStatus === 'trashed'),
    [allQuestions],
  );

  const qualityReports = useMemo(
    () => activeQuestions.map((q) => ({ question: q, report: QuestionQualityEngine.validateQuestion(q) })),
    [activeQuestions],
  );
  const needsAttention = useMemo(
    () => qualityReports.filter((item) => !item.report.eligibleForAutoExam || item.report.issues.length > 0),
    [qualityReports],
  );
  const pendingDuplicates: DuplicateCandidate[] = useMemo(
    () => QuestionDeduplicationEngine.analyzeBank(activeQuestions),
    [activeQuestions],
  );

  const handleAutoFormatAll = async () => {
    setBusy(true);
    try {
      for (const q of activeQuestions) {
        await QuestionStorageManager.saveQuestion(q, 'Chuẩn hóa chữ và dấu câu tự động', { skipAutoDedup: true });
      }
      await QuestionStorageManager.runAutomaticDeduplication();
      await onRefresh(`Đã chuẩn hóa định dạng cho ${activeQuestions.length} câu hỏi.`);
    } finally {
      setBusy(false);
    }
  };

  const handleRunAutoDedup = async () => {
    setBusy(true);
    try {
      const res = await QuestionStorageManager.runAutomaticDeduplication();
      await onRefresh(
        res.autoResolved + res.quarantined > 0
          ? `Đã tự động xử lý ${res.autoResolved} cặp và cách ly an toàn ${res.quarantined} cặp cần xác minh.`
          : 'Không phát hiện cặp câu hỏi trùng lặp mới trong ngân hàng.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleExportJson = async () => {
    const json = await QuestionStorageManager.exportQuestionBankJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SaoLuu_NganHangCauHoi_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    await onRefresh('Đã tải xuống tệp sao lưu toàn bộ ngân hàng câu hỏi (.json).');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const { importedCount } = await QuestionStorageManager.importQuestionBankJson(text);
      await QuestionStorageManager.runAutomaticDeduplication();
      await onRefresh(`Đã khôi phục thành công ${importedCount} câu hỏi từ tệp sao lưu.`);
    } catch (err) {
      await onRefresh(`Lỗi khôi phục: ${err instanceof Error ? err.message : 'Tệp sao lưu không hợp lệ.'}`);
    }
    e.target.value = '';
  };

  const NAV_ITEMS: Array<{ id: AdvancedSection; label: string; count?: number; icon: typeof ShieldCheck }> = [
    { id: 'quality', label: 'Kiểm tra chất lượng', count: needsAttention.length, icon: ShieldCheck },
    { id: 'dedup_log', label: 'Nhật ký xử lý trùng lặp', count: auditLog.length, icon: Database },
    { id: 'history', label: 'Lịch sử chỉnh sửa', count: allVersions.length, icon: History },
    { id: 'quarantined', label: 'Câu hỏi đang cách ly', count: quarantinedQuestions.length, icon: ShieldAlert },
    { id: 'archived', label: 'Câu hỏi lưu trữ', count: archivedQuestions.length, icon: Archive },
    { id: 'backup', label: 'Sao lưu và khôi phục', icon: Download },
    { id: 'version_info', label: 'Thông tin phiên bản', icon: Info },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="bg-[#FAF8F4] w-full max-w-6xl h-[92vh] rounded-2xl border border-stone-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 bg-[#15294B] text-white shrink-0">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold">Quản lý nâng cao</h2>
            <p className="text-sm text-slate-200 mt-0.5">
              Kiểm tra chất lượng, nhật ký trùng lặp, lịch sử chỉnh sửa, câu hỏi cách ly, lưu trữ và sao lưu dữ liệu.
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

        {/* Content Split */}
        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
          {/* Left Navigation */}
          <nav className="lg:w-72 bg-white border-b lg:border-b-0 lg:border-r border-stone-200 p-3 flex lg:flex-col gap-1.5 overflow-x-auto shrink-0">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex items-center justify-between gap-2 min-h-[44px] px-3.5 rounded-xl text-[15px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#15294B] text-white'
                      : 'text-slate-700 hover:bg-[#FAF8F4] hover:text-[#15294B]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </span>
                  {item.count !== undefined && (
                    <span className={`text-sm tabular-nums ${active ? 'text-[#E8CB91]' : 'text-slate-500'}`}>
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Workspace */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
            {/* 1. KIỂM TRA CHẤT LƯỢNG */}
            {section === 'quality' && (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-[#15294B]">Kiểm tra chất lượng câu hỏi</h3>
                    <p className="text-[15px] text-slate-600 mt-0.5">
                      Tổng số đang hoạt động: <strong>{activeQuestions.length}</strong> câu · Đạt điều kiện sinh đề:{' '}
                      <strong className="text-emerald-700">{activeQuestions.length - needsAttention.length}</strong> câu · Cần xem lại:{' '}
                      <strong className="text-amber-700">{needsAttention.length}</strong> câu.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleAutoFormatAll}
                      className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#15294B] text-white text-[15px] font-semibold hover:bg-[#1f3b6b] disabled:opacity-50 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-[#E8CB91]" /> Chuẩn hóa định dạng toàn bộ
                    </button>
                  </div>
                </div>

                {needsAttention.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-2">
                    <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
                    <p className="text-lg font-bold text-[#15294B]">Toàn bộ câu hỏi đang hoạt động đều đạt chuẩn</p>
                    <p className="text-[15px] text-slate-600">
                      Không phát hiện lỗi thiếu đáp án, lỗi chữ tiếng Việt hay lỗi cấu trúc phương án.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {needsAttention.map(({ question: q, report }) => (
                      <div key={q.id} className="bg-white rounded-2xl border border-stone-200 p-4 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-[15px] text-slate-700">
                            <strong className="font-mono text-[#15294B]">{q.code}</strong> · Lớp {q.grade} · {TYPE_LABELS[q.type]} · Điểm kiểm định: <strong>{report.score}/100</strong>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onEditQuestion(q);
                            }}
                            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-[#15294B] text-white text-sm font-semibold cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" /> Chỉnh sửa
                          </button>
                        </div>
                        <p className="text-base font-medium text-slate-900">{q.content}</p>
                        <ul className="list-disc pl-5 text-[15px] text-amber-900 space-y-0.5">
                          {report.issues.map((iss, idx) => (
                            <li key={idx}>{iss.message}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 2. NHẬT KÝ XỬ LÝ TRÙNG LẶP */}
            {section === 'dedup_log' && (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-[#15294B]">Nhật ký xử lý trùng lặp</h3>
                    <p className="text-[15px] text-slate-600 mt-0.5">
                      Cặp trùng mới phát hiện: <strong>{pendingDuplicates.length}</strong> · Đã ghi nhận trong nhật ký: <strong>{auditLog.length}</strong> cặp (hỗ trợ khôi phục).
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleRunAutoDedup}
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#15294B] text-white text-[15px] font-semibold hover:bg-[#1f3b6b] cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#E8CB91]" /> Quét và xử lý tự động
                  </button>
                </div>

                {pendingDuplicates.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-base font-bold text-amber-900">Cặp trùng lặp chờ xử lý ({pendingDuplicates.length})</h4>
                    {pendingDuplicates.map((cand) => (
                      <div key={cand.id} className="bg-white rounded-2xl border border-amber-200 p-4 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[15px] font-bold text-[#15294B]">
                            {cand.primary.code} &amp; {cand.related.code} · {DUPLICATE_GROUP_META[cand.groupClass].shortLabel} ({Math.round(cand.overallSimilarity * 100)}%)
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              const rec = await QuestionStorageManager.applyDuplicateResolution(cand);
                              await onRefresh(`Đã xử lý cặp ${rec.primaryCode} & ${rec.relatedCode}.`);
                            }}
                            className="min-h-[40px] px-4 rounded-xl bg-[#15294B] text-white text-sm font-semibold cursor-pointer"
                          >
                            Áp dụng xử lý an toàn
                          </button>
                        </div>
                        <p className="text-[15px] text-slate-700">{cand.reason}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-3">
                  {auditLog.map((rec) => (
                    <div key={rec.id} className="bg-white rounded-2xl border border-stone-200 p-4 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-[15px] font-bold text-[#15294B]">
                          {rec.primaryCode} &amp; {rec.relatedCode} ·{' '}
                          <span className="font-normal text-slate-600">{DUPLICATE_GROUP_META[rec.groupClass].shortLabel}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-slate-500">
                            {new Date(rec.processedAt).toLocaleDateString('vi-VN')}
                          </span>
                          {!rec.restored && (rec.beforePrimary || rec.beforeRelated) && (
                            <button
                              type="button"
                              onClick={async () => {
                                await QuestionStorageManager.restoreFromAuditRecord(rec);
                                await onRefresh(`Đã khôi phục cặp ${rec.primaryCode} & ${rec.relatedCode}.`);
                              }}
                              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-stone-300 bg-white text-sm font-semibold text-[#15294B] hover:bg-stone-50 cursor-pointer"
                            >
                              <RotateCcw className="w-4 h-4" /> Khôi phục
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-[15px] text-slate-800 font-medium">{rec.resolutionAction}</p>
                      <p className="text-sm text-slate-600">{rec.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3. LỊCH SỬ CHỈNH SỬA */}
            {section === 'history' && (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-stone-200 p-5">
                  <h3 className="text-lg font-bold text-[#15294B]">Lịch sử chỉnh sửa câu hỏi</h3>
                  <p className="text-[15px] text-slate-600 mt-0.5">
                    Mỗi lần thầy cô lưu câu hỏi, hệ thống đều lưu lại bản sao để có thể khôi phục khi cần.
                  </p>
                </div>

                {allVersions.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-[15px] text-slate-600">
                    Chưa có bản ghi chỉnh sửa nào. Khi thầy cô thêm hoặc sửa câu hỏi, lịch sử sẽ hiển thị tại đây.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {allVersions.slice(0, 50).map((v) => (
                      <div key={v.id} className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="text-[15px] text-slate-600">
                            <strong className="font-mono text-[#15294B]">{v.snapshot.code}</strong> · Phiên bản {v.version} ·{' '}
                            {new Date(v.savedAt).toLocaleString('vi-VN')}
                          </div>
                          <p className="text-base font-medium text-slate-900 leading-relaxed">{v.snapshot.content}</p>
                          <p className="text-sm text-slate-600">{v.summary}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await QuestionVersionManager.restoreVersion(v);
                            await onRefresh(`Đã khôi phục câu ${v.snapshot.code} về phiên bản ${v.version}.`);
                          }}
                          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl border border-stone-300 bg-white text-[15px] font-semibold text-[#15294B] hover:bg-stone-50 cursor-pointer shrink-0"
                        >
                          <RotateCcw className="w-4 h-4" /> Khôi phục bản này
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 4. CÂU HỎI ĐANG CÁCH LY */}
            {section === 'quarantined' && (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-stone-200 p-5">
                  <h3 className="text-lg font-bold text-[#15294B]">Câu hỏi đang cách ly</h3>
                  <p className="text-[15px] text-slate-600 mt-0.5">
                    Các câu hỏi thiếu đáp án hoặc có nội dung mâu thuẫn được cách ly an toàn, không tự động đưa vào đề thi cho tới khi giáo viên xác nhận.
                  </p>
                </div>

                {quarantinedQuestions.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-[15px] text-slate-600">
                    Hiện không có câu hỏi nào đang bị cách ly.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {quarantinedQuestions.map((q) => (
                      <div key={q.id} className="bg-white rounded-2xl border border-amber-200 p-4 flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1 flex-1 min-w-0">
                          <div className="text-[15px] text-slate-600">
                            <strong className="font-mono text-[#15294B]">{q.code}</strong> · Lớp {q.grade} · {LEVEL_LABELS[q.level]}
                          </div>
                          <p className="text-base font-semibold text-slate-900">{q.content}</p>
                          <p className="text-sm text-amber-800">
                            {q.answerUnverified ? 'Chưa xác nhận đáp án đúng.' : 'Đang chờ đối chiếu nội dung.'}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onEditQuestion(q);
                            }}
                            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-[#15294B] text-white text-[15px] font-semibold cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" /> Mở sửa &amp; Xác nhận
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 5. CÂU HỎI LƯU TRỮ */}
            {section === 'archived' && (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-stone-200 p-5">
                  <h3 className="text-lg font-bold text-[#15294B]">Câu hỏi lưu trữ</h3>
                  <p className="text-[15px] text-slate-600 mt-0.5">
                    Các câu hỏi đã chuyển vào kho lưu trữ không xuất hiện trong danh sách chính nhưng vẫn giữ nguyên lịch sử và có thể khôi phục bất kỳ lúc nào.
                  </p>
                </div>

                {archivedQuestions.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-[15px] text-slate-600">
                    Chưa có câu hỏi nào trong kho lưu trữ.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {archivedQuestions.map((q) => (
                      <div key={q.id} className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1 flex-1 min-w-0">
                          <div className="text-[15px] text-slate-600">
                            <strong className="font-mono text-[#15294B]">{q.code}</strong> · Lớp {q.grade} · {TYPE_LABELS[q.type]}
                          </div>
                          <p className="text-base font-medium text-slate-900">{q.content}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await QuestionStorageManager.setLifecycleStatus(q.id, 'active', 'Khôi phục từ kho lưu trữ');
                            await onRefresh(`Đã khôi phục câu ${q.code} về danh sách hoạt động.`);
                          }}
                          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-[#15294B] text-white text-[15px] font-semibold cursor-pointer"
                        >
                          <RotateCcw className="w-4 h-4" /> Khôi phục
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 6. SAO LƯU VÀ KHÔI PHỤC */}
            {section === 'backup' && (
              <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
                <div>
                  <h3 className="text-lg font-bold text-[#15294B]">Sao lưu và khôi phục dữ liệu</h3>
                  <p className="text-[15px] text-slate-600 mt-1">
                    Tải xuống toàn bộ câu hỏi, lịch sử chỉnh sửa và nhật ký xử lý dưới dạng tệp JSON để lưu dự phòng hoặc chuyển sang máy tính khác.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-xl bg-[#15294B] text-white text-base font-semibold hover:bg-[#1f3b6b] cursor-pointer"
                  >
                    <Download className="w-5 h-5 text-[#E8CB91]" /> Tải tệp sao lưu (.json)
                  </button>
                  <label className="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-xl border border-stone-300 bg-white text-[#15294B] text-base font-semibold hover:bg-stone-50 cursor-pointer">
                    <Upload className="w-5 h-5 text-[#B4883E]" /> Khôi phục từ tệp (.json)
                    <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
                  </label>
                </div>
              </div>
            )}

            {/* 7. THÔNG TIN PHIÊN BẢN */}
            {section === 'version_info' && (
              <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
                <h3 className="text-lg font-bold text-[#15294B]">Thông tin dữ liệu ngân hàng câu hỏi</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-[15px]">
                  <div className="rounded-xl bg-[#FAF8F4] border border-stone-200 p-4">
                    <div className="text-slate-600">Câu hỏi đang hoạt động</div>
                    <div className="text-2xl font-bold text-[#15294B] tabular-nums mt-1">{activeQuestions.length}</div>
                  </div>
                  <div className="rounded-xl bg-[#FAF8F4] border border-stone-200 p-4">
                    <div className="text-slate-600">Tư liệu dùng chung</div>
                    <div className="text-2xl font-bold text-[#15294B] tabular-nums mt-1">{stimuli.length}</div>
                  </div>
                  <div className="rounded-xl bg-[#FAF8F4] border border-stone-200 p-4">
                    <div className="text-slate-600">Đang cách ly / Lưu trữ / Thùng rác</div>
                    <div className="text-2xl font-bold text-[#15294B] tabular-nums mt-1">
                      {quarantinedQuestions.length} / {archivedQuestions.length} / {trashedQuestions.length}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAF8F4] border border-stone-200 p-4">
                    <div className="text-slate-600">Bản ghi lịch sử chỉnh sửa</div>
                    <div className="text-2xl font-bold text-[#15294B] tabular-nums mt-1">{allVersions.length}</div>
                  </div>
                  <div className="rounded-xl bg-[#FAF8F4] border border-stone-200 p-4">
                    <div className="text-slate-600">Nhật ký xử lý trùng lặp</div>
                    <div className="text-2xl font-bold text-[#15294B] tabular-nums mt-1">{auditLog.length}</div>
                  </div>
                  <div className="rounded-xl bg-[#FAF8F4] border border-stone-200 p-4">
                    <div className="text-slate-600">Định dạng lưu trữ cục bộ</div>
                    <div className="text-base font-bold text-[#15294B] mt-2">IndexedDB (Hỗ trợ ngoại tuyến)</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
