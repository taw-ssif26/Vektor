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
        // Botanical Obsidian-Pine & Sage Palette (#051F20, #0B2B26, #163832, #235347, #8EB69B, #DAF1DE)
        forest: {
          950: '#051F20',
          900: '#0B2B26',
          800: '#163832',
          700: '#235347',
          400: '#8EB69B',
          100: '#DAF1DE',
          50: '#F4FAF6',
        },
        emerald: {
          50: '#F2F9F4',
          100: '#DAF1DE',
          200: '#BCE0C6',
          300: '#8EB69B',
          400: '#8EB69B',
          500: '#2F6F5E',
          600: '#235347',
          700: '#163832',
          800: '#0B2B26',
          900: '#082320',
          950: '#051F20',
        },
        // Remap residual `blue` utilities across views to the exact Sage & Forest palette
        blue: {
          50: '#F2F9F4',
          100: '#DAF1DE',
          200: '#C4E5CD',
          300: '#8EB69B',
          400: '#8EB69B',
          500: '#2F6F5E',
          600: '#235347',
          700: '#163832',
          800: '#0B2B26',
          900: '#082320',
          950: '#051F20',
        },
        // Championship Gold Trophy Accents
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
        // Harmonized Botanical Neutral Scale (Light Mist <-> Deep Forest Charcoal)
        zinc: {
          50: '#F4FAF6',
          100: '#EBF5EE',
          200: '#D4E6DA',
          300: '#B5CEBE',
          400: '#8EB69B',
          500: '#5C7E6D',
          600: '#3B5C4E',
          700: '#235347',
          800: '#163832',
          900: '#0B2B26',
          950: '#051F20',
        },
        neon: {
          green: '#8EB69B',
          cyan: '#8EB69B',
          blue: '#235347',
          gold: '#fbbf24',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'Space Grotesk', 'var(--font-sans)', 'sans-serif'],
        serif: ['var(--font-serif)', 'Instrument Serif', 'Georgia', 'serif'],
        mono: ['var(--font-mono)', 'JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        portal: '0 0 0 1px rgba(142, 182, 155, 0.25), 0 14px 36px -8px rgba(5, 31, 32, 0.55)',
        ember: '0 0 0 1px rgba(251, 191, 36, 0.28), 0 12px 34px -8px rgba(245, 158, 11, 0.25)',
        card: '0 8px 30px -10px rgba(5, 31, 32, 0.08)',
      },
    },
  },
  plugins: [],
};
