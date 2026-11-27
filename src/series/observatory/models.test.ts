import { describe, expect, it } from 'vitest';
import * as m from './models';

describe('observatory reference cases', () => {
  it('returns a continuous transit and the full-disk depth', () => {
    expect(m.transit(0.2, 0)).toBeCloseTo(0.96);
    expect(m.transit(0.2, 1.21)).toBe(1);
    expect(m.transit(0.2, 1)).toBeGreaterThan(0.96);
    expect(m.transit(0, 0)).toBe(1);
  });
  it('projects speed onto the line of sight', () => {
    expect(m.radialVelocity(90, 0).velocity).toBe(30);
    expect(m.radialVelocity(0, 0.3).velocity).toBeCloseTo(0);
  });
  it('conserves component magnifications and solves the lens equation', () => {
    const l = m.lens(1, 0);
    expect(l.amplification).toBeCloseTo(3 / Math.sqrt(5));
    for (const image of l.images) expect(image.y - 1 / image.y).toBeCloseTo(1);
    expect(l.images[0].gain + l.images[1].gain).toBeCloseTo(l.amplification);
    expect(m.lens(0.1, 200).amplification).toBeCloseTo(1);
  });
  it('reverses apparent longitude during opposition', () => {
    expect(m.sightline(1.52, 1).longitude).toBeLessThan(m.sightline(1.52, 0).longitude);
    expect(m.sightline(1.52, 121).longitude).toBeGreaterThan(m.sightline(1.52, 120).longitude);
  });
  it('requires one spin to keep the same face', () => {
    expect(m.synchronousOrbit(1, 0.35).relativeDeg).toBe(0);
    expect(m.synchronousOrbit(0, 0.5).relativeDeg).toBeCloseTo(-180);
  });
  it('ties star-trail length to image radius and angle', () => {
    expect(m.trail(23.934, 2).length).toBeCloseTo(4 * Math.PI);
    expect(m.trail(4, 0).length).toBe(0);
  });
  it('keeps solar tracers together at equal latitude', () => {
    expect(m.solarTracer(0, 15).drift).toBe(0);
    expect(m.solarTracer(45, 10).drift).toBeCloseTo(14);
  });
  it('reproduces the light echo path delay', () => {
    expect(m.echo(2, 1).excess).toBeCloseTo(1);
    expect(m.echo(0, 0.6).radius).toBeCloseTo(0.6);
  });
  it('makes a centre hit and a phase-independent polar sightline', () => {
    expect(m.pulse(45, 0).intensity).toBeCloseTo(1);
    expect(m.pulse(0, 0.3).intensity).toBe(m.pulse(0, 0).intensity);
  });
  it('balances rock columns at a fixed compensation depth', () => {
    expect(m.isostasy(1).rootKm).toBe(4.5);
    expect(m.isostasy(4).columnMass).toBe(m.isostasy(0).columnMass);
  });
  it('matches stripe width to duration and spreading rate', () => {
    expect(m.seafloor(3, 0)).toHaveLength(0);
    const bands = m.seafloor(3, 4.65);
    expect(bands.reduce((s, b) => s + b.outer - b.inner, 0)).toBeCloseTo(13.95);
  });
  it('integrates glacier-wide water equivalent over equal areas', () => {
    expect(m.glacier(2500).mean).toBeCloseTo(0);
    expect(m.glacier(2600).mean).toBeCloseTo(-0.4);
  });
  it('closes unsaturated cycles and warms the lee after condensation', () => {
    expect(m.mountainParcel(0.6, 1).temperature).toBeCloseTo(20);
    expect(m.mountainParcel(2, 1).temperature).toBeCloseTo(23.8);
  });
  it('limits intrusive contacts to rocks present at intrusion', () => {
    expect(m.stratigraphy(2, 2).intrusion).toBe(false);
    expect(m.stratigraphy(2, 5)).toEqual({ beds: 4, intrusion: true, cutBeds: 2 });
  });
  it('preserves the symmetric divide and drains downhill', () => {
    expect(m.watershed(0).every((p) => p.x === 0)).toBe(true);
    const path = m.watershed(0.02);
    const height = (p: { x: number; y: number }) => (p.x * p.x - 1) ** 2 - 0.8 * p.y;
    expect(path.at(-1)!.x).toBeGreaterThan(0.9);
    expect(path.slice(1).every((p, i) => height(p) < height(path[i]))).toBe(true);
  });
  it('projects equal rises to cotangent-scaled distances', () => {
    expect(m.contours(45).spacing).toBeCloseTo(20);
    expect(m.contours(60).spacing).toBeLessThan(m.contours(30).spacing);
  });
  it('closes the rainfall budget across both capacity limits', () => {
    expect(m.soil(30, 2 / 3).stored).toBe(20);
    expect(m.soil(0, 1).runoff).toBe(0);
    for (const t of [0.1, 0.5, 1]) {
      const s = m.soil(50, t);
      expect(s.stored + s.runoff).toBeCloseTo(s.rain);
    }
  });
});
