const fs = require('fs');
const path = require('path');

function readPrimaryColor() {
  try {
    const themeSrc = fs.readFileSync(
      path.join(__dirname, 'src', 'constants', 'theme.ts'),
      'utf8'
    );
    const match = themeSrc.match(/export\s+const\s+PRIMARY_COLOR\s*=\s*['"](#[0-9a-fA-F]{3,8})['"]/);
    if (match && match[1]) {
      return match[1];
    }
  } catch {
    // fallback
  }
  return '#F97316';
}

const primaryColor = readPrimaryColor();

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
          orange: primaryColor,
          darkOrange: primaryColor,
          navy: '#0f172a',
          slate: '#64748b',
          light: '#f8fafc',
        },
      },
    },
  },
  plugins: [],
};
