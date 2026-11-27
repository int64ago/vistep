export interface Node {
  key: number;
  left?: Node;
  right?: Node;
}

export const avlKeys = [40, 16, 30, 58, 50];
export function height(node?: Node): number {
  return node ? 1 + Math.max(height(node.left), height(node.right)) : 0;
}
export function balance(node: Node) {
  return height(node.left) - height(node.right);
}
export function inorder(node?: Node): number[] {
  return node ? [...inorder(node.left), node.key, ...inorder(node.right)] : [];
}
function left(node: Node): Node {
  if (!node.right) return node;
  return { ...node.right, left: { ...node, right: node.right.left } };
}
function right(node: Node): Node {
  if (!node.left) return node;
  return { ...node.left, right: { ...node, left: node.left.right } };
}
export function avlTrace(keys: number[]) {
  const trace: { root: Node; pivot: number; kind: 'insert' | 'left' | 'right' }[] = [];
  let root: Node | undefined;
  type RecordNode = (node: Node, pivot: number, kind: 'insert' | 'left' | 'right') => void;
  for (const key of keys) {
    function insert(node: Node | undefined, record: RecordNode): Node {
      if (!node) {
        const branch = { key };
        record(branch, key, 'insert');
        return branch;
      }
      const parent = node;
      if (key < parent.key) {
        const child = insert(parent.left, (branch, pivot, kind) =>
          record({ ...parent, left: branch }, pivot, kind),
        );
        node = { ...parent, left: child };
      } else if (key > parent.key) {
        const child = insert(parent.right, (branch, pivot, kind) =>
          record({ ...parent, right: branch }, pivot, kind),
        );
        node = { ...parent, right: child };
      }
      if (balance(node) > 1 && node.left) {
        if (balance(node.left) < 0) {
          const pivot = node.left.key;
          node = { ...node, left: left(node.left) };
          record(node, pivot, 'left');
        }
        const pivot = node.key;
        node = right(node);
        record(node, pivot, 'right');
      } else if (balance(node) < -1 && node.right) {
        if (balance(node.right) > 0) {
          const pivot = node.right.key;
          node = { ...node, right: right(node.right) };
          record(node, pivot, 'right');
        }
        const pivot = node.key;
        node = left(node);
        record(node, pivot, 'left');
      }
      return node;
    }
    root = insert(root, (tree, pivot, kind) => trace.push({ root: tree, pivot, kind }));
  }
  return trace;
}

export function probe(slots: (number | null)[], key: number) {
  const start = ((key % slots.length) + slots.length) % slots.length;
  const path: number[] = [];
  for (let step = 0; step < slots.length; step += 1) {
    const index = (start + step) % slots.length;
    path.push(index);
    if (slots[index] === key) return { path, found: true, available: false };
    if (slots[index] === null) return { path, found: false, available: true };
  }
  return { path, found: false, available: false };
}

export const insertKeys = [5, 12, 19, 6, 2];
export function probingTrace(keys: number[], capacity: number, missing: number) {
  type State = {
    slots: (number | null)[];
    path: number[];
    key: number | null;
    mode: 'insert' | 'find' | 'placed' | 'missing';
  };
  const slots = Array<number | null>(capacity).fill(null);
  const snapshots: State[] = [{ slots: [...slots], path: [], key: null, mode: 'insert' }];
  for (const key of keys) {
    const result = probe(slots, key);
    let path: number[] = [];
    for (const index of result.path) {
      path = [...path, index];
      snapshots.push({ slots: [...slots], path, key, mode: 'insert' });
    }
    if (result.available) {
      slots[result.path.at(-1)!] = key;
      snapshots.push({ slots: [...slots], path, key, mode: 'placed' });
    }
  }
  const { path, found } = probe(slots, missing);
  path.forEach((_, i) =>
    snapshots.push({ slots: [...slots], path: path.slice(0, i + 1), key: missing, mode: 'find' }),
  );
  if (!found) snapshots.push({ slots: [...slots], path, key: missing, mode: 'missing' });
  return snapshots;
}

export function doublingTrace(count: number) {
  const trace = [{ size: 0, capacity: 1, copied: 0, total: 0 }];
  for (let size = 1; size <= count; size += 1) {
    const last = trace[size - 1];
    const copied = last.size === last.capacity ? last.size : 0;
    trace.push({
      size,
      capacity: copied ? last.capacity * 2 : last.capacity,
      copied,
      total: last.total + copied,
    });
  }
  return trace;
}

export const ringActions: (string | null)[] = [
  'A',
  'B',
  'C',
  'D',
  null,
  null,
  'E',
  'F',
  'G',
  'H',
  null,
  null,
  null,
  null,
  null,
  null,
];
export function ringTrace(capacity: number, actions: (string | null)[]) {
  type Snapshot = {
    slots: (string | null)[];
    head: number;
    size: number;
    tail: number;
    latest: number;
    removed: string[];
  };
  const slots = Array<string | null>(capacity).fill(null);
  const removed: string[] = [];
  const trace: Snapshot[] = [];
  let head = 0;
  let size = 0;
  function record(latest: number) {
    trace.push({
      slots: [...slots],
      head,
      size,
      tail: (head + size) % capacity,
      latest,
      removed: [...removed],
    });
  }
  record(-1);
  for (const action of actions) {
    if (action === null && size > 0) {
      removed.push(slots[head]!);
      slots[head] = null;
      const latest = head;
      head = (head + 1) % capacity;
      size -= 1;
      record(latest);
    } else if (action !== null && size < capacity) {
      const latest = (head + size) % capacity;
      slots[latest] = action;
      size += 1;
      record(latest);
    } else {
      record(-1);
    }
  }
  return trace;
}

export const prices = [8, 6, 4, 5, 7, 7, 10];
export function spanTrace(values: number[]) {
  const snapshots: { next: number; stack: number[]; span: (number | null)[]; popped?: number }[] =
    [];
  const stack: number[] = [];
  const span = Array<number | null>(values.length).fill(null);
  function record(next: number, popped?: number) {
    snapshots.push({ next, stack: [...stack], span: [...span], popped });
  }
  record(0);
  for (let i = 0; i < values.length; i += 1) {
    while (stack.length && values[stack.at(-1)!] <= values[i]) record(i, stack.pop());
    span[i] = i - (stack.at(-1) ?? -1);
    stack.push(i);
    record(i);
  }
  return snapshots;
}

export const towers = [
  { key: 3, height: 1 },
  { key: 5, height: 3 },
  { key: 7, height: 1 },
  { key: 10, height: 2 },
  { key: 13, height: 4 },
  { key: 15, height: 1 },
  { key: 18, height: 2 },
];
export function skipSearch(input: typeof towers, target: number) {
  let index = -1;
  const top = Math.max(...input.map(({ height }) => height), 1) - 1;
  const path: { index: number; level: number }[] = [{ index, level: top }];
  for (let level = top; level >= 0; level -= 1) {
    if (level < top) path.push({ index, level });
    for (;;) {
      const next = input.findIndex((node, candidate) => candidate > index && node.height > level);
      if (next === -1 || input[next].key >= target) break;
      index = next;
      path.push({ index, level });
    }
  }
  const candidate = input[index + 1]?.key;
  return { path, candidate, found: candidate === target };
}
