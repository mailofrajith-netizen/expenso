import { Download } from 'lucide-react';
import { useState } from 'react';
import { promptInstall, useInstallState } from '../lib/pwaInstall';

// Same glazing as the Theme & Colors button; in dark mode both turn orange (index.css).
export const sidebarActionStyle = {
  background: 'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 100%)',
  border: '1px solid rgba(255,255,255,0.28)',
  backdropFilter: 'blur(10px)',
  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.2), 0 2px 6px rgba(0,0,0,0.15)',
};

export const InstallAppButton = () => {
  const { installed } = useInstallState();
  const [showHelp, setShowHelp] = useState(false);

  if (installed) return null;

  const handleClick = async () => {
    // Browsers without an install prompt (Safari, Firefox, or Chrome before it is ready)
    if (!(await promptInstall())) setShowHelp((v) => !v);
  };

  return (
    <div className="px-3 pb-2">
      <button
        type="button"
        onClick={handleClick}
        className="sidebar-action flex w-full items-center gap-2.5 rounded-xl px-4 py-3 text-[13px] font-semibold text-white/85 transition-all hover:text-white"
        style={sidebarActionStyle}
      >
        <Download className="h-4 w-4" />
        Install App
      </button>
      {showHelp && (
        <p className="mt-2 px-1 text-[11px] leading-snug text-white/75">
          Open your browser menu and choose <b>Install app</b> or <b>Add to Home Screen</b>.
          On iPhone: tap Share, then <b>Add to Home Screen</b>.
        </p>
      )}
    </div>
  );
};
