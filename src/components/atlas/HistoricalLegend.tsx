import { ChevronDown, ChevronUp, Map } from 'lucide-react';
import type {
  HistoricalMapLandmark,
  HistoricalMapLegendItem,
  HistoricalMapRoute,
  HistoricalMapStory,
  HistoricalMapZone,
  MapLayerKey,
} from '../../types/history';
import { getLandmarkCategoryColor } from '../../utils/mapGeometry';
import { normalizeVietnameseText } from '../../utils/vietnameseText';

interface HistoricalLegendProps {
  story: HistoricalMapStory;
  visibleLandmarks: HistoricalMapLandmark[];
  visibleRoutes: HistoricalMapRoute[];
  visibleZones: HistoricalMapZone[];
  activeLayers: Record<MapLayerKey, boolean>;
  showVietnamIslands: boolean;
  isOpen: boolean;
  onToggle: () => void;
  title?: string;
}

/**
 * Filters legend items so ONLY symbols relevant to currently visible landmarks,
 * routes, zones, and island overlays on the map are displayed.
 */
export function filterActiveLegendItems(params: {
  legend: HistoricalMapLegendItem[];
  visibleLandmarks: HistoricalMapLandmark[];
  visibleRoutes: HistoricalMapRoute[];
  visibleZones: HistoricalMapZone[];
  activeLayers: Record<MapLayerKey, boolean>;
  showVietnamIslands: boolean;
}): HistoricalMapLegendItem[] {
  const {
    legend,
    visibleLandmarks,
    visibleRoutes,
    visibleZones,
    activeLayers,
    showVietnamIslands,
  } = params;

  const visibleLandmarkColors = new Set(
    visibleLandmarks.map((lm) => getLandmarkCategoryColor(lm).toUpperCase())
  );
  const visibleRouteColors = new Set(
    visibleRoutes.map((rt) => rt.color.toUpperCase())
  );
  const visibleZoneColors = new Set(
    visibleZones.map((zn) => zn.color.toUpperCase())
  );

  const filtered = legend.filter((item) => {
    const color = item.color.toUpperCase();
    if (item.symbol === 'dot') {
      return visibleLandmarkColors.size === 0 || visibleLandmarkColors.has(color);
    }
    if (item.symbol === 'island') {
      return showVietnamIslands || visibleLandmarkColors.has(color);
    }
    if (item.symbol === 'line' || item.symbol === 'dashed') {
      if (!activeLayers.routes || visibleRoutes.length === 0) return false;
      return visibleRouteColors.has(color);
    }
    if (item.symbol === 'zone' || item.symbol === 'ring') {
      if (!activeLayers.zones || visibleZones.length === 0) return false;
      return visibleZoneColors.has(color) || visibleZones.length > 0;
    }
    return true;
  });

  return filtered.length > 0 ? filtered : legend;
}

/**
 * Collapsible, compact, context-aware legend shared across 2D & 3D historical maps.
 * Displays exact color/symbol parity with map markers, routes, zones, and reference boundary note.
 */
export function HistoricalLegend({
  story,
  visibleLandmarks,
  visibleRoutes,
  visibleZones,
  activeLayers,
  showVietnamIslands,
  isOpen,
  onToggle,
  title = 'Chú giải bản đồ',
}: HistoricalLegendProps) {
  if (!activeLayers.legend || story.legend.length === 0) return null;

  const items = filterActiveLegendItems({
    legend: story.legend,
    visibleLandmarks,
    visibleRoutes,
    visibleZones,
    activeLayers,
    showVietnamIslands,
  });

  const showModernBaseRefNote =
    story.grade === 10 ||
    story.mapCategory === 'civilizations' ||
    story.mapCategory === 'trade_routes' ||
    story.mapCategory === 'cultural_heritage';

  return (
    <div className="absolute left-3 top-3 z-20 max-w-[265px] bg-white/95 backdrop-blur-sm border border-stone-200 rounded-xl shadow-sm pointer-events-auto">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left rounded-xl hover:bg-stone-50/90 transition-colors"
      >
        <span className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#15294B] whitespace-nowrap">
          <Map className="w-3.5 h-3.5 text-[#B4883E] shrink-0" />
          {normalizeVietnameseText(title)}
          <span className="text-[12px] font-semibold text-slate-500">({items.length})</span>
        </span>
        {isOpen ? (
          <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
        )}
      </button>

      {isOpen && (
        <div className="px-3 pb-2.5 pt-0.5 border-t border-stone-100 space-y-1.5">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-start gap-2 text-[13.5px] text-slate-700 leading-snug"
            >
              <span className="mt-1 shrink-0 flex items-center justify-center w-5">
                {item.symbol === 'dot' && (
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white shadow-xs"
                    style={{ backgroundColor: item.color }}
                  />
                )}
                {item.symbol === 'island' && (
                  <span
                    className="w-3.5 h-3.5 rounded-full border-2 border-dashed"
                    style={{
                      borderColor: item.color,
                      backgroundColor: `${item.color}33`,
                    }}
                  />
                )}
                {item.symbol === 'line' && (
                  <span
                    className="w-5 h-1 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                )}
                {item.symbol === 'dashed' && (
                  <span
                    className="w-5 border-t-2 border-dashed"
                    style={{ borderColor: item.color }}
                  />
                )}
                {(item.symbol === 'zone' || item.symbol === 'ring') && (
                  <span
                    className="w-3.5 h-3.5 rounded-sm border"
                    style={{
                      backgroundColor: `${item.color}28`,
                      borderColor: item.color,
                    }}
                  />
                )}
              </span>
              <span className="font-medium break-words">
                {normalizeVietnameseText(item.label)}
              </span>
            </div>
          ))}

          {showModernBaseRefNote && (
            <p className="pt-1.5 mt-1 border-t border-stone-100 text-[12px] text-slate-500 leading-snug">
              Nền địa lí hiện đại (tham chiếu tọa độ)
            </p>
          )}
        </div>
      )}
    </div>
  );
}
