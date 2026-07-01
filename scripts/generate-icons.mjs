// One-off build helper: rasterizes scripts/icon.svg into every icon size
// the app's manifest / meta tags reference. Not part of the runtime app —
// run manually with `npm run icons` whenever the source SVG changes.
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const svgPath = path.join(__dirname, 'icon.svg');
const outDir = path.join(__dirname, '..', 'public', 'icons');

const sizes = [
  { name: 'icon-32.png', size: 32 },
  { name: 'icon-152.png', size: 152 },
  { name: 'icon-167.png', size: 167 },
  { name: 'icon-192.png', size: 192 },
  { name: 'icon-512.png', size: 512 },
  { name: 'apple-touch-icon.png', size: 180 },
  { name: 'icon-maskable-192.png', size: 192 },
  { name: 'icon-maskable-512.png', size: 512 },
];

for (const { name, size } of sizes) {
  await sharp(svgPath, { density: 384 })
    .resize(size, size)
    .png()
    .toFile(path.join(outDir, name));
  console.log(`generated ${name} (${size}x${size})`);
}
