/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: '#F97316',
          darkOrange: '#EA580C',
          navy: '#0f172a',
          slate: '#64748b',
          light: '#f8fafc',
        },
      },
    },
  },
  plugins: [],
};
