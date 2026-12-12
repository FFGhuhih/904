/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans TC"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        campus: {
          50: '#f2f8f7',
          100: '#dceee9',
          200: '#b9dcd4',
          300: '#8cc4b9',
          400: '#5da69a',
          500: '#3f8a7f',
          600: '#2f6e66',
          700: '#285953',
          800: '#234844',
          900: '#1f3c39',
          950: '#0f2321',
        },
        sunlit: {
          50: '#fdfaf3',
          100: '#f9f1dd',
          200: '#f1dfba',
          300: '#e7c68b',
          400: '#dca858',
          500: '#d18e35',
          600: '#b57128',
          700: '#925422',
        },
      },
      boxShadow: {
        glass: '0 8px 32px rgba(15, 35, 33, 0.08)',
        'glass-lg': '0 20px 60px rgba(15, 35, 33, 0.14)',
        glow: '0 0 40px rgba(63, 138, 127, 0.22)',
      },
      animation: {
        'float-slow': 'floatSlow 9s ease-in-out infinite',
        'fade-in-up': 'fadeInUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'shimmer': 'shimmer 2.4s linear infinite',
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px) scale(1)' },
          '50%': { transform: 'translateY(-14px) scale(1.03)' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
};
