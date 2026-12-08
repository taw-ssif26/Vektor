/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Remap emerald -> Neon Cyber-Violet / Electric Purple from Visual Direction Mockup
        emerald: {
          50: '#f5f3ff',
          100: '#ede9fe',
          200: '#ddd6fe',
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#8b5cf6',
          600: '#7c3aed',
          700: '#6d28d9',
          800: '#5b21b6',
          900: '#4c1d95',
          950: '#2e1065',
        },
        // Remap amber -> Championship Trophy Gold
        amber: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
          950: '#451a03',
        },
        // Remap zinc -> Deep Cosmic Midnight Navy-Violet Surfaces (#090814 -> #121024 -> #252246)
        zinc: {
          50: '#f6f5ff',
          100: '#eceafe',
          200: '#d7d3f8',
          300: '#b8b2ea',
          400: '#8e87c7',
          500: '#6b64a3',
          600: '#4e4880',
          700: '#312d59',
          800: '#231f42',
          900: '#141129',
          950: '#090814',
        },
        neon: {
          green: '#22c55e',
          cyan: '#38bdf8',
          purple: '#8b5cf6',
          magenta: '#d946ef',
          gold: '#fbbf24',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        portal: '0 0 0 1px rgba(139, 92, 246, 0.35), 0 10px 30px -6px rgba(124, 58, 237, 0.45)',
        ember: '0 0 0 1px rgba(251, 191, 36, 0.32), 0 12px 34px -8px rgba(245, 158, 11, 0.3)',
        card: '0 0 0 1px rgba(139, 92, 246, 0.18), 0 18px 44px -14px rgba(5, 4, 15, 0.9)',
      },
    },
  },
  plugins: [],
};
