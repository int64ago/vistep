// The models return exact counts where available. Seeded examples always replay identically.
const boundedInteger = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, Math.round(Number.isFinite(value) ? value : min)));
export const sequence = (n: number) => Array.from({ length: n }, (_, i) => i);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const average = (xs: number[]) => sum(xs) / xs.length;

export function birthday(n: number) {
  const count = boundedInteger(n, 1, 366);
  const distinct = sequence(count).reduce((p, k) => (p * (365 - k)) / 365, 1);
  return { count, distinct, pairs: (count * (count - 1)) / 2, match: 1 - distinct };
}

export function coupons(n: number, owned: number) {
  const types = boundedInteger(n, 1, 32);
  const collected = boundedInteger(owned, 0, types);
  const stages = sequence(types).map((k) => types / (types - k));
  return {
    types,
    collected,
    fresh: (types - collected) / types,
    stages,
    total: sum(stages),
    remaining: sum(stages.slice(collected)),
  };
}

export function doors(n: number, prize: number) {
  const count = boundedInteger(n, 3, 9);
  const winner = boundedInteger(prize, 0, count - 1);
  const other = winner === 0 ? count - 1 : winner;
  // A knowledgeable host opens every unchosen empty door except the one kept for switching.
  return {
    count,
    winner,
    other,
    opened: sequence(count).filter((i) => i !== 0 && i !== other),
    stay: 1 / count,
    swap: (count - 1) / count,
  };
}

const factorial = (n: number) => sequence(n).reduce((p, i) => p * (i + 1), 1);
export function hats(n: number, rank: number) {
  const count = boundedInteger(n, 1, 8);
  const factorialN = factorial(count);
  let ordinal = boundedInteger(rank, 0, factorialN - 1);
  const available = sequence(count);
  const destinations = sequence(count).map((i) => {
    const block = factorial(count - i - 1);
    const pos = Math.floor(ordinal / block);
    ordinal %= block;
    return available.splice(pos, 1)[0];
  });
  const ds = [1, 0];
  for (let k = 2; k <= count; k++) ds.push((k - 1) * (ds[k - 1] + ds[k - 2]));
  return {
    destinations,
    count,
    total: factorialN,
    avoid: ds[count],
    matches: destinations.filter((j, i) => i === j).length,
  };
}

export function dice(target: number) {
  const total = boundedInteger(target, 2, 12);
  const cells = sequence(36).map((i) => {
    const a = (i % 6) + 1,
      b = Math.floor(i / 6) + 1;
    return { a, b, match: a + b === total };
  });
  return { total, cells, ways: cells.filter((c) => c.match).length };
}

function choose(n: number, k: number) {
  if (k < 0 || k > n) return 0;
  return sequence(Math.min(k, n - k)).reduce((p, i) => (p * (n - i)) / (i + 1), 1);
}
export function urn(marked: number) {
  const red = boundedInteger(marked, 0, 12),
    sampleSize = 4;
  const pmf = sequence(5).map(
    (k) => (choose(red, k) * choose(12 - red, sampleSize - k)) / choose(12, sampleSize),
  );
  return { red, pmf, none: pmf[0], mean: (sampleSize * red) / 12 };
}

export function inspection(longGap: number) {
  const long = boundedInteger(longGap, 4, 24),
    short = 4,
    cycle = short + long;
  return {
    short,
    long,
    cycle,
    longShare: long / cycle,
    timetable: cycle / 2,
    encountered: (short ** 2 + long ** 2) / cycle,
    wait: (short ** 2 + long ** 2) / (2 * cycle),
  };
}

export function absorbed(start: number, time: number) {
  const position = boundedInteger(start, 0, 8),
    steps = boundedInteger(time, 0, 80);
  let mass = sequence(9).map((i) => Number(i === position));
  for (let n = 0; n < steps; n++) {
    const next = sequence(9).map(() => 0);
    next[0] = mass[0];
    next[8] = mass[8];
    for (let i = 1; i < 8; i++) {
      next[i - 1] += mass[i] / 2;
      next[i + 1] += mass[i] / 2;
    }
    mass = next;
  }
  return { position, mass, steps, upper: position / 8 };
}

export function leading(n: number) {
  const count = boundedInteger(n, 1, 512),
    bins = sequence(9).map(() => 0);
  let power = 1n,
    digit = 1;
  for (let i = 0; i < count; i++) {
    digit = Number(power.toString()[0]);
    bins[digit - 1]++;
    power *= 2n;
  }
  return { count, bins, digit, expected: sequence(9).map((i) => Math.log10((i + 2) / (i + 1))) };
}

export function simpson(hardA: number) {
  const aHard = boundedInteger(hardA, 1, 9),
    bHard = 10 - aHard;
  // Each batch has ten items, of which 9/8 or 4/3 pass depending on line and grade.
  const groups = [
    [
      { n: (10 - aHard) * 10, rate: 0.9 },
      { n: aHard * 10, rate: 0.4 },
    ],
    [
      { n: (10 - bHard) * 10, rate: 0.8 },
      { n: bHard * 10, rate: 0.3 },
    ],
  ];
  const pooled = groups.map((g) => sum(g.map((v) => v.n * v.rate)) / sum(g.map((v) => v.n)));
  return { groups, pooled, aHard };
}

export function centers(outlier: number) {
  const moved = boundedInteger(outlier, 0, 24);
  const values = [2, 3, 4, 4, 5, 6, moved];
  const ordered = [...values].sort((a, b) => a - b);
  return { values, ordered, mean: average(values), median: ordered[3] };
}

export function residuals(slope: number) {
  const xs = [-2, -1, 0, 1, 2],
    ys = [-2, -2, 1, 2, 1];
  const ym = average(ys),
    m = Math.max(-1, Math.min(2, Number.isFinite(slope) ? slope : 0));
  const rows = xs.map((x, i) => {
    const fitted = ym + m * x;
    return { x, y: ys[i], fitted, error: ys[i] - fitted };
  });
  const best = sum(rows.map((r) => r.x * (r.y - ym))) / sum(xs.map((x) => x * x));
  return { rows, m, intercept: ym, best, sse: sum(rows.map((r) => r.error ** 2)) };
}

export function pearson(tilt: number) {
  const tiltValue = Math.max(-1, Math.min(1, Number.isFinite(tilt) ? tilt : 0));
  const xs = sequence(13).map((i) => (i - 6) / 6);
  const ys = xs.map((x) => x * x + tiltValue * x);
  const ym = average(ys);
  const products = xs.map((x, i) => x * (ys[i] - ym));
  return {
    xs,
    ys,
    ym,
    tilt: tiltValue,
    products,
    r: sum(products) / Math.sqrt(sum(xs.map((x) => x * x)) * sum(ys.map((y) => (y - ym) ** 2))),
  };
}

export function lorenz(tokens: number) {
  const extra = boundedInteger(tokens, 0, 40);
  const amounts = [10 - extra / 4, 10 - extra / 4, 10 - extra / 4, 10 - extra / 4, 10 + extra];
  const cumulative = [0];
  for (const value of amounts) cumulative.push(cumulative[cumulative.length - 1] + value / 50);
  const area = 0.1 * sum(sequence(5).map((i) => cumulative[i] + cumulative[i + 1]));
  return { extra, amounts, cumulative, gini: Math.max(0, 1 - 2 * area) };
}

export function empirical(threshold: number) {
  const at = Math.max(0, Math.min(10, Number.isFinite(threshold) ? threshold : 0));
  const data = [1, 2, 2, 2, 4, 5, 7, 7, 9, 9];
  const pass = data.filter((v) => v <= at).length;
  const levels = sequence(11).map((t) => data.filter((v) => v <= t).length / data.length);
  return { data, at, pass, levels };
}

function seeded(i: number) {
  let state = (i + 1) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function bootstrap(replicates: number) {
  const count = boundedInteger(replicates, 1, 128);
  const sample = [2, 3, 4, 5, 6, 10];
  const values = sequence(count).map((i) => {
    const rng = seeded(i + 109);
    const indices = sample.map(() => Math.floor(rng() * sample.length));
    return { indices, avg: average(indices.map((j) => sample[j])) };
  });
  const bins = sequence(17).map(() => 0);
  for (const v of values) bins[Math.min(16, Math.floor((v.avg - 2) * 2))]++;
  return { count, sample, values, bins, last: values[count - 1] };
}
