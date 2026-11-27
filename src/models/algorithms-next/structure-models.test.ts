import { describe, expect, it } from 'vitest';
import {
  avlKeys,
  avlTrace,
  balance,
  doublingTrace,
  inorder,
  insertKeys,
  prices,
  probe,
  probingTrace,
  ringActions,
  ringTrace,
  skipSearch,
  spanTrace,
  towers,
  type Node,
} from './structure-models';

describe('data structure film traces', () => {
  it('rotates both zigzags while preserving key order', () => {
    const trace = avlTrace(avlKeys);
    expect(trace.map(({ kind }) => kind)).toEqual([
      'insert',
      'insert',
      'insert',
      'left',
      'right',
      'insert',
      'insert',
      'right',
      'left',
    ]);
    expect(balance(trace[2].root)).toBe(2);
    expect(trace[4].root.key).toBe(30);
    const root = trace.at(-1)!.root;
    function stable(node?: Node): boolean {
      return !node || (Math.abs(balance(node)) <= 1 && stable(node.left) && stable(node.right));
    }
    expect(stable(root)).toBe(true);
    expect(inorder(root)).toEqual([16, 30, 40, 50, 58]);
    expect(inorder(avlTrace([1, 1]).at(-1)?.root)).toEqual([1]);
  });

  it('wraps a probe and stops a miss at a never-used slot', () => {
    const trace = probingTrace(insertKeys, 7, 26);
    expect(trace).toHaveLength(23);
    expect(trace[9]).toMatchObject({ mode: 'placed', key: 19, path: [5, 6, 0] });
    expect(trace.at(-1)).toMatchObject({ mode: 'missing', key: 26, path: [5, 6, 0, 1, 2, 3] });
    expect(probe([0, 1], 4)).toEqual({ path: [0, 1], found: false, available: false });
  });

  it('counts geometric copy spikes only on capacity changes', () => {
    const trace = doublingTrace(9);
    expect(trace.map(({ copied }) => copied)).toEqual([0, 0, 1, 2, 0, 4, 0, 0, 0, 8]);
    expect(trace.at(-1)).toEqual({ size: 9, capacity: 16, copied: 8, total: 15 });
    expect(doublingTrace(0)).toEqual([{ size: 0, capacity: 1, copied: 0, total: 0 }]);
  });

  it('keeps FIFO order across a wrap, with identical head and tail for full and empty', () => {
    const trace = ringTrace(6, ringActions);
    expect(trace[10]).toMatchObject({
      slots: ['G', 'H', 'C', 'D', 'E', 'F'],
      head: 2,
      tail: 2,
      size: 6,
    });
    expect(trace.at(-1)).toMatchObject({
      removed: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
      head: 2,
      tail: 2,
      size: 0,
    });
    expect(ringTrace(1, ['A', 'B', null, null]).at(-1)?.removed).toEqual(['A']);
  });

  it('matches a backwards scan that includes equal prices', () => {
    const trace = spanTrace(prices);
    expect(trace).toHaveLength(14);
    expect(trace.at(-1)?.span).toEqual(
      prices.map(
        (value, index) =>
          index - prices.slice(0, index).findLastIndex((earlier) => earlier > value),
      ),
    );
    expect(spanTrace([2, 2, 2]).at(-1)?.span).toEqual([1, 2, 3]);
  });

  it('lands at the lower bound even when a key is absent', () => {
    expect(skipSearch(towers, 15)).toMatchObject({ found: true, candidate: 15 });
    expect(skipSearch(towers, 16)).toMatchObject({ found: false, candidate: 18 });
    expect(skipSearch(towers, 20)).toMatchObject({ found: false, candidate: undefined });
    expect(skipSearch([], 1)).toMatchObject({
      found: false,
      candidate: undefined,
      path: [{ index: -1, level: 0 }],
    });
  });
});
