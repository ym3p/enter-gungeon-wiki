'use strict';
/* Pixel-art emblem generator: gothic arch + clock + standing bullet.
   Native grid 256x256 upscaled x4 -> 1024x1024 transparent PNG.
   Replaces the placeholder in PAST_ITEM.image (public/images). */
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const LW = 256, LH = 256, S = 4;
const OW = LW * S, OH = LH * S;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, '..', 'public', 'images');

/* ---------- canvas primitives ---------- */
const newCanvas = () => ({ w: LW, h: LH, d: Buffer.alloc(LW * LH * 4) });
function C(h) {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}
function px(c, x, y, col) {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= c.w || y >= c.h) return;
  const i = (y * c.w + x) * 4;
  c.d[i] = col[0]; c.d[i + 1] = col[1]; c.d[i + 2] = col[2]; c.d[i + 3] = 255;
}
function rect(c, x, y, w, h, col) {
  x = Math.round(x); y = Math.round(y);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(c, x + i, y + j, col);
}
function disc(c, cx, cy, r, col) {
  const r2 = r * r;
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const dx = x - cx, dy = y - cy;
      if (dx * dx + dy * dy <= r2) px(c, x, y, col);
    }
}
function line(c, x0, y0, x1, y1, col) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    px(c, x0, y0, col);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
function ring(c, cx, cy, r, col) {
  const n = Math.ceil(2 * Math.PI * r * 1.5);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    px(c, cx + r * Math.cos(a), cy + r * Math.sin(a), col);
  }
}

/* ---------- deterministic randomness ---------- */
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash2(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 987643)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const dith = (x, y) => (BAYER[((y % 4) + 4) % 4][((x % 4) + 4) % 4] + 0.5) / 16;

/* ---------- palette ---------- */
const GOLD = C('#d2a15b'), GOLD_HI = C('#e8c07a'), GOLD_DK = C('#8a6534');
const STONE = C('#332b3e'), STONE_HI = C('#4a4158'), STONE_DK = C('#241c2e');
const INK = C('#0c0a12');
const DARK_FILL = C('#120b1e');
const NEB_A = C('#2b1745'), NEB_B = C('#1d1038');
const RING_COL = C('#403752'), TICK_COL = C('#6f6584');
const SIL_BASE = C('#8f8fa0'), SIL_LT = C('#c9c9d6'), SIL_WH = C('#f2f2f7');
const SIL_SH = C('#63637a'), SIL_DK2 = C('#4c4c60');
const STAR_COLS = [C('#ffffff'), C('#ffe9a8'), C('#9fd8ff'), C('#e2b8ff')];

/* ---------- arch geometry ---------- */
const CX = 128, HW = 64, SPRING = 120, D = 27, R = 101;
const BASE = 216, APEX = 26;
function hwAt(y) {
  if (y >= SPRING) return HW;
  const t = SPRING - y;
  const v = R * R - t * t;
  if (v <= 0) return 0;
  return Math.sqrt(v) - (HW - D);
}
function inShape(x, y, inset) {
  const hw = hwAt(y) - inset;
  return hw > 0 && Math.abs(x - CX) <= hw;
}

/* ---------- emblem ---------- */
function genEmblem() {
  const c = newCanvas();

  /* outer gold silhouette (with column-capital notches) */
  for (let y = APEX; y <= BASE; y++) {
    let hw = hwAt(y);
    if (y >= 114 && y <= 119) hw += 3; /* capitals */
    if (hw <= 0) continue;
    rect(c, Math.round(CX - hw), y, Math.round(hw * 2), 1, GOLD);
  }
  /* capital shading */
  for (let y = 114; y <= 119; y++) {
    px(c, CX - HW - 3, y, GOLD_DK); px(c, CX + HW + 2, y, GOLD_DK);
  }
  /* gold band edge highlight (inner-left of band) */
  for (let y = APEX + 2; y <= BASE - 1; y++) {
    const hw = hwAt(y);
    if (hw > 6) px(c, Math.round(CX - hw + 1), y, GOLD_HI);
  }

  /* inner dark panel */
  for (let y = APEX; y <= BASE - 6; y++) {
    const hw = hwAt(y) - 5;
    if (hw <= 0) continue;
    rect(c, Math.round(CX - hw), y, Math.round(hw * 2), 1, DARK_FILL);
  }

  /* cosmic interior: nebula dither + glow + stars (clipped to inner panel) */
  const blobs = [
    { x: 128, y: 96, r: 66, col: NEB_A, seed: 11 },
    { x: 128, y: 176, r: 58, col: NEB_B, seed: 23 },
  ];
  for (let y = APEX; y <= BASE - 6; y++) {
    for (let x = CX - HW; x <= CX + HW; x++) {
      if (!inShape(x, y, 5)) continue;
      let best = 0, bestCol = null;
      for (const b of blobs) {
        const dx = x - b.x, dy = (y - b.y) * 1.3;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d >= b.r) continue;
        const fall = 1 - d / b.r;
        const n = 0.45 + 0.55 * hash2(x >> 2, y >> 2, b.seed);
        const v = fall * (0.55 + 0.45 * n);
        if (v > best) { best = v; bestCol = b.col; }
      }
      if (bestCol && best > 0.34 && dith(x, y) < (best - 0.34) * 1.1) px(c, x, y, bestCol);
    }
  }
  /* soft glow behind the bullet */
  for (let y = 80; y <= 160; y++) for (let x = 92; x <= 164; x++) {
    if (!inShape(x, y, 5)) continue;
    const dx = x - 128, dy = (y - 118) * 1.2;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < 36 && dith(x, y) < (1 - d / 36) * 0.8) px(c, x, y, C('#241335'));
  }
  /* stars inside the panel */
  const R2 = rng(42);
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(70 + R2() * 116), y = Math.floor(36 + R2() * 168);
    if (!inShape(x, y, 6)) continue;
    const col = STAR_COLS[Math.floor(R2() * STAR_COLS.length)];
    const r = R2();
    if (r < 0.14) {
      px(c, x, y, col);
      px(c, x - 1, y, C('#5a5470')); px(c, x + 1, y, C('#5a5470'));
      px(c, x, y - 1, C('#5a5470')); px(c, x, y + 1, C('#5a5470'));
    } else px(c, x, y, col);
  }

  /* clock ring + ticks + hands (behind the bullet) */
  const CLK = { x: 128, y: 118, r: 46 };
  ring(c, CLK.x, CLK.y, CLK.r, RING_COL);
  ring(c, CLK.x, CLK.y, CLK.r - 1, C('#332b44'));
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2 - Math.PI / 2;
    const long = k % 3 === 0;
    const r0 = CLK.r - (long ? 7 : 5), r1 = CLK.r - 2;
    line(c, CLK.x + r0 * Math.cos(a), CLK.y + r0 * Math.sin(a),
      CLK.x + r1 * Math.cos(a), CLK.y + r1 * Math.sin(a), TICK_COL);
  }
  /* hands: gold, long enough to read past the bullet */
  line(c, CLK.x, CLK.y, CLK.x + 30 * Math.cos(-2.35), CLK.y + 30 * Math.sin(-2.35), GOLD);
  line(c, CLK.x, CLK.y, CLK.x + 40 * Math.cos(-0.75), CLK.y + 40 * Math.sin(-0.75), GOLD);

  /* sparkle (left) and crescent moon (right) */
  const sp = { x: 88, y: 70 };
  px(c, sp.x, sp.y, C('#e8e4f4'));
  px(c, sp.x - 1, sp.y, C('#8f88a8')); px(c, sp.x + 1, sp.y, C('#8f88a8'));
  px(c, sp.x, sp.y - 1, C('#8f88a8')); px(c, sp.x, sp.y + 1, C('#8f88a8'));
  px(c, sp.x - 3, sp.y - 3, C('#5a5470')); px(c, sp.x + 3, sp.y + 3, C('#5a5470'));
  /* crescent (analytic so it never overpaints the dither) */
  for (let y = 66; y <= 81; y++) for (let x = 159; x <= 173; x++) {
    const dA = Math.hypot(x - 166, y - 74), dB = Math.hypot(x - 169, y - 72);
    if (dA <= 6 && dB > 5) px(c, x, y, GOLD);
  }
  px(c, 164, 70, GOLD_HI);

  /* ---------- standing bullet ---------- */
  const NOSE_CY = 96, TOP = 76;
  const BODY_HW = 13, BODY_BOT = 150, RIM_BOT = 161, BASE_BOT = 166;
  function bulletHW(y) {
    if (y < NOSE_CY) {
      const t = (y - TOP) / (NOSE_CY - TOP);      /* 0 tip -> 1 shoulder */
      return BODY_HW * Math.pow(Math.sin(t * Math.PI / 2), 0.8);
    }
    if (y < BODY_BOT) return BODY_HW;
    return BODY_HW + 2;
  }
  for (let y = TOP; y <= BASE_BOT; y++) {
    const hw = bulletHW(y);
    if (hw <= 0) continue;
    const x0 = Math.round(CX - hw), x1 = Math.round(CX + hw);
    /* dark outline */
    px(c, x0 - 1, y, INK); px(c, x1 + 1, y, INK);
    if (y === TOP) rect(c, x0, y - 1, x1 - x0 + 1, 1, INK);
    for (let x = x0; x <= x1; x++) {
      const dx = x - CX;
      let col;
      if (dx >= -6 && dx <= -3) col = SIL_WH;          /* white stripe */
      else if (dx >= -9 && dx <= -7) col = SIL_LT;    /* light edge */
      else if (dx >= 4 && dx <= 9) col = SIL_SH;      /* shadow */
      else if (dx > 9) col = SIL_DK2;
      else col = SIL_BASE;
      if (y < NOSE_CY) { /* brighter nose */
        if (col === SIL_BASE) col = SIL_LT;
        else if (col === SIL_SH) col = SIL_BASE;
      }
      if (y >= BODY_BOT && y < RIM_BOT) col = y === BODY_BOT ? INK : C('#a0a0b2');
      if (y >= RIM_BOT) col = C('#62627a');
      px(c, x, y, col);
    }
  }
  /* nose specular */
  px(c, 122, 86, SIL_WH); px(c, 123, 87, SIL_WH); px(c, 121, 87, SIL_LT);
  /* casing joint where nose meets body */
  rect(c, CX - BODY_HW, NOSE_CY, BODY_HW * 2 + 1, 1, C('#55556a'));
  /* rim groove */
  rect(c, CX - BODY_HW - 1, RIM_BOT, BODY_HW * 2 + 3, 1, INK);

  /* ---------- pedestal ---------- */
  rect(c, 98, BASE_BOT, 60, 8, STONE);            /* slab */
  rect(c, 98, BASE_BOT, 60, 1, STONE_HI);
  rect(c, 98, BASE_BOT + 7, 60, 1, STONE_DK);
  px(c, 97, BASE_BOT, INK); px(c, 158, BASE_BOT, INK);
  px(c, 97, BASE_BOT + 7, INK); px(c, 158, BASE_BOT + 7, INK);
  rect(c, 112, BASE_BOT + 8, 32, 10, STONE_DK);  /* neck */
  px(c, 111, BASE_BOT + 8, INK); px(c, 144, BASE_BOT + 8, INK);
  rect(c, 90, BASE_BOT + 18, 76, 10, STONE);     /* base */
  rect(c, 90, BASE_BOT + 18, 76, 1, STONE_HI);
  rect(c, 90, BASE_BOT + 27, 76, 1, INK);
  px(c, 89, BASE_BOT + 18, INK); px(c, 166, BASE_BOT + 18, INK);
  px(c, 89, BASE_BOT + 27, INK); px(c, 166, BASE_BOT + 27, INK);

  /* gold diamond row under the pedestal */
  for (const dx0 of [-24, 0, 24]) {
    const cx0 = CX + dx0, cy0 = 203;
    const widths = [1, 3, 5, 3, 1];
    for (let j = 0; j < 5; j++) {
      const w = widths[j];
      rect(c, cx0 - Math.floor(w / 2), cy0 - 2 + j, w, 1, j === 2 ? GOLD_HI : GOLD);
    }
  }

  /* ---------- cross on top ---------- */
  rect(c, 126, 6, 5, 21, GOLD);                  /* vertical */
  rect(c, 119, 12, 19, 5, GOLD);                 /* horizontal */
  rect(c, 129, 6, 2, 21, GOLD_DK);               /* shade right */
  rect(c, 119, 15, 19, 2, GOLD_DK);
  px(c, 126, 6, GOLD_HI); px(c, 120, 12, GOLD_HI);

  return c;
}

/* ---------- PNG output (RGBA, alpha preserved) ---------- */
function crc32(buf) {
  let t = crc32.table;
  if (!t) {
    t = crc32.table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let cc = n;
      for (let k = 0; k < 8; k++) cc = (cc & 1) ? (0xEDB88320 ^ (cc >>> 1)) : (cc >>> 1);
      t[n] = cc;
    }
  }
  let crc = -1;
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ t[(crc ^ buf[i]) & 0xFF];
  return (crc ^ -1) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function writePNG(c, file) {
  const raw = Buffer.alloc(OH * (1 + OW * 4));
  let o = 0;
  for (let y = 0; y < OH; y++) {
    raw[o++] = 0;
    const sy = Math.floor(y / S);
    for (let x = 0; x < OW; x++) {
      const si = (sy * LW + Math.floor(x / S)) * 4;
      raw[o++] = c.d[si]; raw[o++] = c.d[si + 1]; raw[o++] = c.d[si + 2]; raw[o++] = c.d[si + 3];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(OW, 0); ihdr.writeUInt32BE(OH, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  fs.writeFileSync(file, png);
  console.log('wrote', file, png.length, 'bytes');
}

function main() {
  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });
  writePNG(genEmblem(), path.join(OUT_DIR, 'past_bullet_emblem.png'));
}
main();