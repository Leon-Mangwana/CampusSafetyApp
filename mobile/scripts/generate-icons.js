// Draws the app's icon set: a white shield with a tick on the brand blue.
//
//   node mobile/scripts/generate-icons.js
//
// Writes PNG files into mobile/assets. No dependencies: shapes are described
// mathematically, sampled 4x4 per pixel for smooth edges, and encoded with
// Node's built-in zlib. Re-run after changing a colour or proportion below.
// To use the university's own artwork instead, replace the PNG files in
// mobile/assets (same names and sizes) and do not run this script again.

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ASSETS = path.join(__dirname, '..', 'assets');

// Brand colours — keep in step with mobile/src/constants/theme.js.
const BLUE_TOP = [0x19, 0x76, 0xd2];
const BLUE = [0x15, 0x65, 0xc0];
const BLUE_BOTTOM = [0x0d, 0x47, 0xa1];
const WHITE = [255, 255, 255];

const SAMPLES = 4; // per axis

// ---------------------------------------------------------------- shapes
// Coordinates are fractions of the canvas, origin top-left, y downwards.
// `s` scales the mark around the centre of the canvas.

const insideShield = (x, y, s) => {
  const top = 0.5 - 0.3 * s;
  const mid = 0.5 + 0.02 * s; // where the straight sides start to curve in
  const bottom = 0.5 + 0.34 * s;
  const halfWidth = 0.255 * s;
  const radius = 0.05 * s; // top corner rounding
  const dx = Math.abs(x - 0.5);

  if (y < top || y > bottom) return false;
  if (y <= mid) {
    if (dx > halfWidth) return false;
    if (y < top + radius && dx > halfWidth - radius) {
      return Math.hypot(dx - (halfWidth - radius), y - (top + radius)) <= radius;
    }
    return true;
  }
  const t = (y - mid) / (bottom - mid);
  return dx <= halfWidth * Math.pow(1 - t * t, 0.72);
};

const distanceToSegment = (px, py, ax, ay, bx, by) => {
  const vx = bx - ax;
  const vy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
};

const insideTick = (x, y, s) => {
  const p = (ox, oy) => [0.5 + ox * s, 0.5 + oy * s];
  const [ax, ay] = p(-0.118, 0.012);
  const [bx, by] = p(-0.03, 0.1);
  const [cx, cy] = p(0.128, -0.085);
  const r = 0.037 * s;
  return distanceToSegment(x, y, ax, ay, bx, by) <= r || distanceToSegment(x, y, bx, by, cx, cy) <= r;
};

// ---------------------------------------------------------------- rendering

/**
 * @param {number} size   width and height in pixels
 * @param {object} o
 * @param {'gradient'|'none'} o.background
 * @param {number[]} o.shield   RGB of the shield
 * @param {number[]|null} o.tick   RGB of the tick, or null to cut it out of the shield
 * @param {number} o.scale   size of the mark relative to the canvas
 */
const render = (size, { background, shield, tick, scale }) => {
  const pixels = Buffer.alloc(size * size * 4);
  const n = SAMPLES * SAMPLES;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let shieldHits = 0;
      let tickHits = 0;
      for (let sy = 0; sy < SAMPLES; sy++) {
        for (let sx = 0; sx < SAMPLES; sx++) {
          const x = (px + (sx + 0.5) / SAMPLES) / size;
          const y = (py + (sy + 0.5) / SAMPLES) / size;
          if (!insideShield(x, y, scale)) continue;
          if (insideTick(x, y, scale)) tickHits++;
          else shieldHits++;
        }
      }
      const shieldA = shieldHits / n;
      const tickA = tick ? tickHits / n : 0;

      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      if (background === 'gradient') {
        // Diagonal blend, top-left to bottom-right, through the brand blue.
        const t = (px + py) / (2 * (size - 1));
        const [from, to, k] = t < 0.5 ? [BLUE_TOP, BLUE, t * 2] : [BLUE, BLUE_BOTTOM, (t - 0.5) * 2];
        r = from[0] + (to[0] - from[0]) * k;
        g = from[1] + (to[1] - from[1]) * k;
        b = from[2] + (to[2] - from[2]) * k;
        a = 1;
      }

      const over = (colour, alpha) => {
        if (alpha <= 0) return;
        const outA = alpha + a * (1 - alpha);
        r = (colour[0] * alpha + r * a * (1 - alpha)) / outA;
        g = (colour[1] * alpha + g * a * (1 - alpha)) / outA;
        b = (colour[2] * alpha + b * a * (1 - alpha)) / outA;
        a = outA;
      };
      over(shield, shieldA);
      if (tick) over(tick, tickA);

      const i = (py * size + px) * 4;
      pixels[i] = Math.round(r);
      pixels[i + 1] = Math.round(g);
      pixels[i + 2] = Math.round(b);
      pixels[i + 3] = Math.round(a * 255);
    }
  }
  return pixels;
};

// ---------------------------------------------------------------- PNG encoding

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

const crc32 = (buf) => {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

const chunk = (type, data) => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
};

const encodePng = (size, pixels) => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0; // no filter
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
};

// ---------------------------------------------------------------- outputs

const OUTPUTS = [
  // App icon (iOS, stores, Expo Go). Full-bleed; the OS rounds the corners.
  { file: 'icon.png', size: 1024, background: 'gradient', shield: WHITE, tick: BLUE, scale: 1 },
  // Android adaptive icon foreground: the mark must sit inside the central
  // 66%, because launchers crop the rest. The blue comes from app.json.
  { file: 'adaptive-icon.png', size: 1024, background: 'none', shield: WHITE, tick: BLUE, scale: 0.62 },
  // Android 13+ themed icon: one colour, the tick is a hole.
  { file: 'adaptive-icon-monochrome.png', size: 1024, background: 'none', shield: WHITE, tick: null, scale: 0.62 },
  // Splash screen mark, shown on the blue set in app.json.
  { file: 'splash-icon.png', size: 1024, background: 'none', shield: WHITE, tick: BLUE, scale: 0.62 },
  // Android status-bar notification icon: white on transparent, tick is a hole.
  { file: 'notification-icon.png', size: 96, background: 'none', shield: WHITE, tick: null, scale: 1.2 },
  // Browser tab icon for the web build.
  { file: 'favicon.png', size: 48, background: 'gradient', shield: WHITE, tick: BLUE, scale: 1.1 },
];

for (const { file, size, ...options } of OUTPUTS) {
  const png = encodePng(size, render(size, options));
  fs.writeFileSync(path.join(ASSETS, file), png);
  console.log(`${file}  ${size}x${size}  ${png.length} bytes`);
}
