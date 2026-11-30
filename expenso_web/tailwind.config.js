import colors from 'tailwindcss/colors';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Helvetica Neue', 'Helvetica', 'Arial', 'sans-serif'],
      },
      colors: {
        // One fixed theme — "Midnight Indigo". Greys are Tailwind's cool slate
        // scale, so every existing gray-* class picks up the new tone.
        gray: colors.slate,
        primary: {
          50:  '#EEF0FF',
          100: '#E0E3FF',
          200: '#C6CBFE',
          300: '#A3A9FC',
          400: '#8183F8',
          500: '#6764F1',
          600: '#4F46E5',
          700: '#4338CA',
          800: '#3730A3',
          900: '#312E81',
        },
      },
      // Softer, cooler shadows than Tailwind's defaults; the existing shadow-*
      // classes on every page pick these up.
      boxShadow: {
        sm:      '0 1px 2px rgba(15,23,42,.04), 0 2px 8px -2px rgba(15,23,42,.06)',
        DEFAULT: '0 1px 2px rgba(15,23,42,.05), 0 4px 12px -4px rgba(15,23,42,.08)',
        md:      '0 2px 4px rgba(15,23,42,.04), 0 8px 20px -6px rgba(15,23,42,.12)',
        lg:      '0 2px 6px rgba(15,23,42,.05), 0 16px 32px -10px rgba(15,23,42,.18)',
        xl:      '0 4px 8px rgba(15,23,42,.05), 0 24px 48px -12px rgba(15,23,42,.22)',
        premium:     '0 1px 2px rgba(15,23,42,.04), 0 4px 16px -4px rgba(15,23,42,.08)',
        'premium-lg': '0 2px 4px rgba(15,23,42,.04), 0 18px 40px -12px rgba(15,23,42,.18)',
        glow:         '0 10px 30px -10px rgba(79,70,229,.55)',
      },
    },
  },
  plugins: [],
}
