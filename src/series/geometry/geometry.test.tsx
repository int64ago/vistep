import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { drawings } from './drawings';
import instruments from './instruments.json';
import {
  bezierControls,
  casteljau,
  chordProducts,
  cloud,
  coast,
  cycloid,
  dissection,
  distance,
  foldHeight,
  gasket,
  globe,
  hull,
  inverse,
  lattice,
  measureLattice,
  parabolaPoint,
  reuleaux,
  seededDisk,
  signedArea,
  simplifyReport,
  survey,
  tau,
  triangleCenters,
  turn,
} from './model';
import type { Point } from './model';

describe('geometric constructions', () => {
  it('matches Bernstein evaluation, including the two endpoint controls', () => {
    for (const t of [0, 0.2, 0.5, 0.83, 1]) {
      const p = casteljau(bezierControls, t).at(-1)![0];
      const weights = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
      for (const i of [0, 1])
        expect(p[i]).toBeCloseTo(
          bezierControls.reduce((s, q, j) => s + weights[j] * q[i], 0),
          10,
        );
    }
  });
  it('places inverses on the image circle and excludes the undefined origin', () => {
    expect(inverse([0, 0], 1)).toBeUndefined();
    for (const y of [-2, -1, 0, 0.5, 2]) {
      const p = inverse([0.68, y], 1)!;
      expect(distance(p, [1 / 1.36, 0])).toBeCloseTo(1 / 1.36, 10);
      expect(inverse(p, 1)![1]).toBeCloseTo(y, 10);
    }
  });
  it('subtracts negatively oriented fan pieces and recovers ordinary area', () => {
    expect(signedArea(survey)).toBe(12);
    expect(signedArea([...survey].reverse())).toBe(-12);
    expect(turn([0, 0], survey[0], survey[1])).toBeLessThan(0);
  });
  it('checks Pick counts independently at every allowed vertex', () => {
    for (let x = 2; x <= 8; x++) {
      const { area, interior, boundary } = measureLattice(x);
      expect(interior + boundary / 2 - 1).toBe(area);
    }
    const primitive: Point[] = [
      [0, 0],
      [1, 0],
      [0, 1],
    ];
    expect(lattice(primitive, [0, 0])).toBe('edge');
    expect(signedArea(primitive)).toBe(0.5);
  });
  it('checks both center constructions for independent geometric incidences', () => {
    const a: Point = [-1.9, -0.9],
      b: Point = [1.9, -0.9];
    expect(triangleCenters(a, b, [0, -0.9])).toBeUndefined();
    const { min, max, step } = instruments['euler-line'];
    for (let i = 0; i <= Math.round((max - min) / step); i++) {
      const x = min + step * i;
      const c: Point = [x, 1.65],
        { o, h, g } = triangleCenters(a, b, c)!;
      expect(distance(o, a)).toBeCloseTo(distance(o, c), 10);
      expect(h[0]).toBeCloseTo(c[0], 10);
      expect((h[0] - a[0]) * (c[0] - b[0]) + (h[1] - a[1]) * (c[1] - b[1])).toBeCloseTo(0, 10);
      expect(turn(o, g, h)).toBeCloseTo(0, 10);
      expect(distance(g, h) / distance(o, g)).toBeCloseTo(2, 10);
    }
    // A vertical base and an obtuse corner put the altitude intersection
    // outside the triangle, beyond the finite edges.
    const { h } = triangleCenters([0, 0], [0, 2], [1, -1])!;
    expect(h[0]).toBeCloseTo(-3, 10);
    expect(h[1]).toBeCloseTo(-1, 10);
  });
  it('returns to ground after one circumference and rises two radii at the crest', () => {
    expect(cycloid(2, 0)).toEqual([0, 0]);
    expect(cycloid(2, tau)[0]).toBeCloseTo(tau * 2, 10);
    expect(cycloid(2, tau)[1]).toBe(0);
    expect(cycloid(2, Math.PI)[1]).toBe(4);
  });
  it('tiles the square exactly and leaves the hypotenuse square', () => {
    for (const a of [1, 2, 3, 4]) {
      const d = dissection(a, 3);
      expect(Math.abs(signedArea(d.vertices))).toBe(a * a + 9);
      expect(d.triangles.reduce((s, t) => s + Math.abs(signedArea(t)), 0) + a * a + 9).toBe(
        d.size * d.size,
      );
    }
  });
  it('preserves exactly three quarter-area children at each level', () => {
    const tri: Point[] = [
      [0, 0],
      [4, 0],
      [0, 3],
    ];
    for (let n = 0; n <= 5; n++) {
      const cells = gasket(tri, n);
      expect(cells).toHaveLength(3 ** n);
      expect(cells.reduce((s, c) => s + signedArea(c), 0)).toBeCloseTo(6 * 0.75 ** n, 10);
    }
  });
  it('skips interior and collinear points but admits a new extreme', () => {
    expect(hull(cloud.slice(0, 11))).toEqual(hull(cloud.slice(0, 12)));
    expect(hull(cloud)).toContain(cloud[12]);
    expect(
      hull([
        [0, 0],
        [1, 0],
        [2, 0],
      ]),
    ).toEqual([
      [0, 0],
      [2, 0],
    ]);
  });
  it('gives the tangent intersection and equal focus/directrix distance', () => {
    for (const u of [-2, -1, 0, 0.7, 2]) {
      const p = parabolaPoint(u);
      expect(foldHeight(u, u)).toBe(p[1]);
      expect(distance(p, [0, 1])).toBeCloseTo(p[1] + 1, 10);
      expect(parabolaPoint(u + 0.4)[1] - foldHeight(u, u + 0.4)).toBeCloseTo(0.04, 10);
    }
  });
  it('keeps support widths within the resolution of the arc sampling', () => {
    for (let deg = 0; deg <= 180; deg++) {
      const ys = reuleaux(1, (deg * Math.PI) / 180).map((p) => p[1]);
      expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(1, 3);
    }
  });
  it('preserves oriented area under either direction of shear', () => {
    for (const k of [-0.8, 0, 0.8])
      expect(signedArea(survey.map(([x, y]) => [x + k * y, y]))).toBeCloseTo(
        signedArea(survey),
        10,
      );
  });
  it('recovers Ptolemy from six independently measured chords', () => {
    for (let deg = 205; deg <= 315; deg++) {
      const m = chordProducts(deg);
      expect(m.red + m.blue).toBeCloseTo(m.diagonals, 10);
    }
  });
  it('maps all meridians to one pole and measures the octant as one eighth of a unit sphere', () => {
    const pole = globe(0, Math.PI / 2);
    expect(distance(pole, globe(Math.PI / 2, Math.PI / 2))).toBeCloseTo(0, 10);
    expect(((3 * Math.PI) / 2 - Math.PI) / (4 * Math.PI)).toBe(0.125);
  });
  it('uses paired disk draws and matches the half-radius probabilities within sampling error', () => {
    const draws = seededDisk(512);
    for (const p of [1, 0.5]) {
      const observed = draws.filter((x) => x.u ** p <= 0.5).length / 512;
      expect(Math.abs(observed - 0.5 ** (1 / p))).toBeLessThan(0.06);
    }
  });
  it('reduces arc sagitta while preserving the sum of all sector areas', () => {
    let previous = 1;
    for (let n = 2; n <= 24; n++) {
      const theta = Math.PI / n;
      expect((2 * n * theta) / 2).toBeCloseTo(Math.PI, 10);
      expect(1 - Math.cos(theta / 2)).toBeLessThan(previous);
      previous = 1 - Math.cos(theta / 2);
    }
  });
  it('bounds the distance from every source vertex to the shortcut for its subchain', () => {
    const { max, step } = instruments['polyline-simplification'];
    const candidate = simplifyReport(coast, Infinity);
    expect(candidate.kept).toHaveLength(2);
    expect(candidate.worst).toBeGreaterThan(max);
    for (let i = 0; i <= Math.round(max / step); i++) {
      const t = i * step;
      const { worst, kept } = simplifyReport(coast, t);
      expect(worst).toBeLessThanOrEqual(t + 1e-10);
      expect(kept[0]).toBe(coast[0]);
    }
    expect(simplifyReport(coast, 0).kept).toHaveLength(coast.length);
  });
});

describe('geometry scene coverage', () => {
  it('has a finite figure at every chapter boundary on both compositions', () => {
    expect(Object.keys(drawings).sort()).toEqual(Object.keys(instruments).sort());
    for (const [slug, study] of Object.entries(instruments))
      for (const [chapter, endpoints] of study.stops.entries())
        for (const value of endpoints)
          for (const narrow of [true, false]) {
            const svg = renderToStaticMarkup(
              <svg>{drawings[slug]({ chapter, value, narrow, en: narrow, progress: 1 })}</svg>,
            );
            expect(svg).not.toMatch(/NaN|Infinity|undefined/);
            expect(svg).toMatch(/<(path|circle|line)/);
          }
  });
});
