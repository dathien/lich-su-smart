interface SimulationModeSwitcherProps {
  mode: '2d' | '3d';
  onChange: (mode: '2d' | '3d') => void;
  has2D?: boolean;
  has3D?: boolean;
  disabled2D?: boolean;
  disabled3D?: boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * Unified segmented 2D | 3D switcher used across all 2D/3D simulations and Atlas views.
 * - Always renders both 2D and 3D buttons side by side when both resources exist.
 * - Never renders a fake mode button if a resource lacks 2D or 3D.
 * - Active button: Navy (#15294B) background, white text.
 * - Inactive button: Light (#FAF8F4) background, Navy (#15294B) text.
 * - Minimum touch target 44x44px, font size >= 16px.
 */
export function SimulationModeSwitcher({
  mode,
  onChange,
  has2D = true,
  has3D = true,
  disabled2D = false,
  disabled3D = false,
  ariaLabel = 'Chuyển đổi chế độ hiển thị 2D và 3D',
  className = '',
}: SimulationModeSwitcherProps) {
  if (!has2D || !has3D) {
    return null;
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center rounded-xl border border-[#15294B]/25 bg-[#FAF8F4] p-1 shadow-sm shrink-0 ${className}`}
    >
      <button
        type="button"
        role="tab"
        aria-selected={mode === '2d'}
        disabled={disabled2D}
        onClick={() => !disabled2D && mode !== '2d' && onChange('2d')}
        className={`app-btn min-h-[44px] min-w-[56px] px-4 rounded-lg text-[16px] font-bold leading-none transition-colors flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A67C37] ${
          mode === '2d'
            ? 'bg-[#15294B] text-white shadow-sm'
            : 'bg-[#FAF8F4] text-[#15294B] hover:bg-stone-200/70'
        } ${disabled2D ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        2D
      </button>
      <span aria-hidden="true" className="w-px h-6 bg-[#15294B]/20 mx-0.5 shrink-0" />
      <button
        type="button"
        role="tab"
        aria-selected={mode === '3d'}
        disabled={disabled3D}
        onClick={() => !disabled3D && mode !== '3d' && onChange('3d')}
        className={`app-btn min-h-[44px] min-w-[56px] px-4 rounded-lg text-[16px] font-bold leading-none transition-colors flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A67C37] ${
          mode === '3d'
            ? 'bg-[#15294B] text-white shadow-sm'
            : 'bg-[#FAF8F4] text-[#15294B] hover:bg-stone-200/70'
        } ${disabled3D ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        3D
      </button>
    </div>
  );
}
