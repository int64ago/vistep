export const streamText = 'CABABACBAB';
export const pattern = 'BAB';

function digit(letter: string) {
  return letter.charCodeAt(0) - 64;
}
export function rollingSearch(text: string, target: string, base: number, modulus: number) {
  if (target.length === 0 || target.length > text.length) return [];
  const hash = (word: string) =>
    Array.from(word).reduce((n, letter) => (n * base + digit(letter)) % modulus, 0);
  let leading = 1;
  for (let i = 1; i < target.length; i += 1) leading = (leading * base) % modulus;
  const fingerprint = hash(target);
  let current = hash(text.slice(0, target.length));
  return Array.from({ length: text.length - target.length + 1 }, (_, start) => {
    const window = text.slice(start, start + target.length);
    if (start > 0) {
      const withoutFirst =
        (((current - digit(text[start - 1]) * leading) % modulus) + modulus) % modulus;
      current = (withoutFirst * base + digit(window.at(-1)!)) % modulus;
    }
    return {
      start,
      window,
      hash: current,
      fingerprint,
      candidate: current === fingerprint,
      match: current === fingerprint && window === target,
    };
  });
}

export const draws = [1, 5, 2, 7, 3, 7, 4];
export function reservoirTrace(
  capacity: number,
  count: number,
  sampleIndex: (seen: number) => number,
) {
  const reservoir: number[] = [];
  const trace = [{ ids: [] as number[], slot: 0, evicted: 0, retention: 0 }];
  for (let seen = 1; seen <= count; seen += 1) {
    const slot = seen <= capacity ? seen : sampleIndex(seen);
    const evicted = slot <= capacity ? (reservoir[slot - 1] ?? 0) : 0;
    if (slot <= capacity) reservoir[slot - 1] = seen;
    trace.push({ ids: [...reservoir], slot, evicted, retention: Math.min(capacity, seen) / seen });
  }
  return trace;
}

export const preference = [
  [0, 1, 2],
  [0, 1, 2],
  [1, 0, 2],
];
export const priority = [
  [1, 0, 2],
  [0, 2, 1],
  [2, 0, 1],
];
export function deferred(proposers: number[][], seats: number[][]) {
  const held = seats.map(() => -1);
  const next = proposers.map(() => 0);
  const waiting = proposers.map((_, i) => i);
  const trace = [{ held: [...held], candidate: -1, seat: -1, released: -1 }];
  while (waiting.length) {
    const candidate = waiting.shift()!;
    const seat = proposers[candidate][next[candidate]++];
    if (seat === undefined) continue;
    const old = held[seat];
    const keep = old === -1 || seats[seat].indexOf(candidate) < seats[seat].indexOf(old);
    const released = keep ? old : candidate;
    if (keep) held[seat] = candidate;
    if (released >= 0) waiting.push(released);
    trace.push({ held: [...held], candidate, seat, released });
  }
  return trace;
}

export function binaryPower(base: bigint, exponent: number, width: number) {
  const factors = [];
  let factor = base,
    product = 1n;
  let bits = exponent;
  for (let i = 0; i < width; i += 1) {
    const selected = bits % 2 === 1;
    if (selected) product *= factor;
    factors.push({ selected, place: 2 ** i, factor, product });
    bits = Math.floor(bits / 2);
    if (i + 1 < width) factor *= factor;
  }
  return { factors, product };
}

export const unsorted = [9, 2, 6, 2, 7, 4, 5];
export function selection(keys: number[], rank: number) {
  if (rank < 1 || rank > keys.length) return [];
  type Entry = { value: number; id: number };
  const trace: { active: Entry[]; pivot: Entry; groups: Entry[][]; rank: number; kept: number }[] =
    [];
  let active = keys.map((value, id) => ({ value, id }));
  for (;;) {
    const pivot = active[Math.floor(active.length / 2)];
    const groups = Array.from({ length: 3 }, () => [] as Entry[]);
    for (const entry of active) {
      const group = entry.value < pivot.value ? 0 : entry.value === pivot.value ? 1 : 2;
      groups[group].push(entry);
    }
    const kept = rank <= groups[0].length ? 0 : rank <= groups[0].length + groups[1].length ? 1 : 2;
    trace.push({ active, pivot, groups, rank, kept });
    if (kept === 1) return trace;
    if (kept === 2) rank -= groups[0].length + groups[1].length;
    active = groups[kept];
  }
}

export const bracketScores = [7, 11, 4, 9, 13, 3, 10, 6];
export function tournament(scores: number[]) {
  let active = scores.map((_, id) => id);
  const leaders = [active];
  const lostTo = scores.map(() => [] as number[]);
  while (active.length > 1) {
    const next: number[] = [];
    for (let i = 0; i < active.length; i += 2) {
      if (i + 1 === active.length) {
        next.push(active[i]);
        break;
      }
      const a = active[i],
        b = active[i + 1];
      const [win, lose] = scores[a] >= scores[b] ? [a, b] : [b, a];
      next.push(win);
      lostTo[win].push(lose);
    }
    leaders.push(next);
    active = next;
  }
  const champion = active[0];
  const candidates = lostTo[champion] ?? [];
  const second = candidates.reduce(
    (winner, id) => (winner === undefined || scores[id] > scores[winner] ? id : winner),
    undefined as number | undefined,
  );
  return { leaders, champion, candidates, second };
}
