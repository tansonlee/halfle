import { area, isSimple, share } from './geometry.js';

const DAY_ONE = Date.UTC(2026, 11, 27); // puzzle No. 1
const DAY = 86400000;

// Puzzle number for the player's own calendar date.
export function puzzleNumber(now = new Date()) {
  return Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - DAY_ONE) / DAY) + 1;
}

function random(seed) {
  let a = Math.imul(seed, 0x9e3779b1);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;

// Each maker takes between(lo, hi) and returns an outline at any size and position.
const makers = [
  function shard(between) {
    const n = Math.floor(between(7, 12));
    return Array.from({ length: n }, (_, i) => {
      const angle = ((i + between(-0.3, 0.3)) / n) * TAU;
      const r = i % 2 ? between(0.2, 0.75) : between(0.6, 1.1); // in, out, in, out
      return [Math.cos(angle) * r, Math.sin(angle) * r];
    });
  },
  function blob(between) {
    const waves = [1, 2, 3, 4, 5].map((k) => [k, between(0.05, 0.3), between(0, TAU)]);
    return Array.from({ length: 120 }, (_, i) => {
      const angle = (i / 120) * TAU;
      const r = waves.reduce((sum, [k, size, phase]) => sum + size * Math.cos(k * angle + phase), 1);
      return [Math.cos(angle) * Math.max(r, 0.2), Math.sin(angle) * Math.max(r, 0.2)];
    });
  },
  function blocks(between) {
    const n = Math.floor(between(4, 7));
    const top = [];
    const bottom = [];
    let x = 0;
    let lo = 0;
    let hi = between(2, 4);
    for (let i = 0; i < n; i++) {
      const width = between(0.7, 1.6);
      top.push([x, lo], [x + width, lo]);
      bottom.unshift([x + width, hi], [x, hi]);
      x += width;
      const join = between(lo + 0.3, hi - 0.3); // the next column always touches this one
      lo = join - between(0.4, 2.6);
      hi = join + between(0.4, 2.6);
    }
    return [...top, ...bottom];
  },
  function worm(between) {
    const steps = 44;
    const bend = [between(-0.22, 0.22), between(-0.22, 0.22), between(-0.22, 0.22)];
    const thick = [between(2.5, 6), between(2.5, 6), between(2.5, 6)];
    const mix = ([a, b, c], t) => (t < 0.5 ? a + (b - a) * t * 2 : b + (c - b) * (t * 2 - 1));
    const left = [];
    const right = [];
    let [x, y, heading] = [0, 0, 0];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const w = mix(thick, t) * Math.sqrt(Math.max(0.02, 1 - (2 * t - 1) ** 6)); // rounded ends
      left.push([x - Math.sin(heading) * w, y + Math.cos(heading) * w]);
      right.unshift([x + Math.sin(heading) * w, y - Math.cos(heading) * w]);
      heading += mix(bend, t);
      x += Math.cos(heading);
      y += Math.sin(heading);
    }
    return [...left, ...right];
  },
];

// Rotate, then scale and centre into the middle of a 100 x 100 board.
function place(poly, angle) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const turned = poly.map(([x, y]) => [x * c - y * s, x * s + y * c]);
  const xs = turned.map((p) => p[0]);
  const ys = turned.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = 76 / Math.max(x1 - x0, y1 - y0);
  return turned.map(([x, y]) => [50 + (x - (x0 + x1) / 2) * scale, 50 + (y - (y0 + y1) / 2) * scale]);
}

// Straight cuts through the middle of the board. None of them may be a good answer.
const LAZY = [[0, 50, 100, 50], [50, 0, 50, 100], [0, 0, 100, 100], [100, 0, 0, 100]];

export function dailyShape(number) {
  const rnd = random(number);
  const between = (lo, hi) => lo + (hi - lo) * rnd();
  const make = makers[((number % makers.length) + makers.length) % makers.length];
  for (;;) {
    const poly = place(make(between), between(0, TAU));
    if (
      area(poly) > 1100 &&
      isSimple(poly) &&
      LAZY.every((line) => Math.abs(share(poly, line) - 50) > 2.5)
    ) return poly;
  }
}
