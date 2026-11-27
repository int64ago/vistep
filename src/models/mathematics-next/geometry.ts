import type { Point } from './calculus';

export type Vec = readonly [number, number, number];
export const tau = 2 * Math.PI;
export const det = (a: Point, b: Point) => a[0] * b[1] - a[1] * b[0];
export const difference = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
export const scale = (v: Point, factor: number): Point => [v[0] * factor, v[1] * factor];
export const distance = (a: Point, b: Point) => Math.hypot(...difference(a, b));

export const roots = (n: number): Point[] =>
  Array.from({ length: n }, (_, i) => [Math.cos((tau * i) / n), Math.sin((tau * i) / n)]);

export const determinantEdges = (stretch: number): [Point, Point] => [
  [1, 0.2],
  [0.6, stretch + 0.12],
];

export function powerDirection(angle: number, iterations: number): Point {
  if (angle === 90) return [0, 1];
  const a = (angle * Math.PI) / 180;
  const x = Math.cos(a),
    y = Math.sin(a) * 0.55 ** iterations;
  return scale([x, y], 1 / Math.hypot(x, y));
}

export const vertices: [Point, Point, Point] = [
  [-1.22, -0.58],
  [1.18, -0.58],
  [-0.3, 1.04],
];
export function barycentric(p: Point) {
  const [a, b, c] = vertices;
  const total = det(difference(b, a), difference(c, a));
  return [
    det(difference(b, p), difference(c, p)) / total,
    det(difference(c, p), difference(a, p)) / total,
    det(difference(a, p), difference(b, p)) / total,
  ];
}
export const barycentricProbe = (t: number): Point => [-0.32 + 0.38 * t, 0.82 - 1.4 * t];

export function stereoProjection(deg: number) {
  const angle = (deg * Math.PI) / 180;
  const sphere: Point = [Math.sin(angle), Math.cos(angle)];
  const projected = deg === 0 ? Infinity : 1 / Math.tan(angle / 2);
  return { sphere, projected };
}

export const spherePoint = (lat: number, lon: number): Vec => [
  Math.cos(lat) * Math.sin(lon),
  Math.cos(lat) * Math.cos(lon),
  Math.sin(lat),
];
export const dot3 = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const centralAngle = (a: Vec, b: Vec) => Math.acos(Math.max(-1, Math.min(1, dot3(a, b))));
export function greatArc(a: Vec, b: Vec, t: number): Vec {
  const angle = centralAngle(a, b);
  if (angle < 1e-9) return a;
  const weightA = Math.sin((1 - t) * angle) / Math.sin(angle);
  const weightB = Math.sin(t * angle) / Math.sin(angle);
  return [
    a[0] * weightA + b[0] * weightB,
    a[1] * weightA + b[1] * weightB,
    a[2] * weightA + b[2] * weightB,
  ];
}
export function sphericalRoute(degrees: number) {
  const latitude = (38 * Math.PI) / 180;
  const halfLongitude = (degrees * Math.PI) / 360;
  const start = spherePoint(latitude, -halfLongitude);
  const end = spherePoint(latitude, halfLongitude);
  return {
    start,
    end,
    latitude,
    halfLongitude,
    greatLength: centralAngle(start, end),
    parallelLength: 2 * halfLongitude * Math.cos(latitude),
  };
}

export function coneSection(tilt: number, t: number): Vec | null {
  const delta = 1 - tilt * Math.cos(t);
  if (Math.abs(delta) < 1e-8) return null;
  const z = 1 / delta;
  return [z * Math.cos(t), z * Math.sin(t), z];
}

export const projectiveMarks = [-1.2, -0.4, 0.4, 1.2] as const;
export function projectiveRuler(x: number, tilt: number): Point {
  const factor = 1.75 / (1 - tilt * x);
  return [factor * x, factor];
}
export const crossRatio = ([a, b, c, d]: readonly number[]) =>
  ((c - a) * (d - b)) / ((c - b) * (d - a));

export function napoleonTriangle(top: Point) {
  const triangle: [Point, Point, Point] = [[-0.9, -0.33], [0.9, -0.33], top];
  const exterior = triangle.map((start, i) => {
    const end = triangle[(i + 1) % 3];
    const [dx, dy] = difference(end, start);
    const tip: Point = [
      (start[0] + end[0] + dy * Math.sqrt(3)) / 2,
      (start[1] + end[1] - dx * Math.sqrt(3)) / 2,
    ];
    const center: Point = [(start[0] + end[0] + tip[0]) / 3, (start[1] + end[1] + tip[1]) / 3];
    return { start, end, tip, center };
  });
  return { triangle, exterior };
}
