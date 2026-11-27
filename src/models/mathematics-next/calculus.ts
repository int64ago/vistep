export type Point = readonly [number, number];

export const secantCurve = (x: number) => (x * x) / 2;
export const secantSlope = (h: number) => 1 + h / 2;

export const flow = (t: number) => 1 - t;
export const accumulated = (end: number) => end - (end * end) / 2;

export const quadratureCurve = (x: number) => 0.18 + x * x;
export const quadratureArea = 0.18 + 1 / 3;
export function midpointRule(n: number) {
  const intervals = Array.from({ length: n }, (_, i) => ({
    start: i / n,
    end: (i + 1) / n,
    height: quadratureCurve((i + 0.5) / n),
  }));
  const sum = intervals.reduce((total, bin) => total + (bin.end - bin.start) * bin.height, 0);
  return { intervals, sum, error: quadratureArea - sum };
}

export function sinePolynomial(x: number, degree: number) {
  let term = x;
  let sum = term;
  for (let power = 3; power <= degree; power += 2) {
    term *= -(x * x) / (power * (power - 1));
    sum += term;
  }
  return sum;
}

export const newtonFunction = (x: number) => x ** 3 - 2 * x + 2;
export const newtonGradient = (x: number) => 3 * x * x - 2;
export function newtonOrbit(seed: number, count: number) {
  const points = [seed];
  for (let i = 0; i < count; i++) {
    const x = points[i];
    const gradient = newtonGradient(x);
    if (Math.abs(gradient) < 1e-9) break;
    points.push(x - newtonFunction(x) / gradient);
  }
  return points;
}

export const coolingExact = (t: number) => Math.exp(-t);
export function eulerCooling(n: number) {
  const step = 2 / n;
  const points: Point[] = [[0, 1]];
  for (let i = 0; i < n; i++) points.push([(i + 1) * step, points[i][1] * (1 - step)]);
  return points;
}

export function circleTangent(deg: number) {
  const angle = (deg * Math.PI) / 180;
  const anchor: Point = [Math.cos(angle), Math.sin(angle)];
  const tangent: Point = [-anchor[1], anchor[0]];
  return { anchor, tangent, slope: Math.abs(tangent[0]) < 1e-9 ? null : tangent[1] / tangent[0] };
}

export function powerTail(power: number, end: number) {
  return power === 1 ? Math.log(end) : Math.expm1((1 - power) * Math.log(end)) / (1 - power);
}
