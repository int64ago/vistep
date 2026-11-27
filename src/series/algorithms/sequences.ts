/** All indices in the lesson models are zero based unless explicitly marked. */
export function integer(value: number, low: number, high: number) {
  return Math.max(low, Math.min(high, Math.round(Number.isFinite(value) ? value : low)));
}

export function insertionTrace(input: readonly number[]) {
  const cards = input.map((value, id) => ({ value, id }));
  const frames = [{ cards: [...cards], boundary: 1, active: -1, moves: 0 }];
  let moves = 0;
  for (let i = 1; i < cards.length; i++) {
    const active = cards[i].id;
    frames.push({ cards: [...cards], boundary: i, active, moves });
    for (let j = i; j > 0 && cards[j].value < cards[j - 1].value; j--) {
      [cards[j], cards[j - 1]] = [cards[j - 1], cards[j]];
      moves++;
      frames.push({ cards: [...cards], boundary: i, active, moves });
    }
    frames.push({ cards: [...cards], boundary: i + 1, active: -1, moves });
  }
  return frames;
}

export function countingTrace(input: readonly number[], alphabet: number) {
  const counts = Array<number>(alphabet).fill(0);
  const sorted: number[] = [];
  const frame = (read: number, bucket: number) => ({
    read,
    bucket,
    counts: [...counts],
    sorted: [...sorted],
  });
  const frames = [frame(0, -1)];
  for (const [i, n] of input.entries()) {
    if (!Number.isInteger(n) || n < 0 || n >= alphabet) throw new RangeError('Invalid key');
    counts[n]++;
    frames.push(frame(i + 1, n));
  }
  for (const [n, count] of counts.entries()) {
    for (let i = 0; i < count; i++) {
      sorted.push(n);
      frames.push(frame(input.length, n));
    }
  }
  return frames;
}

export function radixTrace(input: readonly number[], base = 3, digits = 2) {
  if (
    base < 2 ||
    !Number.isInteger(base) ||
    !Number.isInteger(digits) ||
    digits < 1 ||
    input.some((n) => !Number.isInteger(n) || n < 0 || n >= base ** digits)
  )
    throw new RangeError('Invalid positional representation');
  let order = [...input];
  const frames: {
    order: number[];
    buckets: number[][];
    digit: number;
    read: number;
    collected: boolean;
  }[] = [];
  for (let digit = 0; digit < digits; digit++) {
    const buckets = Array.from({ length: base }, () => [] as number[]);
    const store = (read: number, collected: boolean) =>
      frames.push({
        order: [...order],
        buckets: buckets.map((a) => [...a]),
        digit,
        read,
        collected,
      });
    store(0, false);
    for (const [i, n] of order.entries()) {
      buckets[Math.floor(n / base ** digit) % base].push(n);
      store(i + 1, false);
    }
    order = buckets.flat();
    store(order.length, true);
  }
  return frames;
}

export function rangePrefix(values: readonly number[], left: number, end: number) {
  const prefix = [0];
  for (const value of values) prefix.push(prefix.at(-1)! + value);
  return { prefix, sum: prefix[end] - prefix[left], left, end };
}

export function fenwickQuery(values: readonly number[], end: number) {
  const blocks = values.map((_, i) => {
    const end = i + 1,
      start = end - (end & -end);
    return { start, end, value: values.slice(start, end).reduce((a, b) => a + b, 0) };
  });
  const visited: typeof blocks = [];
  for (let j = integer(end, 0, values.length); j; j -= j & -j) visited.push(blocks[j - 1]);
  return { blocks, visited, sum: visited.reduce((s, b) => s + b.value, 0) };
}

export function segmentQuery(values: readonly number[], left: number, end: number) {
  type Node = { left: number; end: number; min: number; level: number };
  const nodes: Node[] = [],
    accepted: Node[] = [];
  function visit(lo: number, hi: number, level: number, needed: boolean) {
    const n = { left: lo, end: hi, min: Math.min(...values.slice(lo, hi)), level };
    nodes.push(n);
    const full = lo >= left && hi <= end;
    if (needed && full) accepted.push(n);
    if (hi - lo <= 1) return;
    const mid = Math.floor((lo + hi) / 2);
    const recurse = needed && !full && lo < end && hi > left;
    visit(lo, mid, level + 1, recurse);
    visit(mid, hi, level + 1, recurse);
  }
  if (values.length) visit(0, values.length, 0, true);
  return { nodes, accepted, min: Math.min(...accepted.map((n) => n.min)) };
}

export function trieQuery(words: readonly string[], query: string) {
  const edges = new Map<string, Set<string>>([['', new Set()]]);
  const terminal = new Set(words);
  for (const word of words) {
    let prefix = '';
    for (const letter of word) {
      edges.get(prefix)!.add(letter);
      prefix += letter;
      if (!edges.has(prefix)) edges.set(prefix, new Set());
    }
  }
  const path = [''];
  for (const c of query) {
    const prev = path.at(-1)!;
    if (!edges.get(prev)?.has(c)) break;
    path.push(prev + c);
  }
  const found = path.at(-1) === query;
  return {
    edges,
    terminal,
    path,
    found,
    exact: found && terminal.has(query),
    completions: found ? [...terminal].filter((w) => w.startsWith(query)) : [],
  };
}

export function kmpTrace(text: string, pattern: string) {
  if (!pattern) throw new RangeError('A nonempty pattern is required');
  const border = Array<number>(pattern.length).fill(0);
  for (let i = 1, j = 0; i < pattern.length; i++) {
    while (j && pattern[i] !== pattern[j]) j = border[j - 1];
    if (pattern[i] === pattern[j]) j++;
    border[i] = j;
  }
  const frames = [{ i: 0, j: 0, start: 0, phase: 'ready' }];
  let i = 0,
    j = 0;
  while (i < text.length) {
    if (text[i] === pattern[j]) {
      i++;
      j++;
      frames.push({ i, j, start: i - j, phase: 'match' });
      if (j === pattern.length) return { frames, border, index: i - j };
    } else if (j) {
      frames.push({ i, j, start: i - j, phase: 'mismatch' });
      j = border[j - 1];
      frames.push({ i, j, start: i - j, phase: 'fallback' });
    } else {
      i++;
      frames.push({ i, j, start: i, phase: 'skip' });
    }
  }
  return { frames, border, index: -1 };
}

export function alignment(a: string, b: string, kind: 'edit' | 'lcs', substitute = 1) {
  const d = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (kind === 'edit' ? i + j : 0)),
  );
  const cells: [number, number][] = [];
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      d[i][j] =
        kind === 'edit'
          ? Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (same ? 0 : substitute))
          : same
            ? d[i - 1][j - 1] + 1
            : Math.max(d[i - 1][j], d[i][j - 1]);
      cells.push([i, j]);
    }
  let i = a.length,
    j = b.length;
  const path: [[number, number], ...[number, number][]] = [[i, j]],
    matches: [number, number][] = [];
  while (i || j) {
    const same = i > 0 && j > 0 && a[i - 1] === b[j - 1];
    if (same || (kind === 'edit' && i && j && d[i][j] === d[i - 1][j - 1] + substitute)) {
      if (same) matches.unshift([i - 1, j - 1]);
      i--;
      j--;
    } else if (i && (j === 0 || d[i][j] === d[i - 1][j] + Number(kind === 'edit'))) i--;
    else j--;
    path.push([i, j]);
  }
  return { d, cells, path, matches, value: d[a.length][b.length] };
}
