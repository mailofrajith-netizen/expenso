import { Info } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const CARD_SHADOW = '0 4px 12px rgba(0, 0, 0, 0.08)';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  iconColor?: string;
  iconBg?: string;
  subtitle?: string;
  accent?: string;
  gradient?: string;
  href?: string;
  tooltip?: string;
}

function TooltipInfo({ tooltip }: { tooltip: string }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos]   = useState({ top: 0, left: 0 });
  const btnRef          = useRef<HTMLButtonElement>(null);
  const popRef          = useRef<HTMLDivElement>(null);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!open && btnRef.current) {
      const rect         = btnRef.current.getBoundingClientRect();
      const POPUP_WIDTH  = 220;
      const GAP          = 8;
      let left = rect.left;
      // Keep within right edge of viewport
      if (left + POPUP_WIDTH > window.innerWidth - 16) {
        left = window.innerWidth - POPUP_WIDTH - 16;
      }
      // Show below button; if too close to bottom show above
      const spaceBelow = window.innerHeight - rect.bottom;
      const top = spaceBelow > 80
        ? rect.bottom + GAP
        : rect.top - GAP - 70; // approx popup height
      setPos({ top, left });
    }
    setOpen((v) => !v);
  };

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (
        popRef.current && !popRef.current.contains(e.target as Node) &&
        btnRef.current && !btnRef.current.contains(e.target as Node)
      ) setOpen(false);
    };
    const onScroll = () => setOpen(false);
    document.addEventListener('mousedown', close);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mousedown', close);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        onClick={handleClick}
        className="flex items-center justify-center rounded-full p-0.5 text-white/60 hover:text-white/90 transition-colors focus:outline-none"
        aria-label="More information"
      >
        <Info className="h-3.5 w-3.5" />
      </button>

      {open && (
        <div
          ref={popRef}
          className="fixed z-[9999] w-[220px] rounded-xl border border-white/25 bg-white/20 p-3 text-[11px] leading-relaxed text-white shadow-2xl"
          style={{ top: pos.top, left: pos.left, backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)' }}
        >
          {tooltip}
        </div>
      )}
    </>
  );
}

export const StatCard = ({
  title,
  value,
  icon: Icon,
  iconColor = 'text-primary-600',
  iconBg = 'bg-primary-100',
  subtitle,
  accent,
  gradient,
  href,
  tooltip,
}: StatCardProps) => {
  const navigate = useNavigate();

  const iconBox = (extraClass = '') => (
    <button
      onClick={href ? () => navigate(href) : undefined}
      className={`flex h-12 w-12 items-center justify-center rounded-lg shrink-0 transition-transform ${
        href ? 'cursor-pointer hover:scale-110 active:scale-95' : 'cursor-default'
      } ${extraClass}`}
      title={href ? `Go to ${title}` : undefined}
      tabIndex={href ? 0 : -1}
    >
      <Icon className="h-6 w-6" />
    </button>
  );

  if (gradient) {
    return (
      <div
        className="rounded-xl p-6"
        style={{ background: gradient, boxShadow: CARD_SHADOW }}
      >
        <div className="flex items-start justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-medium text-white/75">{title}</p>
              {tooltip && <TooltipInfo tooltip={tooltip} />}
            </div>
            <p className="mt-1 text-2xl font-bold text-white">{value}</p>
            {subtitle && <p className="mt-1 text-xs text-white/60">{subtitle}</p>}
          </div>
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-lg bg-white/20 shrink-0 ml-3 ${
              href ? 'cursor-pointer hover:bg-white/30 transition-colors' : ''
            }`}
            onClick={href ? () => navigate(href) : undefined}
            title={href ? `Go to ${title}` : undefined}
          >
            <Icon className="h-6 w-6 text-white" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="rounded-xl bg-white p-6"
      style={accent ? { borderTop: `4px solid ${accent}`, boxShadow: CARD_SHADOW } : { boxShadow: CARD_SHADOW }}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-gray-500">{subtitle}</p>}
        </div>
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-lg ${iconBg} shrink-0 ${
            href ? 'cursor-pointer hover:brightness-95 transition-all hover:scale-110 active:scale-95' : ''
          }`}
          onClick={href ? () => navigate(href) : undefined}
          title={href ? `Go to ${title}` : undefined}
        >
          <Icon className={`h-6 w-6 ${iconColor}`} />
        </div>
      </div>
    </div>
  );
};
