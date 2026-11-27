import type { Drawing } from '../types';
import { chain, change, knapsack, patiencePiles, stairs, weightedBooking } from './dp-art';
import { bellman, bridges, depthFirst, euler, floyd, matching, prim } from './graph-art';

import { power, reservoir, rolling, runnerUp, select, stable } from './operation-art';
import { avl, growth, linearProbe, ring, skip, span } from './structure-art';

export const drawings: Record<string, Drawing> = {
  'depth-first-search': depthFirst,
  'prim-frontier': prim,
  'bellman-ford': bellman,
  'floyd-warshall': floyd,
  'bipartite-matching': matching,
  'graph-bridges': bridges,
  'euler-trail': euler,
  'avl-tree-rotation': avl,
  'linear-probing': linearProbe,
  'dynamic-array-growth': growth,
  'ring-buffer': ring,
  'monotone-stack': span,
  'skip-list': skip,
  'zero-one-knapsack': knapsack,
  'weighted-interval-scheduling': weightedBooking,
  'patience-lis': patiencePiles,
  'matrix-chain-order': chain,
  'coin-change-combinations': change,
  'memoized-stairs': stairs,
  'rabin-karp': rolling,
  'reservoir-sampling': reservoir,
  'deferred-acceptance': stable,
  'binary-exponentiation': power,
  'quickselect-partition': select,
  'tournament-second': runnerUp,
};
