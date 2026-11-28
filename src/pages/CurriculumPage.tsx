import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Compass, Search, Sparkles } from 'lucide-react';
import { CurriculumRegistry } from '../curriculum/CurriculumRegistry';
import { useAppStore } from '../store/useAppStore';
import type { GradeLevel } from '../types/history';

interface CurriculumPageProps {
  mode: 'grade-10' | 'grade-11' | 'grade-12' | 'topics';
}

export function CurriculumPage({ mode }: CurriculumPageProps) {
  const { navigate, progressMap } = useAppStore();
  const [query, setQuery] = useState('');
  const [topicGradeFilter, setTopicGradeFilter] = useState<GradeLevel | 'all'>('all');

  const activeGrade: GradeLevel =
    mode === 'grade-10' ? 10 : mode === 'grade-11' ? 11 : 12;

  const themes = useMemo(() => {
    if (mode === 'topics') return [];
    const list = CurriculumRegistry.getThemesByGrade(activeGrade);
    if (!query.trim()) return list;
    const q = query.toLowerCase();
    return list
      .map((t) => ({
        ...t,
        lessons: t.lessons.filter(
          (l) =>
            l.title.toLowerCase().includes(q) ||
            l.themeTitle.toLowerCase().includes(q) ||
            l.keyKnowledge.some((k) => k.heading.toLowerCase().includes(q)),
        ),
      }))
      .filter((t) => t.lessons.length > 0);
  }, [mode, activeGrade, query]);

  const specialTopics = useMemo(() => {
    const base =
      mode === 'topics'
        ? CurriculumRegistry.getSpecialTopics(topicGradeFilter === 'all' ? undefined : topicGradeFilter)
        : CurriculumRegistry.getSpecialTopics(activeGrade);
    if (!query.trim()) return base;
    const q = query.toLowerCase();
    return base.filter((t) => t.title.toLowerCase().includes(q) || t.themeTitle.toLowerCase().includes(q));
  }, [mode, activeGrade, topicGradeFilter, query]);

  const gradeLessons = mode === 'topics' ? specialTopics : CurriculumRegistry.getLessonsByGrade(activeGrade, true);
  const doneCount = gradeLessons.filter((l) => progressMap[l.id]?.completed).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
            Chương trình GDPT 2018 · SGK Lịch sử Kết nối tri thức với cuộc sống
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#15294B] mt-1">
            {mode === 'topics'
              ? 'Hệ thống Chuyên đề học tập Lịch sử 10 – 11 – 12'
              : `Lịch sử lớp ${activeGrade} – Mục lục bài học chính thức`}
          </h1>
          <p className="text-[15px] text-slate-600 mt-1">
            {mode === 'topics'
              ? 'Trọn bộ 9 chuyên đề học tập tự chọn nâng cao theo chương trình THPT.'
              : `Đầy đủ các chủ đề, bài học chính khóa và 3 chuyên đề học tập lớp ${activeGrade}. Đã hoàn thành ${doneCount}/${gradeLessons.length} bài.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {([10, 11, 12] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => navigate(g === 10 ? 'grade-10' : g === 11 ? 'grade-11' : 'grade-12')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                mode !== 'topics' && activeGrade === g
                  ? 'bg-[#15294B] text-white border-[#15294B]'
                  : 'bg-[#FAF8F4] text-[#15294B] border-stone-200 hover:border-[#A67C37]'
              }`}
            >
              Lớp {g}
            </button>
          ))}
          <button
            type="button"
            onClick={() => navigate('topics')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
              mode === 'topics'
                ? 'bg-[#A67C37] text-white border-[#A67C37]'
                : 'bg-[#FAF8F4] text-[#15294B] border-stone-200 hover:border-[#A67C37]'
            }`}
          >
            Chuyên đề (9)
          </button>
        </div>
      </div>

      {/* Search & Filter Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm bài học, chủ đề hoặc từ khóa kiến thức..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-stone-200 text-[15px] focus:outline-none focus:border-[#15294B]"
          />
        </div>
        {mode === 'topics' && (
          <div className="flex items-center gap-1.5">
            {(['all', 10, 11, 12] as const).map((f) => (
              <button
                key={String(f)}
                type="button"
                onClick={() => setTopicGradeFilter(f)}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium border ${
                  topicGradeFilter === f
                    ? 'bg-[#15294B] text-white border-[#15294B]'
                    : 'bg-white text-slate-700 border-stone-200 hover:bg-stone-50'
                }`}
              >
                {f === 'all' ? 'Tất cả khối' : `Khối ${f}`}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Core Themes List */}
      {mode !== 'topics' && (
        <div className="space-y-6">
          {themes.map((theme) => (
            <section
              key={theme.themeNumber}
              className="bg-white border border-stone-200 rounded-2xl overflow-hidden"
            >
              <div className="px-6 py-4 bg-[#FAF8F4] border-b border-stone-200 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#A67C37]">
                    Chủ đề {theme.themeNumber} · Lớp {activeGrade}
                  </p>
                  <h2 className="text-lg font-bold text-[#15294B]">{theme.themeTitle}</h2>
                </div>
                <span className="text-xs font-semibold text-slate-500 tabular-nums shrink-0">
                  {theme.lessons.length} bài học
                </span>
              </div>

              <div className="divide-y divide-stone-100">
                {theme.lessons.map((lesson) => {
                  const prog = progressMap[lesson.id];
                  return (
                    <div
                      key={lesson.id}
                      className="p-5 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#FAF8F4]/70 transition-colors"
                    >
                      <div className="space-y-1.5 max-w-3xl">
                        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                          <span className="font-bold text-[#15294B]">Bài {lesson.lessonNumber}</span>
                          <span>·</span>
                          <span>{lesson.keyKnowledge.length} mục trọng tâm</span>
                          <span>·</span>
                          <span>2D & 3D tích hợp</span>
                          {prog?.completed && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Đã hoàn thành
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="text-base sm:text-lg font-bold text-[#15294B]">
                          {lesson.title}
                        </h3>
                        <p className="text-sm text-slate-600 line-clamp-2">
                          {lesson.learningOutcomes[0]}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => navigate('explore-3d', { sceneId: lesson.scene3DId })}
                          className="px-3 py-2 rounded-xl border border-stone-200 text-slate-700 hover:border-[#A67C37] hover:text-[#15294B] text-sm font-medium flex items-center gap-1.5"
                          title="Mở trực tiếp không gian 3D của bài"
                        >
                          <Compass className="w-4 h-4 text-[#A67C37]" />
                          3D
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('lesson', { lessonId: lesson.id })}
                          className="px-4 py-2 rounded-xl bg-[#15294B] hover:bg-[#1f3b6b] text-white text-sm font-semibold flex items-center gap-1.5"
                        >
                          <BookOpen className="w-4 h-4" />
                          Học bài
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Special Topics Section */}
      {specialTopics.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#A67C37]" />
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#15294B]">
              {mode === 'topics' ? 'Danh mục Chuyên đề học tập' : `Chuyên đề học tập Lịch sử lớp ${activeGrade}`}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {specialTopics.map((topic) => {
              const done = progressMap[topic.id]?.completed;
              return (
                <div
                  key={topic.id}
                  className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#A67C37] transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                      <span className="text-[#A67C37] uppercase tracking-wider">
                        Chuyên đề {topic.lessonNumber} · Lớp {topic.grade}
                      </span>
                      {done && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                    </div>
                    <h3 className="text-base font-bold text-[#15294B] leading-snug">{topic.title}</h3>
                    <p className="text-sm text-slate-600 line-clamp-3">{topic.objectives[0]}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('lesson', { lessonId: topic.id })}
                    className="w-full py-2.5 rounded-xl bg-[#FAF8F4] hover:bg-[#15294B] hover:text-white border border-stone-200 text-[#15294B] text-sm font-semibold transition-colors flex items-center justify-center gap-1.5"
                  >
                    Mở chuyên đề
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
