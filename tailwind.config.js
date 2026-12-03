/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'], serif: ['"Source Serif 4"', 'Georgia', 'serif'] },
      colors: {
        ink: { 50: '#f4f6f9', 100: '#e6eaf0', 200: '#cdd5e0', 300: '#a3b1c4', 400: '#71839c', 500: '#4f6079', 600: '#3a4a61', 700: '#2a3850', 800: '#1b2740', 900: '#0f2a4a', 950: '#0a1a2f' },
        brand: { 50: '#eef5ff', 100: '#d9e8ff', 200: '#b6d2ff', 300: '#85b3ff', 400: '#4f8bf7', 500: '#2a6be6', 600: '#1d54c4', 700: '#19449d', 800: '#183b7f', 900: '#183466' },
        gold: { 400: '#e0b354', 500: '#c99a36' }
      }
    }
  },
  plugins: []
};
