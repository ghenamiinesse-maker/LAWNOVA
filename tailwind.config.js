/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#e6f0eb',
          100: '#cce1d7',
          200: '#99c3ad',
          300: '#66a583',
          400: '#33875a',
          500: '#006233',
          600: '#00582e',
          700: '#004e29',
          800: '#004424',
          900: '#003a1f',
        },
        'lawnova-green': '#006233',
        emerald: {
          DEFAULT: '#0a5c45',
          mid: '#0e7a5c', 
          light: '#16a579',
          pale: '#d4efe7',
        },
        gold: {
          DEFAULT: '#c8973a',
          light: '#f0c97a',
        },
        cream: '#f8f6f1',
      },
      fontFamily: {
        sans: ['"DM Sans"', 'sans-serif'],
        serif: ['"Playfair Display"', 'serif'],
        arabic: ['Cairo', 'Tajawal', 'sans-serif'],
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        }
      },
      animation: {
        fadeUp: 'fadeUp 0.6s ease-out forwards',
      }
    },
  },
  plugins: [],
}
