import type { ReactNode } from 'react';
import {
  preventVietnameseOrphan,
  protectHistoricalPhrases,
  splitStageHeading,
} from '../../utils/vietnameseText';

interface PageHeaderSectionProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  bottomSlot?: ReactNode;
  dark?: boolean;
  className?: string;
}

/**
 * Shared two-zone page header used across HISTORY SMART 3D:
 * - Zone 1 (Title Zone): Eyebrow, balanced 26–30px page heading, natural description.
 * - Zone 2 (Toolbar Zone): Action buttons stacked cleanly on narrow viewports so buttons never squeeze titles.
 */
export function PageHeaderSection({
  eyebrow,
  title,
  description,
  actions,
  bottomSlot,
  dark = false,
  className = '',
}: PageHeaderSectionProps) {
  return (
    <section
      className={`content-card rounded-2xl border p-5 sm:p-6 space-y-4 ${
        dark
          ? 'bg-[#15294B] text-white border-[#B4883E]/40'
          : 'bg-white text-[#15294B] border-stone-200'
      } ${className}`}
    >
      <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-4">
        <div className="flex-content flex-1 space-y-1.5">
          {eyebrow && (
            <p
              className={`text-[14px] font-bold uppercase leading-snug ${
                dark ? 'text-[#E5C57B]' : 'text-[#A67C37]'
              }`}
            >
              {protectHistoricalPhrases(eyebrow)}
            </p>
          )}
          <h1
            className={`app-heading text-[26px] sm:text-[30px] font-bold ${
              dark ? 'text-white' : 'text-[#15294B]'
            }`}
          >
            {preventVietnameseOrphan(title)}
          </h1>
          {description && (
            <p
              className={`app-paragraph text-[16px] ${
                dark ? 'text-slate-200' : 'text-slate-600'
              }`}
            >
              {protectHistoricalPhrases(description)}
            </p>
          )}
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start">{actions}</div>
        )}
      </div>

      {bottomSlot && (
        <div
          className={`pt-3 border-t ${dark ? 'border-white/15' : 'border-stone-100'}`}
        >
          {bottomSlot}
        </div>
      )}
    </section>
  );
}

interface StageTitleBlockProps {
  lessonTitle: string;
  stageTitle: string;
  timeLabel?: string;
  stageIndex?: number;
  totalStages?: number;
  className?: string;
}

/**
 * Shared structured heading block for all 2D/3D simulations, sandtables, and Atlas stages:
 * Line 1: Lesson title
 * Line 2: Clean stage title (balanced, orphan-protected, without duplicated parenthetical date)
 * Line 3: Time label · Stage counter (e.g. "30/03 – 26/04/1954 · Giai đoạn 2/3")
 */
export function StageTitleBlock({
  lessonTitle,
  stageTitle,
  timeLabel,
  stageIndex,
  totalStages,
  className = '',
}: StageTitleBlockProps) {
  const split = splitStageHeading(stageTitle, timeLabel, stageIndex, totalStages);

  return (
    <div className={`flex-content flex-1 space-y-1 ${className}`}>
      <p className="text-[14px] sm:text-[15px] font-semibold text-slate-600 leading-snug">
        {preventVietnameseOrphan(lessonTitle)}
      </p>
      <h3 className="app-heading text-[18px] sm:text-[21px] font-bold text-[#15294B]">
        {split.cleanTitle}
      </h3>
      {split.metaLine && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[15px] font-semibold text-[#A67C37]">
          {split.timeLabel && <span className="whitespace-nowrap">{split.timeLabel}</span>}
          {split.timeLabel && split.stageCounter && (
            <span className="text-stone-300" aria-hidden="true">
              ·
            </span>
          )}
          {split.stageCounter && (
            <span className="text-slate-600 whitespace-nowrap">{split.stageCounter}</span>
          )}
        </div>
      )}
    </div>
  );
}
