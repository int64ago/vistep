// All image coordinates refer to pixel centres. Amplitudes and gray values use
// dimensionless teaching scales unless a function explicitly specifies dB.
export const list = <T>(n: number, item: (i: number) => T): T[] =>
  Array.from({ length: n }, (_, i) => item(i));
export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const tau = 2 * Math.PI;
export const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);
const windowedMagnitude = (samples: number[], k: number, length = samples.length) => {
  let re = 0,
    im = 0;
  samples.forEach((v, j) => {
    re += v * Math.cos((tau * k * j) / length);
    im -= v * Math.sin((tau * k * j) / length);
  });
  return Math.hypot(re, im);
};
export function spectrum(cycles: number, hann: boolean) {
  const n = 64;
  const weights = list(n, (j) => (hann ? 0.5 - 0.5 * Math.cos((tau * j) / n) : 1));
  const wave = weights.map((w, j) => w * Math.sin((tau * cycles * j) / n));
  const bins = list(27, (k) => (windowedMagnitude(wave, k) * 2) / sum(weights));
  return { wave, bins };
}
const chirp = (n: number) => Math.sin(tau * (0.035 * n + 0.00054 * n * n));
const spectrogramCache = new Map<number, number[][]>();
export function spectrogram(size: number) {
  const width = Math.round(clamp(size, 8, 64));
  if (spectrogramCache.has(width)) return spectrogramCache.get(width)!;
  const weights = list(width, (i) => 0.5 - 0.5 * Math.cos((tau * i) / (width - 1)));
  const gain = sum(weights);
  const columns = list(47, (col) => {
    const samples = weights.map((w, j) => w * chirp(32 + col * 4 + j - (width - 1) / 2));
    return list(26, (k) => ((2 * windowedMagnitude(samples, k, 64)) / gain) ** 2);
  });
  spectrogramCache.set(width, columns);
  return columns;
}
export function correlation(lag: number) {
  const pulse = [0, 0.15, 0.8, 1, 0.34, -0.47, -0.75, -0.25, 0.24, 0.35, 0.1, 0];
  const probe = (i: number) => pulse[i - 7] ?? 0;
  const echo = list(57, (i) => 0.68 * probe(i - 13) + 0.065 * Math.sin(1.3 * i));
  const score = (shift: number) => sum(echo.map((v, i) => v * probe(i - shift)));
  return {
    echo,
    shifted: list(57, (i) => probe(i - Math.round(lag))),
    scores: list(27, score),
    score: score(Math.round(lag)),
  };
}
export function comb(delayMs: number, frequency: number) {
  const phase = (tau * frequency * delayMs) / 1000;
  return { gain: Math.abs(Math.cos(phase / 2)), phase };
}
export function medianRow(radius: number) {
  const original = list(65, (i) =>
    (i > 29 && i < 51) || i === 17 || i === 18 || i === 19 ? 0.8 : 0.24,
  );
  const row = original.map((v, i) => ([9, 38].includes(i) ? (i === 9 ? 1 : 0) : v));
  const r = Math.round(clamp(radius, 0, 5));
  return {
    row,
    filtered: row.map(
      (_, i) =>
        list(2 * r + 1, (j) => row[clamp(i + j - r, 0, row.length - 1)]).sort((a, b) => a - b)[r],
    ),
  };
}
export const width = 26,
  height = 16;
export const pixels = (fn: (x: number, y: number) => number) =>
  list(width * height, (i) => fn(i % width, Math.floor(i / width)));
const speckle = (x: number, y: number) => Math.sin(18 * x + 3 * y) * Math.cos(7 * y + x);
export const landscape = pixels((x, y) => {
  const ridge = 7.7 + 2.2 * Math.cos((x + 2) * 0.34) + 0.9 * Math.sin(x * 0.73);
  const second = 10.1 + 2.6 * Math.sin(x * 0.29);
  return Math.round(
    clamp(
      0.43 +
        (y > ridge ? 0.062 : 0) -
        (y > second ? 0.095 : 0) +
        ((x - 19) ** 2 + (y - 3) ** 2 < 5 ? 0.09 : 0) +
        0.018 * speckle(x, y),
    ) * 255,
  );
});
export function histogram(image: number[]) {
  const counts = Array<number>(256).fill(0);
  image.forEach((v) => counts[clamp(Math.round(v), 0, 255)]++);
  return counts;
}
export function equalize(input: number[], blend: number) {
  const h = histogram(input);
  let running = 0;
  const cdf = h.map((c) => (running += c)),
    first = cdf.find((v) => v > 0) ?? 0;
  return input.map((v) =>
    Math.round(
      v +
        clamp(blend) *
          (input.length === first ? 0 : (255 * (cdf[v] - first)) / (input.length - first) - v),
    ),
  );
}
export const beadImage = pixels((x, y) => {
  const bead = [
    [5, 5, 3.4],
    [12, 11, 3.6],
    [20, 5, 3.8],
  ].some(([a, b, r]) => Math.hypot(x - a, y - b) < r);
  return Math.round((bead ? 145 : 58) + 1.6 * x + 17 * speckle(x, y));
});
export function otsu(input: number[]) {
  const bins = histogram(input),
    n = input.length,
    total = sum(input);
  let leftCount = 0,
    leftSum = 0,
    max = -1,
    best = 0;
  const scores = bins.map((c, t) => {
    leftCount += c;
    leftSum += c * t;
    const right = n - leftCount;
    const score =
      !leftCount || !right
        ? 0
        : ((leftCount * right) / n ** 2) * (leftSum / leftCount - (total - leftSum) / right) ** 2;
    if (score > max) {
      max = score;
      best = t;
    }
    return score;
  });
  return { scores, best };
}
const sticker = (x: number, y: number) =>
  (x >= 2 && x <= 6 && y >= 2 && y <= 6) ||
  (x >= 7 && x <= 10 && y >= 7 && y <= 10) ||
  (x >= 11 && x <= 15 && y >= 3 && y <= 6) ||
  (x >= 17 && x <= 22 && y >= 9 && y <= 13);
export function components(diagonal: boolean) {
  const labels = pixels(() => 0);
  let count = 0;
  for (let i = 0; i < labels.length; i++) {
    if (labels[i] || !sticker(i % width, Math.floor(i / width))) continue;
    const queue = [i];
    labels[i] = ++count;
    for (let j = 0; j < queue.length; j++) {
      const x = queue[j] % width,
        y = Math.floor(queue[j] / width);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!diagonal && Math.abs(dx) + Math.abs(dy) !== 1) continue;
          const a = x + dx,
            b = y + dy,
            k = b * width + a;
          if (a >= 0 && a < width && b >= 0 && b < height && !labels[k] && sticker(a, b)) {
            labels[k] = count;
            queue.push(k);
          }
        }
    }
  }
  return { labels, count };
}
export const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const dotOn = (x: number, y: number, light: number) =>
  light > (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
export const blend = (a: number, b: number, t: number) => a + (b - a) * t;
export const sourceOver = (source: number[], back: number[], alpha: number) =>
  source.map((v, i) => blend(back[i], v, alpha));
export const encodeSRGB = (v: number) =>
  v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
export const decodeSRGB = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export function bilinear(u: number, v: number) {
  const weights = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v];
  return { weights, value: sum(weights.map((w, i) => w * [0.08, 0.94, 0.73, 0.2][i])) };
}
export function sobel(angle: number) {
  const a = (angle * Math.PI) / 180;
  const field = pixels((x, y) => clamp((x - 12.5) * Math.cos(a) + (y - 7.5) * Math.sin(a) + 0.5));
  const at = (x: number, y: number) =>
    field[clamp(y, 0, height - 1) * width + clamp(x, 0, width - 1)];
  const gx = pixels(
    (x, y) =>
      [-1, 0, 1].reduce(
        (s, d) => s + (d === 0 ? 2 : 1) * (at(x + 1, y + d) - at(x - 1, y + d)),
        0,
      ) / 4,
  );
  const gy = pixels(
    (x, y) =>
      [-1, 0, 1].reduce(
        (s, d) => s + (d === 0 ? 2 : 1) * (at(x + d, y + 1) - at(x + d, y - 1)),
        0,
      ) / 4,
  );
  return { field, gx, gy };
}
export function unsharp(amount: number) {
  const input = list(73, (i) => 0.27 + 0.43 * clamp((i - 29) / 8));
  const weights = [1, 4, 6, 4, 1],
    smooth = input.map(
      (_, i) => sum(weights.map((w, j) => w * input[clamp(i + 2 * (j - 2), 0, 72)])) / 16,
    );
  return { input, smooth, output: input.map((v, i) => v + amount * (v - smooth[i])) };
}
export function quantize(v: number, bits: number) {
  const levels = 2 ** Math.round(clamp(bits, 1, 8));
  return (2 * Math.round(((clamp(v, -1, 1) + 1) * (levels - 1)) / 2)) / (levels - 1) - 1;
}
export const compress = (input: number, ratio: number, threshold = -18) =>
  input <= threshold ? input : threshold + (input - threshold) / ratio;
export const ink = (x: number, y: number) =>
  (x >= 2 && x < 11 && y >= 3 && y <= 12) ||
  (x >= 16 && x < 24 && y >= 2 && y <= 13) ||
  (x >= 10 && x <= 16 && Math.abs(y - 8) <= 1);
export function erode(radius: number) {
  const r = Math.round(clamp(radius, 0, 3));
  const output = pixels((x, y) => {
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (!ink(x + a, y + b)) return 0;
    return 1;
  });
  return output;
}
