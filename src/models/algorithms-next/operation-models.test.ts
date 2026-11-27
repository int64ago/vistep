import { describe, expect, it } from 'vitest';
import {
  binaryPower,
  bracketScores,
  deferred,
  draws,
  pattern,
  preference,
  priority,
  reservoirTrace,
  rollingSearch,
  selection,
  streamText,
  tournament,
  unsorted,
} from './operation-models';

describe('algorithm operation film models', () => {
  it('checks the letters after a rolling fingerprint agrees', () => {
    const trace = rollingSearch(streamText, pattern, 3, 7);
    expect(trace.map(({ hash }) => hash)).toEqual([4, 2, 2, 2, 3, 6, 6, 2]);
    expect(trace.filter(({ match }) => match).map(({ start }) => start)).toEqual([2, 7]);
    expect(trace[1]).toMatchObject({ match: false, candidate: true, window: 'ABA' });
    expect(rollingSearch('A', 'ABA', 3, 7)).toEqual([]);
  });

  it('replaces only the selected reservoir slot and maintains equal marginal probabilities', () => {
    const trace = reservoirTrace(3, 10, (seen) => draws[seen - 4]);
    expect(trace[3].ids).toEqual([1, 2, 3]);
    expect(trace[4]).toMatchObject({ ids: [4, 2, 3], evicted: 1, retention: 0.75 });
    expect(trace[5]).toMatchObject({ ids: [4, 2, 3], evicted: 0 });
    expect(trace[10]).toMatchObject({ ids: [4, 6, 8], retention: 0.3 });
    const hist = Array<number>(4).fill(0);
    for (let draw = 1; draw <= 4; draw += 1)
      for (const id of reservoirTrace(3, 4, () => draw)[4].ids) hist[id - 1] += 1;
    expect(hist).toEqual([3, 3, 3, 3]);
  });

  it('finds a stable assignment after applicants reapply down their lists', () => {
    const trace = deferred(preference, priority);
    expect(trace).toHaveLength(7);
    expect(trace[2]).toMatchObject({ held: [1, -1, -1], candidate: 1, released: 0 });
    expect(trace[5]).toMatchObject({ held: [1, 0, -1], candidate: 2, released: 2 });
    const last = trace.at(-1)!.held;
    expect(last).toEqual([1, 0, 2]);
    last.forEach((person, seat) => {
      for (const better of preference[person].slice(0, preference[person].indexOf(seat))) {
        expect(priority[better].indexOf(last[better])).toBeLessThan(
          priority[better].indexOf(person),
        );
      }
    });
    expect(deferred([[0]], [[0]]).at(-1)?.held).toEqual([0]);
  });

  it('multiplies precisely the factors from the set exponent bits', () => {
    const { factors, product } = binaryPower(3n, 13, 4);
    expect(factors.filter(({ selected }) => selected).map(({ place }) => place)).toEqual([1, 4, 8]);
    expect(product).toBe(1594323n);
    for (let exponent = 0; exponent <= 15; exponent += 1)
      expect(binaryPower(3n, exponent, 4).product).toBe(3n ** BigInt(exponent));
  });

  it('selects the same order statistic as full sorting, including ties', () => {
    const sorted = unsorted.toSorted((a, b) => a - b);
    sorted.forEach((value, i) => {
      const trace = selection(unsorted, i + 1);
      expect(trace.at(-1)?.pivot.value).toBe(value);
      expect(trace.at(-1)?.kept).toBe(1);
    });
    expect(selection(unsorted, 5)[1].rank).toBe(3);
    expect(selection(unsorted, 0)).toEqual([]);
  });

  it('finds the next rank among the direct losers even if a tie changes the winner', () => {
    const first = tournament(bracketScores);
    expect(first.candidates.map((id) => bracketScores[id])).toEqual([3, 10, 11]);
    expect(bracketScores[first.second!]).toBe(11);
    for (let score = 8; score <= 15; score += 1) {
      const values = bracketScores.map((value, i) => (i === 3 ? score : value));
      const { second } = tournament(values);
      expect(values[second!]).toBe(values.toSorted((a, b) => b - a)[1]);
    }
    expect(tournament([10]).second).toBeUndefined();
  });
});
