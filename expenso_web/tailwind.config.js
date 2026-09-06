/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Helvetica Neue', 'Helvetica', 'Arial', 'sans-serif'],
      },
      colors: {
        maroon: {
          50:  '#fdf2f2',
          100: '#fce4e4',
          200: '#f9c3c3',
          300: '#f39090',
          400: '#e85555',
          500: '#c42c2c',
          600: '#8B0000',
          700: '#720000',
          800: '#5a0000',
          900: '#430000',
        },
        primary: {
          50:  '#e8f0fe',
          100: '#c5d8fc',
          200: '#9bbcf9',
          300: '#6f9ef5',
          400: '#4d84f2',
          500: '#2d6be8',
          600: '#1a73e8',
          700: '#1558c0',
          800: '#1045a0',
          900: '#0b3480',
        },
      },
    },
  },
  plugins: [],
}
