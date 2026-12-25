const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: {
      bg: v('bg'), surface: v('surface'), primary: v('primary'), 'on-primary': v('on-primary'), ink: v('ink'), muted: v('muted'), line: v('line'),
      emerald: { 50: '#ECFDF5', 100: '#D1FAE5', 600: '#059669', 700: '#047857', 800: '#065F46', 900: '#064E3B' },
      gold: '#FBBF24', amber: { 100: '#FEF3C7', 500: '#F59E0B' }, mint: '#A7F3D0',
    },
    fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'], head: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'], num: ['Manrope', 'Inter', 'sans-serif'] },
  } },
};
