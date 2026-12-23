import sharp from "sharp";
import { mkdirSync } from "node:fs";

/** Symbol drawn in a 512x512 space, centred, no background. */
function glyph() {
  const c = 256;
  const r = 150;
  const sw = 46;
  const node = 27;
  const rad = (d) => (d * Math.PI) / 180;
  const pt = (deg) => [
    (c + r * Math.cos(rad(deg))).toFixed(2),
    (c + r * Math.sin(rad(deg))).toFixed(2),
  ];
  const [rx, ry] = pt(300); // top-right of the gap
  const [lx, ly] = pt(240); // top-left of the gap
  const [nlx, nly] = pt(180); // left node
  const [nrx, nry] = pt(0); // right node

  return `
  <g stroke="#ffffff" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M ${rx} ${ry} A ${r} ${r} 0 1 1 ${lx} ${ly}"/>
    <path d="M ${c} 66 V ${c - r * 0.12}"/>
    <path d="M 44 ${nly} H ${nlx}"/>
    <path d="M ${nrx} ${nry} H 468"/>
  </g>
  <g fill="#ffffff">
    <circle cx="${nlx}" cy="${nly}" r="${node}"/>
    <circle cx="${nrx}" cy="${nry}" r="${node}"/>
  </g>`;
}

const GRADIENT = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#4a72ff"/><stop offset="1" stop-color="#1c3ad6"/>
</linearGradient></defs>`;

/** Regular (non-maskable) icon: rounded square + glyph at 66%. */
function appIcon(size) {
  const scale = (size * 0.66) / 512;
  const tx = (size - 512 * scale) / 2;
  const ty = (size - 512 * scale) / 2 + size * 0.01;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    ${GRADIENT}
    <rect width="${size}" height="${size}" rx="${size * 0.225}" fill="url(#g)"/>
    <g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale.toFixed(4)})">${glyph()}</g>
  </svg>`;
}

/** Maskable icon: full-bleed background, glyph inside the 72% safe zone. */
function maskableIcon(size) {
  const scale = (size * 0.58) / 512;
  const t = (size - 512 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="#1c3ad6"/>
    <g transform="translate(${t.toFixed(2)} ${t.toFixed(2)}) scale(${scale.toFixed(4)})">${glyph()}</g>
  </svg>`;
}

/** Plain favicon tile: no rounding, tight glyph. */
function favicon(size) {
  const scale = (size * 0.74) / 512;
  const t = (size - 512 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    ${GRADIENT}
    <rect width="${size}" height="${size}" fill="url(#g)"/>
    <g transform="translate(${t.toFixed(2)} ${t.toFixed(2)}) scale(${scale.toFixed(4)})">${glyph()}</g>
  </svg>`;
}

mkdirSync("public", { recursive: true });

const jobs = [
  ["public/icon-192.png", appIcon(192)],
  ["public/icon-512.png", appIcon(512)],
  ["public/icon-maskable-192.png", maskableIcon(192)],
  ["public/icon-maskable-512.png", maskableIcon(512)],
  ["public/apple-touch-icon.png", appIcon(180)],
];

for (const [file, svg] of jobs) {
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(file);
}

const fav = await sharp(Buffer.from(favicon(64)))
  .resize(32, 32, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toBuffer();
await sharp(fav).toFile("public/favicon.png");

console.log("icons written");
