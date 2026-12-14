import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  Subtitles,
} from 'lucide-react';
import type { HistoricalMapStage } from '../../types/history';
import { normalizeVietnameseText } from '../../utils/vietnameseText';

const PLAYBACK_SPEEDS = [0.5, 1, 1.5, 2] as const;

export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number];

interface HistoricalTimelineProps {
  stages: HistoricalMapStage[];
  stageIndex: number;
  isPlaying: boolean;
  speed: PlaybackSpeed;
  showLabels: boolean;
  showCaptions: boolean;
  isFullscreen?: boolean;
  onSelectStage: (index: number) => void;
  onTogglePlay: () => void;
  onReplay: () => void;
  onChangeSpeed: (speed: PlaybackSpeed) => void;
  onToggleLabels: () => void;
  onToggleCaptions: () => void;
  onResetAll: () => void;
}

/**
 * Reusable HistoricalTimeline bar synchronized across map stages, playback speed,
 * label visibility, narration captions, and classroom keyboard shortcuts.
 */
export function HistoricalTimeline({
  stages,
  stageIndex,
  isPlaying,
  speed,
  showLabels,
  showCaptions,
  isFullscreen = false,
  onSelectStage,
  onTogglePlay,
  onReplay,
  onChangeSpeed,
  onToggleLabels,
  onToggleCaptions,
  onResetAll,
}: HistoricalTimelineProps) {
  const currentStage = stages[stageIndex] ?? stages[0];
  if (!currentStage) return null;

  return (
    <div className="bg-white border-t border-stone-200 px-4 py-3.5 space-y-3">
      {/* Timeline Slider + Clickable Stage Milestones */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-[14.5px]">
          <span className="font-bold text-[#15294B]">
            Dòng thời gian ({stageIndex + 1}/{stages.length}):{' '}
            <span className="text-[#8f692b]">
              {normalizeVietnameseText(currentStage.yearLabel)}
            </span>
          </span>
          <span className="text-[13.5px] text-slate-500 hidden sm:inline">
            {isFullscreen
              ? 'Phím ← / → chuyển giai đoạn · Space phát/dừng · Esc thoát'
              : 'Nhấn mốc thời gian hoặc kéo thanh trượt'}
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={Math.max(0, stages.length - 1)}
          value={stageIndex}
          aria-label="Chọn giai đoạn trên dòng thời gian"
          onChange={(e) => onSelectStage(Number(e.target.value))}
          className="w-full accent-[#15294B] cursor-pointer"
        />

        <div className="flex flex-wrap gap-2">
          {stages.map((st, i) => (
            <button
              key={st.id}
              type="button"
              onClick={() => onSelectStage(i)}
              className={`app-btn min-h-[40px] px-3.5 py-1.5 rounded-xl text-[14.5px] font-semibold border transition-colors ${
                i === stageIndex
                  ? 'bg-[#15294B] text-white border-[#15294B]'
                  : 'bg-[#FAF8F4] text-[#15294B] border-stone-200 hover:border-[#B4883E]'
              }`}
            >
              {i + 1}. {normalizeVietnameseText(st.yearLabel)}
            </button>
          ))}
        </div>
      </div>

      {/* Playback, Speed & Visibility Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-stone-100">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={stageIndex <= 0}
            onClick={() => onSelectStage(stageIndex - 1)}
            className="app-btn min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 bg-[#FAF8F4] text-[#15294B] text-[14.5px] font-semibold flex items-center gap-1 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" />
            <span>Trước</span>
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            className="app-btn min-h-[44px] px-4 py-2 rounded-xl bg-[#15294B] hover:bg-[#1f3b6b] text-white text-[14.5px] font-semibold flex items-center gap-1.5"
          >
            {isPlaying ? <Pause className="w-4 h-4 shrink-0" /> : <Play className="w-4 h-4 shrink-0" />}
            <span>{isPlaying ? 'Tạm dừng' : 'Phát diễn biến'}</span>
          </button>
          <button
            type="button"
            onClick={onReplay}
            className="app-btn min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 bg-[#FAF8F4] text-[#15294B] text-[14.5px] font-semibold flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4 text-[#B4883E] shrink-0" />
            <span>Phát lại</span>
          </button>
          <button
            type="button"
            disabled={stageIndex >= stages.length - 1}
            onClick={() => onSelectStage(stageIndex + 1)}
            className="app-btn min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 bg-[#FAF8F4] text-[#15294B] text-[14.5px] font-semibold flex items-center gap-1 disabled:opacity-40"
          >
            <span>Tiếp theo</span>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-[#FAF8F4] border border-stone-200 rounded-xl p-1">
            {PLAYBACK_SPEEDS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => onChangeSpeed(sp)}
                className={`min-h-[36px] px-2.5 rounded-lg text-[14px] font-bold transition-colors ${
                  speed === sp
                    ? 'bg-[#15294B] text-white'
                    : 'text-slate-700 hover:bg-stone-200/70'
                }`}
              >
                {String(sp).replace('.', ',')}×
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleLabels}
            className="app-btn min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 bg-[#FAF8F4] text-[#15294B] text-[14.5px] font-semibold flex items-center gap-1.5"
          >
            {showLabels ? <EyeOff className="w-4 h-4 shrink-0" /> : <Eye className="w-4 h-4 shrink-0" />}
            <span>{showLabels ? 'Ẩn nhãn' : 'Hiện nhãn'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleCaptions}
            className="app-btn min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 bg-[#FAF8F4] text-[#15294B] text-[14.5px] font-semibold flex items-center gap-1.5"
          >
            <Subtitles className="w-4 h-4 text-[#B4883E] shrink-0" />
            <span>{showCaptions ? 'Ẩn lời dẫn' : 'Hiện lời dẫn'}</span>
          </button>

          <button
            type="button"
            onClick={onResetAll}
            className="app-btn min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-slate-700 text-[14.5px] font-semibold hover:border-[#B4883E]"
          >
            Làm lại
          </button>
        </div>
      </div>
    </div>
  );
}
