import { useMemo, useState } from 'react';
import { Compass, Filter } from 'lucide-react';
import { ALL_LESSONS } from '../curriculum/CurriculumRegistry';
import { Activity2DRenderer } from '../components/explore/Activity2DRenderer';
import { useAppStore } from '../store/useAppStore';
import type { GradeLevel } from '../types/history';

export function Explore2DPage() {
  const { navigate } = useAppStore();
  const [gradeFilter, setGradeFilter] = useState<GradeLevel | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(ALL_LESSONS[0].id);

  const filteredLessons = useMemo(() => {
    return ALL_LESSONS.filter((l) => {
      if (gradeFilter !== 'all' && l.grade !== gradeFilter) return false;
      if (typeFilter !== 'all' && l.activity2D.type !== typeFilter) return false;
      return true;
    });
  }, [gradeFilter, typeFilter]);

  const activeLesson =
    filteredLessons.find((l) => l.id === selectedLessonId) ?? filteredLessons[0] ?? ALL_LESSONS[0];

  const typeLabels: Record<string, string> = {
    all: 'Tất cả dạng tương tác',
    timeline_sort: 'Sắp xếp dòng thời gian',
    event_date_match: 'Ghép sự kiện – niên đại',
    character_event_match: 'Nối nhân vật – sự kiện',
    cause_effect_diagram: 'Nguyên nhân – Kết quả',
    period_comparison: 'So sánh thời kì',
    source_analysis: 'Phân tích tư liệu',
    map_pinpoint: 'Định vị địa danh',
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase text-[#A67C37]">
            Phòng khám phá trực quan 2D
          </p>
          <h1 className="app-heading text-2xl sm:text-3xl font-bold text-[#15294B] mt-1">
            Hoạt động tương tác Lịch sử 2D (Lớp 10 – 11 – 12)
          </h1>
          <p className="text-[15px] text-slate-600 mt-1 leading-relaxed">
            Thực hành sắp xếp niên đại, nối nhân vật – sự kiện, phân tích nguyên nhân – hệ quả và so sánh các giai đoạn lịch sử.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {(['all', 10, 11, 12] as const).map((g) => (
            <button
              key={String(g)}
              type="button"
              onClick={() => setGradeFilter(g)}
              className={`app-btn px-3.5 py-2 rounded-xl text-sm font-semibold border ${
                gradeFilter === g
                  ? 'bg-[#15294B] text-white border-[#15294B]'
                  : 'bg-[#FAF8F4] text-[#15294B] border-stone-200 hover:border-[#A67C37]'
              }`}
            >
              {g === 'all' ? 'Cả 3 khối' : `Lớp ${g}`}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left List */}
        <aside className="lg:col-span-4 space-y-3">
          <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#15294B]">
              <Filter className="w-4 h-4 text-[#A67C37]" />
              Lọc theo dạng hoạt động
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
            >
              {Object.entries(typeLabels).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl divide-y divide-stone-100 lg:max-h-[560px] lg:overflow-y-auto">
            {filteredLessons.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setSelectedLessonId(l.id)}
                className={`w-full text-left p-4 transition-colors ${
                  l.id === activeLesson.id ? 'bg-[#15294B]/6' : 'hover:bg-[#FAF8F4]'
                }`}
              >
                <p className="text-xs font-semibold text-[#A67C37]">
                  Lớp {l.grade} · {typeLabels[l.activity2D.type] ?? 'Tương tác 2D'}
                </p>
                <p className="app-heading text-sm font-bold text-[#15294B] mt-0.5">{l.activity2D.title}</p>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{l.title}</p>
              </button>
            ))}
          </div>
        </aside>

        {/* Main Interactive Stage */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-stone-200 rounded-xl px-4 py-3">
            <div className="flex items-start gap-2 text-sm font-semibold text-[#15294B] min-w-0 flex-1">
              <Compass className="w-4 h-4 text-[#A67C37] shrink-0 mt-0.5" />
              <span className="leading-snug">
                Thuộc bài: Lớp {activeLesson.grade} – {activeLesson.title}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('lesson', { lessonId: activeLesson.id })}
              className="app-btn text-sm font-semibold text-[#2A527A] hover:underline"
            >
              Mở toàn bộ bài học →
            </button>
          </div>
          <Activity2DRenderer activity={activeLesson.activity2D} />
        </div>
      </div>
    </div>
  );
}
