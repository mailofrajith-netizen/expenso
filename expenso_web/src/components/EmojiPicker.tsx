import { useEffect, useRef, useState } from 'react';

const EMOJI_GROUPS: { label: string; emojis: string[] }[] = [
  {
    label: 'Food & Dining',
    emojis: ['🍔', '🍕', '🍜', '🍱', '🍣', '🥗', '🍳', '🥐', '☕', '🧃', '🍰', '🍺', '🥤', '🍇', '🌮'],
  },
  {
    label: 'Transport',
    emojis: ['🚗', '🚕', '🚌', '🚇', '✈️', '🚂', '⛽', '🛵', '🚲', '🛺'],
  },
  {
    label: 'Shopping',
    emojis: ['🛒', '👕', '👟', '💄', '🛍️', '👗', '👜', '💍', '🕶️', '👒'],
  },
  {
    label: 'Home & Utilities',
    emojis: ['🏠', '🔌', '💡', '🛋️', '🔧', '📦', '🧹', '🪴', '🛁', '📡'],
  },
  {
    label: 'Health & Fitness',
    emojis: ['💊', '🏥', '🧘', '🏋️', '💉', '🦷', '🩺', '🩹', '🧴', '🏃'],
  },
  {
    label: 'Entertainment',
    emojis: ['🎬', '🎮', '🎵', '📺', '🎭', '🎪', '🎨', '🎲', '🎤', '🎸'],
  },
  {
    label: 'Education',
    emojis: ['📚', '🎓', '✏️', '📖', '💻', '🖊️', '🔬', '📐', '📝', '🏫'],
  },
  {
    label: 'Finance',
    emojis: ['💰', '💳', '🏦', '📈', '💹', '🪙', '💸', '🤑', '📊', '🏧'],
  },
  {
    label: 'Travel',
    emojis: ['🌍', '🏖️', '🗺️', '🏕️', '🗽', '🎡', '⛱️', '🛏️', '🎠', '🌄'],
  },
  {
    label: 'Others',
    emojis: ['🎁', '🐾', '📱', '⚡', '🔑', '🌱', '♻️', '🧧', '🏆', '⭐'],
  },
];

interface EmojiPickerProps {
  value: string;
  onChange: (emoji: string) => void;
  error?: string;
}

export const EmojiPicker = ({ value, onChange, error }: EmojiPickerProps) => {
  const [open, setOpen]               = useState(false);
  const [activeGroup, setActiveGroup] = useState(0);
  const containerRef                  = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const select = (emoji: string) => {
    onChange(emoji);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <label className="mb-1.5 block text-sm font-medium text-gray-700">
        Icon <span className="text-red-500">*</span>
      </label>

      {/* Trigger button */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors ${
          open
            ? 'border-primary-500 ring-2 ring-primary-100'
            : 'border-gray-200 hover:border-primary-400'
        } ${error ? 'border-red-400' : ''}`}
      >
        {value ? (
          <>
            <span className="text-2xl leading-none">{value}</span>
            <span className="text-gray-600">Selected — click to change</span>
          </>
        ) : (
          <>
            <span className="text-xl text-gray-300">☐</span>
            <span className="text-gray-400">Click to pick an emoji</span>
          </>
        )}
        <span className="ml-auto text-xs text-gray-400">{open ? '▲' : '▼'}</span>
      </button>

      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}

      {/* Dropdown panel */}
      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 w-80 rounded-xl border border-gray-200 bg-white shadow-lg">

          {/* Group tabs */}
          <div className="flex gap-0.5 overflow-x-auto border-b border-gray-100 p-2 scrollbar-none">
            {EMOJI_GROUPS.map((group, i) => (
              <button
                key={group.label}
                type="button"
                onClick={() => setActiveGroup(i)}
                className={`shrink-0 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                  activeGroup === i
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                {group.label}
              </button>
            ))}
          </div>

          {/* Emoji grid */}
          <div className="grid grid-cols-8 gap-1 p-3">
            {EMOJI_GROUPS[activeGroup].emojis.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => select(emoji)}
                title={emoji}
                className={`flex h-9 w-9 items-center justify-center rounded-lg text-xl transition-all hover:scale-110 hover:bg-primary-50 ${
                  value === emoji ? 'bg-primary-100 ring-2 ring-primary-400' : ''
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>

          {/* Footer — current selection */}
          {value && (
            <div className="flex items-center gap-2 border-t border-gray-100 px-3 py-2 text-xs text-gray-500">
              <span className="text-lg">{value}</span>
              <span>Selected</span>
              <button
                type="button"
                onClick={() => onChange('')}
                className="ml-auto text-red-400 hover:text-red-600"
              >
                Clear
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
