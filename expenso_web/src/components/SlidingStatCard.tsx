import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const CARD_SHADOW = '0 1px 2px rgba(15,23,42,.08), 0 14px 30px -12px rgba(15,23,42,.35)';

/** How far a finger must travel before it counts as a swipe rather than a tap. */
const SWIPE_THRESHOLD_PX = 40;

/** Past this many slides the dots stop being readable and become a counter. */
const MAX_DOTS = 8;

export type SlidingView = {
  label:     string;
  value:     string;
  subtitle?: string;
  /** Card background while this view is active — usually a CSS var with fallback. */
  color:     string;
  /** A Lucide icon, or an emoji string when the data carries its own (saving categories). */
  icon:      LucideIcon | string;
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
 * Swipe horizontally, or use the chevrons and the dot per view along the
 * bottom, so any view is one tap away rather than several. The card takes on
 * the active view's colour, which is what makes it read as several cards in
 * one slot rather than one card with a changing number.
 *
 * With a single view the switcher is hidden and it renders as a plain stat card.
 */
export const SlidingStatCard = ({ views, title }: SlidingStatCardProps) => {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);

  // Guard against the view count shrinking (e.g. an admin's family slide going
  // away, or a saving category losing its last entry) while a later index is
  // selected.
  const safeIndex = Math.min(index, views.length - 1);
  const view      = views[safeIndex];

  const step = (dir: 1 | -1) =>
    setIndex((i) => (Math.min(i, views.length - 1) + dir + views.length) % views.length);

  // ── swipe ──────────────────────────────────────────────────────────────────
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || views.length < 2) return;

    const t  = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    // A mostly-vertical drag is the page being scrolled, not the card being
    // swiped — leave it alone.
    if (Math.abs(dx) < SWIPE_THRESHOLD_PX || Math.abs(dx) < Math.abs(dy)) return;

    step(dx < 0 ? 1 : -1);
  };

  const Icon = typeof view.icon === 'string' ? null : view.icon;

  // min-h rather than a hard h: the height is fixed in practice, since no slide
  // is taller than this, but a subtitle that wraps on a narrow screen can still
  // grow rather than overflow. h-full lets the card fill its grid cell when a
  // section heading sits above it and the row stretches to a taller sibling.
  return (
    <div
      className="stat-sheen rounded-2xl p-6 flex flex-col h-full min-h-[200px] ring-1 ring-inset ring-white/10"
      // pan-y keeps vertical scrolling with the page; the horizontal axis is ours.
      style={{ background: view.color, boxShadow: CARD_SHADOW, touchAction: 'pan-y' }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-medium uppercase tracking-wider text-white/70 truncate">{title ?? view.label}</p>

          <p className="mt-2 text-[28px] font-bold tracking-tight text-white">{view.value}</p>

          {title && <p className="mt-0.5 text-xs font-semibold text-white/85">{view.label}</p>}
          {view.subtitle && <p className="text-xs text-white/60">{view.subtitle}</p>}
        </div>

        <div
          onClick={() => view.href && navigate(view.href)}
          className={`flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 ring-1 ring-inset ring-white/20 backdrop-blur-sm shrink-0 transition-colors ${
            view.href ? 'hover:bg-white/25 cursor-pointer' : ''
          }`}
          title={view.href ? `Go to ${view.label}` : undefined}
        >
          {Icon
            ? <Icon className="h-6 w-6 text-white" />
            : <span className="text-2xl leading-none" aria-hidden="true">{view.icon as string}</span>}
        </div>
      </div>

      {views.length > 1 && (
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-2 border-t border-white/15 pt-3">
            <button
              onClick={() => step(-1)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white/80 hover:bg-white/30 hover:text-white active:scale-90 transition-all"
              aria-label="Previous figure"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {views.length <= MAX_DOTS ? (
              <div className="flex items-center gap-1.5">
                {views.map((v, i) => (
                  <button
                    key={`${v.label}-${i}`}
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
            ) : (
              // Enough categories that a row of dots would be a smear. A count
              // still says where you are and how much further there is to go.
              <span className="text-xs font-medium tabular-nums text-white/80">
                {safeIndex + 1} / {views.length}
              </span>
            )}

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
