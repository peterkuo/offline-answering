// Minimalist vintage microcassette icon generator for Offline Answering.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function mix(a, b, t) {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k)
  ];
}

function roundRectDist(x, y, cx, cy, hw, hh, r) {
  const dx = Math.abs(x - cx) - hw + r;
  const dy = Math.abs(y - cy) - hh + r;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}

const BG = [0x1b, 0x1c, 0x1a];
const BODY = [0x26, 0x27, 0x23];
const BORDER = [0x45, 0x46, 0x3f];
const WELL = [0x14, 0x15, 0x13];
const IVORY = [0xea, 0xe5, 0xda];
const AMBER = [0xd4, 0x9a, 0x60];

mkdirSync('icons', { recursive: true });

for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const s = n;
  const aa = 1.25 / s;

  for (let py = 0; py < n; py++) {
    const rowOffset = py * (n * 3 + 1);
    data[rowOffset] = 0;
    const y = (py + 0.5) / s;

    for (let px = 0; px < n; px++) {
      const x = (px + 0.5) / s;
      let col = BG;

      // Cassette body
      const bodyD = roundRectDist(x, y, 0.5, 0.5, 0.36, 0.24, 0.055);
      if (bodyD < aa) {
        col = mix(col, BODY, 1 - bodyD / aa);
        if (Math.abs(bodyD) < 0.011) {
          col = mix(col, BORDER, 1 - Math.abs(bodyD) / 0.011);
        }
      }

      // Recessed center window
      const winD = roundRectDist(x, y, 0.5, 0.47, 0.275, 0.135, 0.032);
      if (winD < aa) {
        col = mix(col, WELL, 1 - winD / aa);
        if (Math.abs(winD) < 0.006) {
          col = mix(col, BORDER, 0.65 * (1 - Math.abs(winD) / 0.006));
        }
      }

      // Bottom tape slot trapezoid bar
      const slotD = roundRectDist(x, y, 0.5, 0.675, 0.18, 0.022, 0.01);
      if (slotD < aa) {
        col = mix(col, WELL, 1 - slotD / aa);
      }

      // Small amber status indicator dot (bottom-right of body)
      const ledD = Math.hypot(x - 0.77, y - 0.675) - 0.018;
      if (ledD < aa) {
        col = mix(col, AMBER, 1 - ledD / aa);
      }

      // Dual cassette reels
      for (const rcx of [0.34, 0.66]) {
        const dx = x - rcx;
        const dy = y - 0.47;
        const dist = Math.hypot(dx, dy);

        // Outer faint tape circle
        const tapeRing = Math.abs(dist - 0.095);
        if (tapeRing < 0.006) {
          col = mix(col, BORDER, 0.9 * (1 - tapeRing / 0.006));
        }

        // Crisp ivory hub ring
        const hubRing = Math.abs(dist - 0.058);
        if (hubRing < 0.009) {
          col = mix(col, IVORY, 1 - hubRing / 0.009);
        }

        // Warm amber center spindle
        const centerD = dist - 0.026;
        if (centerD < aa) {
          col = mix(col, AMBER, 1 - centerD / aa);
        }
      }

      // Subtle tape bridge line between reels
      if (x >= 0.34 && x <= 0.66 && Math.abs(y - 0.565) < 0.006) {
        col = mix(col, IVORY, 0.35 * (1 - Math.abs(y - 0.565) / 0.006));
      }

      const off = rowOffset + 1 + px * 3;
      data[off] = col[0];
      data[off + 1] = col[1];
      data[off + 2] = col[2];
    }
  }

  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated minimalist microcassette icons (180, 192, 512).');
