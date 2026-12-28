// split is the smaller side's percentage, 0 to 50.
export const score = (split) => (100 * split) / (100 - split);

export const formatSplit = (split) => {
  const small = split.toFixed(1);
  return [small, (100 - small).toFixed(1)];
};

export function verdict(split) {
  const off = 50 - split;
  if (off < 0.05) return 'Perfect halves';
  if (off < 0.5) return 'Razor sharp';
  if (off < 1.5) return 'So close';
  if (off < 4) return 'A steady hand';
  if (off < 10) return 'A bit lopsided';
  return 'Way off the middle';
}

// results: { [puzzle number]: { line, split } }
export function summary(results, today) {
  const scores = Object.values(results).map((r) => score(r.split));
  let streak = 0;
  for (let n = results[today] ? today : today - 1; results[n]; n--) streak++;
  return {
    played: scores.length,
    streak,
    average: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0,
    best: Math.max(0, ...scores),
  };
}

export function shareText(number, split, url) {
  const text = `One Cut No. ${number} ✂️\n${formatSplit(split).join(' | ')}\nScore ${score(split).toFixed(1)}`;
  return url ? `${text}\n${url}` : text;
}
