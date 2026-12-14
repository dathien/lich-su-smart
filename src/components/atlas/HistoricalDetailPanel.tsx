import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Compass,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { MapMediaItem } from '../../data/historicalMapMediaMap';
import type {
  HistoricalMapLandmark,
  HistoricalMapStage,
  HistoricalMapStory,
  MapLearningProgressRecord,
} from '../../types/history';
import { getLandmarkCategoryColor } from '../../utils/mapGeometry';
import { normalizeVietnameseText, preventVietnameseOrphan } from '../../utils/vietnameseText';
import { MapChallengeRunner } from './MapChallengeRunner';

interface HistoricalDetailPanelProps {
  story: HistoricalMapStory;
  stage: HistoricalMapStage;
  selectedLandmark: HistoricalMapLandmark | null;
  activeMedia: MapMediaItem | null;
  progress?: MapLearningProgressRecord;
  activeTab: 'info' | 'tasks' | 'challenge';
  onChangeTab: (tab: 'info' | 'tasks' | 'challenge') => void;
  panelWidth: number;
  isDesktopViewport: boolean;
  isSpeakingLandmark: boolean;
  onToggleSpeakLandmark: (landmark: HistoricalMapLandmark) => void;
  onOpenLesson: (lessonId: string) => void;
  onJumpToTaskTarget: (task: { targetStageId?: string; targetLandmarkId?: string }) => void;
  clickedLandmarkForChallenge: HistoricalMapLandmark | null;
  onRequestMapPinpointMode: (enabled: boolean) => void;
  onClearClickedLandmark: () => void;
  onCompleteChallengeSet: (score: number, maxScore: number) => void;
}

/**
 * Unified, responsive HistoricalDetailPanel following the strict 9-item pedagogical hierarchy:
 * 1. Tên địa danh  2. Niên đại  3. Hình ảnh (verified only)  4. Chú thích + loại + nguồn ảnh
 * 5. Nội dung lịch sử  6. Thành tựu / kết quả  7. Ý nghĩa lịch sử  8. Nguồn tư liệu  9. Nhiệm vụ học tập
 */
export function HistoricalDetailPanel({
  story,
  stage,
  selectedLandmark,
  activeMedia,
  progress,
  activeTab,
  onChangeTab,
  panelWidth,
  isDesktopViewport,
  isSpeakingLandmark,
  onToggleSpeakLandmark,
  onOpenLesson,
  onJumpToTaskTarget,
  clickedLandmarkForChallenge,
  onRequestMapPinpointMode,
  onClearClickedLandmark,
  onCompleteChallengeSet,
}: HistoricalDetailPanelProps) {
  const landmarkCategoryColor = selectedLandmark
    ? getLandmarkCategoryColor(selectedLandmark)
    : '#15294B';

  const relatedTask = selectedLandmark
    ? story.tasks.find((t) => t.targetLandmarkId === selectedLandmark.id) ?? story.tasks[0]
    : story.tasks[0];

  const completedTaskCount = progress?.completedTaskIds.length ?? 0;

  return (
    <aside
      style={isDesktopViewport ? { width: `${panelWidth}px` } : undefined}
      className="w-full lg:shrink-0 bg-[#FAF8F4] border border-stone-200 rounded-2xl overflow-hidden flex flex-col lg:max-h-[780px]"
    >
      {/* Sticky Tab Header */}
      <div className="p-3 bg-white border-b border-stone-200 shrink-0 z-10">
        <div className="grid grid-cols-3 gap-1.5 bg-stone-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => onChangeTab('info')}
            className={`app-btn min-h-[40px] px-2 py-1.5 rounded-lg text-[14px] font-semibold transition-colors ${
              activeTab === 'info'
                ? 'bg-[#15294B] text-white shadow-xs'
                : 'text-slate-700 hover:bg-white/80'
            }`}
          >
            Diễn biến
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('tasks')}
            className={`app-btn min-h-[40px] px-2 py-1.5 rounded-lg text-[14px] font-semibold transition-colors ${
              activeTab === 'tasks'
                ? 'bg-[#15294B] text-white shadow-xs'
                : 'text-slate-700 hover:bg-white/80'
            }`}
          >
            Nhiệm vụ ({completedTaskCount}/{story.tasks.length})
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('challenge')}
            className={`app-btn min-h-[40px] px-2 py-1.5 rounded-lg text-[14px] font-semibold flex items-center justify-center gap-1 transition-colors ${
              activeTab === 'challenge'
                ? 'bg-[#15294B] text-white shadow-xs'
                : 'text-slate-700 hover:bg-white/80'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-[#E6C57B] shrink-0" />
            <span>Thử thách</span>
          </button>
        </div>
      </div>

      {/* Scrollable Panel Body (unclipped on mobile, smooth scroll on desktop) */}
      <div className="p-4 pb-6 flex-1 lg:overflow-y-auto space-y-4">
        {activeTab === 'info' && (
          <div className="space-y-4 text-[15.5px] text-slate-700">
            {selectedLandmark && (
              <article
                key={`${story.id}-${selectedLandmark.id}`}
                className="bg-white border border-stone-200 rounded-xl p-4 space-y-3.5 shadow-2xs"
              >
                {/* 1. Tên địa danh & 2. Niên đại (clean vertical stack; narration button NEVER squeezes title) */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[13.5px] font-bold">
                    <span
                      className="w-3 h-3 rounded-full shrink-0 border border-white shadow-xs"
                      style={{ backgroundColor: landmarkCategoryColor }}
                    />
                    <span style={{ color: landmarkCategoryColor }}>
                      Địa danh số {selectedLandmark.codeNumber}
                    </span>
                    <span className="text-stone-300">·</span>
                    <span className="text-[#8f692b]">
                      {normalizeVietnameseText(selectedLandmark.yearLabel)}
                    </span>
                  </div>

                  <h3 className="app-heading text-[19px] font-bold text-[#15294B] leading-snug">
                    {preventVietnameseOrphan(selectedLandmark.name)}
                  </h3>

                  {/* Dedicated narration bar separated from heading */}
                  <div className="pt-0.5">
                    <button
                      type="button"
                      onClick={() => onToggleSpeakLandmark(selectedLandmark)}
                      className={`app-btn min-h-[38px] px-3 py-1.5 rounded-lg border text-[14px] font-semibold inline-flex items-center gap-2 transition-colors ${
                        isSpeakingLandmark
                          ? 'bg-[#15294B] text-white border-[#15294B]'
                          : 'bg-[#FAF8F4] text-[#15294B] border-stone-200 hover:border-[#B4883E]'
                      }`}
                    >
                      {isSpeakingLandmark ? (
                        <VolumeX className="w-4 h-4 shrink-0 text-[#E6C57B]" />
                      ) : (
                        <Volume2 className="w-4 h-4 shrink-0 text-[#B4883E]" />
                      )}
                      <span>
                        {isSpeakingLandmark ? 'Dừng thuyết minh địa danh' : 'Nghe thuyết minh địa danh'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* 3. Hình ảnh & 4. Chú thích + Loại hình ảnh + Nguồn (ONLY when verified for this exact landmarkId) */}
                {activeMedia && activeMedia.landmarkId === selectedLandmark.id && (
                  <figure
                    key={`media-${story.id}-${selectedLandmark.id}-${activeMedia.src}`}
                    className="rounded-xl overflow-hidden border border-stone-200 bg-[#FAF8F4]"
                  >
                    <img
                      key={activeMedia.src}
                      src={activeMedia.src}
                      alt={normalizeVietnameseText(activeMedia.alt || activeMedia.caption)}
                      referrerPolicy="no-referrer"
                      loading="eager"
                      className="w-full aspect-[4/3] object-cover block bg-stone-100"
                    />
                    <figcaption className="px-3.5 py-2.5 text-[13.5px] text-slate-700 leading-snug space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="font-bold text-[#8f692b] uppercase text-[11.5px]">
                          {normalizeVietnameseText(activeMedia.kindLabel)}
                        </span>
                        {activeMedia.periodLabel && (
                          <span className="text-[12px] font-medium text-slate-500">
                            {normalizeVietnameseText(activeMedia.periodLabel)}
                          </span>
                        )}
                      </div>
                      <p className="text-slate-800 font-medium">
                        {normalizeVietnameseText(activeMedia.caption)}
                      </p>
                      <p className="text-[12.5px] text-slate-500">
                        Nguồn: {normalizeVietnameseText(activeMedia.sourceNote)}
                      </p>
                    </figcaption>
                  </figure>
                )}

                {/* 5. Nội dung lịch sử */}
                <div className="space-y-1.5">
                  <p className="text-[12.5px] font-bold uppercase text-[#15294B]">
                    Nội dung lịch sử
                  </p>
                  <p className="app-paragraph text-[15.5px] leading-relaxed text-slate-800">
                    {normalizeVietnameseText(selectedLandmark.detail)}
                  </p>
                </div>

                {/* 6. Thành tựu hoặc kết quả */}
                {selectedLandmark.resultNote && (
                  <div className="bg-[#FAF8F4] border border-stone-200 rounded-xl p-3 space-y-1">
                    <p className="text-[12.5px] font-bold uppercase text-[#15294B]">
                      Thành tựu / Kết quả
                    </p>
                    <p className="text-[15px] leading-relaxed text-slate-800">
                      {normalizeVietnameseText(selectedLandmark.resultNote)}
                    </p>
                  </div>
                )}

                {/* 7. Ý nghĩa lịch sử */}
                {selectedLandmark.significanceNote && (
                  <div className="bg-[#FAF8F4] border-l-4 border-[#B4883E] rounded-r-xl p-3 space-y-1">
                    <p className="text-[12.5px] font-bold uppercase text-[#8f692b]">
                      Ý nghĩa lịch sử
                    </p>
                    <p className="text-[15px] leading-relaxed text-slate-800">
                      {normalizeVietnameseText(selectedLandmark.significanceNote)}
                    </p>
                  </div>
                )}
              </article>
            )}

            {/* Stage Key Takeaway */}
            <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-1.5">
              <p className="text-[12.5px] font-bold uppercase text-[#8f692b]">
                Trọng tâm ({normalizeVietnameseText(stage.yearLabel)})
              </p>
              <p className="text-[15.5px] leading-relaxed font-medium text-[#15294B]">
                {normalizeVietnameseText(stage.keyTakeaway)}
              </p>
            </div>

            {/* 8. Nguồn tư liệu & Khái quát bài học */}
            <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-2.5">
              <p className="text-[12.5px] font-bold uppercase text-[#15294B]">
                Tư liệu & Nguồn học liệu
              </p>
              <blockquote className="border-l-4 border-[#B4883E] pl-3 py-0.5 space-y-1">
                <p className="italic text-[15px] text-slate-800 leading-relaxed">
                  “{normalizeVietnameseText(story.historicalSourceQuote.quote)}”
                </p>
                <p className="text-[13.5px] font-semibold text-slate-500">
                  — {normalizeVietnameseText(story.historicalSourceQuote.author)} ({normalizeVietnameseText(story.historicalSourceQuote.origin)})
                </p>
              </blockquote>
              <p className="text-[14.5px] text-slate-700 leading-relaxed">
                <strong className="text-[#15294B]">Bối cảnh:</strong>{' '}
                {normalizeVietnameseText(story.context)}
              </p>
              <p className="text-[13.5px] text-slate-600 leading-relaxed pt-1 border-t border-stone-100">
                <strong className="text-[#15294B]">Nguồn chuẩn kiến thức:</strong>{' '}
                {normalizeVietnameseText(story.sourceRef)}
              </p>
            </div>

            {/* 9. Nhiệm vụ học tập gợi ý + Mở bài học SGK */}
            <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12.5px] font-bold uppercase text-[#15294B] inline-flex items-center gap-1.5">
                  <ClipboardList className="w-4 h-4 text-[#B4883E]" />
                  Nhiệm vụ học tập
                </p>
                <button
                  type="button"
                  onClick={() => onChangeTab('tasks')}
                  className="text-[13.5px] font-semibold text-[#15294B] hover:text-[#B4883E] underline underline-offset-2"
                >
                  Xem tất cả ({completedTaskCount}/{story.tasks.length})
                </button>
              </div>
              {relatedTask && (
                <p className="text-[14.5px] text-slate-700 leading-relaxed">
                  <strong className="text-[#15294B]">
                    {normalizeVietnameseText(relatedTask.title)}:
                  </strong>{' '}
                  {normalizeVietnameseText(relatedTask.instruction)}
                </p>
              )}
              <button
                type="button"
                onClick={() => onOpenLesson(story.lessonId)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#15294B] text-white text-[15px] font-semibold flex items-center justify-center gap-2 hover:bg-[#1f3b6b] transition-colors"
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>Mở bài học SGK liên kết</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="space-y-3">
            <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between text-[15px] font-bold text-[#15294B]">
                <span>Tiến độ hoàn thành bản đồ</span>
                <span className="tabular-nums">{progress?.progressPercent ?? 0}%</span>
              </div>
              <div className="w-full h-2.5 bg-stone-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#15294B] transition-all"
                  style={{ width: `${progress?.progressPercent ?? 0}%` }}
                />
              </div>
              <p className="text-[14px] text-slate-600">
                Đã khám phá {progress?.exploredLandmarkIds.length ?? 0}/{story.landmarks.length} địa danh ·{' '}
                {progress?.completedStageIds.length ?? 0}/{story.stages.length} giai đoạn.
              </p>
            </div>

            {story.tasks.map((task) => {
              const done = progress?.completedTaskIds.includes(task.id) ?? false;
              return (
                <div
                  key={task.id}
                  className={`p-4 rounded-xl border space-y-2 ${
                    done ? 'bg-emerald-50 border-emerald-300' : 'bg-white border-stone-200'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        done ? 'text-emerald-600' : 'text-stone-300'
                      }`}
                    />
                    <div className="space-y-1 flex-1 min-w-0">
                      <p className="text-[15.5px] font-bold text-[#15294B]">
                        {normalizeVietnameseText(task.title)}
                      </p>
                      <p className="text-[14.5px] text-slate-700 leading-relaxed">
                        {normalizeVietnameseText(task.instruction)}
                      </p>
                      <p className="text-[13.5px] text-slate-500">
                        Gợi ý: {normalizeVietnameseText(task.hint)}
                      </p>
                      {(task.targetLandmarkId || task.targetStageId) && !done && (
                        <button
                          type="button"
                          onClick={() => onJumpToTaskTarget(task)}
                          className="mt-1.5 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#15294B] hover:text-[#B4883E]"
                        >
                          <Compass className="w-4 h-4 text-[#B4883E]" />
                          <span>Định vị trên bản đồ</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'challenge' && (
          <MapChallengeRunner
            story={story}
            clickedLandmarkForChallenge={clickedLandmarkForChallenge}
            onRequestMapPinpointMode={onRequestMapPinpointMode}
            onClearClickedLandmark={onClearClickedLandmark}
            onCompleteChallengeSet={onCompleteChallengeSet}
          />
        )}
      </div>
    </aside>
  );
}
