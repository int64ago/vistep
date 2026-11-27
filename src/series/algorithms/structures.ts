export type Edge = readonly [number, number, number];
export function kruskal(count: number, edges: readonly Edge[]) {
  const groups = Array.from({ length: count }, (_, i) => i);
  const kept: Edge[] = [];
  const trace = [
    { edge: null as Edge | null, groups: [...groups], kept: [...kept], accepted: false },
  ];
  for (const e of [...edges].sort((a, b) => a[2] - b[2])) {
    const from = groups[e[0]],
      to = groups[e[1]],
      accepted = from !== to;
    if (accepted) {
      kept.push(e);
      for (let i = 0; i < count; i++) if (groups[i] === to) groups[i] = from;
    }
    trace.push({ edge: e, groups: [...groups], kept: [...kept], accepted });
    if (kept.length === count - 1) break;
  }
  return trace;
}

export function bfs(count: number, edges: readonly (readonly [number, number])[], start: number) {
  const neighbors = Array.from({ length: count }, () => [] as number[]);
  for (const [a, b] of edges) {
    neighbors[a].push(b);
    neighbors[b].push(a);
  }
  const queue = [start],
    distance = Array<number>(count).fill(-1),
    prev = Array<number>(count).fill(-1);
  distance[start] = 0;
  const frame = (active: number) => ({
    active,
    queue: [...queue],
    distance: [...distance],
    prev: [...prev],
  });
  const trace = [frame(-1)];
  while (queue.length) {
    const active = queue.shift()!;
    for (const n of neighbors[active])
      if (distance[n] === -1) {
        distance[n] = distance[active] + 1;
        prev[n] = active;
        queue.push(n);
      }
    trace.push(frame(active));
  }
  return trace;
}

export function floydTrace(count: number, entry: number | null) {
  const next = (a: number) => (a === count - 1 ? entry : a + 1);
  let slow: number | null = 0,
    fast: number | null = 0;
  const frames = [
    { slow, fast, lap: false } as { slow: number | null; fast: number | null; lap: boolean },
  ];
  do {
    slow = slow === null ? null : next(slow);
    fast = fast === null ? null : next(fast);
    fast = fast === null ? null : next(fast);
    const lap = slow !== null && slow === fast;
    frames.push({ slow, fast, lap });
    if (lap || fast === null) break;
  } while (true);
  return frames;
}

export function sieve(limit: number) {
  const composite = Array<boolean>(limit + 1).fill(false);
  const frames = [{ p: 0, mark: 0, composite: [...composite] }];
  for (let p = 2; p * p <= limit; p++)
    if (!composite[p]) {
      for (let k = p * p; k <= limit; k += p) {
        composite[k] = true;
        frames.push({ p, mark: k, composite: [...composite] });
      }
    }
  return {
    frames,
    primes: Array.from({ length: Math.max(0, limit - 1) }, (_, i) => i + 2).filter(
      (n) => !composite[n],
    ),
  };
}

export function euclid(a: number, b: number) {
  const steps: { a: number; b: number; q: number; r: number }[] = [];
  while (b > 0) {
    const q = Math.floor(a / b),
      r = a % b;
    steps.push({ a, b, q, r });
    [a, b] = [b, r];
  }
  return { steps, gcd: a };
}

export type Interval = { id: string; start: number; end: number };
export function schedule(intervals: Interval[]) {
  const sorted = [...intervals].sort((a, b) => a.end - b.end || a.start - b.start);
  const kept: Interval[] = [];
  const trace = [
    { current: null as Interval | null, kept: [...kept], considered: [] as Interval[] },
  ];
  let end = -Infinity;
  for (const [i, interval] of sorted.entries()) {
    if (interval.start >= end) {
      kept.push(interval);
      end = interval.end;
    }
    trace.push({ current: interval, kept: [...kept], considered: sorted.slice(0, i + 1) });
  }
  return trace;
}

export function hanoi(n: number) {
  const pegs = [Array.from({ length: n }, (_, i) => n - i), [] as number[], [] as number[]];
  const frame = (disk: number, from: number, to: number) => ({
    disk,
    from,
    to,
    pegs: pegs.map((p) => [...p]),
  });
  const frames = [frame(0, 0, 0)];
  function move(k: number, from: number, to: number, free: number) {
    if (k === 0) return;
    move(k - 1, from, free, to);
    const disk = pegs[from].pop()!;
    pegs[to].push(disk);
    frames.push(frame(disk, from, to));
    move(k - 1, free, to, from);
  }
  move(n, 0, 2, 1);
  return frames;
}
