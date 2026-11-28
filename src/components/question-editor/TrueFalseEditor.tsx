import React from 'react';
import { BookOpen, Check, X } from 'lucide-react';
import type { CognitiveLevel, HistoricalStimulus, TrueFalseStatement } from '../../types/history';
import { RichTextEditor } from './RichTextEditor';

const TF_KEYS: Array<'a' | 'b' | 'c' | 'd'> = ['a', 'b', 'c', 'd'];

interface TrueFalseEditorProps {
  questionId: string;
  sourcePassage?: string;
  sourcePassageHtml?: string;
  sourceCitation?: string;
  stimulusId?: string;
  stimuli: HistoricalStimulus[];
  statements: TrueFalseStatement[];
  onChangePassage: (patch: {
    sourcePassage?: string;
    sourcePassageHtml?: string;
    sourceCitation?: string;
    stimulusId?: string;
  }) => void;
  onChangeStatements: (next: TrueFalseStatement[]) => void;
}

export const TrueFalseEditor: React.FC<TrueFalseEditorProps> = ({
  questionId,
  sourcePassage,
  sourcePassageHtml,
  sourceCitation,
  stimulusId,
  stimuli,
  statements,
  onChangePassage,
  onChangeStatements,
}) => {
  const normalized: TrueFalseStatement[] = TF_KEYS.map((key, idx) => {
    const found = statements[idx];
    return {
      id: found?.id || `${questionId}-tf-${idx}`,
      key,
      text: found?.text ?? '',
      html: found?.html,
      isTrue: found?.isTrue ?? true,
      level: found?.level ?? (idx === 0 ? 'nhan_biet' : idx < 3 ? 'thong_hieu' : 'van_dung'),
      explanation: found?.explanation ?? '',
    };
  });

  const updateStmt = (idx: number, patch: Partial<TrueFalseStatement>) => {
    const next = normalized.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChangeStatements(next);
  };

  const handleSelectStimulus = (selectedId: string) => {
    if (!selectedId) {
      onChangePassage({ stimulusId: undefined });
      return;
    }
    const found = stimuli.find((s) => s.id === selectedId);
    if (found) {
      onChangePassage({
        stimulusId: found.id,
        sourcePassage: found.contentText,
        sourcePassageHtml: found.contentHtml,
        sourceCitation: `${found.sourceAuthor} (${found.sourceTime}) – ${found.sourcePublication}`,
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* Shared Historical Stimulus Link + Rich Passage */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#142644] font-bold text-base">
            <BookOpen className="w-5 h-5 text-[#B28A43]" />
            Đoạn tư liệu / Ngữ liệu dẫn (Dùng chung hoặc soạn riêng)
          </div>
          <select
            aria-label="Chọn từ Kho tư liệu dùng chung"
            value={stimulusId ?? ''}
            onChange={(e) => handleSelectStimulus(e.target.value)}
            className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 max-w-sm"
          >
            <option value="">-- Hoặc gắn từ Kho tư liệu dùng chung --</option>
            {stimuli.map((st) => (
              <option key={st.id} value={st.id}>
                [Lớp {st.grade}] {st.title}
              </option>
            ))}
          </select>
        </div>

        <RichTextEditor
          minHeightClass="min-h-[110px]"
          valueHtml={sourcePassageHtml}
          valueText={sourcePassage ?? ''}
          onChange={(html, plain) =>
            onChangePassage({
              sourcePassage: plain,
              sourcePassageHtml: html,
            })
          }
          placeholder="Nhập đoạn trích tư liệu lịch sử, bảng số liệu hoặc mô tả lược đồ..."
        />

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Nguồn trích dẫn tư liệu</label>
          <input
            type="text"
            value={sourceCitation ?? ''}
            onChange={(e) => onChangePassage({ sourceCitation: e.target.value })}
            placeholder="Ví dụ: Tóm lược tư liệu lịch sử lớp 12, Bài 6..."
            className="w-full h-11 rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#142644] focus:outline-none"
          />
        </div>
      </div>

      {/* 4 Statements a, b, c, d */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-base font-bold text-[#142644]">4 mệnh đề Đúng / Sai chuẩn THPT (a, b, c, d)</h4>
          <span className="text-xs font-medium text-slate-600 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg">
            Quy tắc điểm Bộ GD&ĐT: 1 ý = 0,10đ • 2 ý = 0,25đ • 3 ý = 0,50đ • 4 ý = 1,00đ
          </span>
        </div>

        {normalized.map((st, idx) => (
          <div key={st.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#142644] text-white font-bold text-base">
                  {st.key})
                </span>
                <select
                  aria-label={`Mức độ nhận thức ý ${st.key}`}
                  value={st.level}
                  onChange={(e) => updateStmt(idx, { level: e.target.value as CognitiveLevel })}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-800"
                >
                  <option value="nhan_biet">Nhận biết</option>
                  <option value="thong_hieu">Thông hiểu</option>
                  <option value="van_dung">Vận dụng</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateStmt(idx, { isTrue: true })}
                  className={`inline-flex items-center gap-1.5 h-10 px-4 rounded-lg text-sm font-bold border transition-colors cursor-pointer ${
                    st.isTrue
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <Check className="w-4 h-4" /> Đúng
                </button>
                <button
                  type="button"
                  onClick={() => updateStmt(idx, { isTrue: false })}
                  className={`inline-flex items-center gap-1.5 h-10 px-4 rounded-lg text-sm font-bold border transition-colors cursor-pointer ${
                    !st.isTrue
                      ? 'bg-red-700 text-white border-red-700'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <X className="w-4 h-4" /> Sai
                </button>
              </div>
            </div>

            <textarea
              rows={2}
              value={st.text}
              onChange={(e) => updateStmt(idx, { text: e.target.value })}
              placeholder={`Nhập nội dung mệnh đề ${st.key})...`}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-[16px] leading-relaxed text-slate-900 focus:border-[#142644] focus:outline-none"
            />

            <input
              type="text"
              value={st.explanation ?? ''}
              onChange={(e) => updateStmt(idx, { explanation: e.target.value })}
              placeholder={`Giải thích ngắn cho ý ${st.key}) (tùy chọn)...`}
              className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 focus:bg-white focus:border-[#142644] focus:outline-none"
            />
          </div>
        ))}
      </div>
    </div>
  );
};
