import { useState } from 'react';
import {
  Crosshair,
  Globe2,
  MapPin,
  Maximize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  HistoricalMapLandmark,
  HistoricalMapStage,
  HistoricalMapStory,
  MapLayerKey,
} from '../../types/history';
import type { MapViewFocusMode } from '../../utils/mapGeometry';
import { normalizeVietnameseText } from '../../utils/vietnameseText';
import { HistoricalMap2DCanvas } from './HistoricalMap2DCanvas';
import { HistoricalMap3DCanvas } from './HistoricalMap3DCanvas';

interface HistoricalMapViewportProps {
  story: HistoricalMapStory;
  stage: HistoricalMapStage;
  viewMode: '2d' | '3d';
  onChangeViewMode: (mode: '2d' | '3d') => void;
  viewFocusMode: MapViewFocusMode;
  onChangeViewFocusMode: (mode: MapViewFocusMode) => void;
  selectedLandmarkId: string | null;
  onSelectLandmark: (landmark: HistoricalMapLandmark) => void;
  activeLayers: Record<MapLayerKey, boolean>;
  showLabels: boolean;
  zoomLevel: number;
  onChangeZoom: (nextZoom: number) => void;
  onResetView: () => void;
  showVietnamIslands?: boolean;
  challengePromptMode?: boolean;
  isPlaying?: boolean;
  speed?: number;
  fullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

const VIEW_FOCUS_OPTIONS: Array<{
  mode: MapViewFocusMode;
  label: string;
  icon: typeof Globe2;
}> = [
  { mode: 'overview', label: 'Toàn cảnh', icon: Globe2 },
  { mode: 'region', label: 'Khu vực', icon: Crosshair },
  { mode: 'landmark', label: 'Địa danh đang chọn', icon: MapPin },
];

/**
 * Shared HistoricalMapViewport container coordinating:
 * - Unified 2D | 3D switcher
 * - Smart Auto-Fit view focus modes (Toàn cảnh / Khu vực / Địa danh đang chọn)
 * - Smooth zoom controls + reset
 * - Collapsible legend shared cleanly across 2D & 3D
 */
export function HistoricalMapViewport({
  story,
  stage,
  viewMode,
  onChangeViewMode,
  viewFocusMode,
  onChangeViewFocusMode,
  selectedLandmarkId,
  onSelectLandmark,
  activeLayers,
  showLabels,
  zoomLevel,
  onChangeZoom,
  onResetView,
  showVietnamIslands,
  challengePromptMode = false,
  isPlaying = false,
  speed = 1,
  fullscreen = false,
  onToggleFullscreen,
}: HistoricalMapViewportProps) {
  const [legendOpen, setLegendOpen] = useState(false);

  return (
    <div className="space-y-2.5">
      {/* Compact Unified Map Viewport Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FAF8F4] border border-stone-200 rounded-xl px-3 py-2">
        {/* Left: Unified 2D | 3D Segmented Control */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-xl border border-stone-300 bg-white p-0.5 shadow-2xs"
            role="group"
            aria-label="Chuyển đổi chế độ bản đồ 2D và 3D"
          >
            <button
              type="button"
              onClick={() => onChangeViewMode('2d')}
              aria-pressed={viewMode === '2d'}
              className={`app-btn min-h-[38px] px-3.5 py-1.5 rounded-lg text-[15px] font-bold transition-colors ${
                viewMode === '2d'
                  ? 'bg-[#15294B] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-stone-100'
              }`}
            >
              2D
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('3d')}
              aria-pressed={viewMode === '3d'}
              className={`app-btn min-h-[38px] px-3.5 py-1.5 rounded-lg text-[15px] font-bold transition-colors ${
                viewMode === '3d'
                  ? 'bg-[#15294B] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-stone-100'
              }`}
            >
              3D
            </button>
          </div>

          {/* Smart Auto-Fit Focus Scope Switcher */}
          <div
            className="inline-flex flex-wrap rounded-xl border border-stone-200 bg-white p-0.5"
            role="group"
            aria-label="Phạm vi quan sát bản đồ"
          >
            {VIEW_FOCUS_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const disabled = opt.mode === 'landmark' && !selectedLandmarkId;
              const active = viewFocusMode === opt.mode;
              return (
                <button
                  key={opt.mode}
                  type="button"
                  disabled={disabled}
                  onClick={() => onChangeViewFocusMode(opt.mode)}
                  aria-pressed={active}
                  className={`app-btn min-h-[38px] px-3 py-1.5 rounded-lg text-[14.5px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    active
                      ? 'bg-[#15294B] text-white'
                      : disabled
                        ? 'text-slate-400 cursor-not-allowed'
                        : 'text-slate-700 hover:bg-stone-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{normalizeVietnameseText(opt.label)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Zoom & Fullscreen Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChangeZoom(Math.max(0.75, Number((zoomLevel - 0.15).toFixed(2))))}
            title="Thu nhỏ"
            className="app-btn min-h-[38px] min-w-[38px] px-2.5 rounded-lg bg-white border border-stone-200 text-[#15294B] hover:border-[#B4883E] inline-flex items-center justify-center"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="min-w-[54px] text-center text-[14px] font-bold text-[#15294B] tabular-nums">
            {Math.round(zoomLevel * 100)}%
          </span>
          <button
            type="button"
            onClick={() => onChangeZoom(Math.min(2.2, Number((zoomLevel + 0.15).toFixed(2))))}
            title="Phóng to"
            className="app-btn min-h-[38px] min-w-[38px] px-2.5 rounded-lg bg-white border border-stone-200 text-[#15294B] hover:border-[#B4883E] inline-flex items-center justify-center"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onResetView}
            title="Đặt lại khung nhìn mặc định"
            className="app-btn min-h-[38px] px-3 rounded-lg bg-white border border-stone-200 text-[#15294B] hover:border-[#B4883E] text-[14px] font-semibold inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#B4883E]" />
            <span>Đặt lại</span>
          </button>
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              title={fullscreen ? 'Thu gọn màn hình' : 'Phóng rộng toàn màn hình'}
              className="app-btn min-h-[38px] min-w-[38px] px-2.5 rounded-lg bg-white border border-stone-200 text-[#15294B] hover:border-[#B4883E] inline-flex items-center justify-center"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main 16:9 Interactive Map Canvas (2D or 3D) */}
      {viewMode === '2d' ? (
        <HistoricalMap2DCanvas
          story={story}
          stage={stage}
          selectedLandmarkId={selectedLandmarkId}
          onSelectLandmark={onSelectLandmark}
          activeLayers={activeLayers}
          showLabels={showLabels}
          zoomLevel={zoomLevel}
          viewFocusMode={viewFocusMode}
          showVietnamIslands={showVietnamIslands}
          challengePromptMode={challengePromptMode}
          isPlaying={isPlaying}
          speed={speed}
          legendOpen={legendOpen}
          onToggleLegend={() => setLegendOpen((o) => !o)}
        />
      ) : (
        <HistoricalMap3DCanvas
          story={story}
          stage={stage}
          selectedLandmarkId={selectedLandmarkId}
          onSelectLandmark={onSelectLandmark}
          activeLayers={activeLayers}
          showLabels={showLabels}
          zoomLevel={zoomLevel}
          viewFocusMode={viewFocusMode}
          showVietnamIslands={showVietnamIslands}
          challengePromptMode={challengePromptMode}
          isPlaying={isPlaying}
          speed={speed}
          legendOpen={legendOpen}
          onToggleLegend={() => setLegendOpen((o) => !o)}
        />
      )}
    </div>
  );
}
