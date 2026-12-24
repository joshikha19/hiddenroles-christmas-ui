/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#09090B',
        surface: '#111114',
        line: '#27272A',
        'line-hover': '#3F3F46',
        ink: '#FAFAFA',
        muted: '#A1A1AA',
        faint: '#71717A',
        live: '#22C55E',
        cream: '#F7F5F0',
        'cream-card': '#FFFFFF',
        'cream-ink': '#111315',
        'cream-muted': '#575B61',
        'cream-line': '#E5E0D6',
        coral: '#E86A4A',
        blush: '#FCDDF2',
        forest: '#143A1C',
        limepop: '#DCF99E',
        amberhub: '#F8D44C',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};
