// Generates the PWA icons (public/icons/*.png) from the pixel figure.
// Usage: npm run icons   (Node >= 22.18, which strips TypeScript types natively)
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { FIGURE } from '../src/assets/figure.ts';

const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

/** Background: sky over grass and dirt, in big blocky pixels (grid of n×n). */
function background(n) {
  const px = [];
  for (let y = 0; y < n; y++) {
    const row = [];
    for (let x = 0; x < n; x++) {
      const t = y / n;
      let c = t < 0.62 ? '#79b8ff' : t < 0.75 ? '#4c9a36' : '#6b4a2b';
      if (t >= 0.62 && t < 0.75 && (x * 7 + y * 3) % 5 === 0) c = '#3a7d2c';
      if (t >= 0.75 && (x * 5 + y * 11) % 7 === 0) c = '#58391f';
      row.push(hex(c));
    }
    px.push(row);
  }
  return px;
}

/** Composites the figure onto an n×n pixel grid at offset (ox, oy). */
function compose(n, ox, oy) {
  const px = background(n);
  FIGURE.rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch !== '.') px[oy + y][ox + x] = hex(FIGURE.palette[ch]);
    });
  });
  return px;
}

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

/** Encodes an n×n grid scaled to size×size (nearest neighbour) as PNG. */
function png(grid, size) {
  const n = grid.length;
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b] = grid[Math.floor((y * n) / size)][Math.floor((x * n) / size)];
      const o = y * (size * 3 + 1) + 1 + x * 3;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync('public/icons', { recursive: true });
const normal = compose(24, 4, 5); // 16px figure on a 24px scene
const maskable = compose(32, 8, 9); // more padding for the maskable safe zone
writeFileSync('public/icons/icon-192.png', png(normal, 192));
writeFileSync('public/icons/icon-512.png', png(normal, 512));
writeFileSync('public/icons/icon-maskable-512.png', png(maskable, 512));
console.log('Icons written to public/icons/');
