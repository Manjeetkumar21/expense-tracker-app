/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        bg: '#070A10',
        surface: {
          primary: '#0E141F',
          secondary: '#141C2A',
          elevated: '#1A2433',
        },
        brand: '#7B9CC8',
        'brand-soft': '#96B2D6',
        'brand-muted': '#5A7FA8',
        ink: {
          primary: '#F4F6F8',
          secondary: '#9DA8B8',
          muted: '#6B7689',
        },
        border: '#252F3F',
        success: '#6CB896',
        warning: '#D4B06A',
        danger: '#D98B86',
      },
      fontFamily: {
        sans: ['GoogleSansFlex_400Regular'],
        medium: ['GoogleSansFlex_500Medium'],
        semibold: ['GoogleSansFlex_600SemiBold'],
        bold: ['GoogleSansFlex_700Bold'],
      },
    },
  },
  plugins: [],
};