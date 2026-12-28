import { clip, normal, share, shift, trueHalf } from './geometry.js';
import { dailyShape, puzzleNumber } from './puzzle.js';
import { formatSplit, score, shareText, summary, verdict } from './stats.js';

const KEY = 'one-cut:v1';
const $ = (id) => document.getElementById(id);
const board = $('board');

let number;
let poly;
let line = null;
let phase; // 'play', 'cutting' or 'done'
let results = load();

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(results));
  } catch {
    // Storage is blocked or full: today's result still shows, but won't be remembered.
  }
}

function start() {
  number = puzzleNumber();
  poly = dailyShape(number);
  line = null;
  $('number').textContent = `No. ${number}`;
  $('copy').hidden = true;
  $('share').textContent = 'Copy result';
  if (results[number]) {
    line = results[number].line;
    finish();
  } else {
    phase = 'play';
    $('shape').innerHTML = paper('a');
    show();
    drawLine();
  }
}

function show() {
  board.classList.toggle('done', phase === 'done');
  $('play').hidden = phase === 'done';
  $('result').hidden = phase !== 'done';
}

// ---- Drawing

const path = (points) => `M${points.map((p) => p.map((v) => v.toFixed(3)).join(' ')).join('L')}Z`;
const paper = (side, clipTo = '') =>
  `<path class="under" transform="translate(1 1.6)" ${clipTo} d="${path(poly)}"/><path class="paper ${side}" ${clipTo} d="${path(poly)}"/>`;

// The line carried on past both edges of the board.
function across([x1, y1, x2, y2]) {
  const k = 200 / Math.hypot(x2 - x1, y2 - y1);
  const [dx, dy] = [(x2 - x1) * k, (y2 - y1) * k];
  return [x1 - dx, y1 - dy, x2 + dx, y2 + dy];
}
const segment = ([x1, y1, x2, y2], cls) =>
  `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;

function drawLine() {
  $('line').innerHTML = line
    ? segment(across(line), 'guide') +
      `<circle class="grip" cx="${line[0]}" cy="${line[1]}" r="2.2"/>` +
      `<circle class="grip" cx="${line[2]}" cy="${line[3]}" r="2.2"/>`
    : '';
  const side = line ? share(poly, line) : 0;
  $('cut').disabled = phase !== 'play' || side < 0.01 || side > 99.99;
}

// ---- Drawing the line by hand

const GRAB = 28; // px around a grip that counts as grabbing it
let drag = null;

function toBoard(event) {
  const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(board.getScreenCTM().inverse());
  return [p.x, p.y].map((v) => Math.min(97, Math.max(3, v)));
}

// Take focus for the arrow keys, but without the focus ring a mouse or finger doesn't need.
board.addEventListener('mousedown', (event) => {
  event.preventDefault();
  board.focus({ focusVisible: false, preventScroll: true });
});

board.addEventListener('pointerdown', (event) => {
  if (phase !== 'play' || drag || event.button !== 0) return;
  board.setPointerCapture(event.pointerId);
  const p = toBoard(event);
  drag = { id: event.pointerId, fixed: p, before: line };
  if (line) {
    const reach = (GRAB * 100) / board.getBoundingClientRect().width;
    const ends = [line.slice(0, 2), line.slice(2)];
    const [d0, d1] = ends.map((e) => Math.hypot(e[0] - p[0], e[1] - p[1]));
    if (Math.min(d0, d1) < reach) drag.fixed = d0 < d1 ? ends[1] : ends[0];
  }
});

board.addEventListener('pointermove', (event) => {
  if (event.pointerId !== drag?.id || phase !== 'play') return;
  const p = toBoard(event);
  // Too short to have a clear direction, such as a tap: keep the line there was.
  const long = Math.hypot(p[0] - drag.fixed[0], p[1] - drag.fixed[1]) > 6;
  line = long ? [...drag.fixed, ...p] : drag.before;
  drawLine();
});

for (const type of ['pointerup', 'pointercancel']) {
  board.addEventListener(type, (event) => {
    if (event.pointerId === drag?.id) drag = null;
  });
}

board.addEventListener('keydown', (event) => {
  if (phase !== 'play' || drag || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === 'Enter') {
    if (!$('cut').disabled) cut();
    return;
  }
  const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
  if (!move) return;
  event.preventDefault();
  if (!line) {
    line = [5, 50, 95, 50];
  } else {
    let next;
    if (event.shiftKey) {
      const [x1, y1, x2, y2] = line;
      const [cx, cy] = [(x1 + x2) / 2, (y1 + y2) / 2];
      const half = Math.hypot(x2 - x1, y2 - y1) / 2;
      const angle = Math.atan2(y2 - y1, x2 - x1) + ((move[0] || move[1]) * Math.PI) / 180;
      const [dx, dy] = [Math.cos(angle) * half, Math.sin(angle) * half];
      next = [cx - dx, cy - dy, cx + dx, cy + dy];
    } else {
      next = shift(line, move[0] / 2, move[1] / 2);
    }
    const [mx, my] = [(next[0] + next[2]) / 2, (next[1] + next[3]) / 2];
    if (Math.min(mx, my) >= 5 && Math.max(mx, my) <= 95) line = next;
  }
  drawLine();
});

// ---- The cut

const SCISSORS =
  '<path class="scissors" d="M4 0 -5 3.2M4 0 -5 -3.2"/><circle class="scissors" cx="-7" cy="4" r="2"/><circle class="scissors" cx="-7" cy="-4" r="2"/>';

function cut() {
  drag = null;
  const side = share(poly, line);
  results[number] = { line, split: Math.min(side, 100 - side) };
  save();
  phase = 'cutting';
  $('cut').disabled = true;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();

  const [x1, y1, x2, y2] = line;
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const [ux, uy] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
  // From just before the shape to just past it, measured along the line.
  const along = poly.map(([x, y]) => (x - x1) * ux + (y - y1) * uy);
  const from = Math.min(...along) - 4;
  const to = Math.max(...along) + 4;
  let began;
  requestAnimationFrame(function frame(now) {
    began ??= now;
    const t = Math.min(1, (now - began) / 700);
    const d = from + (to - from) * t;
    const [x, y] = [x1 + ux * d, y1 + uy * d];
    $('line').innerHTML =
      segment([x1 + ux * from, y1 + uy * from, x, y], 'slit') +
      `<g transform="translate(${x} ${y}) rotate(${angle})">${SCISSORS}</g>`;
    if (t < 1) requestAnimationFrame(frame);
    else finish();
  });
}

function finish() {
  phase = 'done';
  const { split } = results[number];
  const [nx, ny] = normal(line);
  const half = trueHalf(poly, line);
  const missed = 50 - split >= 0.05;
  const [x1, y1, x2, y2] = across(line);
  const big = share(poly, line) > 50 ? 1 : -1;

  $('line').innerHTML = '';
  $('shape').innerHTML = [1, -1]
    .map((sign, i) => {
      // Everything on this side of the line.
      const [fx, fy] = [nx * sign * 200, ny * sign * 200];
      const region = path([[x1, y1], [x2, y2], [x2 + fx, y2 + fy], [x1 + fx, y1 + fy]]);
      const mark = missed && sign === big
        ? `<clipPath id="big"><path d="${path(clip(poly, line, sign))}"/></clipPath><g clip-path="url(#big)">${segment(across(half), 'half')}</g>`
        : '';
      const mask = `<clipPath id="side${i}"><path d="${region}"/></clipPath>`;
      return `<g class="piece">${mask}${paper(sign === big ? 'b' : 'a', `clip-path="url(#side${i})"`)}${mark}</g>`;
    })
    .join('');
  // Read the layout once so that moving the pieces apart is animated.
  board.getBoundingClientRect();
  [...$('shape').children].forEach((g, i) => {
    const d = i ? -2.5 : 2.5;
    g.style.transform = `translate(${nx * d}px, ${ny * d}px)`;
  });

  const [small, large] = formatSplit(split);
  $('small').textContent = small;
  $('small').className = 'a';
  $('large').textContent = large;
  $('large').className = 'b';
  $('verdict').textContent = verdict(split);
  $('score').textContent = `Score ${score(split).toFixed(1)}.`;
  $('hint').textContent = missed ? 'The dashes show the true half at your angle.' : 'You can’t cut it finer.';

  const s = summary(results, number);
  $('stats').innerHTML = [
    ['Played', s.played],
    ['Streak', s.streak],
    ['Average', s.average.toFixed(1)],
    ['Best', s.best.toFixed(1)],
  ].map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('');
  show();
  tick();
}

$('cut').addEventListener('click', cut);

$('share').addEventListener('click', async () => {
  // Inside someone else's frame the address isn't one a friend could open.
  const url = window === window.top && location.protocol.startsWith('http') ? location.href : '';
  const text = shareText(number, results[number].split, url);
  try {
    await navigator.clipboard.writeText(text);
    $('share').textContent = 'Copied';
    setTimeout(() => ($('share').textContent = 'Copy result'), 2000);
  } catch {
    $('copy').value = text;
    $('copy').hidden = false;
    $('copy').select();
  }
});

// ---- The clock

function tick() {
  if (puzzleNumber() !== number && phase !== 'cutting' && !drag) return start();
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const s = Math.max(0, Math.ceil((midnight - now) / 1000));
  $('next').textContent = [s / 3600, (s / 60) % 60, s % 60]
    .map((v) => String(Math.floor(v)).padStart(2, '0'))
    .join(':');
}

start();
setInterval(tick, 1000);
