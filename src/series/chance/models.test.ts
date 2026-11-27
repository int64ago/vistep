import { describe, expect, it } from 'vitest';
import * as m from './models';

describe('finite chance and repetition', () => {
  it('crosses fifty percent on the 23rd birthday and guarantees a match on the 366th', () => {
    expect(m.birthday(22).match).toBeLessThan(0.5);
    expect(m.birthday(23).match).toBeCloseTo(0.5072972343, 9);
    expect(m.birthday(23).pairs).toBe(253);
    expect(m.birthday(366).match).toBe(1);
  });
  it('adds the six geometric waits', () => {
    expect(m.coupons(6, 0).total).toBeCloseTo(14.7);
    expect(m.coupons(6, 5).remaining).toBe(6);
    expect(m.coupons(6, 6).remaining).toBe(0);
  });
  it('never reveals the prize, and switching wins exactly when the first pick missed', () => {
    for (let n = 3; n <= 8; n++) {
      const cases = m.sequence(n).map((i) => m.doors(n, i));
      for (const round of cases) {
        expect(round.opened).not.toContain(round.winner);
        expect(round.opened).not.toContain(0);
        expect(round.opened).toHaveLength(n - 2);
      }
      expect(cases.filter((c) => c.winner === c.other)).toHaveLength(n - 1);
    }
  });
  it('agrees with exhaustive four-hat permutations and the one-hat limit', () => {
    const permutations = m.sequence(24).map((r) => m.hats(4, r));
    expect(new Set(permutations.map((p) => p.destinations.join())).size).toBe(24);
    expect(permutations.filter((p) => p.matches === 0).length).toBe(m.hats(4, 0).avoid);
    expect(m.hats(4, 0).avoid).toBe(9);
    expect(m.hats(1, 0).avoid).toBe(0);
  });
  it('enumerates exactly 36 ordered dice results across all sums', () => {
    const counts = m.sequence(11).map((i) => m.dice(i + 2).ways);
    expect(counts).toEqual([1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1]);
    expect(counts.reduce((a, b) => a + b)).toBe(36);
  });
  it('matches urn counts from independently enumerated four-ball subsets', () => {
    for (let k = 0; k <= 12; k++) {
      const bins = [0, 0, 0, 0, 0];
      for (let a = 0; a < 9; a++)
        for (let b = a + 1; b < 10; b++)
          for (let c = b + 1; c < 11; c++)
            for (let d = c + 1; d < 12; d++) bins[[a, b, c, d].filter((i) => i < k).length]++;
      expect(m.urn(k).pmf).toEqual(bins.map((v) => v / 495));
    }
  });
  it('weights the remaining bus wait by continuous arrival time', () => {
    expect(m.inspection(4).wait).toBe(2);
    expect(m.inspection(12).longShare).toBe(0.75);
    expect(m.inspection(12).wait).toBe(5);
    expect(m.inspection(12).encountered).toBe(10);
  });
  it('conserves walk mass, including endpoint starts and finite walk time', () => {
    expect(m.absorbed(0, 80).mass[0]).toBe(1);
    expect(m.absorbed(8, 80).mass[8]).toBe(1);
    const a = m.absorbed(2, 80);
    expect(a.mass.reduce((p, q) => p + q)).toBeCloseTo(1, 12);
    expect(a.mass[8]).toBeLessThan(a.upper);
    expect(a.mass[8]).toBeCloseTo(0.25, 2);
  });
});

describe('summaries and empirical distributions', () => {
  it('extracts actual first digits from powers and normalizes the log bins', () => {
    expect(m.leading(8).bins).toEqual([3, 1, 1, 1, 0, 1, 0, 1, 0]);
    expect(m.leading(1).digit).toBe(1);
    expect(m.leading(512).bins.reduce((a, b) => a + b)).toBe(512);
    expect(m.leading(512).expected.reduce((a, b) => a + b)).toBeCloseTo(1);
  });
  it('reverses only after the work mix favors the other line', () => {
    expect(m.simpson(5).pooled).toEqual([0.65, 0.55]);
    expect(m.simpson(8).pooled).toEqual([0.5, 0.7]);
    expect(m.simpson(6).pooled).toEqual([0.6, 0.6]);
  });
  it('tracks rank and total independently through crossings', () => {
    for (let i = 0; i <= 24; i++) expect(m.centers(i).median).toBe(4);
    expect(m.centers(20).mean - m.centers(6).mean).toBeCloseTo(2);
  });
  it('has a residual-square minimum at slope one with symmetric perturbations', () => {
    expect(m.residuals(0).best).toBe(1);
    expect(m.residuals(0.8).sse).toBeCloseTo(m.residuals(1.2).sse);
    expect(m.residuals(1).sse).toBeLessThan(m.residuals(0.8).sse);
    expect(m.residuals(-1).rows).toHaveLength(5);
  });
  it('gives zero linear correlation for a deterministic even parabola on symmetric support', () => {
    expect(m.pearson(0).r).toBeCloseTo(0, 12);
    expect(m.pearson(1).r).toBeCloseTo(-m.pearson(-1).r, 12);
    expect(m.pearson(1).r).toBeLessThan(1);
  });
  it('conserves the distributed total and uses the finite population Gini', () => {
    expect(m.lorenz(0).gini).toBeCloseTo(0);
    expect(m.lorenz(40).gini).toBeCloseTo(0.8);
    expect(m.lorenz(20).amounts).toEqual([5, 5, 5, 5, 30]);
    expect(m.lorenz(20).cumulative[4]).toBeCloseTo(0.4);
  });
  it('makes a right-continuous empirical jump at the triply repeated observation', () => {
    expect(m.empirical(0).pass).toBe(0);
    expect(m.empirical(1.99).pass).toBe(1);
    expect(m.empirical(2).pass).toBe(4);
    expect(m.empirical(9).pass).toBe(10);
  });
  it('replays bootstrap prefixes, uses actual replacement and contributes once per resample', () => {
    const a = m.bootstrap(128),
      b = m.bootstrap(24);
    expect(a.values.slice(0, 24)).toEqual(b.values);
    expect(a.bins.reduce((p, q) => p + q)).toBe(128);
    expect(new Set(a.values[0].indices).size).toBeLessThan(6);
    for (const v of a.values)
      expect(v.avg).toBe(v.indices.reduce((t, i) => t + a.sample[i], 0) / 6);
  });
});
