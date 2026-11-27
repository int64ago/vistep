import type { Point } from './calculus';
import type { Vec } from './geometry';

export function logisticOrbit(rate: number, start: number, steps: number) {
  const values = [start];
  for (let i = 0; i < steps; i++) values.push(rate * values[i] * (1 - values[i]));
  return values;
}

export const logisticMin = 2.6;
export const logisticMax = 3.96;
export const logisticBifurcation = Array.from({ length: 108 }, (_, i) => {
  const rate = logisticMin + ((logisticMax - logisticMin) * i) / 107;
  return { rate, tail: logisticOrbit(rate, 0.31, 600).slice(-36) };
});

export function rotationOrbits(steps: number) {
  const golden = (Math.sqrt(5) - 1) / 2;
  return {
    rational: Array.from({ length: steps + 1 }, (_, i) => ((2 * i) % 7) / 7),
    irrational: Array.from({ length: steps + 1 }, (_, i) => (golden * i) % 1),
  };
}

export function bake([x, y]: Point): Point {
  const half = x < 0.5 ? 0 : 1;
  return [2 * x - half, (y + half) / 2];
}
export function bakerPiece([x, y]: Point, half: 0 | 1, stage: number): Point {
  if (stage <= 1) return [x * (1 + stage), y / (1 + stage)];
  const shift = Math.max(0, 2 * stage - 3) * half;
  const raise = Math.min(1, 2 * (stage - 1)) * half * 0.5;
  return [x * 2 - shift, y * 0.5 + raise];
}

export const bistableRate = (x: number) => x * (1 - x * x);
export function bistableFlow(x: number, t: number) {
  return x / Math.sqrt(x * x + (1 - x * x) * Math.exp(-2 * t));
}

export const predatorPreyRate = ([prey, predator]: Point): Point => [
  prey * (1 - predator),
  predator * (prey - 1),
];
export const predatorPreyInvariant = ([prey, predator]: Point) =>
  prey + predator - Math.log(prey) - Math.log(predator);

export function predatorPreyOrbit(start: Point, duration: number, sampleStep = 0.025) {
  const combine = (p: Point, d: Point, step: number): Point => [
    p[0] + step * d[0],
    p[1] + step * d[1],
  ];
  const points: Point[] = [start];
  for (let time = 0; time < duration - 1e-10; time += sampleStep) {
    const h = Math.min(sampleStep, duration - time);
    const p = points[points.length - 1];
    const a = predatorPreyRate(p);
    const b = predatorPreyRate(combine(p, a, h / 2));
    const c = predatorPreyRate(combine(p, b, h / 2));
    const d = predatorPreyRate(combine(p, c, h));
    const weighted: Point = [a[0] + 2 * b[0] + 2 * c[0] + d[0], a[1] + 2 * b[1] + 2 * c[1] + d[1]];
    points.push(combine(p, weighted, h / 6));
  }
  return points;
}

export function modularProducts(multiplier: number, modulus = 12) {
  const products = Array.from({ length: modulus }, (_, i) => (i * multiplier) % modulus);
  const targetCounts = Array.from(
    { length: modulus },
    (_, j) => products.filter((p) => p === j).length,
  );
  return { products, targetCounts, distinct: targetCounts.filter(Boolean).length };
}

export function sqrtTwoConvergents(count: number) {
  let previousNumerator = 1;
  let previousDenominator = 0;
  let numerator = 1;
  let denominator = 1;
  const approximations = [];
  for (let i = 0; i < count; i++) {
    approximations.push({ numerator, denominator, error: numerator / denominator - Math.SQRT2 });
    [previousNumerator, numerator] = [numerator, 2 * numerator + previousNumerator];
    [previousDenominator, denominator] = [denominator, 2 * denominator + previousDenominator];
  }
  return approximations;
}

export const bandHalfWidth = 0.29;
export function mobiusPoint(angle: number, side: number): Vec {
  const radius = 1 + side * Math.cos(angle / 2);
  return [radius * Math.cos(angle), radius * Math.sin(angle), side * Math.sin(angle / 2)];
}
