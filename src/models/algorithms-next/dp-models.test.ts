import { describe, expect, it } from 'vitest';
import {
  booking,
  countChange,
  deck,
  denominations,
  gear,
  jobs,
  matrixPlans,
  pack,
  patience,
  stairSolve,
} from './dp-models';

describe('dynamic programming film models', () => {
  it('uses each item at most once and recovers an optimal load', () => {
    const { table, selected } = pack(gear, 8);
    expect(table[3]).toEqual([0, 0, 3, 6, 7, 9, 10, 13, 13]);
    expect(selected(3, 5)).toEqual([0, 1]);
    expect(selected(3, 0)).toEqual([]);
  });

  it('compares finish-time greedy with the feasible highest-value schedule', () => {
    const { greedy, optimal } = booking(jobs);
    expect(greedy.at(-1)).toEqual([0, 2, 4]);
    expect(optimal.at(-1)).toMatchObject({ payoff: 17, chosen: [1, 3, 5] });
    expect(booking([]).optimal).toHaveLength(1);
  });

  it('records a strictly increasing witness from the patience piles', () => {
    const final = patience(deck).at(-1)!;
    expect(final.piles).toHaveLength(4);
    expect(final.subsequence.map((i) => deck[i])).toEqual([2, 3, 4, 8]);
    expect(patience([2, 2, 2]).at(-1)?.piles).toHaveLength(1);
  });

  it('selects the matrix split with fewer scalar multiplications', () => {
    expect(matrixPlans([20, 60, 10, 30]).choices[0][2]).toEqual([54000, 18000]);
    expect(matrixPlans([20, 60, 10, 7]).cost[0][2]).toBe(12600);
    expect(matrixPlans([20, 60, 10, 8]).cost[0][2]).toBe(13600);
    expect(matrixPlans([20, 10]).cost).toEqual([[0]]);
  });

  it('counts denominations without counting orders', () => {
    const { table, examples } = countChange(denominations, 10);
    expect(examples(3, 7)).toEqual([
      [1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 3],
      [1, 3, 3],
      [1, 1, 1, 4],
      [3, 4],
    ]);
    expect(table[3]).toEqual(Array.from({ length: 11 }, (_, i) => examples(3, i).length));
    expect(table[3][0]).toBe(1);
  });

  it('memoizes repeated remainders without changing the way count', () => {
    for (let n = 0; n <= 8; n += 1) {
      expect(stairSolve(n, true).ways).toBe(stairSolve(n, false).ways);
    }
    expect(stairSolve(8, true).calls).toHaveLength(15);
    expect(stairSolve(8, false).calls).toHaveLength(67);
    expect(stairSolve(0, true)).toMatchObject({ ways: 1, calls: [{ value: 0 }] });
  });
});
