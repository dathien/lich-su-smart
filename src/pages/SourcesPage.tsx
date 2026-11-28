import { useEffect, useMemo, useState } from 'react';
import { Plus, ScrollText, Search, Trash2 } from 'lucide-react';
import { HISTORICAL_SOURCES } from '../data/sourcesData';
import { db } from '../storage/db';
import type { GradeLevel, HistoricalSource } from '../types/history';

export function SourcesPage() {
  const [customSources, setCustomSources] = useState<HistoricalSource[]>([]);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const [form, setForm] = useState({
    title: '',
    era: 'Hiện đại (1945 – nay)',
    grade: 12 as GradeLevel,
    authorOrOrg: '',
    datePublished: '',
    excerpt: '',
  });

  useEffect(() => {
    db.customSources.toArray().then(setCustomSources).catch(() => {});
  }, []);

  const allSources = useMemo(() => [...customSources, ...HISTORICAL_SOURCES], [customSources]);

  const filtered = useMemo(() => {
    return allSources.filter((s) => {
      if (typeFilter !== 'all' && s.type !== typeFilter) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        s.title.toLowerCase().includes(q) ||
        s.excerpt.toLowerCase().includes(q) ||
        s.authorOrOrg.toLowerCase().includes(q)
      );
    });
  }, [allSources, typeFilter, query]);

  const [selectedId, setSelectedId] = useState<string>(HISTORICAL_SOURCES[0].id);
  const active = filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? allSources[0];

  const [studentAnalysis, setStudentAnalysis] = useState({
    reflects: '',
    period: '',
    origin: '',
    commentary: '',
    limitations: '',
  });
  const [showModelGuide, setShowModelGuide] = useState(false);

  const handleAddSource = async () => {
    if (!form.title.trim() || !form.excerpt.trim()) return;
    const item: HistoricalSource = {
      id: `custom-src-${Date.now()}`,
      title: form.title.trim(),
      type: 'tu_lieu_goc',
      era: form.era,
      grade: form.grade,
      authorOrOrg: form.authorOrOrg.trim() || 'Giáo viên biên soạn',
      datePublished: form.datePublished.trim() || 'Chưa rõ năm',
      license: 'Tư liệu giảng dạy nội bộ của giáo viên',
      verificationStatus: 'pending_review',
      excerpt: form.excerpt.trim(),
      analysisPrompts: {
        reflects: 'Học sinh nêu sự kiện, hiện tượng lịch sử chính trong đoạn trích.',
        period: `Đối chiếu với bối cảnh thời kì ${form.era}.`,
        origin: `Xác định tác giả/nguồn: ${form.authorOrOrg || 'Giáo viên cung cấp'}.`,
        commentary: 'Nhận xét giá trị sử học và ý nghĩa của đoạn tư liệu.',
        limitations: 'Cần đối chiếu thêm với các nguồn tư liệu khác cùng thời kì.',
      },
      isCustom: true,
    };
    await db.customSources.put(item);
    setCustomSources((prev) => [item, ...prev]);
    setSelectedId(item.id);
    setShowAddForm(false);
    setForm({ title: '', era: 'Hiện đại (1945 – nay)', grade: 12, authorOrOrg: '', datePublished: '', excerpt: '' });
  };

  const handleDeleteCustom = async (id: string) => {
    await db.customSources.delete(id);
    setCustomSources((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
            Kho tư liệu gốc, thứ cấp & Công cụ phân tích sử liệu 5 bước
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#15294B] mt-1">
            Kho Tư liệu Lịch sử THPT
          </h1>
          <p className="text-[15px] text-slate-600 mt-1">
            Khai thác tư liệu văn bản, bảng số liệu chuẩn SGK và hỗ trợ giáo viên nhập thêm tư liệu giảng dạy ngoại tuyến.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="px-4 py-2.5 rounded-xl bg-[#15294B] text-white text-sm font-semibold hover:bg-[#1f3b6b] flex items-center gap-1.5 self-start lg:self-center"
        >
          <Plus className="w-4 h-4" />
          Giáo viên thêm tư liệu
        </button>
      </div>

      {showAddForm && (
        <div className="bg-white border border-[#C49A4C] rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#15294B]">Thêm tư liệu lịch sử mới (Lưu trên máy)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Tên tư liệu (VD: Trích Chiếu dời đô năm 1010) *"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
            />
            <input
              type="text"
              placeholder="Tác giả / Cơ quan ban hành / Nguồn trích dẫn"
              value={form.authorOrOrg}
              onChange={(e) => setForm({ ...form, authorOrOrg: e.target.value })}
              className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
            />
            <input
              type="text"
              placeholder="Thời kì / Năm ban hành"
              value={form.datePublished}
              onChange={(e) => setForm({ ...form, datePublished: e.target.value })}
              className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
            />
            <select
              value={form.grade}
              onChange={(e) => setForm({ ...form, grade: Number(e.target.value) as GradeLevel })}
              className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm bg-white"
            >
              <option value={10}>Lớp 10</option>
              <option value={11}>Lớp 11</option>
              <option value={12}>Lớp 12</option>
            </select>
          </div>
          <textarea
            rows={4}
            placeholder="Nội dung đoạn trích tư liệu *"
            value={form.excerpt}
            onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
            className="w-full p-3.5 rounded-lg border border-stone-300 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-lg border border-stone-200 text-sm"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleAddSource}
              className="px-5 py-2 rounded-lg bg-[#15294B] text-white text-sm font-semibold"
            >
              Lưu tư liệu
            </button>
          </div>
        </div>
      )}

      {/* Search & Filter */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 'tu_lieu_goc', label: 'Tư liệu gốc' },
            { id: 'tu_lieu_thu_cap', label: 'Tư liệu thứ cấp' },
            { id: 'bang_so_lieu', label: 'Bảng số liệu' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTypeFilter(t.id)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border ${
                typeFilter === t.id ? 'bg-[#15294B] text-white border-[#15294B]' : 'bg-[#FAF8F4] text-slate-700 border-stone-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm tư liệu, tác giả..."
            className="pl-9 pr-3 py-1.5 rounded-lg border border-stone-300 text-sm bg-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-4 space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
          {filtered.map((src) => (
            <div
              key={src.id}
              onClick={() => {
                setSelectedId(src.id);
                setShowModelGuide(false);
                setStudentAnalysis({ reflects: '', period: '', origin: '', commentary: '', limitations: '' });
              }}
              className={`p-4 rounded-xl border cursor-pointer transition-all ${
                src.id === active.id
                  ? 'bg-[#15294B] text-white border-[#15294B] shadow-md'
                  : 'bg-white text-slate-800 border-stone-200 hover:border-[#A67C37]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className={`text-xs font-semibold ${src.id === active.id ? 'text-[#E5C57B]' : 'text-[#A67C37]'}`}>
                  {src.era} · {src.datePublished}
                </p>
                {src.isCustom && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteCustom(src.id);
                    }}
                    className="p-1 rounded hover:bg-white/20"
                    title="Xóa tư liệu tự nhập"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <h3 className="text-base font-bold mt-1">{src.title}</h3>
              <p className={`text-xs mt-1 line-clamp-2 ${src.id === active.id ? 'text-slate-200' : 'text-slate-500'}`}>
                {src.authorOrOrg}
              </p>
            </div>
          ))}
        </aside>

        {/* Source Detail + 5-Step Analysis Workbench */}
        {active && (
          <div className="lg:col-span-8 bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37] flex items-center gap-1.5">
                <ScrollText className="w-4 h-4" />
                {active.authorOrOrg} · {active.datePublished} ·{' '}
                {active.verificationStatus === 'verified' ? 'Đã đối chiếu SGK' : 'Tư liệu giáo viên nhập (Chờ kiểm duyệt)'}
              </p>
              <h2 className="font-serif text-2xl font-bold text-[#15294B] mt-1">{active.title}</h2>
            </div>

            <blockquote className="p-5 rounded-xl bg-[#FAF8F4] border border-stone-200 text-[15px] text-slate-800 leading-relaxed whitespace-pre-line">
              {active.fullText || active.excerpt}
            </blockquote>

            <div className="text-xs text-slate-500">
              Bản quyền / Ghi chú nguồn: {active.license}
            </div>

            {/* Interactive 5-Step Historical Source Analysis Tool */}
            <div className="border-t border-stone-200 pt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-[#15294B]">
                  Công cụ thực hành phân tích tư liệu (5 bước chuẩn Sử học)
                </h3>
                <button
                  type="button"
                  onClick={() => setShowModelGuide((v) => !v)}
                  className="px-3.5 py-2 rounded-xl bg-[#15294B] text-white text-sm font-semibold hover:bg-[#1f3b6b]"
                >
                  {showModelGuide ? 'Ẩn gợi ý đối chiếu' : 'Đối chiếu gợi ý phân tích'}
                </button>
              </div>

              {(
                [
                  { key: 'reflects', label: 'Bước 1. Tư liệu phản ánh sự kiện / vấn đề lịch sử gì?' },
                  { key: 'period', label: 'Bước 2. Tư liệu thuộc thời kì, bối cảnh nào?' },
                  { key: 'origin', label: 'Bước 3. Nguồn gốc, tác giả và độ tin cậy của tư liệu?' },
                  { key: 'commentary', label: 'Bước 4. Nhận xét giá trị lịch sử và ý nghĩa đối với hiện tại?' },
                  { key: 'limitations', label: 'Bước 5. Lưu ý / hạn chế cần đối chiếu thêm với nguồn khác?' },
                ] as const
              ).map((step) => (
                <div key={step.key} className="space-y-1.5">
                  <label className="text-sm font-semibold text-[#15294B] block">{step.label}</label>
                  <textarea
                    rows={2}
                    value={studentAnalysis[step.key]}
                    onChange={(e) => setStudentAnalysis((p) => ({ ...p, [step.key]: e.target.value }))}
                    placeholder="Viết câu trả lời phân tích của bạn..."
                    className="w-full p-3 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#15294B]"
                  />
                  {showModelGuide && (
                    <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-950">
                      <strong>Gợi ý chuẩn:</strong> {active.analysisPrompts[step.key]}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
