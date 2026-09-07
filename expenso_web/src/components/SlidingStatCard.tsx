import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const CARD_SHADOW = '0 4px 12px rgba(0, 0, 0, 0.08)';

export type SlidingView = {
  label:     string;
  value:     string;
  subtitle?: string;
  /** Card background while this view is active — usually a CSS var with fallback. */
  color:     string;
  icon:      LucideIcon;
  /** Where the icon button navigates. */
  href?:     string;
};

interface SlidingStatCardProps {
  views: SlidingView[];
  /**
   * Fixed heading. When given, the active view's label is shown beneath the
   * value instead (the Monthly Budget card works this way). When omitted, the
   * active view's label IS the heading — right for a card whose slides are
   * genuinely different metrics.
   */
  title?: string;
}

/**
 * A stat card that slides between several figures.
 *
 * Chevrons either side of a clickable dot per view sit along the bottom, so any
 * view is one tap away rather than several. The card takes on the active view's
 * colour, which is what makes it read as several cards in one slot rather than
 * one card with a changing number.
 *
 * With a single view the switcher is hidden and it renders as a plain stat card.
 */
export const SlidingStatCard = ({ views, title }: SlidingStatCardProps) => {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);

  // Guard against the view count shrinking (e.g. an admin's family slide going
  // away) while a later index is selected.
  const safeIndex = Math.min(index, views.length - 1);
  const view      = views[safeIndex];
  const Icon      = view.icon;

  const step = (dir: 1 | -1) =>
    setIndex((i) => (Math.min(i, views.length - 1) + dir + views.length) % views.length);

  // min-h rather than a hard h: the height is fixed in practice, since no slide
  // is taller than this, but a subtitle that wraps on a narrow screen can still
  // grow rather than overflow. h-full lets the card fill its grid cell when a
  // section heading sits above it and the row stretches to a taller sibling.
  return (
    <div
      className="rounded-xl p-6 flex flex-col h-full min-h-[200px] transition-colors duration-300"
      style={{ background: view.color, boxShadow: CARD_SHADOW }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-white/75">{title ?? view.label}</p>

          <p className="mt-1 text-2xl font-bold text-white">{view.value}</p>

          {title && <p className="mt-0.5 text-xs font-semibold text-white/85">{view.label}</p>}
          {view.subtitle && <p className="text-xs text-white/60">{view.subtitle}</p>}
        </div>

        <div
          onClick={() => view.href && navigate(view.href)}
          className={`flex h-12 w-12 items-center justify-center rounded-lg bg-white/20 shrink-0 transition-colors ${
            view.href ? 'hover:bg-white/30 cursor-pointer' : ''
          }`}
          title={view.href ? `Go to ${view.label}` : undefined}
        >
          <Icon className="h-6 w-6 text-white" />
        </div>
      </div>

      {views.length > 1 && (
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-2 border-t border-white/20 pt-3">
            <button
              onClick={() => step(-1)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white/80 hover:bg-white/30 hover:text-white active:scale-90 transition-all"
              aria-label="Previous figure"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-1.5">
              {views.map((v, i) => (
                <button
                  key={v.label}
                  onClick={() => setIndex(i)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === safeIndex
                      ? 'w-6 bg-white'
                      : 'w-1.5 bg-white/40 hover:bg-white/70 hover:scale-125'
                  }`}
                  title={v.label}
                  aria-label={v.label}
                  aria-current={i === safeIndex}
                />
              ))}
            </div>

            <button
              onClick={() => step(1)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white/80 hover:bg-white/30 hover:text-white active:scale-90 transition-all"
              aria-label="Next figure"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
