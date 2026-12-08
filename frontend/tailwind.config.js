/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  darkMode: 'class', // Enable class-based dark mode
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      // Bordures sans couleur : les nuances claires de « slate » (mauve) restent
      // mauves pour les fonds, mais deviennent gris neutre pour les bordures.
      borderColor: {
        slate: {
          50: '#f9fafb',
          100: '#f3f4f6',
          200: '#e5e7eb',
          300: '#d1d5db',
          400: '#9ca3af',
        },
      },
      colors: {
        // Thème EXD : la gamme « slate » va du mauve pâle (fonds, bordures) au bleu stylo (boutons, titres)
        slate: {
          50: '#f6f4fc',
          100: '#ede9f8',
          200: '#ddd6f2',
          300: '#c4bbe2',
          400: '#8d89bf',
          500: '#5b62ad',
          600: '#3c4b9f',
          700: '#2a3f9c',
          800: '#1f3591',
          900: '#172a75',
          950: '#0f1c50',
        },
        // Custom colors for better dark mode support
        dark: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
        }
      }
    },
  },
  plugins: [],
};