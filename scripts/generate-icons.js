/* eslint-disable @typescript-eslint/no-require-imports */
// Simple script to generate PWA icons
// Requires: npm install canvas (optional - will use SVG fallback if not available)

const fs = require('fs');
const path = require('path');

// Create simple SVG icons
const createIcon = (size) => {
  return `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" fill="#1e40af"/>
  <text x="50%" y="50%" font-family="Arial, sans-serif" font-size="${size * 0.4}" font-weight="bold" fill="#ffffff" text-anchor="middle" dominant-baseline="middle">BP</text>
</svg>`;
};

const publicDir = path.join(__dirname, '..', 'public');

// Generate SVG icons (can be converted to PNG manually or with tools)
[192, 512].forEach(size => {
  const svg = createIcon(size);
  fs.writeFileSync(path.join(publicDir, `icon-${size}.svg`), svg);
  console.log(`Created icon-${size}.svg`);
});

console.log('\nNote: SVG icons created. For PWA, convert to PNG:');
console.log('  - Use an online converter or ImageMagick: convert icon-192.svg icon-192.png');
console.log('  - Or manually create 192x192 and 512x512 PNG icons with "BP" text');

