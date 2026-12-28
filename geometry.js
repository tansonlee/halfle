// Points are [x, y]. A line is [x1, y1, x2, y2] and is treated as infinite.

export function area(poly) {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2;
}

const side = ([x1, y1, x2, y2], [x, y]) => (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1);

// The part of poly on one side of the line (sign 1 or -1). For a concave shape the
// result may be several pieces joined by zero-width edges along the line. Its area is
// right, but drawing it can leave a hairline along those edges.
export function clip(poly, line, sign) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const a = side(line, p) * sign;
    const b = side(line, q) * sign;
    if (a >= 0) out.push(p);
    if ((a > 0 && b < 0) || (a < 0 && b > 0)) {
      const t = a / (a - b);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out;
}

// Unit normal, pointing to the side that clip() calls 1.
export function normal([x1, y1, x2, y2]) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  return [-(y2 - y1) / len, (x2 - x1) / len];
}

export function shift([x1, y1, x2, y2], dx, dy) {
  return [x1 + dx, y1 + dy, x2 + dx, y2 + dy];
}

// Percentage of the area on side 1.
export const share = (poly, line) => (100 * area(clip(poly, line, 1))) / area(poly);

// The line parallel to this one that halves the shape exactly.
export function trueHalf(poly, line) {
  const [nx, ny] = normal(line);
  const along = poly.map(([x, y]) => (x - line[0]) * nx + (y - line[1]) * ny);
  let lo = Math.min(...along);
  let hi = Math.max(...along);
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (share(poly, shift(line, nx * mid, ny * mid)) > 50) lo = mid;
    else hi = mid;
  }
  return shift(line, nx * lo, ny * lo);
}

// True if no two edges of the outline cross.
export function isSimple(poly) {
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const c = poly[j];
      const d = poly[(j + 1) % n];
      const ab = [...a, ...b];
      const cd = [...c, ...d];
      if (side(ab, c) * side(ab, d) <= 0 && side(cd, a) * side(cd, b) <= 0) return false;
    }
  }
  return true;
}
