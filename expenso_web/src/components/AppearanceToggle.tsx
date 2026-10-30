import { Moon, Sun } from 'lucide-react';
import { setThemeMode, useThemeMode, type ThemeMode } from '../lib/themeMode';

const OPTIONS: { mode: ThemeMode; label: string; icon: typeof Sun }[] = [
  { mode: 'light', label: 'Light', icon: Sun },
  { mode: 'dark',  label: 'Dark',  icon: Moon },
];

// Light / Dark switch shown at the top of both Theme & Colors pages.
export const AppearanceToggle = () => {
  const current = useThemeMode();

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm">
      <h3 className="text-sm font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--accent, #0F7A99)' }}>
        Appearance
      </h3>
      <p className="text-sm text-gray-500 mb-4">
        Dark theme uses orange buttons throughout. Saved on this device.
      </p>
      <div className="inline-flex rounded-lg border border-gray-200 p-1">
        {OPTIONS.map(({ mode, label, icon: Icon }) => (
          <button
            key={mode}
            type="button"
            onClick={() => setThemeMode(mode)}
            className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              current === mode ? 'bg-primary-600 text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
};
