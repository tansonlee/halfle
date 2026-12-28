import test from 'node:test';
import assert from 'node:assert/strict';
import { area, clip, share, trueHalf } from '../geometry.js';
import { dailyShape, puzzleNumber } from '../puzzle.js';
import { formatSplit, score, shareText, summary } from '../stats.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not near ${b}`);

test('cuts a square, whichever way the line is drawn', () => {
  const square = [[0, 0], [10, 0], [10, 10], [0, 10]];
  near(share(square, [0, 5, 1, 5]), 50);
  near(share(square, [0, 0, 10, 10]), 50);
  near(share(square, [3, 0, 3, 1]), 30);
  near(share(square, [3, 1, 3, 0]), 70);
  near(share(square, [20, 0, 20, 1]), 100);
});

test('adds up separate pieces on one side of a concave shape', () => {
  // A U: two 1 x 3 prongs on a 3 x 1 base.
  const u = [[0, 0], [1, 0], [1, 3], [2, 3], [2, 0], [3, 0], [3, 4], [0, 4]];
  near(area(u), 9);
  near(area(clip(u, [0, 2, 3, 2], -1)), 4);
  near(area(clip(u, [0, 2, 3, 2], 1)), 5);
});

test('five years of shapes are valid, repeatable and can be halved', () => {
  for (let n = 1; n <= 1826; n++) {
    const poly = dailyShape(n);
    assert.ok(poly.flat().every((v) => v > 11 && v < 89), `No. ${n} is off the board`);
    const line = [10, 20, 80, 20 + (n % 60)];
    near(share(poly, line) + share(poly, [...line.slice(2), ...line.slice(0, 2)]), 100);
    near(share(poly, trueHalf(poly, line)), 50, 1e-4);
  }
  assert.deepEqual(dailyShape(9), dailyShape(9));
});

test('the number goes up once per local date', () => {
  assert.equal(puzzleNumber(new Date(2026, 11, 27, 0, 1)), 1);
  assert.equal(puzzleNumber(new Date(2026, 11, 27, 23, 59)), 1);
  assert.equal(puzzleNumber(new Date(2026, 11, 28)), 2);
  assert.equal(puzzleNumber(new Date(2027, 11, 27)), 366);
});

test('scoring, streaks and share text', () => {
  near(score(50), 100);
  near(score(45), 81.8181818, 1e-6);
  assert.deepEqual(formatSplit(49.26), ['49.3', '50.7']);
  const r = { 1: { split: 50 }, 3: { split: 45 }, 4: { split: 40 } };
  assert.equal(summary(r, 4).streak, 2);
  assert.equal(summary(r, 5).streak, 2);
  assert.equal(summary(r, 6).streak, 0);
  assert.equal(summary({}, 1).average, 0);
  assert.equal(shareText(4, 45), 'One Cut No. 4 ✂️\n45.0 | 55.0\nScore 81.8');
});
