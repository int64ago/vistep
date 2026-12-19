import type { Drawing, Frame } from '../types';
import {
  bellmanLayers,
  branches,
  componentWithout,
  connections,
  depthFirstTrace,
  eulerTrace,
  fares,
  floydLayers,
  matchingTrace,
  pairings,
  primTrace,
  roads,
  walkways,
  type Edge,
} from '../../models/algorithms-next/graph-models';
import {
  Arrow,
  at,
  center,
  ink,
  jade,
  local,
  paper,
  pearl,
  type Point,
  rust,
  secondary,
  smoke,
  Tag,
  teal,
  Word,
} from './ink';

const letters = 'ABCDEFG';
const names = (vertices: number[]) => vertices.map((value) => letters[value]).join(' → ');
const display = (distance: number) =>
  Number.isFinite(distance) ? String(distance).replace('-', '−') : '∞';

function makeMap(frame: Frame, layout: Point[], bottom?: number, top = 36, side?: number): Point[] {
  const height = bottom ?? (frame.narrow ? 215 : 259);
  const margin = side ?? (frame.narrow ? 42 : 76);
  return layout.map(([x, y]) => [
    margin + x * (2 * center(frame) - 2 * margin),
    top + y * (height - top),
  ]);
}

function Lines({
  graph,
  points,
  resolve,
  directed = false,
}: {
  graph: Edge[];
  points: Point[];
  directed?: boolean;
  resolve: (i: number) => {
    color?: string;
    width?: number;
    dash?: string;
    weight?: boolean;
    labelAt?: number;
  };
}) {
  return (
    <>
      {graph.map(({ a, b, weight }, i) => {
        const { color = smoke, width = 2, dash, weight: showWeight, labelAt = 0.5 } = resolve(i);
        const from = points[a],
          to = points[b];
        return (
          <g key={i}>
            {directed ? (
              <Arrow from={from} to={to} color={color} width={width} inset={22} />
            ) : (
              <line
                x1={from[0]}
                y1={from[1]}
                x2={to[0]}
                y2={to[1]}
                stroke={color}
                strokeWidth={width}
                strokeDasharray={dash}
                strokeLinecap="round"
              />
            )}
            {showWeight && (
              <Tag
                x={from[0] + labelAt * (to[0] - from[0])}
                y={from[1] + labelAt * (to[1] - from[1])}
                w={31}
                h={23}
                fill={paper}
                stroke={paper}
                size={18}
                color={color === smoke ? secondary : color}
              >
                {display(weight)}
              </Tag>
            )}
          </g>
        );
      })}
    </>
  );
}

function Vertices({
  points,
  state,
  ids = letters,
}: {
  points: Point[];
  state: (i: number) => 'active' | 'seen' | 'idle';
  ids?: string;
}) {
  return (
    <>
      {points.map(([x, y], i) => {
        const status = state(i);
        return (
          <g key={i}>
            {status === 'active' && <circle cx={x} cy={y} r={26} fill={jade} />}
            <circle
              cx={x}
              cy={y}
              r={18}
              fill={status === 'active' ? teal : status === 'seen' ? jade : pearl}
              stroke={status === 'idle' ? smoke : teal}
              strokeWidth={status === 'active' ? 3 : 2}
            />
            <Word x={x} y={y} size={20} fill={status === 'active' ? pearl : ink}>
              {ids[i]}
            </Word>
          </g>
        );
      })}
    </>
  );
}

export const depthFirst: Drawing = (frame) => {
  const trace = depthFirstTrace(branches, 0);
  const index = at(frame.value, trace.length);
  const event = trace[index];
  const previous = trace[Math.max(index - 1, 0)];
  const layout: Point[] = frame.narrow
    ? [
        [0.5, 0],
        [0.14, 0.33],
        [0, 0.82],
        [0.32, 1],
        [0.83, 0.33],
        [1, 0.82],
        [0.67, 1],
      ]
    : [
        [0.5, 0],
        [0.21, 0.33],
        [0, 0.94],
        [0.36, 1],
        [0.79, 0.33],
        [1, 0.94],
        [0.64, 1],
      ];
  const points = makeMap(frame, layout, frame.narrow ? 187 : 233, 34);
  const focus = event.stack.at(-1);
  const leaving = event.returning ? previous.stack.at(-1) : undefined;
  const bottom = frame.narrow ? 250 : 300;
  const stackWidth = 38;
  return (
    <g>
      <Lines
        graph={branches}
        points={points}
        resolve={(i) => {
          const { a, b } = branches[i];
          if (
            leaving !== undefined &&
            focus !== undefined &&
            [a, b].includes(leaving) &&
            [a, b].includes(focus)
          )
            return { color: rust, width: 3.5, dash: '5 7' };
          if (event.stack.includes(a) && event.stack.includes(b) && event.tree.includes(i))
            return { color: teal, width: 4 };
          return {
            color: event.tree.includes(i) ? '#6d9783' : smoke,
            dash: event.tree.includes(i) ? undefined : '3 6',
          };
        }}
      />
      <Vertices
        points={points}
        state={(i) => (i === focus ? 'active' : event.discovered.includes(i) ? 'seen' : 'idle')}
      />
      {!frame.cover && (
        <g>
          <Word x={center(frame)} y={bottom - 24} size={18} fill={secondary}>
            {event.returning
              ? local(frame, '退回上一个分叉', 'Backtrack')
              : local(frame, '当前搜索路径', 'Active search path')}
          </Word>
          {event.stack.map((vertex, i) => (
            <Tag
              key={vertex}
              x={center(frame) + (i - (event.stack.length - 1) / 2) * stackWidth}
              y={bottom + 11}
              w={32}
              h={31}
              fill={i === event.stack.length - 1 ? jade : pearl}
            >
              {letters[vertex]}
            </Tag>
          ))}
          {event.stack.length === 0 && (
            <Word x={center(frame)} y={bottom + 11}>
              {local(frame, '搜索完成', 'Search complete')}
            </Word>
          )}
        </g>
      )}
    </g>
  );
};

export const prim: Drawing = (frame) => {
  const trace = primTrace(roads, 0);
  const event = trace[at(frame.value, trace.length)];
  const layout: Point[] = [
    [0, 0.32],
    [0.26, 0],
    [0.25, 1],
    [0.68, 0.15],
    [0.64, 0.88],
    [1, 0.48],
  ];
  const points = makeMap(frame, layout, frame.narrow ? 213 : 263, 42);
  const bottom = frame.narrow ? 264 : 315;
  return (
    <g>
      <Lines
        graph={roads}
        points={points}
        resolve={(i) => ({
          color: event.tree.includes(i)
            ? teal
            : event.cut[0] === i
              ? rust
              : event.cut.includes(i)
                ? '#776345'
                : smoke,
          width: event.tree.includes(i) || event.cut[0] === i ? 4 : 2,
          dash: event.cut.includes(i) ? '6 5' : undefined,
          weight: !frame.cover,
        })}
      />
      <Vertices
        points={points}
        state={(i) =>
          i === event.reached.at(-1) ? 'active' : event.reached.includes(i) ? 'seen' : 'idle'
        }
      />
      {!frame.cover && (
        <Word x={center(frame)} y={bottom} size={19}>
          {event.cut.length
            ? local(
                frame,
                `当前成本 ${event.cost}　下一条 ${roads[event.cut[0]].weight}`,
                `Cost ${event.cost}   ·   Next edge ${roads[event.cut[0]].weight}`,
              )
            : local(frame, `合计成本 ${event.cost}`, `Total cost ${event.cost}`)}
        </Word>
      )}
    </g>
  );
};

export const bellman: Drawing = (frame) => {
  const layers = bellmanLayers(fares, 5, 0);
  const pass = at(frame.value, layers.length);
  const event = layers[pass];
  const layout: Point[] = [
    [0, 0.48],
    [0.26, 0],
    [0.47, 0.55],
    [0.72, 0],
    [1, 0.48],
  ];
  const points = makeMap(frame, layout, frame.narrow ? 164 : 218, 53, frame.narrow ? 28 : 50);
  const bottom = frame.narrow ? 215 : 271;
  const directIndex = fares.length - 1;
  const direct = fares[directIndex];
  const start: Point = [points[direct.a][0] + 15, points[direct.a][1] + 15];
  const end: Point = [points[direct.b][0] - 15, points[direct.b][1] + 15];
  const archY = start[1] + (frame.narrow ? 69 : 82);
  const middleX = center(frame);
  const angle = (Math.atan2(end[1] - archY, end[0] - middleX) * 180) / Math.PI;
  const directUsed = event.previous.includes(directIndex);
  const directInk = directUsed ? teal : smoke;
  return (
    <g>
      <g
        fill="none"
        stroke={directInk}
        strokeWidth={directUsed ? 3.5 : 2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={`M ${start.join(' ')} Q ${middleX} ${archY} ${end.join(' ')}`} />
        <path d="M -8 -4 0 0 -8 4" transform={`translate(${end.join(' ')}) rotate(${angle})`} />
      </g>
      {!frame.cover && (
        <Tag
          x={middleX}
          y={(start[1] + end[1] + 2 * archY) / 4}
          w={31}
          h={23}
          fill={paper}
          stroke={paper}
          color={directUsed ? teal : secondary}
          size={18}
        >
          {direct.weight}
        </Tag>
      )}
      <Lines
        graph={fares.slice(0, directIndex)}
        points={points}
        directed
        resolve={(i) => ({
          color: event.previous.includes(i) ? teal : fares[i].weight < 0 ? rust : smoke,
          width: event.previous.includes(i) ? 3.5 : 2,
          weight: !frame.cover,
        })}
      />
      <Vertices
        points={points}
        state={(i) =>
          event.updated.includes(i)
            ? 'active'
            : Number.isFinite(event.distance[i])
              ? 'seen'
              : 'idle'
        }
      />
      {!frame.cover && (
        <g>
          <Word x={center(frame)} y={bottom - 20} fill={secondary}>
            {local(frame, `最多用 ${pass} 条边`, `At most ${pass} edges`)}
          </Word>
          {event.distance.map((distance, i) => {
            const x = center(frame) + (i - 2) * (frame.narrow ? 57 : 74);
            return (
              <g key={i}>
                <Word x={x} y={bottom + 10} size={17}>
                  {letters[i]}
                </Word>
                <Tag x={x} y={bottom + 40} fill={event.updated.includes(i) ? jade : pearl}>
                  {display(distance)}
                </Tag>
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
};

export const floyd: Drawing = (frame) => {
  const trace = floydLayers(connections, 4);
  const pass = at(frame.value, trace.length);
  const current = trace[pass];
  const former = trace[Math.max(0, pass - 1)];
  const pivot = pass - 1;
  const cell = frame.narrow ? 41 : 53;
  const originX = frame.narrow ? 106 : 150;
  const originY = frame.narrow ? 58 : 95;
  const example = current.changes.at(0);
  const formula = example
    ? `${display(former.distances[example[0]][pivot])} + ${display(former.distances[pivot][example[1]])} = ${display(current.distances[example[0]][example[1]])}`
    : '–';
  return (
    <g>
      {!frame.narrow && (
        <g>
          <Lines
            graph={connections}
            points={[
              [390, 94],
              [501, 98],
              [525, 223],
              [386, 235],
            ]}
            directed
            resolve={(i) => ({
              color: [connections[i].a, connections[i].b].includes(pivot) ? teal : smoke,
              weight: !frame.cover,
              // Keep both diagonal weights clear of their crossing.
              labelAt: Math.abs(connections[i].a - connections[i].b) === 2 ? 0.3 : 0.5,
            })}
          />
          <Vertices
            points={[
              [390, 94],
              [501, 98],
              [525, 223],
              [386, 235],
            ]}
            state={(i) => (i === pivot ? 'active' : 'idle')}
          />
        </g>
      )}
      {current.distances.map((row, a) => (
        <g key={a}>
          {!frame.cover && (
            <Word x={originX - cell} y={originY + a * cell}>
              {letters[a]}
            </Word>
          )}
          {!frame.cover && (
            <Word x={originX + a * cell} y={originY - cell * 0.8}>
              {letters[a]}
            </Word>
          )}
          {row.map((n, b) => {
            const changed = current.changes.some(([x, y]) => a === x && b === y);
            const guide = a === pivot || b === pivot;
            return (
              <Tag
                key={b}
                x={originX + b * cell}
                y={originY + a * cell}
                w={cell - 4}
                h={cell - 4}
                size={21}
                fill={changed ? teal : guide ? jade : pearl}
                color={changed ? pearl : ink}
                stroke={changed ? teal : smoke}
              >
                {display(n)}
              </Tag>
            );
          })}
        </g>
      ))}
      {!frame.cover && (
        <g>
          <Word x={frame.narrow ? 180 : 302} y={frame.narrow ? 235 : 295} fill={secondary}>
            {pivot < 0
              ? local(frame, '只计直达边', 'Direct edges only')
              : local(frame, `允许经由 ${letters[pivot]}`, `Now allow ${letters[pivot]} as a stop`)}
          </Word>
          {example && (
            <Word x={frame.narrow ? 180 : 302} y={frame.narrow ? 265 : 322} size={21}>
              {letters[example[0]]} → {letters[example[1]]}　{formula}
            </Word>
          )}
        </g>
      )}
    </g>
  );
};

export const matching: Drawing = (frame) => {
  const trace = matchingTrace(pairings, 4);
  const event = trace[at(frame.value, trace.length)];
  const x = center(frame);
  const left = x * 0.46,
    right = 2 * x - left;
  const gap = frame.narrow ? 48 : 58;
  const start = frame.narrow ? 48 : 58;
  const y = (i: number) => start + i * gap;
  return (
    <g>
      {pairings.map(({ a, b }, i) => {
        const selected = event.matched.includes(i),
          inPath = event.path.includes(i);
        const color = inPath ? rust : selected ? teal : smoke;
        return (
          <path
            key={i}
            d={`M ${left} ${y(a)} C ${x - 28} ${y(a)}, ${x + 28} ${y(b)}, ${right} ${y(b)}`}
            fill="none"
            stroke={color}
            strokeWidth={inPath || selected ? 5 : 2}
            strokeDasharray={inPath && selected ? '5 6' : undefined}
          />
        );
      })}
      {[left, right].map((side, column) => (
        <g key={side}>
          {Array.from({ length: 4 }, (_, i) => {
            const main = event.matched.some(
              (id) => (column ? pairings[id].b : pairings[id].a) === i,
            );
            return (
              <Tag key={i} x={side} y={y(i)} w={47} h={37} fill={main ? jade : pearl}>
                {column ? i + 1 : letters[i]}
              </Tag>
            );
          })}
        </g>
      ))}
      {!frame.cover && (
        <Word x={x} y={frame.narrow ? 252 : 291}>
          {event.path.length
            ? local(
                frame,
                `交替链 · ${event.path.length} 条边`,
                `Alternating path · ${event.path.length} ${event.path.length === 1 ? 'edge' : 'edges'}`,
              )
            : local(
                frame,
                `已配对 ${event.matched.length} 组`,
                `${event.matched.length} matched ${event.matched.length === 1 ? 'pair' : 'pairs'}`,
              )}
        </Word>
      )}
    </g>
  );
};

const cuts = [0, 1, 2, 3, 5, 6];
export const bridges: Drawing = (frame) => {
  const cut = cuts[at(frame.value, cuts.length)];
  const edge = branches[cut];
  const state = componentWithout(branches, edge.a, cut);
  const connected = state.reached.includes(edge.b);
  const points = makeMap(
    frame,
    [
      [0.5, 0],
      [0.18, 0.38],
      [0, 0.84],
      [0.33, 1],
      [0.82, 0.38],
      [1, 0.84],
      [0.67, 1],
    ],
    frame.narrow ? 204 : 249,
    43,
  );
  const x = (points[edge.a][0] + points[edge.b][0]) / 2;
  const y = (points[edge.a][1] + points[edge.b][1]) / 2;
  return (
    <g>
      <Lines
        graph={branches}
        points={points}
        resolve={(i) => ({
          color: i === cut ? rust : state.through.includes(i) ? teal : smoke,
          width: state.through.includes(i) ? 4 : 2,
          dash: i === cut ? '5 7' : undefined,
        })}
      />
      <circle cx={x} cy={y} r={13} fill={paper} />
      <path
        d={`M ${x - 6} ${y - 6} l12 12 m0 -12 l-12 12`}
        stroke={rust}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Vertices
        points={points}
        state={(i) => (i === edge.a ? 'active' : state.reached.includes(i) ? 'seen' : 'idle')}
      />
      {!frame.cover && (
        <Word x={center(frame)} y={frame.narrow ? 257 : 305} fill={connected ? teal : rust}>
          {connected
            ? local(frame, '端点仍然相通', 'Endpoints remain connected')
            : local(frame, '这条边切断了连通性', 'This edge disconnects its endpoints')}
        </Word>
      )}
    </g>
  );
};

export const euler: Drawing = (frame) => {
  const trace = eulerTrace(walkways, 2);
  const event = trace[at(frame.value, trace.length)];
  const current = event.work.at(-1);
  const points = makeMap(
    frame,
    [
      [0, 0.64],
      [0.45, 0.42],
      [0.27, 1],
      [0.76, 0],
      [1, 0.68],
      [0.84, 1],
    ],
    frame.narrow ? 185 : 228,
    37,
  );
  return (
    <g>
      <Lines
        graph={walkways}
        points={points}
        resolve={(i) => ({
          color: event.locked.includes(i) ? teal : event.used.includes(i) ? rust : smoke,
          width: event.used.includes(i) ? 4 : 2,
          dash: event.used.includes(i) && !event.locked.includes(i) ? '5 4' : undefined,
        })}
      />
      <Vertices
        points={points}
        state={(i) => (i === current ? 'active' : event.trail.includes(i) ? 'seen' : 'idle')}
      />
      {!frame.cover && (
        <g>
          <Word x={center(frame)} y={frame.narrow ? 230 : 274} fill={secondary}>
            {local(
              frame,
              `已走过 ${event.used.length} / ${walkways.length} 条边`,
              `${event.used.length} / ${walkways.length} edges used`,
            )}
          </Word>
          <Word x={center(frame)} y={frame.narrow ? 267 : 312} fill={teal} size={17}>
            {event.trail.length
              ? names(event.trail)
              : local(frame, '仍有未走过的边', 'The trail is still being built')}
          </Word>
        </g>
      )}
    </g>
  );
};
