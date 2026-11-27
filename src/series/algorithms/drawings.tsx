import type { Drawing } from '../types';
import {
  counting,
  edit,
  fenwick,
  insertion,
  kmp,
  lcs,
  prefix,
  radix,
  segment,
  trie,
} from './sequence-drawings';
import { breadth, cycle, intervals, mst, primes, remainder, towers } from './structure-drawings';

export const drawings: Record<string, Drawing> = {
  'insertion-sort': insertion,
  'counting-sort': counting,
  'radix-sort': radix,
  'prefix-sums': prefix,
  'fenwick-tree': fenwick,
  'segment-tree': segment,
  'prefix-trie': trie,
  'kmp-search': kmp,
  'edit-distance': edit,
  'longest-common-subsequence': lcs,
  'kruskal-mst': mst,
  'breadth-first-search': breadth,
  'floyd-cycle-detection': cycle,
  'sieve-eratosthenes': primes,
  'euclidean-algorithm': remainder,
  'interval-scheduling': intervals,
  'hanoi-recursion': towers,
};
