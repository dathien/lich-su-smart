import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import type { Activity2DConfig } from '../../types/history';

interface Activity2DRendererProps {
  activity: Activity2DConfig;
  onComplete?: (passed: boolean) => void;
}

export function Activity2DRenderer({ activity, onComplete }: Activity2DRendererProps) {
  const isSortMode = activity.type === 'timeline_sort';

  const initialShuffled = useMemo(() => {
    const copy = [...activity.items];
    // Deterministic slight rotation so items aren't already in exact 1..N order
    if (copy.length > 2) {
      const first = copy.shift()!;
      copy.push(first);
      copy.reverse();
    }
    return copy;
  }, [activity.id, activity.items]);

  const [orderedItems, setOrderedItems] = useState(initialShuffled);
  const [matches, setMatches] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setOrderedItems(initialShuffled);
    setMatches({});
    setChecked(false);
  }, [activity.id, initialShuffled]);

  const targetPool = useMemo(() => {
    const targets = activity.items.map((i) => i.matchTarget ?? i.detail ?? i.label);
    return Array.from(new Set(targets)).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [activity.items]);

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= orderedItems.length) return;
    const next = [...orderedItems];
    [next[index], next[target]] = [next[target], next[index]];
    setOrderedItems(next);
    setChecked(false);
  };

  const evaluate = () => {
    setChecked(true);
    let correct = 0;
    if (isSortMode) {
      orderedItems.forEach((it, idx) => {
        if ((it.order ?? idx + 1) === idx + 1) correct++;
      });
    } else {
      activity.items.forEach((it) => {
        const expected = it.matchTarget ?? it.detail ?? it.label;
        if (matches[it.id] === expected) correct++;
      });
    }
    onComplete?.(correct === activity.items.length);
  };

  const reset = () => {
    setOrderedItems(initialShuffled);
    setMatches({});
    setChecked(false);
  };

  const scoreCount = useMemo(() => {
    if (!checked) return 0;
    if (isSortMode) {
      return orderedItems.filter((it, idx) => (it.order ?? idx + 1) === idx + 1).length;
    }
    return activity.items.filter((it) => matches[it.id] === (it.matchTarget ?? it.detail ?? it.label)).length;
  }, [checked, isSortMode, orderedItems, activity.items, matches]);

  return (
    <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
            Hoạt động tương tác 2D
          </p>
          <h3 className="text-lg font-bold text-[#15294B] mt-0.5">{activity.title}</h3>
          <p className="text-[15px] text-slate-600 mt-1">{activity.instruction}</p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="px-3 py-2 text-sm font-medium rounded-lg border border-stone-200 text-slate-700 hover:bg-stone-50 flex items-center gap-1.5"
        >
          <RotateCcw className="w-4 h-4" />
          Làm lại
        </button>
      </div>

      {isSortMode ? (
        <div className="space-y-2.5">
          {orderedItems.map((item, idx) => {
            const isCorrectPos = checked && (item.order ?? idx + 1) === idx + 1;
            const isWrongPos = checked && !isCorrectPos;
            return (
              <div
                key={item.id}
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                  isCorrectPos
                    ? 'bg-emerald-50 border-emerald-300'
                    : isWrongPos
                      ? 'bg-rose-50 border-rose-300'
                      : 'bg-[#FAF8F4] border-stone-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-[#15294B] text-white font-bold text-sm flex items-center justify-center tabular-nums shrink-0">
                    {idx + 1}
                  </span>
                  <div>
                    <p className="text-[15px] font-semibold text-slate-800">{item.label}</p>
                    {item.detail && <p className="text-xs text-slate-500 mt-0.5">{item.detail}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveItem(idx, -1)}
                    disabled={idx === 0}
                    className="p-2 rounded-lg bg-white border border-stone-200 text-slate-700 hover:bg-stone-100 disabled:opacity-35"
                    title="Đưa lên trước"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, 1)}
                    disabled={idx === orderedItems.length - 1}
                    className="p-2 rounded-lg bg-white border border-stone-200 text-slate-700 hover:bg-stone-100 disabled:opacity-35"
                    title="Đưa xuống sau"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {activity.items.map((item) => {
            const expected = item.matchTarget ?? item.detail ?? item.label;
            const selected = matches[item.id] ?? '';
            const ok = checked && selected === expected;
            const bad = checked && selected !== expected;
            return (
              <div
                key={item.id}
                className={`p-4 rounded-xl border grid grid-cols-1 md:grid-cols-12 gap-3 items-center ${
                  ok
                    ? 'bg-emerald-50 border-emerald-300'
                    : bad
                      ? 'bg-rose-50 border-rose-300'
                      : 'bg-[#FAF8F4] border-stone-200'
                }`}
              >
                <div className="md:col-span-6">
                  <p className="text-[15px] font-semibold text-[#15294B]">{item.label}</p>
                  {item.detail && item.matchTarget && (
                    <p className="text-xs text-slate-500 mt-0.5">{item.detail}</p>
                  )}
                </div>
                <div className="md:col-span-6 flex items-center gap-2">
                  <select
                    value={selected}
                    onChange={(e) => {
                      setMatches((prev) => ({ ...prev, [item.id]: e.target.value }));
                      setChecked(false);
                    }}
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-stone-300 bg-white text-slate-800 focus:outline-none focus:border-[#15294B]"
                  >
                    <option value="">— Chọn nội dung tương ứng —</option>
                    {targetPool.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {ok && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
                  {bad && <XCircle className="w-5 h-5 text-rose-600 shrink-0" />}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={evaluate}
          className="px-5 py-2.5 rounded-xl bg-[#15294B] text-white font-semibold text-sm hover:bg-[#1f3b6b] transition-colors"
        >
          Kiểm tra kết quả
        </button>

        {checked && (
          <div className="text-sm font-semibold tabular-nums text-[#15294B]">
            Kết quả: {scoreCount}/{activity.items.length} chính xác
          </div>
        )}
      </div>

      {checked && (
        <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 text-[15px] text-slate-700 leading-relaxed">
          <span className="font-bold text-[#15294B]">Giải thích lịch sử: </span>
          {activity.explanation}
        </div>
      )}
    </div>
  );
}
