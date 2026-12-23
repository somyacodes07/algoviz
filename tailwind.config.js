import typography from '@tailwindcss/typography';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./*.{js,ts,jsx,tsx}",
    "./frontend/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        blue: {
          50: "rgb(var(--workspace-blue-50, 239 246 255) / <alpha-value>)",
          100: "rgb(var(--workspace-blue-100, 219 234 254) / <alpha-value>)",
          200: "rgb(var(--workspace-blue-200, 191 219 254) / <alpha-value>)",
          300: "rgb(var(--workspace-blue-300, 147 197 253) / <alpha-value>)",
          400: "rgb(var(--workspace-blue-400, 96 165 250) / <alpha-value>)",
          500: "rgb(var(--workspace-blue-500, 59 130 246) / <alpha-value>)",
          600: "rgb(var(--workspace-blue-600, 37 99 235) / <alpha-value>)",
          700: "rgb(var(--workspace-blue-700, 29 78 216) / <alpha-value>)",
          800: "rgb(var(--workspace-blue-800, 30 64 175) / <alpha-value>)",
          900: "rgb(var(--workspace-blue-900, 30 58 138) / <alpha-value>)",
          950: "rgb(var(--workspace-blue-950, 23 37 84) / <alpha-value>)",
        },
        saffron: {
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#f97316',
          600: '#ea580c',
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12',
          950: '#431407',
        }
      }
    },
  },
  plugins: [
    typography,
  ],
}
