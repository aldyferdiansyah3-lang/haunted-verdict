import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Haunted Verdict palette
        midnight: '#14101F',
        'crypt-purple': '#241B3A',
        candlelight: '#FFB347',
        'ghost-white': '#F4F1EA',
        'fog-grey': '#9A93AD',
        ectoplasm: '#8FE388',
        'blood-moon': '#E5484D',
      },
      fontFamily: {
        display: ['"Cinzel Decorative"', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        flicker: {
          '0%, 100%': { opacity: '1', transform: 'scaleY(1)' },
          '25%': { opacity: '0.85', transform: 'scaleY(0.92) translateX(0.5px)' },
          '50%': { opacity: '1', transform: 'scaleY(1.05)' },
          '75%': { opacity: '0.9', transform: 'scaleY(0.95) translateX(-0.5px)' },
        },
        'verdi-float': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        'ember-rise': {
          '0%':   { opacity: '0', transform: 'translateY(0) scale(1)' },
          '20%':  { opacity: '0.8' },
          '80%':  { opacity: '0.4' },
          '100%': { opacity: '0', transform: 'translateY(-120px) scale(0.4)' },
        },
        'seal-stamp': {
          '0%':   { transform: 'scale(1.8) rotate(-20deg)', opacity: '0' },
          '60%':  { transform: 'scale(0.94) rotate(-11deg)', opacity: '1' },
          '100%': { transform: 'scale(1) rotate(-12deg)', opacity: '1' },
        },
      },
      animation: {
        flicker: 'flicker 1.8s ease-in-out infinite',
        'verdi-float': 'verdi-float 3s ease-in-out infinite',
        'ember-1': 'ember-rise 4s ease-out 0s infinite',
        'ember-2': 'ember-rise 4s ease-out 1.3s infinite',
        'ember-3': 'ember-rise 4s ease-out 2.6s infinite',
        'ember-4': 'ember-rise 5s ease-out 0.7s infinite',
        'ember-5': 'ember-rise 5s ease-out 2.1s infinite',
        'seal-stamp': 'seal-stamp 0.3s ease-out forwards',
      },
    },
  },
  plugins: [],
}

export default config
