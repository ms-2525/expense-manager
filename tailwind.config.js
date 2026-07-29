/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './ui/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // PRD §28.1 theme tokens
        background: '#000814',
        surface: '#0a1f3d',
        'surface-alt': '#081b36',
        primary: '#1c6cff',
        'text-primary': '#f0f4fa',
        'text-muted': '#7f8ba4',
        'text-secondary': '#6d82a0',
        money: {
          positive: '#3dde7a',
          negative: '#ff7a8a',
        },
      },
      fontFamily: {
        sans: ['Manrope_400Regular'],
        medium: ['Manrope_500Medium'],
        semibold: ['Manrope_600SemiBold'],
        bold: ['Manrope_700Bold'],
        extrabold: ['Manrope_800ExtraBold'],
      },
      borderRadius: {
        card: '14px',
        pill: '9999px',
      },
    },
  },
  plugins: [],
};
