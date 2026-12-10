/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        navy: {
          50: '#f0f5fa',
          100: '#dce7f3',
          200: '#b8cfe6',
          300: '#84acd3',
          400: '#4a83bb',
          500: '#2764a0',
          600: '#1a4c82',
          700: '#143c69',
          800: '#0f2942',
          900: '#0a1d30',
          950: '#061220',
        },
        tealbrand: {
          50: '#ecfeff',
          100: '#cffafe',
          400: '#22d3ee',
          500: '#00b4bd',
          600: '#0891b2',
          700: '#0e7490',
        },
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 41, 66, 0.06), 0 1px 2px rgba(15, 41, 66, 0.04)',
        elevated: '0 10px 25px -5px rgba(15, 41, 66, 0.1), 0 4px 10px -4px rgba(15, 41, 66, 0.06)',
      },
    },
  },
  plugins: [],
};
