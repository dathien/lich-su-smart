import { CheckCircle2 } from 'lucide-react';
import type { AnchoredProjectedLabel } from '../../engines/LabelManager';

interface SimulationLabelsOverlayProps {
  labels: AnchoredProjectedLabel[];
  showLabels: boolean;
  onSelect: (id: string) => void;
  /** 'px' for 3D WebGL viewport pixel coordinates, 'percent' for 2D responsive containers */
  unit?: 'px' | 'percent';
}

/**
 * Shared Anchored Discovery Label Overlay for both 3D and 2D simulations.
 * - Unified single label format: "1. Tên đối tượng" (never splits number pin far from name).
 * - Renders crisp SVG leader lines from exact object anchor point to collision-free label badge.
 * - Normal: White/neutral background, Navy (#15294B) text.
 * - Selected: Navy (#15294B) background, white text.
 * - Visited: Clear check icon (✓) integrated inside the badge.
 * - Touch target >= 44x44px, font >= 16px, pointer-event safe with OrbitControls.
 */
export function SimulationLabelsOverlay({
  labels,
  showLabels,
  onSelect,
  unit = 'px',
}: SimulationLabelsOverlayProps) {
  if (labels.length === 0) return null;

  const fmt = (val: number) => (unit === 'percent' ? `${val}%` : `${val}px`);

  return (
    <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden select-none">
      {/* SVG Leader Lines & Anchor Dots */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        {labels.map((lbl) => {
          const strokeMain = lbl.isSelected
            ? '#15294B'
            : lbl.isExplored
              ? '#047857'
              : '#15294B';
          const opacity = lbl.isOccluded ? 0.55 : 0.96;

          return (
            <g key={`line-${lbl.id}`} opacity={opacity}>
              {showLabels && lbl.needsLeaderLine && (
                <>
                  {/* High-contrast light halo behind leader line */}
                  <line
                    x1={fmt(lbl.anchorX)}
                    y1={fmt(lbl.anchorY)}
                    x2={fmt(lbl.labelX)}
                    y2={fmt(lbl.labelY)}
                    stroke="rgba(255,255,255,0.92)"
                    strokeWidth={4}
                    strokeLinecap="round"
                  />
                  <line
                    x1={fmt(lbl.anchorX)}
                    y1={fmt(lbl.anchorY)}
                    x2={fmt(lbl.labelX)}
                    y2={fmt(lbl.labelY)}
                    stroke={strokeMain}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeDasharray={lbl.isSelected ? undefined : '4 3'}
                  />
                </>
              )}
              {/* Exact Anchor Dot on Target Object */}
              <circle
                cx={fmt(lbl.anchorX)}
                cy={fmt(lbl.anchorY)}
                r={lbl.isSelected ? 6.5 : 5}
                fill={lbl.isSelected ? '#E5C57B' : lbl.isExplored ? '#10B981' : '#FFFFFF'}
                stroke="#15294B"
                strokeWidth={2.5}
              />
            </g>
          );
        })}
      </svg>

      {/* Unified Clickable Label Badges ("1. Tên đối tượng") or Compact Numbered Pins when hidden */}
      {labels.map((lbl) => {
        const left = fmt(showLabels ? lbl.labelX : lbl.anchorX);
        const top = fmt(showLabels ? lbl.labelY : lbl.anchorY);
        const normalizedText = lbl.text.normalize('NFC');

        return (
          <button
            key={lbl.id}
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(lbl.id);
            }}
            style={{ left, top, opacity: lbl.isOccluded ? 0.72 : 1 }}
            aria-label={`${lbl.index}. ${normalizedText}${lbl.isExplored ? ' (đã khám phá)' : ''}`}
            aria-pressed={lbl.isSelected}
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto min-w-[44px] min-h-[44px] flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A67C37] rounded-xl transition-transform hover:scale-[1.03] active:scale-[0.98]"
            title={`${lbl.index}. ${normalizedText}`}
          >
            {showLabels ? (
              <span
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border-2 shadow-lg text-[15px] sm:text-[16px] font-bold leading-snug max-w-[240px] sm:max-w-[320px] whitespace-normal text-left transition-colors ${
                  lbl.isSelected
                    ? 'bg-[#15294B] text-white border-[#E5C57B] ring-2 ring-[#15294B]/30'
                    : 'bg-white/95 text-[#15294B] border-[#15294B]/30 hover:border-[#15294B]'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[14px] font-extrabold shrink-0 ${
                    lbl.isSelected
                      ? 'bg-[#E5C57B] text-[#15294B]'
                      : lbl.isExplored
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#15294B] text-white'
                  }`}
                >
                  {lbl.index}
                </span>
                <span>{normalizedText}</span>
                {lbl.isExplored && (
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      lbl.isSelected ? 'text-emerald-300' : 'text-emerald-600'
                    }`}
                    aria-hidden="true"
                  />
                )}
              </span>
            ) : (
              <span
                className={`inline-flex items-center justify-center w-9 h-9 rounded-full border-2 text-[15px] font-extrabold shadow-md transition-colors ${
                  lbl.isSelected
                    ? 'bg-[#15294B] text-white border-[#E5C57B] ring-2 ring-[#E5C57B]/70'
                    : lbl.isExplored
                      ? 'bg-emerald-600 text-white border-white'
                      : 'bg-white/95 text-[#15294B] border-[#15294B]'
                }`}
              >
                {lbl.isExplored && !lbl.isSelected ? '✓' : lbl.index}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
