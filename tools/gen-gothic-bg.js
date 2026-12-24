'use strict';
/* Pixel-art generator: Enter the Gungeon gothic backgrounds.
   Native grid 480x270 upscaled x4 -> 1920x1080 PNG in public/images. */
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const LW = 480, LH = 270, S = 4;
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
/* ---------- shared scenery ---------- */
const SKY_STOPS = [
  [0.00, C('#03020c')],
  [0.30, C('#0a0620')],
  [0.55, C('#130a33')],
  [0.78, C('#1e0f44')],
  [1.00, C('#2a1450')],
];
function skyFill(c, jitter) {
  jitter = jitter === undefined ? 0.035 : jitter;
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    let t = y / (LH - 1) + (hash2(x, y, 7) - 0.5) * jitter;
    t = Math.max(0, Math.min(1, t));
    let i = 0;
    while (i < SKY_STOPS.length - 2 && t > SKY_STOPS[i + 1][0]) i++;
    const t0 = SKY_STOPS[i][0], c0 = SKY_STOPS[i][1];
    const t1 = SKY_STOPS[i + 1][0], c1 = SKY_STOPS[i + 1][1];
    const f = (t - t0) / (t1 - t0);
    px(c, x, y, dith(x, y) < f ? c1 : c0);
  }
}
function stars(c, seed, n, yMax) {
  const R = rng(seed);
  const cols = [C('#ffffff'), C('#ffe9a8'), C('#9fd8ff'), C('#e2b8ff')];
  const dim = C('#77708f');
  for (let i = 0; i < n; i++) {
    const x = Math.floor(R() * LW), y = Math.floor(R() * yMax);
    const col = cols[Math.floor(R() * cols.length)];
    const r = R();
    if (r < 0.05) {
      px(c, x, y, col);
      px(c, x - 1, y, dim); px(c, x + 1, y, dim);
      px(c, x, y - 1, dim); px(c, x, y + 1, dim);
    } else if (r < 0.11) {
      rect(c, x, y, 2, 1, col);
    } else {
      px(c, x, y, col);
    }
  }
}
function nebula(c, blobs, density) {
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    let best = 0, bestCol = null;
    for (const b of blobs) {
      const dx = x - b.x, dy = (y - b.y) * 1.35;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d >= b.r) continue;
      const fall = 1 - d / b.r;
      const n = 0.45 + 0.55 * hash2(x >> 2, y >> 2, b.seed);
      const v = fall * (0.55 + 0.45 * n);
      if (v > best) { best = v; bestCol = b.col; }
    }
    if (bestCol && best > 0.32 && dith(x, y) < (best - 0.32) * density) px(c, x, y, bestCol);
  }
}
function glow(c, cx, cy, r, col, density) {
  const ri = Math.ceil(r);
  for (let y = cy - ri; y <= cy + ri; y++) for (let x = cx - ri; x <= cx + ri; x++) {
    const dx = x - cx, dy = y - cy;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > r) continue;
    const f = 1 - d / r;
    if (dith(x, y) < f * f * density) px(c, x, y, col);
  }
}
function archArc(c, centerX, centerY, R, a0deg, a1deg, thick, col) {
  const steps = Math.max(24, Math.ceil(Math.abs(a1deg - a0deg) * R * Math.PI / 180 * 2));
  for (let i = 0; i <= steps; i++) {
    const a = (a0deg + (a1deg - a0deg) * i / steps) * Math.PI / 180;
    disc(c, centerX + R * Math.cos(a), centerY - R * Math.sin(a), thick / 2, col);
  }
}
/* Two-centred (equilateral) gothic arch: springing points (cx±hw, springY). */
function gothArch(c, cx, springY, hw, thick, col, highlight) {
  const R = 2 * hw;
  archArc(c, cx + hw, springY, R, 180, 120, thick, col);
  archArc(c, cx - hw, springY, R, 0, 60, thick, col);
  if (highlight) {
    archArc(c, cx + hw, springY, R - thick - 1, 178, 122, 1, highlight);
    archArc(c, cx - hw, springY, R - thick - 1, 2, 58, 1, highlight);
  }
}
/* ---------- clocks & moon ---------- */
function clockGhost(c, cx, cy, r) {
  const COL = C('#2b2148');
  ring(c, cx, cy, r, COL);
  for (let k = 0; k < 12; k++) {
    const a = k * Math.PI / 6;
    line(c, cx + Math.cos(a) * (r - 7), cy + Math.sin(a) * (r - 7),
         cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2), COL);
  }
  line(c, cx, cy, cx + Math.cos(-2.1) * r * 0.55, cy + Math.sin(-2.1) * r * 0.55, COL);
  line(c, cx, cy, cx + Math.cos(0.6) * r * 0.8, cy + Math.sin(0.6) * r * 0.8, COL);
  disc(c, cx, cy, 2, COL);
  line(c, cx - r * 0.55, cy - r * 0.75, cx - r * 0.2, cy - r * 0.25, COL);
  line(c, cx - r * 0.2, cy - r * 0.25, cx - r * 0.45, cy + r * 0.3, COL);
}
function clockMoon(c, cx, cy, r) {
  const BASE = C('#cfc6de'), SHADE = C('#8f84a8'), DARK = C('#6f6590'), HAND = C('#4a4260');
  glow(c, cx, cy, r + 10, C('#6d5f9a'), 0.18);
  disc(c, cx, cy, r, BASE);
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > r * r) continue;
    const s = ((x - cx) + (y - cy)) / (r * 1.4142);
    if (s > 0.45 && dith(x, y) < Math.min(1, (s - 0.45) * 1.8)) px(c, x, y, SHADE);
  }
  ring(c, cx, cy, r, DARK);
  for (let k = 0; k < 12; k++) {
    const a = k * Math.PI / 6;
    line(c, cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5),
         cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2), DARK);
  }
  line(c, cx, cy, cx + Math.cos(-2.4) * (r - 8), cy + Math.sin(-2.4) * (r - 8), HAND);
  line(c, cx, cy, cx + Math.cos(0.9) * (r - 6), cy + Math.sin(0.9) * (r - 6), HAND);
  disc(c, cx, cy, 1, HAND);
  const R = rng(5);
  let x = cx - r + 3, y = cy - 6;
  for (let i = 0; i < 5; i++) {
    const nx = x + 3 + R() * 5, ny = y - 4 + R() * 9;
    line(c, x, y, nx, ny, HAND);
    x = nx; y = ny;
  }
}
/* ---------- cathedral skyline ---------- */
function pointedWindow(c, x, y, w, col) {
  const hw = (w - 1) / 2;
  for (let dy = 0; dy <= 3; dy++) {
    const h = Math.max(1, Math.round(hw - dy * 0.8));
    rect(c, x - h, y + dy, h * 2, 1, col);
  }
  rect(c, x - hw, y + 4, w, 6, col);
}
function cathedral(c) {
  const SIL = C('#0a0620'), FOG = C('#1c0f3a'), RIM = C('#241443');
  const AMB = C('#ffb347'), CYA = C('#7fd4e8'), DIM = C('#241536');
  glow(c, 240, 238, 130, C('#3a1a55'), 0.30);
  for (let y = 182; y < 244; y++) for (let x = 0; x < LW; x++) {
    const p = Math.pow((y - 182) / 62, 1.7) * 0.55;
    if (dith(x, y) < p) px(c, x, y, FOG);
  }
  const towers = [
    { x: 20, w: 30, top: 208 }, { x: 54, w: 22, top: 220 },
    { x: 88, w: 34, top: 198, pin: 1 }, { x: 124, w: 24, top: 216 },
    { x: 156, w: 30, top: 192, pin: 1 }, { x: 190, w: 22, top: 222 },
    { x: 240, w: 46, top: 152, spire: 108, rose: 1 },
    { x: 292, w: 22, top: 218 }, { x: 322, w: 30, top: 194, pin: 1 },
    { x: 356, w: 22, top: 214 }, { x: 390, w: 28, top: 198, pin: 1 },
    { x: 424, w: 22, top: 220 }, { x: 458, w: 28, top: 204 },
  ];
  const platTop = 234;
  for (const t of towers) {
    rect(c, t.x - t.w / 2, t.top, t.w, platTop - t.top, SIL);
    if (t.spire) {
      for (let y = t.spire; y < t.top; y++) {
        const f = (y - t.spire) / (t.top - t.spire);
        const hw = Math.max(1, Math.round((t.w / 2) * f));
        rect(c, t.x - hw, y, hw * 2, 1, SIL);
      }
      rect(c, t.x - 1, t.spire - 12, 2, 12, SIL);
      rect(c, t.x - 4, t.spire - 9, 8, 2, SIL);
    }
    if (t.pin) {
      for (const s of [-1, 1]) {
        const pxx = t.x + s * (t.w / 2 - 3);
        for (let y = t.top - 12; y < t.top; y++) {
          const f = (y - (t.top - 12)) / 12;
          const hw = Math.max(0, Math.round(3 * f));
          rect(c, pxx - hw, y, hw * 2 + 1, 1, SIL);
        }
      }
    }
  }
  rect(c, 0, platTop, LW, LH - platTop, SIL);
  rect(c, 0, platTop, LW, 1, RIM);
  for (const t of towers) {
    if (t.spire || t.w < 22) continue;
    const rows = Math.max(1, Math.floor((platTop - t.top - 8) / 16));
    for (let r = 0; r < rows; r++) {
      const y = t.top + 6 + r * 16;
      if (y + 11 > platTop - 2) break;
      const h = hash2(t.x, r, 31);
      pointedWindow(c, t.x, y, 6, h < 0.55 ? AMB : (h < 0.75 ? CYA : DIM));
      if (t.w >= 30) {
        pointedWindow(c, t.x - 9, y, 5, h < 0.4 ? DIM : AMB);
        pointedWindow(c, t.x + 9, y, 5, h > 0.6 ? AMB : DIM);
      }
    }
  }
  const rx = 240, ry = 180, rr = 9;
  ring(c, rx, ry, rr, AMB);
  for (let y = ry - rr; y <= ry + rr; y++) for (let x = rx - rr; x <= rx + rr; x++) {
    if ((x - rx) * (x - rx) + (y - ry) * (y - ry) <= (rr - 2) * (rr - 2) && dith(x, y) < 0.45)
      px(c, x, y, C('#7a4a12'));
  }
  for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3;
    line(c, rx, ry, rx + Math.cos(a) * (rr - 1), ry + Math.sin(a) * (rr - 1), AMB);
  }
  disc(c, rx, ry, 2, AMB);
}
/* ---------- image 1: pasts_bg ---------- */
function genPasts() {
  const c = newCanvas();
  skyFill(c);
  stars(c, 12, 300, 215);
  nebula(c, [
    { x: 130, y: 75, r: 95, col: C('#6d2a7a'), seed: 11 },
    { x: 395, y: 55, r: 85, col: C('#155a68'), seed: 22 },
    { x: 300, y: 150, r: 75, col: C('#7a3a18'), seed: 33 },
    { x: 60, y: 175, r: 70, col: C('#3a1a6a'), seed: 44 },
  ], 1.5);
  clockMoon(c, 95, 62, 24);
  line(c, 320, 36, 331, 43, C('#cfd8ff'));
  px(c, 318, 35, C('#66607f')); px(c, 316, 34, C('#443f58'));
  line(c, 410, 95, 419, 101, C('#cfd8ff'));
  px(c, 408, 94, C('#66607f'));
  cathedral(c);
  return c;
}

/* ---------- image 2 helpers ---------- */
function candle(c, x, yTop) {
  rect(c, x - 2, yTop, 4, 9, C('#e8e0d0'));
  rect(c, x - 2, yTop, 4, 1, C('#fff8ea'));
  px(c, x, yTop - 1, C('#3a2a1a'));
  rect(c, x - 1, yTop - 4, 2, 3, C('#ff9a2e'));
  px(c, x, yTop - 3, C('#ffd97a'));
  glow(c, x, yTop - 3, 8, C('#ff9a2e'), 0.30);
}
function hourglass(c, cx, cy) {
  const GLASS = C('#8fa8bc'), GLASS_D = C('#46586a'), SAND = C('#e8b34d'), SAND_D = C('#a8781f');
  const WOOD = C('#5a3a22'), WOOD_L = C('#7a5232'), CRACK = C('#141021');
  const H2 = 62, W2 = 36;
  const topY = cy - H2, botY = cy + H2;
  rect(c, cx - W2 - 5, topY - 6, (W2 + 5) * 2, 6, WOOD);
  rect(c, cx - W2 - 5, topY - 6, (W2 + 5) * 2, 2, WOOD_L);
  rect(c, cx - W2 - 5, botY, (W2 + 5) * 2, 6, WOOD);
  rect(c, cx - W2 - 5, botY, (W2 + 5) * 2, 2, WOOD_L);
  const hwAt = (y) => y < cy
    ? Math.max(2, Math.round(W2 * (y - cy) / (topY - cy)))
    : Math.max(2, Math.round(W2 * (y - cy) / (botY - cy)));
  for (let y = topY; y <= botY; y++) {
    const hw = hwAt(y);
    for (let x = cx - hw + 1; x <= cx + hw - 1; x++) {
      const h = hash2(x, y, 91);
      if (h < 0.06) px(c, x, y, GLASS);
      else if (h < 0.14) px(c, x, y, GLASS_D);
    }
    px(c, cx - hw, y, GLASS);
    px(c, cx + hw, y, GLASS);
    px(c, cx - hw + 1, y, GLASS_D);
    px(c, cx + hw - 1, y, GLASS_D);
  }
  for (let y = topY; y < cy - 2; y++) {
    const hw = hwAt(y);
    for (let x = cx - hw + 1; x <= cx + hw - 1; x++) {
      const edge = Math.abs(x - cx) / hw;
      if (edge > 0.55 && hash2(x, y, 93) < 0.30 * (edge - 0.4)) px(c, x, y, SAND_D);
    }
  }
  const hwBot = hwAt(botY - 1);
  for (let x = cx - hwBot; x <= cx + hwBot; x++) {
    const rel = Math.abs(x - cx) / hwBot;
    const pile = Math.round(22 * Math.pow(1 - rel, 1.4));
    for (let j = 0; j < pile; j++) {
      const y = botY - 1 - j;
      px(c, x, y, j === pile - 1 ? SAND : (hash2(x, y, 94) < 0.35 ? SAND_D : SAND));
    }
  }
  const R = rng(95);
  for (let i = 0; i < 40; i++) {
    const s = R() < 0.5 ? -1 : 1;
    const x = cx + s * (14 + R() * 26), y = cy + 4 + R() * 55;
    if (hash2(x | 0, y | 0, 96) < 0.5) px(c, x, y, R() < 0.5 ? SAND : SAND_D);
  }
  for (const s of [-1, 1]) {
    const bx = cx + s * 13;
    for (let k = 0; k < 4; k++) {
      let x = bx, y = cy + (R() - 0.5) * 8;
      const dirA = (s > 0 ? 0 : Math.PI) + (R() - 0.5) * 1.7;
      for (let st = 0; st < 5; st++) {
        const nx = x + Math.cos(dirA) * 4 + (R() - 0.5) * 3;
        const ny = y + Math.sin(dirA) * 2.5 + (R() - 0.5) * 3;
        line(c, x, y, nx, ny, CRACK);
        x = nx; y = ny;
      }
    }
  }
  for (let i = 0; i < 7; i++) {
    const a = R() * Math.PI * 2;
    const r0 = 18 + R() * 22;
    const sx = cx + Math.cos(a) * r0, sy = cy + Math.sin(a) * r0 * 0.8;
    px(c, sx, sy, GLASS); px(c, sx + 1, sy, GLASS); px(c, sx, sy - 1, GLASS);
    px(c, sx - Math.cos(a) * 3, sy - Math.sin(a) * 3, GLASS_D);
  }
}
/* ---------- image 2: past_bullet_hero ---------- */
function bullet(c, cx) {
  const yTip = 44, yBody0 = 86, yBody1 = 206;
  const HW = 13;
  const COP = C('#b06a2a'), COP_L = C('#e09a4a'), COP_D = C('#7a4518');
  for (let y = yTip; y < yBody0; y++) {
    const f = (y - yTip) / (yBody0 - yTip);
    const hw = Math.round(HW * Math.pow(f, 0.7));
    if (hw <= 0) { px(c, cx, y, C('#ffe08a')); continue; }
    rect(c, cx - hw, y, hw * 2 + 1, 1, COP);
    rect(c, cx - Math.max(1, Math.round(hw * 0.35)), y, 2, 1, COP_L);
    px(c, cx + hw, y, COP_D);
  }
  const cols = [
    [-13, -9, '#7a4f1d'], [-9, -5, '#b8842f'], [-5, -2, '#e8b84f'],
    [-2, 2, '#ffd97a'], [2, 5, '#e8b84f'], [5, 9, '#b8842f'], [9, 13, '#7a4f1d'],
  ];
  for (const cl of cols) rect(c, cx + cl[0], yBody0, cl[1] - cl[0], yBody1 - yBody0, C(cl[2]));
  rect(c, cx - 13, yBody0 + 6, 26, 1, C('#5a3a12'));
  rect(c, cx - 13, yBody1 - 10, 26, 1, C('#5a3a12'));
  rect(c, cx - 15, yBody1, 30, 12, C('#8a5a1f'));
  rect(c, cx - 15, yBody1, 30, 2, C('#c99a3f'));
  rect(c, cx - 13, yBody1 + 5, 26, 2, C('#5a3a12'));
  rect(c, cx - 6, yBody0 + 12, 1, 3, C('#fff2c0'));
}
function neckBreak(c, cx, cy) {
  const W = C('#ffffff'), CY = C('#9fe8ff'), GD = C('#ffd97a');
  glow(c, cx, cy, 30, CY, 0.32);
  for (let k = 0; k < 12; k++) {
    const a = k * Math.PI / 6 + 0.13;
    const r0 = 12, r1 = 16 + (k % 3) * 6;
    line(c, cx + Math.cos(a) * r0, cy + Math.sin(a) * r0,
         cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, k % 2 ? CY : W);
  }
  const R = rng(99);
  for (let i = 0; i < 26; i++) {
    const a = R() * Math.PI * 2, r = 14 + R() * 34;
    const q = R();
    px(c, cx + Math.cos(a) * r, cy + Math.sin(a) * r, q < 0.4 ? W : (q < 0.75 ? CY : GD));
  }
}
function genBulletHero() {
  const c = newCanvas();
  skyFill(c);
  stars(c, 77, 240, 250);
  nebula(c, [
    { x: 85, y: 65, r: 85, col: C('#5a1f5e'), seed: 51 },
    { x: 405, y: 85, r: 80, col: C('#14485a'), seed: 62 },
    { x: 240, y: 35, r: 65, col: C('#4a1a3a'), seed: 73 },
  ], 1.4);
  clockGhost(c, 240, 118, 86);
  for (let y = 246; y < LH; y++) for (let x = 0; x < LW; x++) {
    const p = Math.min(1, (y - 246) / 4);
    if (dith(x, y) < p) px(c, x, y, C('#0a0620'));
  }
  glow(c, 240, 128, 95, C('#d9a441'), 0.42);
  const STONE = C('#3a2f55'), STONE_L = C('#584a78');
  gothArch(c, 240, 200, 100, 3, STONE, STONE_L);
  for (const s of [-1, 1]) {
    const x = 240 + s * 100;
    rect(c, x - 7, 198, 14, 3, STONE_L);
    rect(c, x - 5, 201, 10, 44, STONE);
    rect(c, x - 5, 201, 1, 44, STONE_L);
    rect(c, x - 7, 245, 14, 3, STONE_L);
  }
  candle(c, 140, 189);
  candle(c, 340, 189);
  hourglass(c, 240, 130);
  bullet(c, 240);
  neckBreak(c, 240, 130);
  return c;
}
/* ---------- image 3: consumables_bg (strict black & white) ---------- */
function frameRect(c, x, y, w, h, t, col) {
  rect(c, x, y, w, t, col);
  rect(c, x, y + h - t, w, t, col);
  rect(c, x, y, t, h, col);
  rect(c, x + w - t, y, t, h, col);
}
function crossAt(c, x, y, s, col) {
  rect(c, x - 1, y - s, 2, 2 * s + 1, col);
  rect(c, x - s, y - 1, 2 * s + 1, 2, col);
}
function lancet(c, cx, topY, H, bodyH, col, opts) {
  const rise = Math.round(H * 1.732);
  const springY = topY + rise;
  const sillY = springY + bodyH;
  const R = 2 * H;
  archArc(c, cx + H, springY, R, 180, 120, 1, col);
  archArc(c, cx - H, springY, R, 0, 60, 1, col);
  rect(c, cx - H, springY, 1, bodyH, col);
  rect(c, cx + H - 1, springY, 1, bodyH, col);
  rect(c, cx - H - 2, sillY, 2 * H + 5, 1, col);
  for (let y = topY; y < sillY; y++) {
    for (let x = cx - H - 1; x <= cx + H + 1; x++) {
      let inside;
      if (y >= springY) {
        inside = Math.abs(x - cx) <= H - 1;
      } else {
        const d1 = Math.hypot(x - (cx + H), y - springY);
        const d2 = Math.hypot(x - (cx - H), y - springY);
        inside = d1 <= R - 1 && d2 <= R - 1;
      }
      if (inside && dith(x, y) < 0.16) px(c, x, y, col);
    }
  }
  if (opts && opts.mullion) {
    const ocy = topY + Math.round(rise * 0.49);
    ring(c, cx, ocy, 6, col);
    rect(c, cx, ocy + 7, 1, sillY - (ocy + 7), col);
    rect(c, cx - H + 1, springY, 2 * H - 2, 1, col);
  }
}
function genConsum() {
  const c = newCanvas();
  const B = C('#000000'), W = C('#ffffff');
  rect(c, 0, 0, LW, LH, B);
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    if (hash2(x, y, 5) < 0.007) px(c, x, y, W);
  }
  frameRect(c, 8, 8, LW - 16, LH - 16, 2, W);
  frameRect(c, 16, 16, LW - 32, LH - 32, 1, W);
  crossAt(c, 30, 30, 5, W);
  crossAt(c, LW - 30, 30, 5, W);
  crossAt(c, 30, LH - 30, 5, W);
  crossAt(c, LW - 30, LH - 30, 5, W);
  lancet(c, 240, 24, 26, 44, W, { mullion: 1 });
  crossAt(c, 240, 128, 4, W);
  for (const x of [36, LW - 36]) {
    for (let i = 0; i < 5; i++) lancet(c, x, 66 + i * 38, 9, 14, W, null);
  }
  rect(c, 206, 224, 68, 2, W);
  rect(c, 212, 226, 56, 1, W);
  crossAt(c, 240, 202, 9, W);
  for (const x of [216, 264]) {
    rect(c, x - 1, 214, 3, 10, W);
    rect(c, x - 1, 209, 2, 4, W);
    px(c, x, 208, W);
  }
  const R = rng(77);
  for (let i = 0; i < 16; i++) {
    const x = 55 + Math.floor(R() * (LW - 110));
    const y = 40 + Math.floor(R() * (LH - 80));
    if (x > 170 && x < 310) continue;
    const t = Math.floor(R() * 3);
    if (t === 0) crossAt(c, x, y, 3, W);
    else if (t === 1) {
      for (let d = -3; d <= 3; d++) {
        const w = 3 - Math.abs(d);
        px(c, x - w, y + d, W); px(c, x + w, y + d, W);
      }
    } else {
      ring(c, x, y, 3, W); px(c, x, y, W);
    }
  }
  return c;
}
/* ---------- PNG output ---------- */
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
      raw[o++] = c.d[si]; raw[o++] = c.d[si + 1]; raw[o++] = c.d[si + 2]; raw[o++] = 255;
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
  writePNG(genPasts(), path.join(OUT_DIR, 'pasts_bg.png'));
  writePNG(genBulletHero(), path.join(OUT_DIR, 'past_bullet_hero.png'));
  writePNG(genConsum(), path.join(OUT_DIR, 'consumables_bg.png'));
}
main();