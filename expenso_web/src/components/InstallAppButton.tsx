import { Download } from 'lucide-react';
import { useState } from 'react';
import { promptInstall, useInstallState } from '../lib/pwaInstall';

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
        className="flex w-full items-center gap-2.5 rounded-xl bg-gradient-to-r from-primary-600/90 to-violet-600/90 px-4 py-3 text-[13px] font-semibold text-white shadow-glow ring-1 ring-inset ring-white/15 transition-all hover:from-primary-500 hover:to-violet-500"
      >
        <Download className="h-4 w-4" />
        Install App
      </button>
      {showHelp && (
        <p className="mt-2 px-1 text-[11px] leading-snug text-slate-400">
          Open your browser menu and choose <b>Install app</b> or <b>Add to Home Screen</b>.
          On iPhone: tap Share, then <b>Add to Home Screen</b>.
        </p>
      )}
    </div>
  );
};
