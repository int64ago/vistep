import { describe, expect, it } from 'vitest';
import {
  bellmanLayers,
  branches,
  componentWithout,
  connections,
  depthFirstTrace,
  edges,
  eulerTrace,
  fares,
  floydLayers,
  matchingTrace,
  pairings,
  primTrace,
  roads,
  walkways,
} from './graph-models';

describe('graph film traces', () => {
  it('returns to forks without rediscovering the same vertex', () => {
    const trace = depthFirstTrace(branches, 0);
    expect(trace[3].stack).toEqual([0, 1, 2, 3]);
    expect(trace[6].stack).toEqual([0]);
    expect(trace.at(-1)).toMatchObject({ stack: [], discovered: [0, 1, 2, 3, 4, 5, 6] });
    expect(
      depthFirstTrace(
        edges([
          [0, 1],
          [2, 3],
        ]),
        0,
      ).at(-1)?.discovered,
    ).toEqual([0, 1]);
  });

  it('selects the cheapest crossing edge at every Prim step', () => {
    const trace = primTrace(roads, 0);
    expect(trace.map(({ cost }) => cost)).toEqual([0, 2, 3, 8, 11, 17]);
    for (let step = 0; step < trace.length - 1; step += 1) {
      expect(trace[step + 1].tree.at(-1)).toBe(trace[step].cut[0]);
    }
    expect(primTrace([], 0)).toEqual([{ cut: [], tree: [], reached: [0], cost: 0 }]);
  });

  it('keeps negative-edge savings within the available edge budget', () => {
    const layers = bellmanLayers(fares, 5, 0);
    expect(layers[1].distance).toEqual([0, 3, 7, Infinity, 8]);
    expect(layers[3].distance).toEqual([0, 3, 5, -1, 4]);
    expect(layers[4].distance).toEqual([0, 3, 5, -1, 2]);
    expect(bellmanLayers([], 2, 0)[1].distance).toEqual([0, Infinity]);
  });

  it('allows each Floyd–Warshall intermediate in order', () => {
    const layers = floydLayers(connections, 4);
    expect(layers[1].distances[0]).toEqual([0, 2, 9, Infinity]);
    expect(layers[2].distances[0][2]).toBe(5);
    expect(layers.at(-1)?.distances).toEqual([
      [0, 2, 5, 6],
      [8, 0, 3, 4],
      [5, 7, 0, 1],
      [4, 6, 9, 0],
    ]);
    expect(
      floydLayers(
        edges([
          [0, 1, 9],
          [0, 1, 3],
        ]),
        2,
      ).at(-1)?.distances[1][0],
    ).toBe(Infinity);
  });

  it('flips an alternating path to increase matching cardinality', () => {
    const trace = matchingTrace(pairings, 4);
    expect(trace[3]).toEqual({ matched: [0], path: [2, 0, 1] });
    expect(trace[4].matched).toEqual([2, 1]);
    expect(trace.at(-1)?.matched).toHaveLength(4);
    expect(
      matchingTrace(
        edges([
          [0, 0],
          [1, 0],
        ]),
        2,
      ).at(-1)?.matched,
    ).toHaveLength(1);
  });

  it('separates endpoints only on removing a bridge', () => {
    expect(componentWithout(branches, 0, 0).reached).not.toContain(1);
    expect(componentWithout(branches, 1, 1).reached).toContain(2);
  });

  it('splices repeated intersections into a trail that uses every edge once', () => {
    const { trail, used } = eulerTrace(walkways, 2).at(-1)!;
    expect(trail[0]).toBe(2);
    expect(trail.at(-1)).toBe(5);
    const actual = trail
      .slice(1)
      .map((b, i) =>
        walkways.findIndex(
          (edge) => (edge.a === trail[i] && edge.b === b) || (edge.b === trail[i] && edge.a === b),
        ),
      );
    expect(actual.sort()).toEqual(used.sort());
    expect(eulerTrace([], 0).at(-1)?.trail).toEqual([0]);
  });
});
