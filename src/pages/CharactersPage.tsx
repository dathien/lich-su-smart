import { useMemo, useState } from 'react';
import { Columns2, Search, UserCheck, Volume2 } from 'lucide-react';
import { HISTORICAL_CHARACTERS } from '../data/charactersData';
import { AudioManager } from '../services/audioManager';
import type { GradeLevel } from '../types/history';

export function CharactersPage() {
  const [scope, setScope] = useState<'all' | 'vietnam' | 'world'>('all');
  const [grade, setGrade] = useState<GradeLevel | 'all'>('all');
  const [query, setQuery] = useState('');
  const [compareMode, setCompareMode] = useState(false);

  const filtered = useMemo(() => {
    return HISTORICAL_CHARACTERS.filter((c) => {
      if (scope !== 'all' && c.scope !== scope) return false;
      if (grade !== 'all' && c.grade !== grade) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q) ||
        c.period.toLowerCase().includes(q)
      );
    });
  }, [scope, grade, query]);

  const [selectedId, setSelectedId] = useState<string>(HISTORICAL_CHARACTERS[0].id);
  const [compareId, setCompareId] = useState<string>(HISTORICAL_CHARACTERS[1].id);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);

  const active = filtered.find((c) => c.id === selectedId) ?? filtered[0] ?? HISTORICAL_CHARACTERS[0];
  const compared = HISTORICAL_CHARACTERS.find((c) => c.id === compareId) ?? HISTORICAL_CHARACTERS[1];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
            Thư viện Nhân vật Lịch sử xác thực
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#15294B] mt-1">
            Nhân vật Lịch sử Việt Nam & Thế giới
          </h1>
          <p className="text-[15px] text-slate-600 mt-1">
            Tra cứu tiểu sử, vai trò lịch sử, đóng góp tiêu biểu, dòng sự kiện cá nhân và so sánh 2 nhân vật cùng hoặc khác thời kì.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCompareMode((v) => !v)}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold border flex items-center gap-2 self-start lg:self-center ${
            compareMode
              ? 'bg-[#15294B] text-white border-[#15294B]'
              : 'bg-[#FAF8F4] text-[#15294B] border-stone-200 hover:border-[#A67C37]'
          }`}
        >
          <Columns2 className="w-4 h-4" />
          {compareMode ? 'Quay lại xem chi tiết' : 'So sánh 2 nhân vật'}
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'vietnam', 'world'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setScope(s)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border ${
                scope === s ? 'bg-[#15294B] text-white border-[#15294B]' : 'bg-[#FAF8F4] text-slate-700 border-stone-200'
              }`}
            >
              {s === 'all' ? 'Tất cả' : s === 'vietnam' ? 'Việt Nam' : 'Thế giới'}
            </button>
          ))}
          {(['all', 10, 11, 12] as const).map((g) => (
            <button
              key={String(g)}
              type="button"
              onClick={() => setGrade(g)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border ${
                grade === g ? 'bg-[#A67C37] text-white border-[#A67C37]' : 'bg-white text-slate-700 border-stone-200'
              }`}
            >
              {g === 'all' ? 'Cả 3 khối' : `Lớp ${g}`}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm tên nhân vật, thời kì..."
            className="pl-9 pr-3 py-1.5 rounded-lg border border-stone-300 text-sm bg-white"
          />
        </div>
      </div>

      {compareMode ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Nhân vật 1</label>
              <select
                value={active.id}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
              >
                {HISTORICAL_CHARACTERS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.years})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Nhân vật 2</label>
              <select
                value={compared.id}
                onChange={(e) => setCompareId(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
              >
                {HISTORICAL_CHARACTERS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.years})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-[#FAF8F4] border-b border-stone-200">
                  <th className="text-left p-3.5 font-bold text-[#15294B] w-44">Tiêu chí so sánh</th>
                  <th className="text-left p-3.5 font-bold text-[#15294B]">{active.name}</th>
                  <th className="text-left p-3.5 font-bold text-[#15294B]">{compared.name}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-[15px]">
                <tr>
                  <td className="p-3.5 font-semibold text-slate-600">Niên đại & Phạm vi</td>
                  <td className="p-3.5">{active.years} · {active.scope === 'vietnam' ? 'Việt Nam' : 'Thế giới'}</td>
                  <td className="p-3.5">{compared.years} · {compared.scope === 'vietnam' ? 'Việt Nam' : 'Thế giới'}</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold text-slate-600">Thời kì lịch sử</td>
                  <td className="p-3.5">{active.period}</td>
                  <td className="p-3.5">{compared.period}</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold text-slate-600">Vai trò lịch sử</td>
                  <td className="p-3.5">{active.historicalRole}</td>
                  <td className="p-3.5">{compared.historicalRole}</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold text-slate-600">Đóng góp nổi bật</td>
                  <td className="p-3.5">
                    <ul className="list-disc pl-4 space-y-1">
                      {active.contributions.map((x, i) => <li key={i}>{x}</li>)}
                    </ul>
                  </td>
                  <td className="p-3.5">
                    <ul className="list-disc pl-4 space-y-1">
                      {compared.contributions.map((x, i) => <li key={i}>{x}</li>)}
                    </ul>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <aside className="lg:col-span-4 space-y-2.5 max-h-[660px] overflow-y-auto pr-1">
            {filtered.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedId(c.id);
                  setQuizAnswer(null);
                }}
                className={`w-full text-left p-4 rounded-xl border transition-all flex items-center gap-3.5 ${
                  c.id === active.id
                    ? 'bg-[#15294B] text-white border-[#15294B] shadow-md'
                    : 'bg-white text-slate-800 border-stone-200 hover:border-[#A67C37]'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center font-serif font-bold text-base shrink-0 ${
                    c.id === active.id ? 'bg-[#C49A4C] text-[#15294B]' : 'bg-[#FAF8F4] text-[#15294B] border border-stone-200'
                  }`}
                >
                  {c.name.split(' ').slice(-1)[0]?.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <p className={`text-xs font-semibold ${c.id === active.id ? 'text-[#E5C57B]' : 'text-[#A67C37]'}`}>
                    {c.years} · Lớp {c.grade}
                  </p>
                  <h3 className="text-base font-bold">{c.name}</h3>
                  <p className={`text-xs line-clamp-1 ${c.id === active.id ? 'text-slate-200' : 'text-slate-500'}`}>
                    {c.role}
                  </p>
                </div>
              </button>
            ))}
          </aside>

          <div className="lg:col-span-8 bg-white border border-stone-200 rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
                  {active.period} · {active.years} · {active.scope === 'vietnam' ? 'Lịch sử Việt Nam' : 'Lịch sử Thế giới'}
                </p>
                <h2 className="font-serif text-3xl font-bold text-[#15294B] mt-1">{active.name}</h2>
                <p className="text-[15px] font-medium text-slate-600 mt-0.5">{active.role}</p>
              </div>
              <button
                type="button"
                onClick={() => AudioManager.speak(`${active.name}, ${active.years}. ${active.biography} ${active.historicalRole}`)}
                className="px-4 py-2 rounded-xl border border-stone-200 bg-[#FAF8F4] text-[#15294B] text-sm font-semibold hover:border-[#A67C37] flex items-center gap-1.5"
              >
                <Volume2 className="w-4 h-4 text-[#A67C37]" />
                Đọc tiểu sử
              </button>
            </div>

            <div className="space-y-4 text-[15px] text-slate-700 leading-relaxed">
              <div>
                <h3 className="font-bold text-[#15294B] mb-1">Tiểu sử tóm lược</h3>
                <p>{active.biography}</p>
              </div>
              <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200">
                <h3 className="font-bold text-[#15294B] mb-1">Vai trò & Tầm ảnh hưởng lịch sử</h3>
                <p>{active.historicalRole}</p>
              </div>
              <div>
                <h3 className="font-bold text-[#15294B] mb-2">Đóng góp nổi bật</h3>
                <ul className="list-disc pl-5 space-y-1.5">
                  {active.contributions.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-bold text-[#15294B] mb-2">Mốc hoạt động tiêu biểu</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {active.timeline.map((t, i) => (
                    <div key={i} className="p-3 rounded-xl bg-[#FAF8F4] border border-stone-200 text-sm">
                      <span className="font-bold text-[#A67C37]">{t.year}:</span>{' '}
                      <span className="text-slate-700">{t.detail}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Character Quiz */}
            <div className="p-5 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#15294B] flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-[#A67C37]" />
                Câu hỏi nhanh về nhân vật
              </p>
              <p className="text-[15px] font-bold text-[#15294B]">{active.quizQuestion.prompt}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {active.quizQuestion.options.map((opt, idx) => {
                  const chosen = quizAnswer === idx;
                  const right = idx === active.quizQuestion.correctIndex;
                  let cls = 'bg-white border-stone-200 text-slate-800 hover:border-[#15294B]';
                  if (quizAnswer !== null) {
                    if (right) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
                    else if (chosen) cls = 'bg-rose-50 border-rose-400 text-rose-900';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setQuizAnswer(idx)}
                      className={`text-left px-3.5 py-2.5 rounded-lg border text-sm ${cls}`}
                    >
                      {String.fromCharCode(65 + idx)}. {opt}
                    </button>
                  );
                })}
              </div>
              {quizAnswer !== null && (
                <p className="text-sm text-slate-700">
                  <strong>Giải thích:</strong> {active.quizQuestion.explanation}
                </p>
              )}
            </div>

            <p className="text-xs text-slate-500">Ghi chú nguồn tư liệu: {active.sourceNote}</p>
          </div>
        </div>
      )}
    </div>
  );
}
