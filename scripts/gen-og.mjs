// Genera demo/public/og.png (1200×630), la imagen que se ve al compartir la
// web: título, cifras y seis fotos de ejemplo reales.
// Regenerar si cambian el diseño, el texto o las métricas:
//
//   pnpm install              # en la RAÍZ del repo (instala sharp y la tipografía)
//   node scripts/gen-og.mjs
//
// Las cifras salen de demo/src/lib/constants.js, la misma fuente que la web.
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { inflateSync } from 'node:zlib';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const demo = join(root, 'demo');
const fonts = join(root, 'node_modules', '@fontsource', 'atkinson-hyperlegible-next', 'files');

// sharp solo dibuja texto con fuentes TTF, y el paquete trae WOFF: el mismo
// TTF con cada tabla comprimida por separado. Aquí se deshace.
function woffToTtf(woff) {
  const count = woff.readUInt16BE(12);
  const pad = (n) => (n + 3) & ~3;
  const header = Buffer.alloc(12 + 16 * count);
  const power = 2 ** Math.floor(Math.log2(count));
  woff.copy(header, 0, 4, 8);
  header.writeUInt16BE(count, 4);
  header.writeUInt16BE(power * 16, 6);
  header.writeUInt16BE(Math.log2(power), 8);
  header.writeUInt16BE((count - power) * 16, 10);
  const tables = [];
  let offset = header.length;
  for (let i = 0; i < count; i += 1) {
    const entry = 44 + 20 * i;
    const start = woff.readUInt32BE(entry + 4);
    const packed = woff.readUInt32BE(entry + 8);
    const size = woff.readUInt32BE(entry + 12);
    const raw = woff.subarray(start, start + packed);
    const table = Buffer.alloc(pad(size));
    (packed < size ? inflateSync(raw) : raw).copy(table);
    const at = 12 + 16 * i;
    woff.copy(header, at, entry, entry + 4); // nombre
    woff.copy(header, at + 4, entry + 16, entry + 20); // suma de control
    header.writeUInt32BE(offset, at + 8);
    header.writeUInt32BE(size, at + 12);
    tables.push(table);
    offset += table.length;
  }
  return Buffer.concat([header, ...tables]);
}

// Se usa la tipografía de la web, no las del sistema: hay que decírselo a
// fontconfig antes de cargar sharp.
const tmp = mkdtempSync(join(tmpdir(), 'og-'));
for (const weight of [400, 700]) {
  const woff = readFileSync(join(fonts, `atkinson-hyperlegible-next-latin-${weight}-normal.woff`));
  writeFileSync(join(tmp, `${weight}.ttf`), woffToTtf(woff));
}
writeFileSync(join(tmp, 'fonts.conf'), `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig><dir>${tmp}</dir><cachedir>${join(tmp, 'cache')}</cachedir></fontconfig>`);
process.env.FONTCONFIG_FILE = join(tmp, 'fonts.conf');
const { default: sharp } = await import('sharp');

// constants.js usa import.meta.env (Vite); fuera de Vite se define vacío.
const source = readFileSync(join(demo, 'src', 'lib', 'constants.js'), 'utf8').replaceAll('import.meta.env', '({})');
const { MODELS, TEST_MALIGNANT } = await import(`data:text/javascript,${encodeURIComponent(source)}`);
const model = MODELS[0];
const found = TEST_MALIGNANT - model.fn;

const W = 1200;
const H = 630;
const INK = '#17181a';
const SOFT = '#54575c';
const FONT = 'Atkinson Hyperlegible Next';

const TILE = 178;
const GAP = 12;
const LEFT = W - 72 - 3 * TILE - 2 * GAP;
const TOP = (H - 2 * TILE - GAP) / 2;
const manifest = JSON.parse(readFileSync(join(demo, 'public', 'samples', 'manifest.json'), 'utf8'));
const [m1, m2, m3] = manifest.malignant.map((f) => `malignant/${f}`);
const [b1, b2, b3] = manifest.benign.map((f) => `benign/${f}`);
const mask = Buffer.from(`<svg width="${TILE}" height="${TILE}"><rect width="${TILE}" height="${TILE}" rx="12"/></svg>`);
const edge = Buffer.from(`<svg width="${TILE}" height="${TILE}"><rect x=".5" y=".5" width="${TILE - 1}" height="${TILE - 1}" rx="11.5" fill="none" stroke="${INK}" stroke-opacity=".18"/></svg>`);
const tiles = await Promise.all([m1, b1, b2, m2, b3, m3].map(async (file, i) => ({
  input: await sharp(join(demo, 'public', 'samples', file))
    .resize(TILE, TILE)
    .composite([{ input: mask, blend: 'dest-in' }, { input: edge }])
    .png()
    .toBuffer(),
  left: LEFT + (i % 3) * (TILE + GAP),
  top: Math.round(TOP) + Math.floor(i / 3) * (TILE + GAP),
})));

const text = (x, y, size, weight, fill, content) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}">${content}</text>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="${FONT}">
  <rect width="${W}" height="${H}" fill="#fff"/>
  ${text(72, 180, 76, 700, INK, 'Melanoma')}
  ${text(72, 256, 76, 700, INK, 'detection')}
  ${text(72, 320, 28, 400, INK, 'A neural network that classifies')}
  ${text(72, 358, 28, 400, INK, 'dermoscopic photos in your browser.')}
  ${text(72, 430, 28, 700, INK, `It found ${found} of ${TEST_MALIGNANT} melanomas.`)}
  ${text(72, 464, 22, 400, SOFT, `${model.name} on the clean test set.`)}
  ${text(72, 494, 22, 400, SOFT, 'Not a medical device.')}
</svg>`;

const out = join(demo, 'public', 'og.png');
await sharp(Buffer.from(svg)).composite(tiles).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(out);
rmSync(tmp, { recursive: true, force: true });
console.log(`Generado: ${out}`);
