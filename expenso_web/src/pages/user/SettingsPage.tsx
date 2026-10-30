import { useEffect, useState } from 'react';
import { AppearanceToggle } from '../../components/AppearanceToggle';
import { useSettings, useUpdateUserSettings, useResetSettings } from '../../hooks/useSettings';
import type { AppSettings } from '../../types';

const DEFAULT_SETTINGS: AppSettings = {
  sidebar_color:       '#0F7A99',
  header_color:        '#156F8A',
  card_networth_color: '#40B5AD',
  card_income_color:   '#138A7E',
  card_expenses_color: '#1565C0',
  card_balance_color:  '#374151',
  card_savings_color:  '#008000',
  card_emi_color:      '#4B5563',
  card_budget_color:   '#4F46E5',
};

const CARD_FIELDS: { key: keyof AppSettings; label: string }[] = [
  { key: 'card_networth_color', label: 'Total Net Worth' },
  { key: 'card_income_color',   label: 'Monthly Income' },
  { key: 'card_expenses_color', label: 'Monthly Expenses' },
  { key: 'card_balance_color',  label: 'Monthly Balance' },
  { key: 'card_savings_color',  label: 'Savings' },
  { key: 'card_budget_color',   label: 'Monthly Budget' },
];

interface ColorPickerFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

const ColorPickerField = ({ label, value, onChange }: ColorPickerFieldProps) => (
  <div>
    <label className="mb-2 block text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--sidebar-color, #0F7A99)' }}>{label}</label>
    <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-2 py-1.5 focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-100 transition-all">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-7 w-7 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0 outline-none"
        title="Pick color"
      />
      <span className="h-5 w-px bg-gray-200 shrink-0" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={7}
        className="flex-1 min-w-0 font-mono text-sm text-gray-700 outline-none bg-transparent"
        spellCheck={false}
      />
    </div>
  </div>
);

export const SettingsPage = () => {
  const { data: settings, isLoading } = useSettings();
  const updateSettings = useUpdateUserSettings();
  const resetSettings  = useResetSettings();

  const [form, setForm]         = useState<AppSettings>(DEFAULT_SETTINGS);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    if (settings) {
      setForm({
        sidebar_color:       settings.sidebar_color       ?? DEFAULT_SETTINGS.sidebar_color,
        header_color:        settings.header_color        ?? DEFAULT_SETTINGS.header_color,
        card_networth_color: settings.card_networth_color ?? DEFAULT_SETTINGS.card_networth_color,
        card_income_color:   settings.card_income_color   ?? DEFAULT_SETTINGS.card_income_color,
        card_expenses_color: settings.card_expenses_color ?? DEFAULT_SETTINGS.card_expenses_color,
        card_balance_color:  settings.card_balance_color  ?? DEFAULT_SETTINGS.card_balance_color,
        card_savings_color:  settings.card_savings_color  ?? DEFAULT_SETTINGS.card_savings_color,
        card_emi_color:      settings.card_emi_color      ?? DEFAULT_SETTINGS.card_emi_color,
        card_budget_color:   settings.card_budget_color   ?? DEFAULT_SETTINGS.card_budget_color,
      });
    }
  }, [settings]);

  const handleChange = (key: keyof AppSettings, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    updateSettings.mutate(form, {
      onSuccess: () => { setSavedFlag(true); setTimeout(() => setSavedFlag(false), 2000); },
    });
  };

  const handleReset = () => {
    resetSettings.mutate(undefined, {
      onSuccess: (defaults) => {
        setForm({
          sidebar_color:       defaults.sidebar_color       ?? DEFAULT_SETTINGS.sidebar_color,
          header_color:        defaults.header_color        ?? DEFAULT_SETTINGS.header_color,
          card_networth_color: defaults.card_networth_color ?? DEFAULT_SETTINGS.card_networth_color,
          card_income_color:   defaults.card_income_color   ?? DEFAULT_SETTINGS.card_income_color,
          card_expenses_color: defaults.card_expenses_color ?? DEFAULT_SETTINGS.card_expenses_color,
          card_balance_color:  defaults.card_balance_color  ?? DEFAULT_SETTINGS.card_balance_color,
          card_savings_color:  defaults.card_savings_color  ?? DEFAULT_SETTINGS.card_savings_color,
          card_emi_color:      defaults.card_emi_color      ?? DEFAULT_SETTINGS.card_emi_color,
          card_budget_color:   defaults.card_budget_color   ?? DEFAULT_SETTINGS.card_budget_color,
        });
        setSavedFlag(true);
        setTimeout(() => setSavedFlag(false), 2000);
      },
    });
  };

  if (isLoading) return <div className="flex items-center justify-center py-16"><p className="text-sm text-gray-500">Loading settings...</p></div>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <AppearanceToggle />
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h2
          className="text-2xl font-bold mb-1"
          style={{ color: 'var(--header-color, #156F8A)', fontFamily: 'Helvetica Neue, Arial, sans-serif' }}
        >
          Personal Theme
        </h2>
        <p className="text-sm text-gray-500 mb-6">
          Customize your own colors. Changes apply only to your account and won't affect other family members.
        </p>

        {/* Layout Colors */}
        <div className="mb-8">
          <h3 className="text-sm font-bold uppercase tracking-widest mb-4" style={{ color: 'var(--sidebar-color, #0F7A99)' }}>Layout Colors</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {([
              { key: 'sidebar_color' as keyof AppSettings, label: 'Sidebar Color' },
              { key: 'header_color'  as keyof AppSettings, label: 'Header Color' },
            ] as { key: keyof AppSettings; label: string }[]).map((field) => (
              <ColorPickerField key={field.key} label={field.label} value={form[field.key]} onChange={(v) => handleChange(field.key, v)} />
            ))}
          </div>
        </div>

        {/* Dashboard Card Colors */}
        <div className="mb-8">
          <h3 className="text-sm font-bold uppercase tracking-widest mb-4" style={{ color: 'var(--sidebar-color, #0F7A99)' }}>Dashboard Card Colors</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {CARD_FIELDS.map((field) => (
              <ColorPickerField key={field.key} label={field.label} value={form[field.key]} onChange={(v) => handleChange(field.key, v)} />
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3 border-t border-gray-100 pt-5">
          <button
            onClick={handleSave}
            disabled={updateSettings.isPending}
            className="rounded-lg bg-primary-600 px-5 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-60 transition-colors"
          >
            {updateSettings.isPending ? 'Saving...' : 'Save My Theme'}
          </button>
          <button
            onClick={handleReset}
            disabled={resetSettings.isPending}
            className="rounded-lg border border-gray-200 px-5 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-60 transition-colors"
          >
            {resetSettings.isPending ? 'Resetting...' : 'Reset to Defaults'}
          </button>
          {savedFlag && <span className="text-sm font-medium text-green-600">Saved ✓</span>}
          {(updateSettings.isError || resetSettings.isError) && (
            <span className="text-sm font-medium text-red-600">Failed to save. Try again.</span>
          )}
        </div>
      </div>
    </div>
  );
};
