/** @type {import('tailwindcss').Config} */
const c = (v) => `rgb(var(--${v}) / <alpha-value>)`;
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: c('canvas'), surface: c('surface'), elevated: c('elevated'), line: c('line'),
        ink: c('ink'), muted: c('muted'), faint: c('faint'), fg: c('fg'),
        blue: c('blue'), pink: c('pink'), lilac: c('lilac'), green: c('green'), amber: c('amber'), red: c('red'),
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Sora', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: { xl: '12px', '2xl': '16px' },
      opacity: { 3: '.03', 6: '.06', 8: '.08', 12: '.12', 15: '.15', 35: '.35' },
    },
  },
  plugins: [],
};
