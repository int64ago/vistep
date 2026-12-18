/** Planar coordinates use x right, y up; angles are counterclockwise radians. */
export type Point = [number, number];
export const rad = (degrees: number) => (degrees * Math.PI) / 180;
export const point = (angle: number, length = 1): Point => [
  Math.cos(angle) * length,
  Math.sin(angle) * length,
];
export const plus = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]];
export const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
export const times = (a: Point, n: number): Point => [a[0] * n, a[1] * n];
export const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1];
export const cross = (a: Point, b: Point) => a[0] * b[1] - a[1] * b[0];
export const norm = (a: Point) => Math.hypot(...a);
export const rotate = (a: Point, t: number): Point => [
  Math.cos(t) * a[0] - Math.sin(t) * a[1],
  Math.sin(t) * a[0] + Math.cos(t) * a[1],
];
export function sample<T>(count: number, fn: (t: number) => T): T[] {
  return Array.from({ length: count + 1 }, (_, i) => fn(i / count));
}
export function drivePose(left: number, right: number, width: number, time: number) {
  const speed = (left + right) / 2,
    turn = (right - left) / width,
    heading = turn * time;
  const half = heading / 2;
  const distance = speed * time * (Math.abs(half) < 1e-9 ? 1 : Math.sin(half) / half);
  const center = point(half, distance);
  const offset = point(heading + Math.PI / 2, width / 2);
  return { center, heading, turn, left: plus(center, offset), right: minus(center, offset) };
}
export function omniProjection(direction: number) {
  const axes = [0, 120, 240].map((a) => point(rad(a)));
  const velocity = point(rad(direction));
  return { velocity, axes, speeds: axes.map((axis) => dot(axis, velocity)) };
}
/** Actual two-circle intersections. Unreachable targets must not be drawn as valid solutions. */
export function elbows(target: Point, l1 = 1.1, l2 = 0.8): Point[] {
  const d = norm(target);
  if (d === 0 || d > l1 + l2 + 1e-10 || d < Math.abs(l1 - l2) - 1e-10) return [];
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
    height = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  const base = times(target, along / d),
    off: Point = [(-target[1] * height) / d, (target[0] * height) / d];
  return height < 1e-7 ? [base] : [plus(base, off), minus(base, off)];
}
export function jacobian(elbowAngle: number, shoulderAngle = 20) {
  const elbow = point(rad(shoulderAngle)),
    wristLink = point(rad(shoulderAngle + elbowAngle), 0.75);
  const tip = plus(elbow, wristLink);
  const col1: Point = [-tip[1], tip[0]],
    col2: Point = [-wristLink[1], wristLink[0]];
  return { elbow, tip, col1, col2, det: cross(col1, col2) };
}
export function velocityEllipse(q: number) {
  const arm = jacobian(q);
  const velocity = (angle: number) =>
    plus(times(arm.col1, Math.cos(angle)), times(arm.col2, Math.sin(angle)));
  return { ...arm, velocity, outline: sample(96, (t) => velocity(t * 2 * Math.PI)) };
}
export function externalTorques(angle: number) {
  const arm = jacobian(70),
    force = point(rad(angle));
  const moments = [dot(arm.col1, force), dot(arm.col2, force)];
  const feet = ([[0, 0], arm.elbow] as Point[]).map((j) =>
    plus(arm.tip, times(force, dot(minus(j, arm.tip), force))),
  );
  return { ...arm, force, moments, feet };
}
export function redundantPose(orientation: number) {
  const tip: Point = [1.1, 0.6],
    wrist = minus(tip, point(rad(orientation), 0.5)),
    elbow = elbows(wrist, 1, 1)[0];
  return { tip, wrist, elbow };
}
export function composedFrames(degrees: number) {
  const initial: Point = [0.32, 0.34],
    offset: Point = [1, 0],
    a = rad(degrees);
  const rotated = rotate(initial, a),
    shifted = plus(initial, offset);
  return {
    initial,
    rotated,
    shifted,
    rotateThenShift: plus(rotated, offset),
    shiftThenRotate: rotate(shifted, a),
  };
}
export function timeLaws(t: number) {
  return {
    cubic: { s: t * t * (3 - 2 * t), v: 6 * t * (1 - t), a: 6 - 12 * t },
    quintic: {
      s: t ** 3 * (10 - 15 * t + 6 * t * t),
      v: 30 * t * t * (1 - t) ** 2,
      a: 60 * t * (1 - t) * (1 - 2 * t),
    },
  };
}
export function travelProfile(d: number, cap = 1.2, a = 1) {
  const peak = Math.min(cap, Math.sqrt(a * d)),
    ramp = peak / a,
    cruise = peak === 0 ? 0 : Math.max(0, (d - (peak * peak) / a) / peak);
  const duration = 2 * ramp + cruise;
  const velocity = (t: number) => Math.max(0, Math.min(peak, a * t, a * (duration - t)));
  const distance = (t: number) =>
    t < ramp
      ? 0.5 * a * t * t
      : t <= ramp + cruise
        ? 0.5 * peak * ramp + peak * (t - ramp)
        : d - 0.5 * a * (duration - Math.min(t, duration)) ** 2;
  return { peak, ramp, cruise, duration, velocity, distance };
}
export function centerCorridor(radius: number) {
  const post = 0.42,
    inflated = radius + post;
  return { radius, post, inflated, clearance: 2 - 2 * inflated, open: inflated < 1 };
}
export function potential(x: number, y: number) {
  return (x * x - 1) ** 2 + 0.35 * (x ** 3 / 3 - x) + 0.6 * y * y;
}
export function potentialTrace(start: number) {
  const dt = 0.022,
    points: Point[] = [[start, 0.7]];
  for (let i = 0; i < 250; i++) {
    const [x, y] = points[i];
    points.push([x - dt * (x * x - 1) * (4 * x + 0.35), y - dt * 1.2 * y]);
  }
  return points;
}
export function odometer(bias: number, nominal: number) {
  return drivePose(1, 1 + bias / 100, 0.5, nominal);
}
export function liftResponse(gain: number, time: number) {
  const equilibrium = 1 - 0.2 / gain;
  return { equilibrium, height: equilibrium * (1 - Math.exp(-gain * time)), error: 0.2 / gain };
}
export function piTrace(conditional: boolean) {
  const data: { t: number; x: number; integral: number; u: number; target: number }[] = [];
  let x = 0,
    integral = 0;
  for (let i = 0; i <= 900; i++) {
    const t = i * 0.01,
      target = i < 300 ? 3 : 0.35,
      error = target - x,
      raw = 1.35 * error + integral;
    const u = Math.max(-1, Math.min(1, raw));
    data.push({ t, x, integral, u, target });
    if (!conditional || (raw - u) * error <= 0) integral += 0.01 * error;
    x += 0.01 * (u - x);
  }
  return data;
}
export function gravityArm(angle: number) {
  const end = point(rad(angle), 0.8),
    moment = 9.81 * end[0];
  return { end, moment };
}
export function pursuit(lookahead: number) {
  const offset = 0.6,
    target: Point = [Math.sqrt(lookahead ** 2 - offset ** 2), offset];
  const curvature = (2 * offset) / lookahead ** 2,
    radius = 1 / curvature;
  const angle = 2 * Math.atan2(target[1], target[0]);
  const arc = sample(
    72,
    (t) => [radius * Math.sin(t * angle), 2 * radius * Math.sin((t * angle) / 2) ** 2] as Point,
  );
  return { target, curvature, radius, arc };
}
