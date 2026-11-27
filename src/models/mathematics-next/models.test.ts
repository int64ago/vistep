import { describe, expect, it } from 'vitest';
import {
  accumulated,
  circleTangent,
  coolingExact,
  eulerCooling,
  flow,
  midpointRule,
  newtonFunction,
  newtonOrbit,
  powerTail,
  secantCurve,
  secantSlope,
  sinePolynomial,
} from './calculus';
import {
  barycentric,
  barycentricProbe,
  centralAngle,
  coneSection,
  crossRatio,
  det,
  determinantEdges,
  distance,
  dot3,
  greatArc,
  napoleonTriangle,
  powerDirection,
  projectiveMarks,
  projectiveRuler,
  roots,
  sphericalRoute,
  stereoProjection,
  tau,
  vertices,
} from './geometry';
import {
  bake,
  bakerPiece,
  bandHalfWidth,
  bistableFlow,
  bistableRate,
  logisticOrbit,
  mobiusPoint,
  modularProducts,
  predatorPreyInvariant,
  predatorPreyOrbit,
  rotationOrbits,
  sqrtTwoConvergents,
} from './dynamics';

describe('calculus constructions', () => {
  it('matches the two-sided difference quotient and its tangent limit', () => {
    for (const h of [-0.9, -0.001, 0.001, 1.1]) {
      expect(secantSlope(h)).toBeCloseTo((secantCurve(1 + h) - secantCurve(1)) / h, 11);
    }
    expect(secantSlope(0)).toBe(1);
  });

  it('accumulates signed flow and recovers the local rate', () => {
    expect(accumulated(0)).toBe(0);
    expect(accumulated(1)).toBe(0.5);
    expect(accumulated(2)).toBe(0);
    for (const t of [0.2, 1, 1.7]) {
      expect((accumulated(t + 1e-4) - accumulated(t - 1e-4)) / 2e-4).toBeCloseTo(flow(t), 10);
    }
  });

  it('has exact midpoint error for the quadratic example', () => {
    for (const n of [1, 2, 4, 20]) expect(midpointRule(n).error).toBeCloseTo(1 / (12 * n * n), 13);
  });

  it('corrects a Taylor approximation by matching derivatives at the origin', () => {
    expect(sinePolynomial(2, 3)).toBeCloseTo(2 - 8 / 6);
    expect(sinePolynomial(-2, 9)).toBeCloseTo(-sinePolynomial(2, 9));
    expect(Math.abs(sinePolynomial(2, 9) - Math.sin(2))).toBeLessThan(1e-4);
    expect(sinePolynomial(0, 9)).toBe(0);
  });

  it('exhibits a Newton cycle, convergence and a horizontal-tangent stop', () => {
    expect(newtonOrbit(0, 4)).toEqual([0, 1, 0, 1, 0]);
    expect(newtonFunction(newtonOrbit(-2.4, 7).at(-1)!)).toBeCloseTo(0, 11);
    expect(newtonOrbit(Math.sqrt(2 / 3), 4)).toHaveLength(1);
  });

  it('distinguishes exact cooling from an Euler overshoot', () => {
    expect(eulerCooling(1).at(-1)).toEqual([2, -1]);
    expect(eulerCooling(2).at(-1)).toEqual([2, 0]);
    expect(eulerCooling(24).at(-1)![1]).toBeCloseTo(coolingExact(2), 1);
  });

  it('preserves tangency even when the slope is undefined', () => {
    expect(circleTangent(0).slope).toBeNull();
    expect(circleTangent(180).slope).toBeNull();
    expect(circleTangent(90).slope).toBeCloseTo(0, 12);
    for (const a of [0, 20, 70, 90, 180]) {
      const { anchor, tangent } = circleTangent(a);
      expect(anchor[0] * tangent[0] + anchor[1] * tangent[1]).toBeCloseTo(0, 14);
    }
  });

  it('distinguishes equal and halving doubling-interval masses', () => {
    expect(powerTail(1, 4) - powerTail(1, 2)).toBeCloseTo(Math.log(2), 13);
    expect(powerTail(2, 4) - powerTail(2, 2)).toBeCloseTo(0.25, 13);
    expect(powerTail(2, 256)).toBeCloseTo(1 - 1 / 256, 13);
    expect(powerTail(1 + 1e-10, 256)).toBeCloseTo(powerTail(1, 256), 7);
  });
});

describe('geometry constructions', () => {
  it('places each root of unity at unit norm with an integer-turn power', () => {
    for (const n of [2, 3, 6, 12]) {
      const points = roots(n);
      expect(points).toHaveLength(n);
      points.forEach(([x, y]) => {
        expect(Math.hypot(x, y)).toBeCloseTo(1, 13);
        expect(Math.sin(n * Math.atan2(y, x))).toBeCloseTo(0, 12);
      });
    }
  });

  it('preserves the area sign independently of its magnitude', () => {
    expect(det(...determinantEdges(-0.3))).toBeCloseTo(-0.3, 13);
    expect(det(...determinantEdges(0))).toBeCloseTo(0, 13);
    expect(det(...determinantEdges(0.3))).toBeCloseTo(0.3, 13);
  });

  it('preserves an eigenvector while amplifying a generic horizontal component', () => {
    expect(powerDirection(90, 8)).toEqual([0, 1]);
    expect(powerDirection(0, 8)).toEqual([1, 0]);
    const result = powerDirection(45, 6);
    expect(result[1] / result[0]).toBeCloseTo(0.55 ** 6, 13);
    expect(Math.hypot(...result)).toBeCloseTo(1, 13);
  });

  it('reconstructs points using signed area weights, including outside the triangle', () => {
    for (const parameter of [0, 0.5, 1, 1.25]) {
      const probe = barycentricProbe(parameter);
      const weights = barycentric(probe);
      expect(weights.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 13);
      for (const coordinate of [0, 1] as const) {
        expect(
          vertices.reduce((a, vertex, i) => a + vertex[coordinate] * weights[i], 0),
        ).toBeCloseTo(probe[coordinate], 13);
      }
    }
    expect(barycentric(barycentricProbe(1))[2]).toBeCloseTo(0, 13);
    expect(barycentric(barycentricProbe(1.25))[2]).toBeLessThan(0);
  });

  it('places the stereographic image on the same projection ray', () => {
    expect(stereoProjection(0).projected).toBe(Infinity);
    expect(stereoProjection(180).projected).toBeCloseTo(0, 13);
    for (const angle of [28, 60, 90, 165]) {
      const { sphere, projected } = stereoProjection(angle);
      expect(sphere[0] / (1 - sphere[1])).toBeCloseTo(projected, 12);
    }
  });

  it('keeps the great-circle route on the sphere and shorter than the parallel', () => {
    for (const separation of [7, 70, 159]) {
      const { start, end, greatLength, parallelLength } = sphericalRoute(separation);
      const mid = greatArc(start, end, 0.5);
      expect(dot3(mid, mid)).toBeCloseTo(1, 12);
      expect(centralAngle(start, mid)).toBeCloseTo(greatLength / 2, 12);
      expect(mid[2]).toBeGreaterThan(start[2]);
      expect(greatLength).toBeLessThan(parallelLength);
    }
  });

  it('places all conic samples on both surfaces', () => {
    for (const tilt of [0, 0.6, 1, 1.86]) {
      for (const angle of [0.63, 1.2, 2.4, 3.7, 5.4]) {
        const [x, y, z] = coneSection(tilt, angle)!;
        expect(x * x + y * y).toBeCloseTo(z * z, 11);
        expect(z).toBeCloseTo(1 + tilt * x, 11);
      }
    }
    expect(coneSection(1, 0)).toBeNull();
    expect(coneSection(1.86, 0)![2]).toBeLessThan(0);
  });

  it('keeps cross-ratio invariant while perspective changes ordinary gaps', () => {
    for (const tilt of [-0.28, 0, 0.28]) {
      const images = projectiveMarks.map((x) => projectiveRuler(x, tilt));
      expect(crossRatio(images.map((p) => p[0]))).toBeCloseTo(4 / 3, 13);
      const [a, b, c, d] = images;
      if (tilt) expect(distance(a, b)).not.toBeCloseTo(distance(c, d), 3);
    }
  });

  it('constructs exterior equilateral tiles whose centers remain equidistant', () => {
    for (const x of [-0.82, 0, 0.82]) {
      const { exterior } = napoleonTriangle([x, 0.6]);
      for (const { start, end, tip } of exterior) {
        expect(distance(start, tip)).toBeCloseTo(distance(start, end), 12);
        expect(distance(end, tip)).toBeCloseTo(distance(start, end), 12);
      }
      const [a, b, c] = exterior.map((t) => t.center);
      expect(distance(a, b)).toBeCloseTo(distance(b, c), 12);
      expect(distance(b, c)).toBeCloseTo(distance(c, a), 12);
    }
  });
});

describe('dynamics and discrete constructions', () => {
  it('shows stable fixed, two-cycle and four-cycle logistic tails', () => {
    for (const [rate, levels] of [
      [2.8, 1],
      [3.2, 2],
      [3.5, 4],
    ]) {
      const tail = logisticOrbit(rate, 0.31, 600).slice(-24);
      expect(new Set(tail.map((x) => x.toFixed(8))).size).toBe(levels);
    }
    expect(logisticOrbit(3.96, 0, 20).every((x) => x === 0)).toBe(true);
  });

  it('returns in exactly seven rational steps while the irrational sample gains marks', () => {
    const { rational, irrational } = rotationOrbits(72);
    expect(new Set(rational).size).toBe(7);
    expect(rational[7]).toBe(0);
    expect(new Set(irrational).size).toBe(irrational.length);
  });

  it('matches the staged baker positions and preserves one-to-one addressability', () => {
    for (const point of [
      [0.12, 0.34],
      [0.5, 0],
      [0.74, 0.73],
      [0.99, 0.99],
    ] as const) {
      const mapped = bake(point);
      expect(bakerPiece(point, point[0] < 0.5 ? 0 : 1, 0)).toEqual(point);
      expect(bakerPiece(point, point[0] < 0.5 ? 0 : 1, 2)).toEqual(mapped);
      const half = Math.floor(2 * mapped[1]);
      expect((mapped[0] + half) / 2).toBeCloseTo(point[0], 12);
      expect(2 * mapped[1] - half).toBeCloseTo(point[1], 12);
    }
    expect(bakerPiece([0.4, 1], 0, 0.7)[1] * 1.7).toBeCloseTo(1, 12);
  });

  it('keeps three equilibria fixed and sends small signed offsets to opposite states', () => {
    for (const x of [-1, 0, 1]) expect(bistableFlow(x, 10)).toBe(x);
    expect(bistableFlow(-0.07, 12)).toBeCloseTo(-1, 8);
    expect(bistableFlow(0.07, 12)).toBeCloseTo(1, 8);
    expect((bistableFlow(0.52, 1e-6) - 0.52) / 1e-6).toBeCloseTo(bistableRate(0.52), 6);
  });

  it('conserves the ideal predator–prey invariant over several turns', () => {
    const initial = [2.4, 1] as const;
    for (const p of predatorPreyOrbit(initial, 25)) {
      expect(p[0]).toBeGreaterThan(0);
      expect(p[1]).toBeGreaterThan(0);
      expect(predatorPreyInvariant(p)).toBeCloseTo(predatorPreyInvariant(initial), 6);
    }
    expect(predatorPreyOrbit([1, 1], 12).at(-1)).toEqual([1, 1]);
  });

  it('distinguishes bijective modular multiplication from a four-way collision', () => {
    expect(modularProducts(5).distinct).toBe(12);
    expect(modularProducts(4).distinct).toBe(3);
    expect(modularProducts(4).targetCounts.filter(Boolean)).toEqual([4, 4, 4]);
    expect(modularProducts(0).distinct).toBe(1);
  });

  it('alternates convergent errors and shrinks each successive error', () => {
    const values = sqrtTwoConvergents(8);
    expect(
      values.slice(0, 4).map(({ numerator, denominator }) => [numerator, denominator]),
    ).toEqual([
      [1, 1],
      [3, 2],
      [7, 5],
      [17, 12],
    ]);
    for (let i = 1; i < values.length; i++) {
      expect(Math.sign(values[i].error)).toBe(-Math.sign(values[i - 1].error));
      expect(Math.abs(values[i].error)).toBeLessThan(Math.abs(values[i - 1].error));
    }
  });

  it('closes the Möbius centerline once and the off-center direction twice', () => {
    const position = 1.18;
    const side = bandHalfWidth * 0.77;
    const before = mobiusPoint(position, side);
    const after = mobiusPoint(position + tau, side);
    const afterTwo = mobiusPoint(position + 2 * tau, side);
    mobiusPoint(position, -side).forEach((v, i) => expect(after[i]).toBeCloseTo(v, 13));
    before.forEach((v, i) => expect(afterTwo[i]).toBeCloseTo(v, 13));
    expect(Math.hypot(...before.map((v, i) => v - after[i]))).toBeCloseTo(2 * side, 13);
  });
});
