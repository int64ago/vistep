import type { Drawing } from '../types';
import {
  amber,
  Arrow,
  at,
  center,
  ink,
  jade,
  local,
  pearl,
  type Point,
  rust,
  secondary,
  smoke,
  Tag,
  teal,
  Word,
} from './ink';
import {
  avlKeys,
  avlTrace,
  balance,
  doublingTrace,
  inorder,
  insertKeys,
  prices,
  probingTrace,
  ringActions,
  ringTrace,
  skipSearch,
  spanTrace,
  towers,
  type Node,
} from '../../models/algorithms-next/structure-models';

const signed = (n: number) => (n > 0 ? `+${n}` : String(n).replace('-', '−'));
const balancedTrace = avlTrace(avlKeys);
const orderedKeys = avlKeys.toSorted((a, b) => a - b);
function treePositions(root: Node, width: number, top: number, gap: number) {
  const positions = new Map<number, { point: Point; parent?: number; factor: number }>();
  function place(node: Node, depth: number, parent?: number) {
    positions.set(node.key, {
      point: [
        ((orderedKeys.indexOf(node.key) + 1) * width) / (orderedKeys.length + 1),
        top + depth * gap,
      ],
      parent,
      factor: balance(node),
    });
    if (node.left) place(node.left, depth + 1, node.key);
    if (node.right) place(node.right, depth + 1, node.key);
  }
  place(root, 0);
  return positions;
}
export const avl: Drawing = (frame) => {
  const progress = Math.max(1, frame.value);
  const nextIndex = at(Math.ceil(progress - 1), balancedTrace.length);
  const lastIndex = at(Math.floor(progress - 1), balancedTrace.length);
  const next = balancedTrace[nextIndex],
    former = balancedTrace[lastIndex];
  const fade = progress - Math.floor(progress);
  const transition = nextIndex === lastIndex ? 1 : fade * fade * (3 - 2 * fade);
  const x = center(frame),
    gap = frame.narrow ? 50 : 63;
  const previous = treePositions(former.root, 2 * x, 52, gap);
  const positions = treePositions(next.root, 2 * x, 52, gap);
  for (const [key, data] of positions) {
    const before = previous.get(key)?.point;
    if (before)
      data.point = data.point.map(
        (n, axis) => before[axis] + (n - before[axis]) * transition,
      ) as Point;
  }
  return (
    <g>
      {Array.from(positions).map(([key, data]) => {
        const parent = data.parent === undefined ? undefined : positions.get(data.parent);
        if (!parent) return null;
        const [px, py] = parent.point,
          [cx, cy] = data.point;
        return (
          <path
            key={key}
            d={`M ${px} ${py} C ${px} ${(py + cy) / 2}, ${cx} ${(py + cy) / 2}, ${cx} ${cy}`}
            fill="none"
            stroke={data.parent === next.pivot || key === next.pivot ? teal : smoke}
            strokeWidth="3"
          />
        );
      })}
      {Array.from(positions).map(
        ([
          key,
          {
            point: [px, py],
            factor,
          },
        ]) => {
          const unstable = Math.abs(factor) > 1;
          const parent = positions.get(key)?.parent;
          const placeLeft = parent !== undefined && parent > key;
          return (
            <g key={key}>
              <circle
                cx={px}
                cy={py}
                r={26}
                fill={unstable ? amber : key === next.pivot ? jade : pearl}
                stroke={unstable ? rust : teal}
                strokeWidth="2"
              />
              <Word x={px} y={py} size={21}>
                {key}
              </Word>
              {!frame.cover && (
                <Word
                  x={px + (placeLeft ? -25 : 25)}
                  y={py - 23}
                  size={18}
                  align={placeLeft ? 'end' : 'start'}
                  fill={unstable ? rust : secondary}
                >
                  {signed(factor)}
                </Word>
              )}
            </g>
          );
        },
      )}
      {!frame.cover && (
        <g>
          <Word x={x} y={frame.narrow ? 245 : 294} fill={secondary}>
            {next.kind === 'insert'
              ? local(frame, '角标为左右子树的高度差', 'Balance = left height − right height')
              : next.kind === 'left'
                ? local(frame, `在 ${next.pivot} 处左旋`, `Left rotation at ${next.pivot}`)
                : local(frame, `在 ${next.pivot} 处右旋`, `Right rotation at ${next.pivot}`)}
          </Word>
          <Word x={x} y={frame.narrow ? 274 : 325} size={20}>
            {inorder(next.root).join('　<　')}
          </Word>
        </g>
      )}
    </g>
  );
};

const probeStates = probingTrace(insertKeys, 7, 26);
export const linearProbe: Drawing = (frame) => {
  const index = at(frame.value, probeStates.length);
  const event = probeStates[index];
  const x = center(frame),
    gap = frame.narrow ? 45 : 64;
  const row = frame.narrow ? 147 : 178;
  const px = (slot: number) => x + (slot - 3) * gap;
  const first = event.path[0],
    focus = event.path.at(-1);
  return (
    <g>
      {event.key !== null && (
        <g>
          <Tag x={px(first)} y={row - 86} w={37} h={35} fill={amber} stroke={amber}>
            {event.key}
          </Tag>
          <Arrow from={[px(first), row - 65]} to={[px(first), row - 31]} color={rust} />
        </g>
      )}
      {event.slots.map((key, slot) => (
        <g key={slot}>
          <Tag
            x={px(slot)}
            y={row}
            w={gap - 5}
            h={49}
            fill={focus === slot ? jade : pearl}
            stroke={focus === slot ? teal : smoke}
          >
            {key ?? '–'}
          </Tag>
          {!frame.cover && (
            <Word x={px(slot)} y={row + 40} fill={secondary}>
              {slot}
            </Word>
          )}
          {event.path.includes(slot) && (
            <circle cx={px(slot)} cy={row + 62} r={4.2} fill={focus === slot ? rust : teal} />
          )}
        </g>
      ))}
      {event.path.some((slot, i) => slot === 0 && event.path[i - 1] === 6) && (
        <path
          d={`M ${px(6)} ${row + 62} Q ${x} ${row + 106} ${px(0)} ${row + 62}`}
          stroke={teal}
          strokeWidth="2"
          strokeDasharray="4 5"
          fill="none"
        />
      )}
      {!frame.cover && (
        <Word x={x} y={frame.narrow ? 258 : 295} fill={event.mode === 'missing' ? rust : secondary}>
          {event.mode === 'missing'
            ? local(frame, '首次遇到空槽，查找结束', 'A never-used slot ends the search')
            : event.mode === 'find'
              ? local(frame, `沿序列查找 ${event.key}`, `Probing for ${event.key}`)
              : event.mode === 'placed'
                ? local(frame, `写入槽 ${focus}`, `Placed in slot ${focus}`)
                : local(frame, '从键除以 7 的余数开始', 'Start at the key modulo 7')}
        </Word>
      )}
    </g>
  );
};

const resizing = doublingTrace(9);
const itemColors = [
  '#b3d1c5',
  '#e8b986',
  '#c6d7e3',
  '#e1b1a3',
  '#cbd597',
  '#b7c2d4',
  '#d8c1de',
  '#ddceb2',
  '#abcbcb',
];
export const growth: Drawing = (frame) => {
  const current = resizing[frame.cover ? 5 : at(frame.value, resizing.length)];
  const x = center(frame),
    cell = frame.narrow ? 34 : 43;
  const gap = cell + 3;
  if (frame.chapter === 2) {
    const baseline = frame.narrow ? 220 : 274;
    const span = frame.narrow ? 31 : 43;
    return (
      <g>
        <path
          d={`M ${x - 4.65 * span} ${baseline} H ${x + 4.65 * span}`}
          stroke={smoke}
          strokeWidth="2"
        />
        {resizing.slice(1).map(({ size, copied, total }) => {
          const px = x + (size - 5) * span;
          const h = copied * (frame.narrow ? 19 : 25);
          return (
            <g key={size} opacity={size <= current.size ? 1 : 0.22}>
              <rect
                x={px - span * 0.34}
                y={baseline - h - 2}
                width={span * 0.68}
                height={h + 2}
                rx="4"
                fill={size === current.size ? rust : amber}
              />
              {!frame.cover && (
                <Word x={px} y={baseline + 20} size={17}>
                  {size}
                </Word>
              )}
              {size <= current.size && (
                <circle
                  cx={px}
                  cy={baseline - total * (frame.narrow ? 9 : 12)}
                  r="4.5"
                  fill={teal}
                />
              )}
            </g>
          );
        })}
        {!frame.cover && (
          <Word x={x} y={baseline + 52} fill={teal}>
            {local(
              frame,
              `共追加 ${current.size} 件　搬运 ${current.total} 件次`,
              `${current.size} appends   ·   ${current.total} copies`,
            )}
          </Word>
        )}
      </g>
    );
  }
  const old = current.copied ? resizing[current.size - 1] : undefined;
  const fit = frame.narrow ? 8 : 11;
  const drawSlots = (size: number, capacity: number, y: number, oldRow: boolean) => {
    const slot = Math.min(capacity, fit);
    return Array.from({ length: capacity }, (_, i) => {
      const px = x + ((i % slot) - (slot - 1) / 2) * gap;
      return (
        <Tag
          key={i}
          x={px}
          y={y + Math.floor(i / slot) * 41}
          w={cell - 3}
          h={36}
          fill={i < size ? itemColors[i] : pearl}
          stroke={i < size ? itemColors[i] : smoke}
          color={ink}
          size={19}
        >
          {i < size ? i + 1 : oldRow ? '' : '·'}
        </Tag>
      );
    });
  };
  return (
    <g>
      {old && (
        <g opacity=".78">
          {drawSlots(old.size, old.capacity, 85, true)}
          <Arrow from={[x, 109]} to={[x, 142]} color={rust} width={3} />
        </g>
      )}
      {drawSlots(current.size, current.capacity, 165, false)}
      {!frame.cover && (
        <Word x={x} y={frame.narrow ? 252 : 273} fill={secondary}>
          {old
            ? local(
                frame,
                `复制 ${old.size} 件，容量 ${old.capacity} → ${current.capacity}`,
                `Copy ${old.size} · capacity ${old.capacity} → ${current.capacity}`,
              )
            : local(
                frame,
                `${current.size} 件物品，${current.capacity} 个位置`,
                `${current.size} items in ${current.capacity} slots`,
              )}
        </Word>
      )}
    </g>
  );
};

const ringStates = ringTrace(6, ringActions);
export const ring: Drawing = (frame) => {
  const x = center(frame),
    y = frame.narrow ? 126 : 137;
  const radius = frame.narrow ? 81 : 91;
  const event = ringStates[at(frame.value, ringStates.length)];
  const points = event.slots.map((_, i): Point => {
    const theta = (i * Math.PI) / 3 - Math.PI / 2;
    return [x + radius * Math.cos(theta), y + radius * Math.sin(theta)];
  });
  return (
    <g>
      <circle cx={x} cy={y} r={radius} fill="none" stroke={smoke} strokeWidth="8" opacity=".28" />
      {points.map(([px, py], i) => {
        const occupied = event.slots[i] !== null,
          last = event.latest === i;
        return (
          <g key={i}>
            <circle
              cx={px}
              cy={py}
              r={25}
              fill={last ? amber : occupied ? jade : pearl}
              stroke={occupied ? teal : smoke}
              strokeWidth="2"
            />
            <Word x={px} y={py}>
              {event.slots[i] ?? '·'}
            </Word>
            {!frame.cover && (
              <Word
                x={i === 0 || i === 3 ? px + 42 : x + (px - x) * 1.51}
                y={i === 0 || i === 3 ? py : y + (py - y) * 1.51}
                size={19}
                fill={secondary}
              >
                {i}
              </Word>
            )}
          </g>
        );
      })}
      {(['head', 'tail'] as const).map((pointer, i) => {
        const to = points[event[pointer]];
        const dx = (to[0] - x) / radius;
        const dy = (to[1] - y) / radius;
        const offset = event.head === event.tail ? (i ? 5 : -5) : 0;
        const along = (distance: number): Point => [
          x + distance * dx - offset * dy,
          y + distance * dy + offset * dx,
        ];
        return (
          <Arrow
            key={pointer}
            from={along(29)}
            to={along(radius - 30)}
            color={i ? rust : teal}
            width={3}
          />
        );
      })}
      {!frame.cover && (
        <g>
          <Word x={x} y={y + 1} size={19}>
            {event.size} / 6
          </Word>
          <Word x={x} y={frame.narrow ? 259 : 293} fill={secondary}>
            {local(
              frame,
              `读 ${event.head}　写 ${event.tail}`,
              `Read ${event.head}   ·   Write ${event.tail}`,
            )}
          </Word>
          <Word x={x} y={frame.narrow ? 284 : 322} size={18} fill={teal}>
            {event.removed.length
              ? local(frame, `取出 ${event.removed.join(' ')}`, `Out: ${event.removed.join(' ')}`)
              : local(frame, '先进先出', 'First in, first out')}
          </Word>
        </g>
      )}
    </g>
  );
};

const spanStates = spanTrace(prices);
export const span: Drawing = (frame) => {
  const event = spanStates[at(frame.value, spanStates.length)];
  const x = center(frame);
  const dx = frame.narrow ? 43 : 57;
  const axis = frame.narrow ? 189 : 227;
  const px = (i: number) => x + (i - 3) * dx;
  const heightPerUnit = frame.narrow ? 12 : 16;
  const first = event.span[event.next];
  const from = first ? event.next - first + 1 : undefined;
  return (
    <g>
      <path d={`M ${x - 3.7 * dx} ${axis} H ${x + 3.7 * dx}`} stroke={smoke} strokeWidth="2" />
      {prices.map((price, i) => {
        const y = axis - price * heightPerUnit;
        const highlighted = event.stack.includes(i),
          current = event.next === i;
        return (
          <g key={i} opacity={i > event.next ? 0.3 : 1}>
            <rect
              x={px(i) - dx * 0.35}
              y={y}
              width={dx * 0.7}
              height={axis - y}
              rx="6"
              fill={current ? amber : highlighted ? teal : jade}
            />
            {!frame.cover && (
              <Word x={px(i)} y={y - 14} fill={highlighted || current ? ink : secondary}>
                {price}
              </Word>
            )}
            {event.popped === i && (
              <path
                d={`M ${px(i) - 9} ${y + 15} l18 18 m0 -18 l-18 18`}
                stroke={rust}
                strokeWidth="3"
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}
      {from !== undefined && (
        <path
          d={`M ${px(from) - 8} ${axis + 12} v8 H ${px(event.next) + 8} v-8`}
          fill="none"
          stroke={teal}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {!frame.cover && (
        <Word x={x} y={frame.narrow ? 252 : 294} fill={secondary}>
          {event.popped !== undefined
            ? local(frame, `移出价格 ${prices[event.popped]}`, `Pop price ${prices[event.popped]}`)
            : first
              ? local(
                  frame,
                  `连续 ${first} 天不超过今天`,
                  `${first} consecutive day${first === 1 ? '' : 's'} at or below today`,
                )
              : local(frame, '从第一天开始', 'Begin on day one')}
        </Word>
      )}
    </g>
  );
};

export const skip: Drawing = (frame) => {
  const target = Math.floor(frame.value);
  const result = skipSearch(towers, target);
  const size = result.path.length;
  const shown =
    frame.chapter === 0
      ? Math.floor(1 + 0.5 * (size - 1) * frame.progress)
      : frame.chapter === 1
        ? Math.floor(1 + (size - 1) * (0.5 + 0.5 * frame.progress))
        : size;
  const path = result.path.slice(0, shown);
  const current = path.at(-1)!;
  const x = center(frame),
    span = frame.narrow ? 41 : 62,
    levelGap = frame.narrow ? 48 : 57;
  const point = (key: number, level: number): Point => [
    x + (key - 2.5) * span,
    57 + (3 - level) * levelGap,
  ];
  const background = [{ key: -1, height: 4 }, ...towers];
  return (
    <g>
      {[3, 2, 1, 0].map((level) => {
        const active = background
          .map((node, i) => ({ ...node, i: i - 1 }))
          .filter(({ height }) => height > level);
        return (
          <g key={level}>
            {active.slice(1).map(({ i }, j) => (
              <Arrow
                key={i}
                from={point(active[j].i, level)}
                to={point(i, level)}
                color={smoke}
                inset={12}
              />
            ))}
          </g>
        );
      })}
      {background.map(({ height, key }, i) => {
        const [px, py] = point(i - 1, 0);
        return (
          <g key={key}>
            <path d={`M ${px} ${py} v${-(height - 1) * levelGap}`} stroke={smoke} strokeWidth="2" />
            {Array.from({ length: height }, (_, level) => {
              const [cx, cy] = point(i - 1, level);
              return (
                <circle
                  key={level}
                  cx={cx}
                  cy={cy}
                  r={10}
                  fill={pearl}
                  stroke={smoke}
                  strokeWidth="2"
                />
              );
            })}
            {!frame.cover && (
              <Word x={px} y={py + 28} size={17}>
                {key === -1 ? '·' : key}
              </Word>
            )}
          </g>
        );
      })}
      {path.slice(1).map(({ index, level }, i) => (
        <Arrow
          key={i}
          from={point(path[i].index, path[i].level)}
          to={point(index, level)}
          inset={3}
          width={4}
        />
      ))}
      <circle
        cx={point(current.index, current.level)[0]}
        cy={point(current.index, current.level)[1]}
        r={7}
        fill={teal}
      />
      {shown === size && Number.isFinite(result.candidate) && (
        <circle
          cx={
            point(
              towers.findIndex(({ key }) => key === result.candidate),
              0,
            )[0]
          }
          cy={point(0, 0)[1]}
          r={13}
          fill="none"
          stroke={rust}
          strokeWidth="3"
        />
      )}
      {!frame.cover && (
        <Word x={x} y={frame.narrow ? 268 : 318} fill={secondary}>
          {shown === size
            ? result.found
              ? local(frame, `找到 ${target}`, `Found ${target}`)
              : local(
                  frame,
                  `找 ${target} · 下一项 ${result.candidate ?? '∅'}`,
                  `Look for ${target} · next is ${result.candidate ?? '∅'}`,
                )
            : local(frame, `查找 ${target}`, `Looking for ${target}`)}
        </Word>
      )}
    </g>
  );
};
