import { describe, expect, it } from 'vitest';
import {
  alignment,
  countingTrace,
  fenwickQuery,
  insertionTrace,
  kmpTrace,
  radixTrace,
  rangePrefix,
  segmentQuery,
  trieQuery,
} from './sequences';
import { bfs, euclid, floydTrace, hanoi, kruskal, schedule, sieve, type Edge } from './structures';
import instruments from './instruments.json';
import { drawings } from './drawings';
import { index } from './graphics';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

describe('algorithm instruments', () => {
  it('shows discrete results before the chapter changes, including each half of Hanoi', () => {
    for (const n of [1, 7, 8, 16, 32]) {
      expect(index(n, 0)).toBe(0);
      expect(index(n, 1 - 0.5 / n)).toBe(n - 1);
      expect(index(n, 1)).toBe(n - 1);
    }
    for (const [chapter, moves] of [7, 15].entries()) {
      const svg = renderToStaticMarkup(
        createElement(
          'svg',
          null,
          drawings['hanoi-recursion']({
            narrow: true,
            en: false,
            chapter,
            progress: 0.96,
            value: 4,
          }),
        ),
      );
      expect(svg).toContain(moves + ' / 15 步');
    }
  });
  it('adjacent insertion swaps remove exactly the inversions, retaining stable ties', () => {
    for (const a of [[], [1], [3, 2, 3, 1, 2], [6, 5, 4, 3, 2, 1]]) {
      const s = insertionTrace(a).at(-1)!;
      expect(s.cards.map((c) => c.value)).toEqual([...a].sort((x, y) => x - y));
      expect(s.moves).toBe(
        a.reduce((sum, v, i) => sum + a.slice(i + 1).filter((x) => x < v).length, 0),
      );
      expect(s.cards.filter((c) => c.value === 3).map((c) => c.id)).toEqual(
        a.map((v, i) => (v === 3 ? i : -1)).filter((i) => i >= 0),
      );
    }
  });
  it('counts empty bins and rejects out-of-alphabet keys', () => {
    const f = countingTrace([3, 1, 1, 3, 0], 4).at(-1)!;
    expect(f.counts).toEqual([1, 2, 0, 2]);
    expect(f.sorted).toEqual([0, 1, 1, 3, 3]);
    expect(countingTrace([], 4)[0].sorted).toEqual([]);
    expect(() => countingTrace([4], 4)).toThrow();
  });
  it('stable digit collection retains lower-place order in each high bucket', () => {
    const list = [8, 3, 2, 0, 4, 8, 6, 1, 7, 5];
    const f = radixTrace(list);
    expect(f.at(-1)!.order).toEqual([...list].sort((a, b) => a - b));
    expect(f.find((s) => s.collected)!.order).toEqual([3, 0, 6, 4, 1, 7, 8, 2, 8, 5]);
    expect(() => radixTrace([9])).toThrow();
  });
  it('prefix subtraction includes empty intervals and negative values', () => {
    const a = [2, -3, 7, 1, 4];
    for (let i = 0; i <= a.length; i++)
      for (let j = i; j <= a.length; j++)
        expect(rangePrefix(a, i, j).sum).toBe(a.slice(i, j).reduce((u, v) => u + v, 0));
  });
  it('low-bit blocks tile every queried prefix in reverse order', () => {
    const a = [3, 1, 4, 2, 6, 2, 5, 1];
    for (let i = 0; i <= a.length; i++) {
      const q = fenwickQuery(a, i);
      expect(q.visited.map((v) => v.end - v.start).reduce((u, v) => u + v, 0)).toBe(i);
      expect(q.visited.length).toBe(i.toString(2).replaceAll('0', '').length);
      expect(q.sum).toBe(a.slice(0, i).reduce((u, v) => u + v, 0));
      for (let k = 1; k < q.visited.length; k++)
        expect(q.visited[k].end).toBe(q.visited[k - 1].start);
    }
  });
  it('segment covers tile every interval, including odd tree widths', () => {
    const a = [7, 1, 4, -1, 6];
    for (let i = 0; i <= a.length; i++)
      for (let j = i; j <= a.length; j++) {
        const q = segmentQuery(a, i, j);
        expect(q.min).toBe(Math.min(...a.slice(i, j)));
        expect(q.accepted.flatMap((n) => a.slice(n.left, n.end))).toEqual(a.slice(i, j));
      }
  });
  it('separates a missing edge, a nonterminal prefix and a terminal with descendants', () => {
    const words = ['CAR', 'CART', 'CAT'];
    for (const q of ['', 'CA', 'CAR', 'CART', 'CARTS']) {
      const res = trieQuery(words, q);
      expect(res.exact).toBe(words.includes(q));
      expect(res.completions).toEqual(words.filter((w) => w.startsWith(q)));
    }
  });
  it('KMP reuses a border without rereading the text on a fallback', () => {
    for (const t of ['', 'AAAAAA', 'ABABABAC', 'CABAC'])
      for (const p of ['AA', 'ABAC', 'C', 'ABA']) {
        const r = kmpTrace(t, p);
        expect(r.index).toBe(t.indexOf(p));
        r.frames.forEach((f, i) => {
          if (f.phase === 'fallback') {
            expect(f.i).toBe(r.frames[i - 1].i);
            expect(f.j).toBeLessThan(r.frames[i - 1].j);
          }
        });
      }
    expect(kmpTrace('', 'ABAC').border).toEqual([0, 0, 1, 0]);
  });
  it('weighted edits switch to two indels when substitution costs more than two', () => {
    for (let cost = 1; cost <= 4; cost++) {
      const s = alignment('CAT', 'CUT', 'edit', cost);
      expect(s.value).toBe(Math.min(cost, 2));
      expect(s.path.length).toBe(cost <= 2 ? 4 : 5);
    }
    expect(alignment('', 'XY', 'edit').value).toBe(2);
  });
  it('an LCS witness remains ordered and reaches the brute-force optimum', () => {
    const a = 'BACDA',
      b = 'ABCDA';
    for (let k = 0; k <= b.length; k++) {
      const pref = b.slice(0, k),
        s = alignment(a, pref, 'lcs');
      let best = 0;
      for (let bits = 0; bits < 2 ** a.length; bits++) {
        const sub = a.split('').filter((_, i) => bits & (1 << i));
        let pos = -1,
          ok = true;
        for (const c of sub) {
          pos = pref.indexOf(c, pos + 1);
          if (pos < 0) {
            ok = false;
            break;
          }
        }
        if (ok) best = Math.max(best, sub.length);
      }
      expect(s.value).toBe(best);
      expect(s.matches.length).toBe(best);
      s.matches.forEach(([i, j], p) => {
        expect(a[i]).toBe(pref[j]);
        if (p) {
          expect(i).toBeGreaterThan(s.matches[p - 1][0]);
          expect(j).toBeGreaterThan(s.matches[p - 1][1]);
        }
      });
    }
  });
  it('Kruskal matches an independent exhaustion of spanning trees at every edge price', () => {
    for (let cost = 1; cost <= 9; cost++) {
      const edges: Edge[] = [
        [0, 1, 2],
        [0, 2, 4],
        [1, 2, cost],
        [1, 3, 6],
        [2, 4, 5],
        [3, 4, 7],
        [3, 5, 2],
        [4, 5, 4],
      ];
      let best = Infinity;
      for (let mask = 0; mask < 2 ** edges.length; mask++) {
        const tree = edges.filter((_, i) => mask & (1 << i));
        if (tree.length !== 5) continue;
        const seen = new Set([0]);
        for (let r = 0; r < 6; r++)
          for (const [a, b] of tree) {
            if (seen.has(a) || seen.has(b)) {
              seen.add(a);
              seen.add(b);
            }
          }
        if (seen.size === 6)
          best = Math.min(
            best,
            tree.reduce((v, e) => v + e[2], 0),
          );
      }
      const got = kruskal(6, edges).at(-1)!;
      expect(got.kept.reduce((v, e) => v + e[2], 0)).toBe(best);
    }
  });
  it('BFS returns minimum hop count and leaves disconnected stations unreached', () => {
    expect(
      bfs(
        6,
        [
          [0, 1],
          [1, 2],
          [0, 3],
          [3, 2],
          [2, 4],
        ],
        0,
      ).at(-1)!.distance,
    ).toEqual([0, 1, 2, 1, 3, -1]);
    expect(bfs(1, [], 0).at(-1)!.distance).toEqual([0]);
  });
  it('Floyd detects every tail destination and exits on a null link', () => {
    for (let i = 0; i < 6; i++) {
      const s = floydTrace(6, i);
      expect(s.at(-1)!.lap).toBe(true);
      expect(s.at(-1)!.slow).toBeGreaterThanOrEqual(i);
    }
    expect(floydTrace(6, null).at(-1)!.fast).toBeNull();
  });
  it('the sieve agrees with direct trial division at every admissible bound', () => {
    for (let bound = 2; bound <= 36; bound++) {
      const got = sieve(bound).primes,
        expected = Array.from({ length: bound - 1 }, (_, i) => i + 2).filter(
          (k) =>
            !Array.from({ length: Math.max(0, k - 2) }, (_, i) => i + 2).some((j) => k % j === 0),
        );
      expect(got).toEqual(expected);
    }
  });
  it('Euclid preserves divisors and strictly shrinks each nonzero remainder', () => {
    for (let b = 1; b <= 24; b++) {
      const s = euclid(30, b);
      expect(s.gcd).toBe(
        Math.max(
          ...Array.from({ length: 30 }, (_, i) => i + 1).filter((k) => 30 % k === 0 && b % k === 0),
        ),
      );
      s.steps.forEach((v) => {
        expect(v.a).toBe(v.b * v.q + v.r);
        expect(v.r).toBeLessThan(v.b);
      });
    }
  });
  it('earliest finish matches exhaustive schedules and permits touching endpoints', () => {
    for (let end = 2; end <= 7; end++) {
      const data = [
        { id: 'A', start: 0, end },
        { id: 'B', start: 1, end: 4 },
        { id: 'C', start: 3, end: 5 },
        { id: 'D', start: 4, end: 7 },
        { id: 'E', start: 5, end: 8 },
        { id: 'F', start: 8, end: 10 },
      ];
      let max = 0;
      for (let mask = 0; mask < 64; mask++) {
        const choice = data.filter((_, i) => mask & (1 << i)).sort((a, b) => a.start - b.start);
        if (choice.every((a, i) => !i || choice[i - 1].end <= a.start))
          max = Math.max(max, choice.length);
      }
      expect(schedule(data).at(-1)!.kept.length).toBe(max);
    }
  });
  it('every Hanoi move carries one legal disk and reaches the lower bound', () => {
    for (let n = 1; n <= 5; n++) {
      const s = hanoi(n);
      expect(s.length - 1).toBe(2 ** n - 1);
      for (let i = 1; i < s.length; i++) {
        const prev = s[i - 1],
          cur = s[i];
        expect(prev.pegs[cur.from].at(-1)).toBe(cur.disk);
        expect(cur.pegs[cur.to].at(-1)).toBe(cur.disk);
        for (const p of cur.pegs) expect(p).toEqual([...p].sort((a, b) => b - a));
      }
      expect(s.at(-1)!.pegs[2]).toEqual(s[0].pegs[0]);
    }
  });
  it('draws every chapter boundary and midpoint, both sizes, languages and input extremes', () => {
    expect(Object.keys(drawings).sort()).toEqual(Object.keys(instruments).sort());
    for (const [slug, s] of Object.entries(instruments))
      for (const narrow of [true, false])
        for (const en of [true, false])
          for (const chapter of s.stops.keys())
            for (const progress of [0, 0.5, 1])
              for (const value of [s.min, s.max]) {
                const svg = renderToStaticMarkup(
                  createElement(
                    'svg',
                    null,
                    drawings[slug]({ narrow, en, chapter, progress, value }),
                  ),
                );
                expect(svg, slug).not.toMatch(/NaN|Infinity|undefined/);
                expect(svg, slug).toContain('<text');
              }
  });
});
