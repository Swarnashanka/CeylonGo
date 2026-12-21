/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Kandy Lanka crimson. 600 is sampled straight from the client's logo
        // artwork (#B00404); the rest of the ramp is built around it so buttons,
        // badges and gradients all agree with the mark.
        brand: {
          50: '#fef2f2',
          100: '#fde0e0',
          200: '#fac3c3',
          300: '#f59a9a',
          400: '#ed6363',
          500: '#d92a2a',
          600: '#b00404',
          700: '#950404',
          800: '#7a0505',
          900: '#610505',
          950: '#3a0303'
        },
        sand: {
          50: '#fdf9f1',
          100: '#faf0dd',
          200: '#f4dfbb',
          300: '#ecc98f',
          400: '#e3ac62',
          500: '#dc9444',
          600: '#ce7b38',
          700: '#ab6130',
          800: '#8a4f2d',
          900: '#714228'
        },
        ocean: {
          50: '#eff9ff',
          100: '#dff2ff',
          200: '#b8e7ff',
          300: '#79d7ff',
          400: '#32c2ff',
          500: '#08a8f5',
          600: '#0086d1',
          700: '#046ba9',
          800: '#0a598b',
          900: '#0e4a73'
        }
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        body: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        soft: '0 10px 40px -18px rgba(16, 69, 60, 0.45)',
        card: '0 1px 2px rgba(16, 69, 60, 0.06), 0 12px 32px -16px rgba(16, 69, 60, 0.25)'
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' }
        }
      },
      animation: {
        'fade-up': 'fade-up .5s ease-out both',
        'pulse-soft': 'pulse-soft 1.6s ease-in-out infinite'
      }
    }
  },
  plugins: [require('@tailwindcss/forms')]
};
