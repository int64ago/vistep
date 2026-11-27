export interface Edge {
  a: number;
  b: number;
  weight: number;
}

export function edges(data: [number, number, number?][]): Edge[] {
  return data.map(([a, b, weight = 1]) => ({ a, b, weight }));
}

export function neighbors(graph: Edge[], node: number, directed = false) {
  return graph.flatMap((edge, index) => {
    if (edge.a === node) return [{ to: edge.b, index }];
    if (!directed && edge.b === node) return [{ to: edge.a, index }];
    return [];
  });
}

export const branches = edges([
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 1],
  [0, 4],
  [4, 5],
  [5, 6],
  [6, 4],
]);

export function depthFirstTrace(graph: Edge[], start: number) {
  const trace: { stack: number[]; discovered: number[]; tree: number[]; returning: boolean }[] = [];
  const stack: number[] = [];
  const discovered: number[] = [];
  const tree: number[] = [];
  function record(returning: boolean) {
    trace.push({ stack: [...stack], discovered: [...discovered], tree: [...tree], returning });
  }
  function visit(vertex: number) {
    discovered.push(vertex);
    stack.push(vertex);
    record(false);
    for (const { to, index } of neighbors(graph, vertex)) {
      if (discovered.includes(to)) continue;
      tree.push(index);
      visit(to);
    }
    stack.pop();
    record(true);
  }
  visit(start);
  return trace;
}

export const roads = edges([
  [0, 1, 4],
  [0, 2, 2],
  [1, 2, 1],
  [1, 3, 5],
  [2, 4, 8],
  [2, 3, 7],
  [3, 4, 3],
  [3, 5, 6],
  [4, 5, 9],
]);

export function primTrace(graph: Edge[], start: number) {
  const tree: number[] = [];
  const vertices = new Set([start]);
  const trace: { cut: number[]; tree: number[]; reached: number[]; cost: number }[] = [];
  let cost = 0;
  for (;;) {
    const cut = graph
      .map((edge, index) => ({ edge, index }))
      .filter(({ edge }) => vertices.has(edge.a) !== vertices.has(edge.b))
      .sort((left, right) => left.edge.weight - right.edge.weight);
    trace.push({
      cut: cut.map(({ index }) => index),
      tree: [...tree],
      reached: [...vertices],
      cost,
    });
    const next = cut[0];
    if (!next) return trace;
    vertices.add(next.edge.a);
    vertices.add(next.edge.b);
    tree.push(next.index);
    cost += next.edge.weight;
  }
}

export const fares = edges([
  [0, 1, 3],
  [0, 2, 7],
  [1, 2, 2],
  [1, 3, 8],
  [2, 3, -6],
  [3, 4, 3],
  [0, 4, 8],
]);

export function bellmanLayers(graph: Edge[], count: number, source: number) {
  const base = Array.from({ length: count }, (_, i) => (i === source ? 0 : Infinity));
  const layers = [{ distance: base, previous: base.map(() => -1), updated: [] as number[] }];
  for (let pass = 1; pass < count; pass += 1) {
    const last = layers[pass - 1];
    const distance = [...last.distance];
    const previous = [...last.previous];
    const updated = new Set<number>();
    graph.forEach(({ a, b, weight }, index) => {
      const estimate = last.distance[a] + weight;
      if (estimate >= distance[b]) return;
      distance[b] = estimate;
      previous[b] = index;
      updated.add(b);
    });
    layers.push({ distance, previous, updated: [...updated] });
  }
  return layers;
}

export const connections = edges([
  [0, 1, 2],
  [0, 2, 9],
  [1, 2, 3],
  [1, 3, 8],
  [2, 3, 1],
  [3, 0, 4],
]);

export function floydLayers(graph: Edge[], count: number) {
  const direct = Array.from({ length: count }, (_, a) =>
    Array.from({ length: count }, (_, b) => (a === b ? 0 : Infinity)),
  );
  graph.forEach(({ a, b, weight }) => {
    direct[a][b] = Math.min(direct[a][b], weight);
  });
  const layers = [{ distances: direct, changes: [] as [number, number][] }];
  for (let via = 0; via < count; via += 1) {
    const last = layers[via].distances;
    const changes: [number, number][] = [];
    const distances = last.map((row, a) =>
      row.map((distance, b) => {
        const detour = last[a][via] + last[via][b];
        if (detour >= distance) return distance;
        changes.push([a, b]);
        return detour;
      }),
    );
    layers.push({ distances, changes });
  }
  return layers;
}

export const pairings = edges([
  [0, 0],
  [0, 1],
  [1, 0],
  [2, 1],
  [2, 2],
  [3, 2],
  [3, 3],
]);

export function matchingTrace(graph: Edge[], size: number) {
  const partner = Array<number>(size).fill(-1);
  const trace: { matched: number[]; path: number[] }[] = [{ matched: [], path: [] }];
  for (let start = 0; start < size; start += 1) {
    const seen = new Set<number>();
    function tryKey(left: number): number[] | undefined {
      for (let index = 0; index < graph.length; index += 1) {
        const { a, b } = graph[index];
        if (a !== left || seen.has(b)) continue;
        seen.add(b);
        const old = partner[b];
        const detour = old === -1 ? [] : tryKey(graph[old].a);
        if (!detour) continue;
        partner[b] = index;
        return old === -1 ? [index] : [index, old, ...detour];
      }
    }
    const path = tryKey(start);
    if (!path) continue;
    trace.push({ matched: trace[trace.length - 1].matched, path });
    trace.push({ matched: partner.filter((edge) => edge !== -1), path: [] });
  }
  return trace;
}

export function componentWithout(graph: Edge[], start: number, removed: number) {
  const reached = new Set([start]);
  const queue = [start];
  const through: number[] = [];
  for (const vertex of queue) {
    for (const { to, index } of neighbors(graph, vertex)) {
      if (index === removed || reached.has(to)) continue;
      reached.add(to);
      queue.push(to);
      through.push(index);
    }
  }
  return { reached: [...reached], through };
}

export const walkways = edges([
  [0, 1],
  [1, 2],
  [2, 0],
  [1, 3],
  [3, 4],
  [4, 1],
  [2, 5],
]);

export function eulerTrace(graph: Edge[], start: number) {
  const trace: { work: number[]; trail: number[]; used: number[]; locked: number[] }[] = [];
  const work = [{ vertex: start, edge: -1 }];
  const trail: number[] = [];
  const used = new Set<number>();
  const locked: number[] = [];
  function record() {
    trace.push({
      work: work.map(({ vertex }) => vertex),
      trail: [...trail],
      used: [...used],
      locked: [...locked],
    });
  }
  record();
  while (work.length) {
    const { vertex, edge } = work[work.length - 1];
    const next = neighbors(graph, vertex).find(({ index }) => !used.has(index));
    if (next) {
      used.add(next.index);
      work.push({ vertex: next.to, edge: next.index });
    } else {
      trail.unshift(vertex);
      if (edge !== -1) locked.unshift(edge);
      work.pop();
    }
    record();
  }
  return trace;
}
