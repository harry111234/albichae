import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#FFF8E1',
          100: '#FFECB3',
          200: '#FFE082',
          300: '#FFD54F',
          400: '#FFCA28',
          500: '#FFC107',
          600: '#FFB300',
          700: '#FFA000',
          800: '#FF8F00',
          900: '#FF6F00',
          DEFAULT: '#FFC107',
        },
        accent: {
          50: '#E8EAF6',
          100: '#C5CAE9',
          500: '#3F51B5',
          700: '#303F9F',
          DEFAULT: '#3F51B5',
        },
        fortune: {
          great: '#E53935',
          half: '#FB8C00',
          minor: '#7B1FA2',
          bad: '#1565C0',
        },
      },
      fontFamily: {
        sans: ['Pretendard', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
