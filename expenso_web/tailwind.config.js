import colors from 'tailwindcss/colors';

const navy = {
  50:  '#F0F4FA',
  100: '#DDE5F2',
  200: '#BCCBE5',
  300: '#8FA7D1',
  400: '#5E7DB6',
  500: '#36599A',
  600: '#1F3D7A',
  700: '#183165',
  800: '#132651',
  900: '#0E1C3D',
  950: '#0A142C',
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Helvetica Neue', 'Helvetica', 'Arial', 'sans-serif'],
      },
      colors: {
        // One fixed theme — "Midnight Navy". Greys are Tailwind's cool slate scale,
        // and blue/indigo/sky are remapped to the same navy as primary, so every
        // blue-shaded element across the pages comes out navy.
        gray: colors.slate,
        primary: navy,
        blue:    navy,
        indigo:  navy,
        sky:     navy,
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
        glow:         '0 10px 30px -10px rgba(31,61,122,.45)',
      },
    },
  },
  plugins: [],
}
