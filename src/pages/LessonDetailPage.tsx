import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Box,
  CheckCircle2,
  Clock,
  Compass,
  Download,
  FileArchive,
  FileText,
  HelpCircle,
  Layers,
  MapPin,
  Network,
  Save,
  ScrollText,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CurriculumRegistry } from '../curriculum/CurriculumRegistry';
import { SCENES_3D } from '../data/scenes3DData';
import { TIMELINE_EVENTS } from '../data/timelineData';
import { useAppStore } from '../store/useAppStore';
import { StorageManager } from '../storage/db';
import { AudioManager } from '../services/audioManager';
import { Activity2DRenderer } from '../components/explore/Activity2DRenderer';
import { History3DViewport } from '../components/three/History3DViewport';
import {
  convertLessonToExportStory,
  exportInteractiveHtmlFile,
  exportScormZipPackage,
} from '../engines/scormAndHtmlExportEngine';
import type { MindMapNode } from '../types/history';
import { preventVietnameseOrphan } from '../utils/vietnameseText';

type LessonTab = 'content' | 'sources' | 'explore2d' | 'explore3d' | 'mindmap' | 'quiz' | 'notes';

function MindMapBranch({ node, depth = 0 }: { node: MindMapNode; depth?: number }) {
  const [open, setOpen] = useState(true);
  const hasChildren = Boolean(node.children && node.children.length > 0);

  return (
    <div className={depth > 0 ? 'ml-5 pl-4 border-l border-stone-300 mt-2.5' : ''}>
      <button
        type="button"
        onClick={() => hasChildren && setOpen((v) => !v)}
        className={`text-left px-4 py-2.5 rounded-xl border transition-colors ${
depth === 0
? 'bg-[#15294B] text-white border-[#15294B] font-bold text-base'
: depth === 1
? 'bg-[#FAF8F4] text-[#15294B] border-[#C49A4C]/50 font-semibold text-[15px]'
: 'bg-white text-slate-700 border-stone-200 text-sm'
}`}
      >
        <span>{node.label}</span>
        {node.note && <span className="block text-xs opacity-80 mt-0.5">{node.note}</span>}
      </button>
      {open && hasChildren && (
        <div className="space-y-2">
          {node.children!.map((child) => (
            <MindMapBranch key={child.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function LessonDetailPage() {
  const { activeLessonId, navigate, progressMap, updateLocalProgress } = useAppStore();
  const lesson = CurriculumRegistry.getLessonById(activeLessonId) ?? CurriculumRegistry.getAllLessons()[0];

  const [activeTab, setActiveTab] = useState<LessonTab>('content');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState('');
  const [notesSavedMsg, setNotesSavedMsg] = useState(false);
  const [completed3DTaskIds, setCompleted3DTaskIds] = useState<string[]>([]);

  const scene3D = useMemo(
    () => SCENES_3D.find((s) => s.id === lesson.scene3DId) ?? SCENES_3D[0],
    [lesson.scene3DId],
  );

  const relatedTimeline = useMemo(
    () => TIMELINE_EVENTS.filter((ev) => lesson.timelineIds.includes(ev.id) || ev.lessonId === lesson.id),
    [lesson.id, lesson.timelineIds],
  );

  const progress = progressMap[lesson.id];

  useEffect(() => {
    setActiveTab('content');
    setQuizAnswers({});
    setQuizSubmitted(false);
    setFlippedCards({});
    setCompleted3DTaskIds([]);
    setNotes(progressMap[lesson.id]?.notes ?? '');
    AudioManager.stop();

    // Record visit in Dexie
    StorageManager.saveLessonProgress({ lessonId: lesson.id }).then((rec) => {
      updateLocalProgress(rec);
    });
  }, [lesson.id]);

  useEffect(() => {
    return AudioManager.subscribe(() => setIsSpeaking(AudioManager.getState().isSpeaking));
  }, []);

  const toggleNarration = () => {
    if (isSpeaking) {
      AudioManager.stop();
    } else {
      const summaryText = `${lesson.title}. Mục tiêu bài học: ${lesson.objectives.join('. ')}. Trọng tâm kiến thức: ${lesson.keyKnowledge.map((k) => `${k.heading}: ${k.points.join('. ')}`).join('. ')}`;
      AudioManager.speak(summaryText);
    }
  };

  const handleMarkCompleted = async () => {
    const rec = await StorageManager.saveLessonProgress({
      lessonId: lesson.id,
      completed: !progress?.completed,
      progressPercent: !progress?.completed ? 100 : 50,
    });
    updateLocalProgress(rec);
  };

  const handleSaveNotes = async () => {
    const rec = await StorageManager.saveLessonProgress({
      lessonId: lesson.id,
      notes,
    });
    updateLocalProgress(rec);
    setNotesSavedMsg(true);
    setTimeout(() => setNotesSavedMsg(false), 2000);
  };

  const handleQuizSubmit = async () => {
    setQuizSubmitted(true);
    const total = lesson.interactiveQuestions.length;
    const correct = lesson.interactiveQuestions.filter((q) => quizAnswers[q.id] === q.correctIndex).length;
    const score = total > 0 ? Math.round((correct / total) * 100) : 100;
    const rec = await StorageManager.saveLessonProgress({
      lessonId: lesson.id,
      quizScore: score,
      progressPercent: Math.max(progress?.progressPercent ?? 50, 80),
      completed: score >= 70 ? true : progress?.completed,
    });
    updateLocalProgress(rec);
  };

  const handle3DTaskComplete = async (taskId: string) => {
    setCompleted3DTaskIds((prev) => {
      if (prev.includes(taskId)) return prev;
      const next = [...prev, taskId];
      const taskRatio = scene3D.tasks.length > 0 ? next.length / scene3D.tasks.length : 1;
      const computedPct = Math.min(95, Math.round(35 + taskRatio * 45));
      StorageManager.saveLessonProgress({
        lessonId: lesson.id,
        progressPercent: Math.max(progress?.progressPercent ?? 20, computedPct),
      }).then((rec) => updateLocalProgress(rec));
      return next;
    });
  };

  const tabs: Array<{ id: LessonTab; label: string; icon: typeof BookOpen }> = [
    { id: 'content', label: 'Kiến thức & Mốc sự kiện', icon: BookOpen },
    { id: 'sources', label: 'Tư liệu & Bản đồ', icon: ScrollText },
    { id: 'explore2d', label: 'Hoạt động thực hành', icon: Compass },
    { id: 'explore3d', label: 'Mô phỏng 2D – 3D', icon: Box },
    { id: 'mindmap', label: 'Sơ đồ & Flashcard', icon: Network },
    { id: 'quiz', label: 'Luyện tập nhanh', icon: HelpCircle },
    { id: 'notes', label: 'Ghi chú cá nhân', icon: FileText },
  ];

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Two-Zone Header */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <button
            type="button"
            onClick={() =>
              navigate(
                lesson.isTopicSpecial
                  ? 'topics'
                  : lesson.grade === 10
                    ? 'grade-10'
                    : lesson.grade === 11
                      ? 'grade-11'
                      : 'grade-12',
              )
            }
            className="app-btn text-sm font-semibold text-[#2A527A] hover:underline inline-flex items-center gap-1.5 self-start"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Quay lại mục lục Lớp {lesson.grade}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleNarration}
              className={`app-btn min-h-[42px] px-3.5 py-2 rounded-xl text-sm font-semibold border flex items-center gap-1.5 transition-colors ${
                isSpeaking
                  ? 'bg-[#A67C37] text-white border-[#A67C37]'
                  : 'bg-[#FAF8F4] text-[#15294B] border-stone-200 hover:border-[#A67C37]'
              }`}
            >
              {isSpeaking ? <VolumeX className="w-4 h-4 shrink-0" /> : <Volume2 className="w-4 h-4 shrink-0" />}
              <span>{isSpeaking ? 'Dừng đọc bài' : 'Đọc thuyết minh bài'}</span>
            </button>
            <button
              type="button"
              onClick={() => exportInteractiveHtmlFile(convertLessonToExportStory(lesson, scene3D))}
              className="app-btn min-h-[42px] px-3.5 py-2 rounded-xl text-sm font-semibold border border-stone-200 bg-white text-[#15294B] hover:border-[#A67C37] flex items-center gap-1.5"
            >
              <Download className="w-4 h-4 text-[#A67C37] shrink-0" />
              <span>Tải HTML</span>
            </button>
            <button
              type="button"
              onClick={() => exportScormZipPackage(convertLessonToExportStory(lesson, scene3D), '1.2')}
              className="app-btn min-h-[42px] px-3.5 py-2 rounded-xl text-sm font-semibold border border-stone-200 bg-white text-[#15294B] hover:border-[#A67C37] flex items-center gap-1.5"
            >
              <FileArchive className="w-4 h-4 text-[#15294B] shrink-0" />
              <span>SCORM 1.2</span>
            </button>
            <button
              type="button"
              onClick={handleMarkCompleted}
              className={`app-btn min-h-[42px] px-3.5 py-2 rounded-xl text-sm font-semibold border flex items-center gap-1.5 transition-colors ${
                progress?.completed
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-[#15294B] border-stone-200 hover:bg-stone-50'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{progress?.completed ? 'Đã hoàn thành bài học' : 'Đánh dấu hoàn thành'}</span>
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-xs sm:text-[13px] font-semibold uppercase text-[#A67C37] leading-snug">
            {lesson.textbookRef} · {lesson.themeTitle}
          </p>
          <h1 className="app-heading text-[22px] sm:text-[26px] font-bold text-[#15294B]">
            {lesson.isTopicSpecial ? `Chuyên đề ${lesson.lessonNumber}: ` : `Bài ${lesson.lessonNumber}: `}
            {preventVietnameseOrphan(lesson.title)}
          </h1>
        </div>

        {/* 17-section Tab Navigation */}
        <div className="flex flex-wrap gap-2 pt-2.5 border-t border-stone-100">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`app-btn min-h-[44px] px-4 py-2 rounded-xl text-[15px] font-semibold flex items-center gap-1.5 transition-colors ${
                  activeTab === t.id
                    ? 'bg-[#15294B] text-white'
                    : 'bg-[#FAF8F4] text-slate-700 hover:bg-stone-200/70'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: Objectives, Learning Outcomes, Key Knowledge, Figures & Timeline */}
      {activeTab === 'content' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            {/* Section 1 & 2: Mục tiêu & Yêu cầu cần đạt */}
            <div className="bg-white border border-stone-200 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h2 className="text-base font-bold text-[#15294B] mb-2">1. Mục tiêu bài học</h2>
                <ul className="space-y-1.5 text-[15px] text-slate-700 list-disc pl-5">
                  {lesson.objectives.map((o, i) => (
                    <li key={i}>{o}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="text-base font-bold text-[#15294B] mb-2">2. Yêu cầu cần đạt (GDPT 2018)</h2>
                <ul className="space-y-1.5 text-[15px] text-slate-700 list-disc pl-5">
                  {lesson.learningOutcomes.map((o, i) => (
                    <li key={i}>{o}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Section 3: Kiến thức trọng tâm */}
            <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
              <h2 className="text-xl font-bold text-[#15294B]">3. Kiến thức trọng tâm theo SGK</h2>
              {lesson.keyKnowledge.map((section, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-2">
                  <h3 className="text-base font-bold text-[#15294B]">{section.heading}</h3>
                  <ul className="space-y-1.5 text-[15px] text-slate-700 list-disc pl-5 leading-relaxed">
                    {section.points.map((pt, pIdx) => (
                      <li key={pIdx}>{pt}</li>
                    ))}
                  </ul>
                  {section.highlight && (
                    <p className="text-sm font-medium text-[#4A3525] bg-amber-50/80 border border-amber-200/80 rounded-lg p-3 mt-2">
                      <strong>Điểm nhấn ghi nhớ:</strong> {section.highlight}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Section 17: Tài liệu tham khảo */}
            <div className="bg-white border border-stone-200 rounded-2xl p-5">
              <h3 className="text-sm font-bold uppercase text-slate-500 mb-2">
                Nguồn tư liệu & Tài liệu tham khảo đối chiếu
              </h3>
              <ul className="text-sm text-slate-600 list-disc pl-5 space-y-1">
                {lesson.references.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right Sidebar: Key Figures, Events & Mini Timeline */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
              <h3 className="text-base font-bold text-[#15294B]">Nhân vật & Sự kiện tiêu biểu</h3>
              <div className="space-y-2.5">
                {lesson.keyFiguresAndEvents.map((fe, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-[#FAF8F4] border border-stone-200">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#15294B] text-sm">{fe.name}</span>
                      <span className="text-xs font-semibold text-[#A67C37] shrink-0">{fe.time}</span>
                    </div>
                    <p className="text-sm text-slate-600 mt-1">{fe.role}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#15294B] flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#A67C37]" />
                  Mốc thời gian liên quan
                </h3>
                <button
                  type="button"
                  onClick={() => navigate('timeline')}
                  className="text-xs font-semibold text-[#2A527A] hover:underline"
                >
                  Xem toàn tuyến →
                </button>
              </div>
              {relatedTimeline.length > 0 ? (
                <div className="space-y-2.5">
                  {relatedTimeline.map((ev) => (
                    <div key={ev.id} className="p-3 rounded-xl bg-[#FAF8F4] border border-stone-200">
                      <p className="text-xs font-bold text-[#A67C37]">{ev.yearDisplay}</p>
                      <p className="text-sm font-bold text-[#15294B] mt-0.5">{ev.title}</p>
                      <p className="text-xs text-slate-600 mt-1">{ev.summary}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">
                  Mở phân hệ Dòng thời gian để đối chiếu các mốc sự kiện cùng thời kì.
                </p>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: Primary Sources & Map Focus */}
      {activeTab === 'sources' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            {lesson.historicalSources.map((src, idx) => (
              <div key={idx} className="bg-white border border-stone-200 rounded-2xl p-6 space-y-3">
                <p className="text-xs font-semibold uppercase text-[#A67C37]">
                  Tư liệu lịch sử {idx + 1} · {src.origin}
                </p>
                <h3 className="text-lg font-bold text-[#15294B]">{src.title}</h3>
                <blockquote className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 italic text-[15px] text-slate-800 leading-relaxed">
                  “{src.quote}”
                </blockquote>
                <div className="space-y-1.5 pt-1">
                  <p className="text-sm font-semibold text-[#15294B]">Câu hỏi khai thác tư liệu:</p>
                  <p className="text-[15px] text-slate-700">{src.question}</p>
                  <details className="pt-1">
                    <summary className="text-sm font-semibold text-[#2A527A] cursor-pointer">
                      Xem gợi ý phân tích
                    </summary>
                    <p className="mt-2 p-3 rounded-lg bg-emerald-50/70 border border-emerald-200 text-sm text-slate-700">
                      {src.guideAnswer}
                    </p>
                  </details>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-3">
              <div className="flex items-center gap-2 text-[#A67C37]">
                <MapPin className="w-5 h-5" />
                <span className="text-xs font-bold uppercase">Không gian địa lí – Lịch sử</span>
              </div>
              <h3 className="text-lg font-bold text-[#15294B]">{lesson.mapFocus.label}</h3>
              <p className="text-[15px] text-slate-600 leading-relaxed">{lesson.mapFocus.description}</p>
              <p className="text-xs text-slate-500">
                Tọa độ tham chiếu: {lesson.mapFocus.center[1].toFixed(2)}°B, {lesson.mapFocus.center[0].toFixed(2)}°Đ · Hình ảnh minh họa: {lesson.visualCaption}
              </p>
              <button
                type="button"
                onClick={() => navigate('atlas')}
                className="w-full py-2.5 rounded-xl bg-[#15294B] text-white text-sm font-semibold hover:bg-[#1f3b6b]"
              >
                Mở bản đồ chi tiết trong Atlas Lịch sử →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Embedded 2D Activity */}
      {activeTab === 'explore2d' && (
        <Activity2DRenderer activity={lesson.activity2D} />
      )}

      {/* TAB 4: Embedded 3D Explorer */}
      {activeTab === 'explore3d' && (
        <div className="space-y-4">
          <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase text-[#A67C37]">
                Không gian 2D/3D đồng bộ với {lesson.isTopicSpecial ? `Chuyên đề ${lesson.lessonNumber}` : `Bài ${lesson.lessonNumber}`} (Lớp {lesson.grade})
              </p>
              <h2 className="text-lg font-bold text-[#15294B]">{scene3D.title}</h2>
              <p className="text-sm text-slate-600">
                {scene3D.objective}
                {lesson.learningOutcomes[0] ? ` · Gắn với YCCĐ: ${lesson.learningOutcomes[0]}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {completed3DTaskIds.length > 0 && (
                <span className="text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                  Đã ghi nhận {completed3DTaskIds.length}/{scene3D.tasks.length} nhiệm vụ khám phá
                </span>
              )}
              <button
                type="button"
                onClick={() => navigate('explore-3d', { sceneId: scene3D.id })}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 bg-[#FAF8F4] text-[15px] font-semibold text-[#15294B] hover:border-[#A67C37]"
              >
                Mở rộng toàn không gian →
              </button>
            </div>
          </div>
          <History3DViewport
            sceneConfig={scene3D}
            compact
            onTaskComplete={handle3DTaskComplete}
          />
        </div>
      )}

      {/* TAB 5: Mind Map & Flashcards */}
      {activeTab === 'mindmap' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#15294B]">Sơ đồ tư duy bài học (Nhấn nhánh để thu gọn/mở rộng)</h2>
              <button
                type="button"
                onClick={() => navigate('mindmap')}
                className="text-xs font-semibold text-[#2A527A] hover:underline"
              >
                Mở trình chỉnh sửa sơ đồ →
              </button>
            </div>
            <MindMapBranch node={lesson.mindMap} />
          </div>

          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#15294B] flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-[#A67C37]" />
                Flashcard ghi nhớ ({lesson.flashcards.length} thẻ)
              </h2>
            </div>
            <div className="space-y-3">
              {lesson.flashcards.map((card) => {
                const flipped = Boolean(flippedCards[card.id]);
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() =>
                      setFlippedCards((prev) => ({ ...prev, [card.id]: !prev[card.id] }))
                    }
                    className={`w-full text-left p-5 rounded-xl border transition-all min-h-[120px] flex flex-col justify-between ${
flipped
? 'bg-[#15294B] text-white border-[#15294B]'
: 'bg-[#FAF8F4] text-[#15294B] border-stone-200 hover:border-[#A67C37]'
}`}
                  >
                    <p className="text-xs font-semibold uppercase opacity-75">
                      {flipped ? 'Mặt sau · Giải thích / Đáp án' : 'Mặt trước · Nhấn để lật thẻ'}
                    </p>
                    <p className="text-[15px] font-semibold mt-2 leading-relaxed">
                      {flipped ? card.back : card.front}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: Quick Interactive Quiz */}
      {activeTab === 'quiz' && (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-[#15294B]">Kiểm tra nhanh kiến thức bài học</h2>
              <p className="text-sm text-slate-600">
                Chọn đáp án đúng nhất cho từng câu hỏi. Điểm số được lưu tự động vào tiến độ học tập.
              </p>
            </div>
            {quizSubmitted && (
              <span className="text-base font-bold text-[#15294B] tabular-nums">
                Đúng {lesson.interactiveQuestions.filter((q) => quizAnswers[q.id] === q.correctIndex).length}/
                {lesson.interactiveQuestions.length} câu
              </span>
            )}
          </div>

          <div className="space-y-5">
            {lesson.interactiveQuestions.map((q, idx) => (
              <div key={q.id} className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-3">
                <p className="text-[15px] font-bold text-[#15294B]">
                  Câu {idx + 1}. {q.question}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oIdx) => {
                    const selected = quizAnswers[q.id] === oIdx;
                    const isRight = oIdx === q.correctIndex;
                    let cls = 'bg-white border-stone-200 text-slate-800 hover:border-[#15294B]';
                    if (quizSubmitted) {
                      if (isRight) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
                      else if (selected) cls = 'bg-rose-50 border-rose-400 text-rose-900';
                    } else if (selected) {
                      cls = 'bg-[#15294B] border-[#15294B] text-white font-semibold';
                    }
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => !quizSubmitted && setQuizAnswers((p) => ({ ...p, [q.id]: oIdx }))}
                        className={`text-left px-4 py-2.5 rounded-lg border text-sm transition-colors ${cls}`}
                      >
                        {String.fromCharCode(65 + oIdx)}. {opt}
                      </button>
                    );
                  })}
                </div>
                {quizSubmitted && (
                  <p className="text-sm text-slate-700 pt-1">
                    <strong>Giải thích:</strong> {q.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleQuizSubmit}
              className="px-5 py-2.5 rounded-xl bg-[#15294B] text-white font-semibold text-sm hover:bg-[#1f3b6b]"
            >
              Chấm điểm bài tập nhanh
            </button>
            {quizSubmitted && (
              <button
                type="button"
                onClick={() => {
                  setQuizAnswers({});
                  setQuizSubmitted(false);
                }}
                className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-slate-700 hover:bg-stone-50"
              >
                Làm lại
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 7: Personal Notes saved to IndexedDB */}
      {activeTab === 'notes' && (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#15294B]">Ghi chú học tập cá nhân</h2>
            <p className="text-sm text-slate-600">
              Lưu câu hỏi cần trao đổi với giáo viên, mốc niên đại quan trọng hoặc tóm tắt riêng của bạn (lưu ngoại tuyến ngay trên thiết bị).
            </p>
          </div>
          <textarea
            rows={8}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Nhập ghi chú bài học của bạn tại đây..."
            className="w-full p-4 rounded-xl border border-stone-300 text-[15px] leading-relaxed focus:outline-none focus:border-[#15294B]"
          />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSaveNotes}
              className="px-5 py-2.5 rounded-xl bg-[#15294B] text-white font-semibold text-sm hover:bg-[#1f3b6b] flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              Lưu ghi chú vào thiết bị
            </button>
            {notesSavedMsg && (
              <span className="text-sm font-semibold text-emerald-700">Đã lưu ghi chú thành công!</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
