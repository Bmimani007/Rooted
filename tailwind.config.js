/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: '#2F4A2A', 700: '#253B21', 50: '#EEF2EC' },
        cream: { DEFAULT: '#FBF8F1', 200: '#F3EDE0', 300: '#E9E1D0' },
        sage: { DEFAULT: '#A7B89A', 100: '#E4EADF', 600: '#6F8460' },
        terra: { DEFAULT: '#C4704A', 600: '#A85A37', 50: '#F8ECE5' },
        charcoal: { DEFAULT: '#2B2B2B', 500: '#5A5A55' },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: { xl: '12px', '2xl': '16px' },
      boxShadow: { soft: '0 2px 12px rgba(47,74,42,0.08)', lift: '0 10px 30px rgba(47,74,42,0.14)' },
      keyframes: {
        pulsedot: { '0%': { transform: 'scale(1)', opacity: '0.9' }, '70%': { transform: 'scale(2.4)', opacity: '0' }, '100%': { opacity: '0' } },
        fadeup: { '0%': { opacity: '0', transform: 'translateY(16px)' }, '100%': { opacity: '1', transform: 'none' } },
        shimmer: { '0%': { backgroundPosition: '-400px 0' }, '100%': { backgroundPosition: '400px 0' } },
      },
      animation: { pulsedot: 'pulsedot 1.8s ease-out infinite', fadeup: 'fadeup .6s ease-out both', shimmer: 'shimmer 1.4s linear infinite' },
    },
  },
  plugins: [],
};
