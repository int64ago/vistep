import type { Drawing } from '../types';
import {
  booking,
  countChange,
  deck,
  denominations,
  gear,
  jobs,
  matrixPlans,
  pack,
  patience,
  stairSolve,
} from '../../models/algorithms-next/dp-models';
import {
  amber,
  Arrow,
  at,
  center,
  ink,
  jade,
  local,
  pearl,
  rust,
  secondary,
  smoke,
  Tag,
  teal,
  Word,
} from './ink';

const packed = pack(gear, 8);
export const knapsack: Drawing = (frame) => {
  const limit = at(frame.value, 9);
  const rows = frame.chapter === 0 ? 1 : frame.chapter === 1 ? 2 : 3;
  const chosen = packed.selected(rows, limit);
  const x = center(frame),
    span = frame.narrow ? 33 : 48;
  const y = frame.narrow ? 95 : 114;
  const px = (i: number) => x + 12 + (i - 4) * span;
  const result = packed.table[rows][limit];
  const weights = chosen.map((i) => gear[i].weight);
  const focal = gear[rows - 1];
  return (
    <g>
      {!frame.cover &&
        Array.from({ length: 9 }, (_, i) => (
          <Word key={i} x={px(i)} y={y - 36} fill={i === limit ? teal : secondary}>
            {i}
          </Word>
        ))}
      {packed.table.slice(0, rows + 1).map((row, k) => (
        <g key={k}>
          {!frame.cover && (
            <Word x={px(0) - span} y={y + k * span} size={17} fill={secondary}>
              {k}
            </Word>
          )}
          {row.map((value, i) => {
            const selected = i === limit && k === rows;
            const option = k === rows - 1 && (i === limit || i === limit - focal.weight);
            return (
              <Tag
                key={i}
                x={px(i)}
                y={y + k * span}
                w={span - 3}
                h={span - 3}
                size={17}
                fill={selected ? teal : option ? jade : pearl}
                color={selected ? pearl : ink}
                stroke={selected ? teal : smoke}
              >
                {value}
              </Tag>
            );
          })}
        </g>
      ))}
      {!frame.cover && (
        <Word x={x} y={frame.narrow ? 248 : 315} size={19}>
          {weights.length
            ? local(
                frame,
                `选重量 ${weights.join(' + ')} · 价值 ${result}`,
                `Pack weight ${weights.join(' + ')} · Value ${result}`,
              )
            : local(frame, '当前没有物品可装', 'Nothing fits at this capacity')}
        </Word>
      )}
    </g>
  );
};

const schedule = booking(jobs);
const names = 'ABCDEF';
export const weightedBooking: Drawing = (frame) => {
  const prefix = at(frame.value, jobs.length + 1);
  const choice = frame.chapter === 0 ? schedule.greedy[prefix] : schedule.optimal[prefix].chosen;
  const comparison = frame.chapter === 2 ? schedule.greedy[prefix] : [];
  const x = center(frame);
  const dx = frame.narrow ? 29.5 : 47;
  const px = (t: number) => x + (t - 4.4) * dx;
  const gap = frame.narrow ? 32 : 39;
  const py = (row: number) => 56 + row * gap;
  const sum = (chosen: number[]) => chosen.reduce((value, i) => value + jobs[i].payoff, 0);
  return (
    <g>
      {Array.from({ length: 10 }, (_, i) => (
        <g key={i}>
          <path
            d={`M ${px(i)} 35 V ${py(5) + 13}`}
            fill="none"
            stroke={smoke}
            strokeWidth="1"
            opacity=".6"
          />
          {!frame.cover && (
            <Word x={px(i)} y={py(5) + 27} size={16} fill={secondary}>
              {i}
            </Word>
          )}
        </g>
      ))}
      {frame.chapter === 1 && prefix > 0 && (
        <path
          d={`M ${px(jobs[prefix - 1].start)} 34 V ${py(prefix - 1) - 15}`}
          stroke={rust}
          strokeDasharray="4 5"
          strokeWidth="2.5"
        />
      )}
      {jobs.map(({ start, end, payoff }, i) => {
        const cx = (px(start) + px(end)) / 2,
          active = choice.includes(i),
          crossed = comparison.includes(i);
        return (
          <g key={i} opacity={i < prefix ? 1 : 0.27}>
            <rect
              x={px(start)}
              y={py(i) - 12}
              width={(end - start) * dx}
              height={24}
              rx="7"
              fill={active ? teal : crossed ? amber : jade}
              stroke={active ? teal : crossed ? rust : smoke}
              strokeWidth={active || crossed ? 2 : 1}
            />
            <Word x={cx} y={py(i)} size={17} fill={active ? pearl : ink}>
              {names[i]} · {payoff}
            </Word>
          </g>
        );
      })}
      {!frame.cover && (
        <Word x={x} y={frame.narrow ? 281 : 325} size={18}>
          {frame.chapter === 2
            ? local(
                frame,
                `按结束选 ${sum(comparison)} · 最大价值 ${sum(choice)}`,
                `Earliest finish ${sum(comparison)} · Best value ${sum(choice)}`,
              )
            : frame.chapter === 1 && prefix > 0
              ? local(
                  frame,
                  `接单 ${schedule.optimal[prefix].withJob} · 跳过 ${schedule.optimal[prefix - 1].payoff}`,
                  `Take ${schedule.optimal[prefix].withJob} · Skip ${schedule.optimal[prefix - 1].payoff}`,
                )
              : local(frame, `当前价值 ${sum(choice)}`, `Current value ${sum(choice)}`)}
        </Word>
      )}
    </g>
  );
};

const pilesByCard = patience(deck);
export const patiencePiles: Drawing = (frame) => {
  const seen = at(frame.value, pilesByCard.length);
  const { piles, subsequence } = pilesByCard[seen];
  const x = center(frame),
    gap = frame.narrow ? 55 : 73;
  const py = (i: number) => (frame.narrow ? 124 : 142) + i * 28;
  return (
    <g>
      {deck.map((value, i) => (
        <Tag
          key={i}
          x={x + (i - 3) * (frame.narrow ? 44 : 51)}
          y={57}
          w={34}
          h={34}
          fill={i === seen - 1 ? amber : i < seen ? jade : pearl}
          stroke={i === seen - 1 ? rust : smoke}
        >
          {value}
        </Tag>
      ))}
      {piles.map((pile, column) => {
        const px = x + (column - 1.5) * gap;
        return (
          <g key={column}>
            {pile.map((index, i) => {
              const selected = frame.chapter === 2 && subsequence.includes(index);
              return (
                <Tag
                  key={index}
                  x={px}
                  y={py(i)}
                  w={frame.narrow ? 45 : 56}
                  h={35}
                  fill={selected ? teal : index === seen - 1 ? amber : jade}
                  stroke={selected ? teal : index === seen - 1 ? rust : smoke}
                  color={selected ? pearl : ink}
                >
                  {deck[index]}
                </Tag>
              );
            })}
          </g>
        );
      })}
      {!frame.cover && (
        <g>
          <Word x={x} y={frame.narrow ? 234 : 279} fill={secondary}>
            {local(frame, `牌堆数 ${piles.length}`, `${piles.length} piles`)}
          </Word>
          {frame.chapter === 2 && (
            <Word x={x} y={frame.narrow ? 266 : 312} size={20} fill={teal}>
              {subsequence.map((i) => deck[i]).join(' → ')}
            </Word>
          )}
        </g>
      )}
    </g>
  );
};

export const chain: Drawing = (frame) => {
  const end = Math.round(frame.value);
  const dims = [20, 60, 10, end];
  const model = matrixPlans(dims);
  const [right, left] = model.choices[0][2];
  const x = center(frame);
  const y = frame.narrow ? 71 : 89;
  const labels = ['A', 'B', 'C'];
  return (
    <g>
      {labels.map((label, i) => {
        const px = x + (i - 1) * (frame.narrow ? 102 : 137);
        const width = 25 + (56 * dims[i + 1]) / 60;
        const height = 25 + (56 * dims[i]) / 60;
        const isTogether = frame.chapter === 0 ? i < 2 : frame.chapter === 1 ? i > 0 : false;
        return (
          <g key={i}>
            <rect
              x={px - width / 2}
              y={y - height / 2}
              width={width}
              height={height}
              rx="5"
              fill={isTogether ? jade : pearl}
              stroke={isTogether ? teal : smoke}
              strokeWidth="2"
            />
            <Word x={px} y={y} size={21}>
              {label}
            </Word>
            {!frame.cover && (
              <Word x={px} y={y + 56} size={17} fill={secondary}>
                {dims[i]}×{dims[i + 1]}
              </Word>
            )}
          </g>
        );
      })}
      {frame.chapter < 2 ? (
        <g>
          <Arrow from={[x, y + 75]} to={[x, y + 110]} color={teal} />
          <Tag
            x={x}
            y={y + 131}
            w={frame.narrow ? 200 : 232}
            h={43}
            fill={jade}
            stroke={teal}
            size={25}
          >
            {frame.chapter === 0 ? '(AB)C' : 'A(BC)'}
          </Tag>
          {!frame.cover && (
            <g>
              <Word x={x} y={y + 165} size={17} fill={secondary}>
                {frame.chapter === 0 ? 'AB: 20×10' : `BC: 60×${end}`}
              </Word>
              <Word x={x} y={y + 197} size={20}>
                {local(
                  frame,
                  `乘法 ${frame.chapter === 0 ? left : right} 次`,
                  `${frame.chapter === 0 ? left : right} scalar multiplications`,
                )}
              </Word>
            </g>
          )}
        </g>
      ) : (
        <g>
          {[left, right].map((cost, i) => {
            const base = frame.narrow ? 22 : 86;
            const scale = frame.narrow ? 223 : 325;
            const row = y + 116 + i * 51;
            const short = cost === Math.min(left, right);
            return (
              <g key={i}>
                <Word x={base} y={row - 18} align="start" size={17}>
                  {i === 0 ? '(AB)C' : 'A(BC)'}
                </Word>
                <rect
                  x={base}
                  y={row - 5}
                  width={(scale * cost) / Math.max(left, right)}
                  height="20"
                  rx="6"
                  fill={short ? teal : amber}
                />
                <Word x={base + scale + 13} y={row + 4} align="start" size={18}>
                  {cost}
                </Word>
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
};

const coins = countChange(denominations, 10);
export const change: Drawing = (frame) => {
  const amount = at(frame.value, 11);
  const rows = frame.chapter + 1;
  const x = center(frame),
    gap = frame.narrow ? 29 : 43;
  const px = (i: number) => x + 12 + (i - 5) * gap;
  const y = frame.narrow ? 78 : 109;
  const groups = coins.examples(rows, amount);
  const input = denominations[rows - 1];
  return (
    <g>
      {!frame.cover &&
        Array.from({ length: 11 }, (_, i) => (
          <Word key={i} x={px(i)} y={y - 34} size={17} fill={i === amount ? teal : secondary}>
            {i}
          </Word>
        ))}
      {coins.table.slice(1, rows + 1).map((row, k) => (
        <g key={k}>
          {!frame.cover && (
            <Word x={px(0) - gap} y={y + k * gap} size={17} fill={secondary}>
              {denominations[k]}
            </Word>
          )}
          {row.map((n, i) => {
            const marked = k === rows - 1 && i === amount;
            const component =
              (k === rows - 1 && i === amount - input) || (k === rows - 2 && i === amount);
            return (
              <Tag
                key={i}
                x={px(i)}
                y={y + k * gap}
                w={gap - 2.5}
                h={gap - 3}
                fill={marked ? teal : component ? jade : pearl}
                color={marked ? pearl : ink}
                size={17}
                stroke={marked ? teal : smoke}
              >
                {n}
              </Tag>
            );
          })}
        </g>
      ))}
      {!frame.cover && (
        <g>
          <Word x={x} y={frame.narrow ? 197 : 268} size={19}>
            {local(
              frame,
              `金额 ${amount} · ${groups.length} 种组合`,
              `Amount ${amount} · ${groups.length} ${groups.length === 1 ? 'combination' : 'combinations'}`,
            )}
          </Word>
          {groups.slice(0, 3).map((group, i) => (
            <Word key={i} x={x} y={(frame.narrow ? 227 : 294) + i * 23} size={17} fill={secondary}>
              {group.length > 0 ? group.join(' + ') : '∅'}
            </Word>
          ))}
        </g>
      )}
    </g>
  );
};

export const stairs: Drawing = (frame) => {
  const steps = at(frame.value, 9);
  const naive = stairSolve(steps, false);
  const cached = stairSolve(steps, true);
  const x = center(frame);
  const result = frame.chapter === 0 ? naive : cached;
  if (frame.chapter === 2) {
    const top = frame.narrow ? 105 : 125;
    const width = frame.narrow ? 233 : 305;
    const left = x - width / 2 - 16;
    return (
      <g>
        {[naive, cached].map(({ calls }, i) => {
          const y = top + i * 65;
          return (
            <g key={i}>
              {!frame.cover && (
                <Word x={left} y={y - 20} align="start" fill={secondary}>
                  {i
                    ? local(frame, '有缓存', 'With memoization')
                    : local(frame, '重新计算', 'Recomputing')}
                </Word>
              )}
              <rect
                x={left}
                y={y - 7}
                width={(width * calls.length) / naive.calls.length}
                height="26"
                rx="8"
                fill={i ? teal : amber}
              />
              <Word x={left + width + 13} y={y + 6} align="start">
                {calls.length}
              </Word>
            </g>
          );
        })}
        {!frame.cover && (
          <Word x={x} y={frame.narrow ? 249 : 295} fill={teal}>
            {local(
              frame,
              `${steps} 级 · ${result.ways} 种走法`,
              `${steps} steps · ${result.ways} ways`,
            )}
          </Word>
        )}
      </g>
    );
  }
  // Preserve the left and right subtrees of every call. Centring each depth
  // separately can route an edge directly through an unrelated sibling.
  const children = result.calls.map(() => [] as number[]);
  for (const { parent, index } of result.calls) {
    if (parent !== undefined) children[parent].push(index);
  }
  const space = frame.narrow ? 298 : 485;
  const gap = Math.min(frame.narrow ? 39 : 47, (frame.narrow ? 186 : 231) / Math.max(1, steps - 1));
  const leaves = children.filter((row) => !row.length).length;
  const stride = Math.min(74, space / Math.max(1, leaves - 1));
  const offsets: number[] = [];
  let nextLeaf = -(leaves - 1) / 2;
  function place(index: number): number {
    const [left, right] = children[index];
    const offset = left === undefined ? nextLeaf++ : (place(left) + place(right)) / 2;
    offsets[index] = offset;
    return offset;
  }
  place(0);
  const points = result.calls.map((call) => {
    return [x + offsets[call.index] * stride, 47 + call.depth * gap] as const;
  });
  return (
    <g>
      {result.calls.map(({ index, parent }) =>
        parent === undefined ? null : (
          <path
            key={index}
            d={`M ${points[parent][0]} ${points[parent][1]} L ${points[index][0]} ${points[index][1]}`}
            stroke={smoke}
            strokeWidth="2"
          />
        ),
      )}
      {result.calls.map(({ index, value, cached }) => {
        const [px, py] = points[index];
        const small = stride < 30;
        return (
          <g key={index}>
            <circle
              cx={px}
              cy={py}
              r={Math.min(17, (gap - 3) / 2, stride * 0.43)}
              fill={cached ? jade : value === 2 ? amber : pearl}
              stroke={cached ? teal : smoke}
              strokeWidth={cached ? 3 : 1.5}
            />
            {!small && (
              <Word x={px} y={py} size={19} fill={cached ? teal : ink}>
                {value}
              </Word>
            )}
          </g>
        );
      })}
      {!frame.cover && (
        <Word x={x} y={frame.narrow ? 273 : 323} fill={secondary}>
          {local(
            frame,
            `调用 ${result.calls.length} 次 · ${result.ways} 种走法`,
            `${result.calls.length} calls · ${result.ways} ways`,
          )}
        </Word>
      )}
    </g>
  );
};
