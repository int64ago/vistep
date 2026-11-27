export const gear = [
  { weight: 2, value: 3 },
  { weight: 3, value: 6 },
  { weight: 4, value: 7 },
];
export function pack(items: typeof gear, limit: number) {
  const table = [Array<number>(limit + 1).fill(0)];
  for (const { weight, value } of items) {
    const previous = table.at(-1)!;
    table.push(
      previous.map((without, capacity) =>
        capacity < weight ? without : Math.max(without, value + previous[capacity - weight]),
      ),
    );
  }
  function selected(row: number, capacity: number) {
    const choices: number[] = [];
    for (let index = row; index > 0; index -= 1) {
      if (table[index][capacity] === table[index - 1][capacity]) continue;
      choices.unshift(index - 1);
      capacity -= items[index - 1].weight;
    }
    return choices;
  }
  return { table, selected };
}

export const jobs = [
  { start: 0, end: 2, payoff: 3 },
  { start: 1, end: 4, payoff: 8 },
  { start: 2, end: 5, payoff: 4 },
  { start: 4, end: 6, payoff: 5 },
  { start: 5, end: 8, payoff: 6 },
  { start: 6, end: 9, payoff: 4 },
];
export function booking(sorted: typeof jobs) {
  const optimal: { payoff: number; chosen: number[]; previous: number; withJob: number }[] = [
    { payoff: 0, chosen: [], previous: -1, withJob: 0 },
  ];
  const greedy = [[]] as number[][];
  sorted.forEach(({ start, payoff }, i) => {
    const previous = sorted.slice(0, i).findLastIndex(({ end }) => end <= start);
    const canCombine = optimal[previous + 1];
    const skip = optimal[i];
    const withJob = canCombine.payoff + payoff;
    optimal.push(
      withJob > skip.payoff
        ? { payoff: withJob, chosen: [...canCombine.chosen, i], previous, withJob }
        : { ...skip, previous, withJob },
    );
    const former = greedy[i];
    greedy.push(
      former.length === 0 || sorted[former.at(-1)!].end <= start ? [...former, i] : former,
    );
  });
  return { optimal, greedy };
}

export const deck = [6, 2, 5, 3, 7, 4, 8];
export function patience(values: number[]) {
  const piles: number[][] = [];
  const predecessor = Array<number>(values.length).fill(-1);
  const trace = [{ piles: [] as number[][], subsequence: [] as number[] }];
  for (const [i, value] of values.entries()) {
    let position = piles.findIndex((pile) => values[pile.at(-1)!] >= value);
    if (position === -1) {
      position = piles.length;
      piles.push([]);
    }
    if (position > 0) predecessor[i] = piles[position - 1].at(-1)!;
    piles[position].push(i);
    const subsequence: number[] = [];
    for (let j = piles.at(-1)!.at(-1)!; j >= 0; j = predecessor[j]) subsequence.unshift(j);
    trace.push({ piles: piles.map((pile) => [...pile]), subsequence });
  }
  return trace;
}

export function matrixPlans(dims: number[]) {
  const count = dims.length - 1;
  const cost = Array.from({ length: count }, () => Array<number>(count).fill(0));
  const choices = Array.from({ length: count }, () =>
    Array.from({ length: count }, () => [] as number[]),
  );
  for (let span = 2; span <= count; span += 1) {
    for (let start = 0; start + span <= count; start += 1) {
      const end = start + span - 1;
      for (let cut = start; cut < end; cut += 1) {
        choices[start][end].push(
          cost[start][cut] + cost[cut + 1][end] + dims[start] * dims[cut + 1] * dims[end + 1],
        );
      }
      cost[start][end] = Math.min(...choices[start][end]);
    }
  }
  return { cost, choices };
}

export const denominations = [1, 3, 4];
export function countChange(coins: number[], max: number) {
  const initial = [1, ...Array<number>(max).fill(0)];
  const table = [initial];
  for (const coin of coins) {
    const last = table.at(-1)!;
    const row = [...last];
    for (let amount = coin; amount <= max; amount += 1) row[amount] += row[amount - coin];
    table.push(row);
  }
  function examples(row: number, amount: number): number[][] {
    if (amount === 0) return [[]];
    if (row === 0) return [];
    const coin = coins[row - 1];
    const without = examples(row - 1, amount);
    return !without.length && coin > amount
      ? []
      : [
          ...without,
          ...(amount >= coin ? examples(row, amount - coin).map((tail) => [...tail, coin]) : []),
        ];
  }
  return { table, examples };
}

export interface StairCall {
  value: number;
  index: number;
  parent?: number;
  cached: boolean;
  depth: number;
}
export function stairSolve(steps: number, memoized: boolean) {
  const calls: StairCall[] = [];
  const memo = new Map<number, number>();
  function solve(value: number, depth: number, parent?: number): number {
    const index = calls.length;
    calls.push({ value, index, parent, depth, cached: memo.has(value) });
    const known = memo.get(value);
    if (known !== undefined) return known;
    const result =
      value < 2 ? 1 : solve(value - 1, depth + 1, index) + solve(value - 2, depth + 1, index);
    if (memoized) memo.set(value, result);
    return result;
  }
  return { ways: solve(steps, 0), calls };
}
