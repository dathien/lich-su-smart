import React, { useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, GripVertical, Lock, Unlock } from 'lucide-react';
import type { QuestionOption } from '../../types/history';
import { RichTextEditor } from './RichTextEditor';

const KEYS: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];

interface MultipleChoiceEditorProps {
  questionId: string;
  options: QuestionOption[];
  correctOption?: 'A' | 'B' | 'C' | 'D';
  correctOptionId?: string;
  onChange: (
    nextOptions: QuestionOption[],
    nextCorrectOption: 'A' | 'B' | 'C' | 'D' | undefined,
    nextCorrectOptionId: string | undefined,
  ) => void;
}

export const MultipleChoiceEditor: React.FC<MultipleChoiceEditorProps> = ({
  questionId,
  options,
  correctOption,
  correctOptionId,
  onChange,
}) => {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [richModeIdx, setRichModeIdx] = useState<number | null>(null);

  // Ensure exactly 4 options with stable IDs
  const normalizedOptions: QuestionOption[] = KEYS.map((key, idx) => {
    const existing = options[idx];
    return {
      id: existing?.id || `${questionId}-opt-${idx}`,
      key,
      text: existing?.text ?? '',
      html: existing?.html,
      lockPosition: existing?.lockPosition ?? false,
    };
  });

  const activeCorrectId =
    correctOptionId ??
    (correctOption ? normalizedOptions.find((o) => o.key === correctOption)?.id : undefined);

  const emitReordered = (list: QuestionOption[], targetCorrectId: string | undefined) => {
    const rekeyed = list.map((o, idx) => ({ ...o, key: KEYS[idx] }));
    const matched = targetCorrectId ? rekeyed.find((o) => o.id === targetCorrectId) : undefined;
    onChange(rekeyed, matched?.key, matched?.id);
  };

  const handleMove = (from: number, to: number) => {
    if (to < 0 || to >= normalizedOptions.length || from === to) return;
    const copy = [...normalizedOptions];
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved);
    emitReordered(copy, activeCorrectId);
  };

  const handleSelectCorrect = (opt: QuestionOption) => {
    onChange(normalizedOptions, opt.key, opt.id);
  };

  const handleTextChange = (idx: number, text: string, html?: string) => {
    const next = normalizedOptions.map((o, i) => (i === idx ? { ...o, text, html } : o));
    emitReordered(next, activeCorrectId);
  };

  const handleToggleLock = (idx: number) => {
    const next = normalizedOptions.map((o, i) => (i === idx ? { ...o, lockPosition: !o.lockPosition } : o));
    emitReordered(next, activeCorrectId);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-base font-bold text-[#142644]">Các phương án trả lời (A, B, C, D)</h4>
          <p className="text-sm text-slate-600">
            Kéo thả để đổi thứ tự phương án — đáp án đúng luôn gắn theo mã định danh phương án, không bị lệch.
          </p>
        </div>
        <div className="text-sm font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
          Đáp án đúng hiện tại: {correctOption ?? 'Chưa chọn'}
        </div>
      </div>

      <div className="space-y-2.5">
        {normalizedOptions.map((opt, idx) => {
          const isCorrect = opt.id === activeCorrectId || (!activeCorrectId && opt.key === correctOption);
          return (
            <div
              key={opt.id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIdx !== null && dragIdx !== idx) handleMove(dragIdx, idx);
                setDragIdx(null);
              }}
              className={`rounded-xl border p-3.5 transition-colors ${
                isCorrect
                  ? 'border-emerald-500 bg-emerald-50/40'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-start gap-3">
                {/* Drag handle & Move buttons */}
                <div className="flex flex-col items-center gap-1 pt-1 text-slate-400">
                  <GripVertical className="w-5 h-5 cursor-grab active:cursor-grabbing" />
                  <div className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => handleMove(idx, idx - 1)}
                      disabled={idx === 0}
                      title="Đưa lên"
                      className="p-0.5 hover:text-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, idx + 1)}
                      disabled={idx === normalizedOptions.length - 1}
                      title="Đưa xuống"
                      className="p-0.5 hover:text-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Correct Answer Radio Button */}
                <button
                  type="button"
                  onClick={() => handleSelectCorrect(opt)}
                  className={`mt-1 flex items-center justify-center w-11 h-11 rounded-xl font-bold text-lg shrink-0 border transition-colors cursor-pointer ${
                    isCorrect
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                  }`}
                  title={`Chọn ${opt.key} làm đáp án đúng`}
                >
                  {opt.key}
                </button>

                {/* Input or Rich Text Editor */}
                <div className="flex-1 space-y-2">
                  {richModeIdx === idx ? (
                    <RichTextEditor
                      compact
                      minHeightClass="min-h-[84px]"
                      valueHtml={opt.html}
                      valueText={opt.text}
                      onChange={(html, plain) => handleTextChange(idx, plain, html)}
                      placeholder={`Nhập nội dung phương án ${opt.key}...`}
                    />
                  ) : (
                    <textarea
                      rows={2}
                      value={opt.text}
                      onChange={(e) => handleTextChange(idx, e.target.value, undefined)}
                      placeholder={`Nhập nội dung phương án ${opt.key}...`}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[16px] leading-relaxed text-slate-900 focus:border-[#142644] focus:outline-none"
                    />
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleSelectCorrect(opt)}
                        className={`inline-flex items-center gap-1 font-semibold cursor-pointer ${
                          isCorrect ? 'text-emerald-700' : 'text-slate-600 hover:text-[#142644]'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {isCorrect ? 'Đang là đáp án đúng' : 'Đặt làm đáp án đúng'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRichModeIdx(richModeIdx === idx ? null : idx)}
                        className="text-[#142644] underline hover:text-[#B28A43] cursor-pointer"
                      >
                        {richModeIdx === idx ? 'Chế độ gõ nhanh' : 'Định dạng chữ nâng cao'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleLock(idx)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded border cursor-pointer ${
                        opt.lockPosition
                          ? 'bg-amber-50 border-amber-300 text-amber-800 font-semibold'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {opt.lockPosition ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                      {opt.lockPosition ? 'Đã khóa vị trí khi trộn' : 'Cho phép đảo vị trí'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
