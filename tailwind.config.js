/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#111827',
          950: '#0B101B',
          900: '#111827',
          800: '#172033',
          700: '#1E2A42',
          600: '#2A3958',
        },
        gold: {
          DEFAULT: '#F5B942',
          light: '#F8CC6E',
          accent: '#D99B39',
          dark: '#B67B20',
        },
        emerald: {
          DEFAULT: '#39B98A',
          light: '#52D1A2',
          dark: '#28946D',
        },
        cream: {
          DEFAULT: '#FFF8E9',
          muted: '#E8DFCA',
        },
      },
      fontFamily: {
        heading: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'gold-glow': '0 0 28px rgba(245, 185, 66, 0.28)',
        'emerald-glow': '0 0 24px rgba(57, 185, 138, 0.25)',
        'card-elevated': '0 18px 45px -12px rgba(0, 0, 0, 0.55)',
      },
      backgroundImage: {
        'quest-radial':
          'radial-gradient(circle at top center, rgba(245, 185, 66, 0.12), transparent 55%)',
        'quest-grid':
          'linear-gradient(to right, rgba(255, 248, 233, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 248, 233, 0.04) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};
