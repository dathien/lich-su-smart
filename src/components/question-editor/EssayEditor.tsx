import React from 'react';
import { AlertTriangle, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import type { CognitiveLevel, EssaySubItem } from '../../types/history';
import { RichTextEditor } from './RichTextEditor';

interface EssayEditorProps {
  questionId: string;
  totalPoints: number;
  essayRubric?: string;
  essayRubricHtml?: string;
  essayItems?: EssaySubItem[];
  onChangeTotalPoints: (pts: number) => void;
  onChangeRubric: (plain: string, html: string) => void;
  onChangeItems: (items: EssaySubItem[]) => void;
}

const SUB_LABELS = ['a)', 'b)', 'c)', 'd)'];

export const EssayEditor: React.FC<EssayEditorProps> = ({
  questionId,
  totalPoints,
  essayRubric,
  essayRubricHtml,
  essayItems = [],
  onChangeTotalPoints,
  onChangeRubric,
  onChangeItems,
}) => {
  const sumSubPoints = Number(essayItems.reduce((acc, it) => acc + (Number(it.points) || 0), 0).toFixed(2));
  const pointsMatch = essayItems.length === 0 || Math.abs(sumSubPoints - Number(totalPoints)) <= 0.01;

  const addSubItem = () => {
    const nextIdx = essayItems.length;
    const next: EssaySubItem = {
      id: `${questionId}-sub-${Date.now()}`,
      label: SUB_LABELS[nextIdx] ?? `${nextIdx + 1})`,
      prompt: '',
      rubric: '',
      points: 1.0,
      level: 'van_dung',
    };
    onChangeItems([...essayItems, next]);
  };

  const updateSubItem = (idx: number, patch: Partial<EssaySubItem>) => {
    onChangeItems(essayItems.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const removeSubItem = (idx: number) => {
    const filtered = essayItems.filter((_, i) => i !== idx).map((it, i) => ({
      ...it,
      label: SUB_LABELS[i] ?? `${i + 1})`,
    }));
    onChangeItems(filtered);
  };

  return (
    <div className="space-y-5">
      {/* Sub-items a, b, c */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-base font-bold text-[#142644]">Các ý thành phần (a, b, c) & Kiểm tra tổng điểm</h4>
            <p className="text-sm text-slate-600">Chia nhỏ câu tự luận để chấm điểm chính xác theo biểu điểm.</p>
          </div>
          <button
            type="button"
            onClick={addSubItem}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-[#142644] text-white text-sm font-semibold hover:bg-[#1e3761] cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Thêm ý nhỏ
          </button>
        </div>

        {essayItems.length > 0 && (
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-sm border ${
              pointsMatch
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-300 text-amber-900'
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              {pointsMatch ? <CheckCircle2 className="w-4 h-4 text-emerald-700" /> : <AlertTriangle className="w-4 h-4 text-amber-700" />}
              Tổng điểm các ý nhỏ: <strong>{sumSubPoints} đ</strong> / Điểm toàn câu: <strong>{totalPoints} đ</strong>
            </div>
            {!pointsMatch && (
              <button
                type="button"
                onClick={() => onChangeTotalPoints(sumSubPoints)}
                className="px-3 py-1 rounded bg-amber-700 text-white text-xs font-semibold hover:bg-amber-800 cursor-pointer"
              >
                Đồng bộ điểm toàn câu = {sumSubPoints}đ
              </button>
            )}
          </div>
        )}

        <div className="space-y-3">
          {essayItems.map((it, idx) => (
            <div key={it.id} className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#142644] text-white font-bold">
                    {it.label}
                  </span>
                  <select
                    value={it.level}
                    onChange={(e) => updateSubItem(idx, { level: e.target.value as CognitiveLevel })}
                    className="h-9 rounded-lg border border-slate-300 px-2.5 text-sm"
                  >
                    <option value="nhan_biet">Nhận biết</option>
                    <option value="thong_hieu">Thông hiểu</option>
                    <option value="van_dung">Vận dụng</option>
                  </select>
                  <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700">
                    Điểm:
                    <input
                      type="number"
                      step="0.25"
                      min="0.25"
                      max="10"
                      value={it.points}
                      onChange={(e) => updateSubItem(idx, { points: Number(e.target.value) || 0 })}
                      className="w-20 h-9 rounded-lg border border-slate-300 px-2 text-sm font-semibold"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => removeSubItem(idx)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:bg-red-50 px-2.5 py-1.5 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" /> Xóa ý
                </button>
              </div>
              <textarea
                rows={2}
                value={it.prompt}
                onChange={(e) => updateSubItem(idx, { prompt: e.target.value })}
                placeholder={`Yêu cầu của ý ${it.label}...`}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[16px] text-slate-900 focus:border-[#142644] focus:outline-none"
              />
              <textarea
                rows={2}
                value={it.rubric}
                onChange={(e) => updateSubItem(idx, { rubric: e.target.value })}
                placeholder={`Hướng dẫn chấm & thang điểm chi tiết cho ý ${it.label}...`}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:bg-white focus:border-[#142644] focus:outline-none"
              />
            </div>
          ))}
        </div>
      </div>

      {/* General Rubric Editor */}
      <div className="space-y-2">
        <label className="block text-base font-bold text-[#142644]">
          Hướng dẫn chấm tổng quát / Đáp án gợi ý (Rubric)
        </label>
        <RichTextEditor
          minHeightClass="min-h-[120px]"
          valueHtml={essayRubricHtml}
          valueText={essayRubric ?? ''}
          onChange={(html, plain) => onChangeRubric(plain, html)}
          placeholder="Nhập các ý chính cần đạt và thang điểm chi tiết cho câu tự luận..."
        />
      </div>
    </div>
  );
};
