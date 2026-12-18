import { describe, expect, it } from 'vitest';
import * as m from './models';
import type { Point } from './models';

const distance = (a: Point, b: Point) => m.norm(m.minus(a, b));
describe('wheels, arms and frames', () => {
  it('drives straight, pivots at a stopped wheel and spins at its midpoint', () => {
    expect(m.drivePose(1, 1, 0.8, 2).center).toEqual([2, 0]);
    expect(distance(m.drivePose(1, 0, 0.8, 2).right, [0, -0.4])).toBeLessThan(1e-12);
    expect(m.norm(m.drivePose(1, -1, 0.8, 2).center)).toBe(0);
  });
  it('projects three drive axes and reconstructs the requested velocity', () => {
    for (const a of [0, 30, 90, 120, 180]) {
      const s = m.omniProjection(a);
      const v = s.axes.reduce<Point>(
        (p, ax, i) => m.plus(p, m.times(ax, (2 * s.speeds[i]) / 3)),
        [0, 0],
      );
      expect(distance(v, s.velocity)).toBeLessThan(1e-12);
    }
    expect(m.omniProjection(90).speeds[0]).toBeCloseTo(0, 12);
  });
  it('distinguishes two, tangent and unreachable inverse solutions', () => {
    for (const d of [0.3, 1.9]) expect(m.elbows([d, 0])).toHaveLength(1);
    for (const d of [0.2, 2]) expect(m.elbows([d, 0])).toHaveLength(0);
    const branches = m.elbows([1.21, 0]);
    expect(branches).toHaveLength(2);
    for (const p of branches) {
      expect(m.norm(p)).toBeCloseTo(1.1, 12);
      expect(distance(p, [1.21, 0])).toBeCloseTo(0.8, 12);
    }
  });
  it('maps velocities and loses the axial direction exactly at extension', () => {
    for (const q of [0, 30, 85]) {
      const s = m.velocityEllipse(q);
      expect(s.det).toBeCloseTo(0.75 * Math.sin(m.rad(q)), 12);
    }
    const s = m.velocityEllipse(0);
    for (const v of s.outline) expect(m.dot(s.tip, v)).toBeCloseTo(0, 12);
  });
  it('recovers torque from a direct cross product at both joints', () => {
    for (const a of [-90, 0, 32, 90, 180]) {
      const s = m.externalTorques(a);
      expect(s.moments[0]).toBeCloseTo(m.cross(s.tip, s.force), 12);
      expect(s.moments[1]).toBeCloseTo(m.cross(m.minus(s.tip, s.elbow), s.force), 12);
    }
    expect(m.externalTorques(90).moments[1]).toBeCloseTo(0, 12);
  });
  it('preserves all link lengths along the null-space self-motion', () => {
    for (let a = -60; a <= 100; a += 5) {
      const s = m.redundantPose(a);
      expect(s.tip).toEqual([1.1, 0.6]);
      expect(m.norm(s.elbow)).toBeCloseTo(1, 12);
      expect(distance(s.wrist, s.elbow)).toBeCloseTo(1, 12);
      expect(distance(s.tip, s.wrist)).toBeCloseTo(0.5, 12);
    }
  });
  it('retains the rotated shift only when translation runs first', () => {
    const a = m.composedFrames(0),
      b = m.composedFrames(90);
    expect(a.rotateThenShift).toEqual(a.shiftThenRotate);
    expect(distance(b.rotateThenShift, b.shiftThenRotate)).toBeCloseTo(Math.SQRT2, 12);
  });
});
describe('trajectories and closed-loop behavior', () => {
  it('matches both endpoint velocities but only the quintic endpoint accelerations', () => {
    for (const t of [0, 1]) {
      const q = m.timeLaws(t);
      expect(q.quintic.s).toBe(t);
      expect(q.cubic.s).toBe(t);
      expect(q.quintic.a).toBeCloseTo(0, 12);
      expect(q.quintic.v).toBe(0);
      expect(q.cubic.v).toBe(0);
      expect(Math.abs(q.cubic.a)).toBe(6);
    }
    expect(m.timeLaws(0.5).quintic.s).toBe(0.5);
    expect(m.timeLaws(0.5).quintic.v).toBeGreaterThan(m.timeLaws(0.5).cubic.v);
  });
  it('recovers distance from trapezoid area across the triangular boundary', () => {
    for (const d of [0, 0.25, 1.44, 3.5]) {
      const s = m.travelProfile(d);
      expect(s.peak * (s.ramp + s.cruise)).toBeCloseTo(d, 12);
      expect(s.distance(s.duration)).toBeCloseTo(d, 12);
      expect(s.velocity(s.duration)).toBe(0);
    }
    expect(m.travelProfile(1).cruise).toBe(0);
    expect(m.travelProfile(1).peak).toBe(1);
  });
  it('classifies touching as a closed corridor', () => {
    expect(m.centerCorridor(0.58).open).toBe(false);
    expect(m.centerCorridor(0.57).clearance).toBeCloseTo(0.02, 12);
    expect(m.centerCorridor(0.59).open).toBe(false);
  });
  it('descends into separate wells on either side of the analytic saddle', () => {
    expect(m.potential(1, 0)).toBeLessThan(m.potential(-1, 0));
    for (const [x, dest] of [
      [-0.1, -1],
      [-0.07, 1],
    ]) {
      const p = m.potentialTrace(x);
      expect(p.at(-1)![0]).toBeCloseTo(dest, 3);
      for (let i = 1; i < p.length; i++)
        expect(m.potential(...p[i])).toBeLessThanOrEqual(m.potential(...p[i - 1]) + 1e-12);
    }
    expect(m.potentialTrace(-0.0875).at(-1)![0]).toBeCloseTo(-0.0875, 12);
  });
  it('keeps nominal heading flat and accumulates true radius-bias heading', () => {
    expect(m.odometer(0, 6).center).toEqual([6, 0]);
    expect(m.odometer(2, 6).heading).toBeCloseTo(0.24, 12);
    expect(m.odometer(-2, 6).center[1]).toBeLessThan(0);
  });
  it('balances the constant load at equilibrium and halves error per doubling', () => {
    for (const k of [0.4, 1, 2, 3]) {
      const s = m.liftResponse(k, 80);
      expect(k * (1 - s.height)).toBeCloseTo(0.2, 11);
      expect(s.error).toBeCloseTo(2 * m.liftResponse(2 * k, 3).error, 12);
    }
  });
  it('keeps both actuators bounded while conditional integration avoids charging into the stop', () => {
    const a = m.piTrace(false),
      b = m.piTrace(true);
    expect(a[299].x).toBe(b[299].x);
    expect(a[299].integral).toBeGreaterThan(5);
    expect(b[299].integral).toBe(0);
    expect(b[300].u).toBeLessThan(0);
    expect(a[300].u).toBe(1);
    expect(a[600].x).toBeGreaterThan(b[600].x);
    for (const d of [...a, ...b]) expect(Math.abs(d.u)).toBeLessThanOrEqual(1);
  });
  it('predicts static gravity compensation for horizontal, tilted and vertical arms', () => {
    expect(m.gravityArm(0).moment).toBeCloseTo(7.848, 12);
    expect(m.gravityArm(60).moment).toBeCloseTo(3.924, 12);
    expect(m.gravityArm(90).moment).toBeCloseTo(0, 12);
  });
  it('constructs a tangent circular arc passing exactly through each selected target', () => {
    for (const d of [0.65, 1, 2, 2.8]) {
      const s = m.pursuit(d);
      expect(m.norm(s.target)).toBeCloseTo(d, 12);
      expect(distance(s.target, s.arc.at(-1)!)).toBeLessThan(1e-12);
      for (const p of s.arc) expect(distance(p, [0, s.radius])).toBeCloseTo(s.radius, 12);
    }
    expect(m.pursuit(2).curvature).toBe(m.pursuit(1).curvature / 4);
  });
});
