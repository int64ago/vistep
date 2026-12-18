import type { Drawing, Frame } from '../types';
import { integer } from './sequences';
import { bfs, euclid, floydTrace, hanoi, kruskal, schedule, sieve, type Edge } from './structures';
import {
  circle,
  equation,
  gold,
  green,
  index,
  ink,
  label,
  leaf,
  light,
  line,
  muted,
  ochre,
  pale,
  paper,
  pill,
  plum,
  red,
  row,
  screen,
  stage,
  type,
} from './graphics';

const station = (i: number) => String.fromCharCode(65 + i);
function position(f: Frame) {
  const { w, h, margin } = screen(f);
  const layout = f.narrow
    ? [
        [0.04, 0.53],
        [0.29, 0.17],
        [0.35, 0.83],
        [0.67, 0.25],
        [0.68, 0.76],
        [0.96, 0.5],
      ]
    : [
        [0.04, 0.54],
        [0.29, 0.15],
        [0.29, 0.85],
        [0.63, 0.21],
        [0.66, 0.82],
        [0.96, 0.48],
      ];
  return layout.map(([x, y]) => [margin + (w - 2 * margin) * x, 28 + (h - 128) * y]);
}
const edgeID = (e: readonly number[]) => e[0] + '-' + e[1];
const palette = [leaf, '#f0cca4', '#c9bbdc', '#b9cfe1', '#ded8a0', '#d6bcb5'];

export const mst: Drawing = (f) => {
  const { h } = screen(f),
    d = position(f);
  const edges: Edge[] = [
    [0, 1, 2],
    [0, 2, 4],
    [1, 2, integer(f.value, 1, 9)],
    [1, 3, 6],
    [2, 4, 5],
    [3, 4, 7],
    [3, 5, 2],
    [4, 5, 4],
  ];
  const trace = kruskal(6, edges),
    s = trace[index(trace.length, stage(f, 0.23))];
  return (
    <>
      {edges.map((e) => {
        const [x, y] = d[e[0]],
          [xx, yy] = d[e[1]],
          taken = s.kept.includes(e),
          active = s.edge === e;
        const stroke = active && !s.accepted ? red : taken ? green : pale,
          mx = (x + xx) / 2,
          my = (y + yy) / 2;
        return (
          <g key={edgeID(e)}>
            {line(
              x,
              y,
              xx,
              yy,
              stroke,
              taken ? 5 : active ? 3 : 2,
              active && !s.accepted ? '5 4' : undefined,
            )}
            {circle(mx, my, 11, paper)}
            {type(mx, my + 1, e[2], { size: 19, color: active ? ochre : ink })}
          </g>
        );
      })}
      {d.map(([x, y], i) => (
        <g key={i}>
          {circle(x, y, 17, palette[s.groups[i]], ink)}
          {type(x, y + 1, station(i), { size: 19 })}
        </g>
      ))}
      {type(
        screen(f).mid,
        h - 62,
        s.edge && f.chapter < 2
          ? station(s.edge[0]) +
              '–' +
              station(s.edge[1]) +
              '  ' +
              (s.accepted ? label(f, '接入', 'accepted') : label(f, '跳过环路', 'cycle skipped'))
          : '',
        { color: s.accepted ? green : red },
      )}
      {equation(f, label(f, '总费用 ', 'Total cost  ') + s.kept.reduce((n, e) => n + e[2], 0))}
    </>
  );
};

const links: [[number, number], ...[number, number][]] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [2, 4],
  [3, 5],
  [4, 5],
];
export const breadth: Drawing = (f) => {
  const pos = position(f),
    { w, h, margin } = screen(f),
    s0 = integer(f.value, 0, 5),
    trace = bfs(6, links, s0),
    s = trace[index(trace.length, stage(f, 0.18))];
  return (
    <>
      {links.map(([a, b]) => {
        const [x, y] = pos[a],
          [xx, yy] = pos[b],
          tree = s.prev[a] === b || s.prev[b] === a;
        return <g key={a + '-' + b}>{line(x, y, xx, yy, tree ? green : pale, tree ? 4 : 2)}</g>;
      })}
      {pos.map(([x, y], i) => {
        const dist = s.distance[i];
        return (
          <g key={i}>
            {circle(
              x,
              y,
              19,
              i === s.active ? gold : dist >= 0 ? palette[dist % palette.length] : paper,
              dist >= 0 ? green : pale,
            )}
            {type(x, y, station(i), { size: 20 })}
            {dist >= 0 && type(x, y + 32, String(dist), { size: 19, color: green })}
          </g>
        );
      })}
      {f.chapter < 2 && (
        <>
          {type(margin, h - 39, label(f, '队列', 'Queue'), { align: 'start', color: muted })}
          {s.queue.length
            ? row(
                s.queue.map(station),
                margin + 76,
                h - 57,
                Math.min(w - margin * 2 - 76, s.queue.length * 45),
                (i) => (i === 0 ? gold : light),
              )
            : type(margin + 94, h - 39, '∅', { color: muted })}
        </>
      )}
      {f.chapter === 2 && equation(f, label(f, '起点 ', 'Origin  ') + station(s0))}
    </>
  );
};

export const cycle: Drawing = (f) => {
  const { w, h, margin } = screen(f),
    entry = integer(f.value, -1, 5),
    frames = floydTrace(6, entry < 0 ? null : entry),
    s = frames[index(frames.length, stage(f, 0.28))];
  const left = margin + 12,
    right = w - margin - 18,
    y = h * 0.54,
    x = (i: number) => left + ((right - left) * i) / 5;
  const tip = (xx: number, yy: number, angle: number) => (
    <path
      d="M -6 -4 L 0 0 L -6 4"
      transform={`translate(${xx} ${yy}) rotate(${angle})`}
      fill="none"
      stroke={muted}
      strokeWidth={2.5}
      strokeLinejoin="round"
    />
  );
  return (
    <>
      {Array.from({ length: 5 }, (_, i) => (
        <g key={i}>
          {line(x(i) + 15, y, x(i + 1) - 18, y, muted, 2.5)}
          {tip(x(i + 1) - 18, y, 0)}
        </g>
      ))}
      {entry >= 0 ? (
        <>
          <path
            d={
              entry === 5
                ? `M ${x(5) + 12} ${y - 9} C ${x(5) + 42} ${y - 82} ${x(5) - 34} ${y - 80} ${x(5) - 8} ${y - 17}`
                : `M ${x(5)} ${y - 16} C ${x(5)} ${y - 96}, ${x(entry)} ${y - 96}, ${x(entry)} ${y - 17}`
            }
            fill="none"
            stroke={muted}
            strokeWidth={2.5}
          />
          {tip(x(entry) - (entry === 5 ? 8 : 0), y - 17, entry === 5 ? 65 : 90)}
        </>
      ) : (
        type(x(5), y - 38, '∅', { color: muted })
      )}
      {Array.from({ length: 6 }, (_, i) => (
        <g key={i}>
          {circle(x(i), y, 15, paper, pale)}
          {s.slow === i && circle(x(i), y, 20, 'none', green, 4)}
          {s.fast === i && circle(x(i), y, 8, gold, ochre, 2)}
          {type(x(i), y + 37, i, { size: 19, color: muted })}
        </g>
      ))}
      {circle(w / 2 - 102, 40, 9, 'none', green, 3)}
      {type(w / 2 - 86, 40, label(f, '慢', 'Slow'), { align: 'start', size: 19 })}
      {circle(w / 2 + 26, 40, 7, gold, ochre)}
      {type(w / 2 + 42, 40, label(f, '快', 'Fast'), { align: 'start', size: 19 })}
      {equation(
        f,
        s.lap
          ? label(f, '相遇于 ', 'Meeting at  ') + s.slow
          : s.fast === null
            ? label(f, '快指针到达终点', 'Fast reaches the end')
            : label(f, '轮次 ', 'Round  ') + frames.indexOf(s),
        s.lap ? green : ink,
      )}
    </>
  );
};

export const primes: Drawing = (f) => {
  const { w, h, margin } = screen(f),
    limit = integer(f.value, 10, 36),
    s = sieve(limit),
    last2 = s.frames.findLastIndex((fr) => fr.p === 2);
  const idx =
    f.chapter === 0
      ? Math.round(last2 * f.progress)
      : f.chapter === 1
        ? Math.round(last2 + (s.frames.length - 1 - last2) * f.progress)
        : s.frames.length - 1;
  const fr = s.frames[idx],
    cols = f.narrow ? 7 : 9,
    rows = Math.ceil((limit - 1) / cols),
    cw = (w - 2 * margin) / cols,
    ch = Math.min(f.narrow ? 36 : 45, (h - 103) / rows),
    y0 = (h - 47 - ch * rows) / 2;
  return (
    <>
      {Array.from({ length: limit - 1 }, (_, i) => {
        const n = i + 2,
          x = margin + (i % cols) * cw + cw / 2,
          y = y0 + Math.floor(i / cols) * ch + ch / 2,
          marked = fr.composite[n];
        return (
          <g key={n}>
            {pill(
              x - cw / 2 + 2,
              y - ch / 2 + 2,
              cw - 4,
              ch - 4,
              n === fr.mark && f.chapter < 2 ? gold : marked ? light : paper,
            )}
            {type(x, y, n, { color: marked ? muted : ink, size: f.narrow ? 19 : 21 })}
            {marked && line(x - 11, y + 8, x + 11, y - 8, muted, 2)}
          </g>
        );
      })}
      {equation(
        f,
        f.chapter === 2
          ? label(f, '质数个数 ', 'Prime count  ') + s.primes.length
          : fr.p
            ? 'p = ' + fr.p + '   ·   ' + fr.mark + ' = ' + fr.p + ' × ' + fr.mark / fr.p
            : label(f, '从 2 开始', 'Begin at 2'),
      )}
    </>
  );
};

export const remainder: Drawing = (f) => {
  const { w, h, margin } = screen(f),
    b = integer(f.value, 1, 24),
    s = euclid(30, b);
  const si =
      f.chapter === 0
        ? 0
        : f.chapter === 1
          ? index(s.steps.length, f.progress)
          : s.steps.length - 1,
    step = s.steps[si],
    width = w - 2 * margin,
    y = h * 0.39;
  const bar = (length: number, part: number, scale: number, yy: number, shade: string) => {
    const count = Math.floor(length / part),
      rem = length % part;
    return (
      <>
        {Array.from({ length: count }, (_, i) => (
          <g key={i}>
            {pill(
              margin + i * part * scale + 0.5,
              yy,
              part * scale - 1,
              33,
              shade,
              undefined,
              Math.min(5, (part * scale) / 5),
            )}
          </g>
        ))}
        {rem > 0 &&
          pill(margin + count * part * scale + 0.5, yy, rem * scale - 1, 33, gold, ochre, 4)}
      </>
    );
  };
  const result = f.chapter === 2,
    top = result ? 30 : step.a,
    bottom = result ? b : step.b,
    part = result ? s.gcd : step.b,
    scale = width / top;
  return (
    <>
      {type(margin, y - 20, String(top), { align: 'start' })}
      {bar(top, part, scale, y, leaf)}
      {type(margin, y + 62, String(bottom), { align: 'start' })}
      {bar(bottom, part, scale, y + 81, green)}
      {equation(
        f,
        result
          ? 'gcd (30, ' + b + ') = ' + s.gcd
          : step.a + ' = ' + step.q + ' × ' + step.b + ' + ' + step.r,
      )}
    </>
  );
};

export const intervals: Drawing = (f) => {
  const { w, h, margin } = screen(f),
    end = integer(f.value, 2, 7),
    data = [
      { id: 'A', start: 0, end },
      { id: 'B', start: 1, end: 4 },
      { id: 'C', start: 3, end: 5 },
      { id: 'D', start: 4, end: 7 },
      { id: 'E', start: 5, end: 8 },
      { id: 'F', start: 8, end: 10 },
    ];
  const trace = schedule(data),
    s = trace[index(trace.length, f.chapter === 0 ? 0 : f.chapter === 1 ? f.progress : 1)],
    gutter = 30,
    x = (t: number) => margin + gutter + ((w - 2 * margin - gutter) * t) / 10;
  const top = 48,
    dy = (h - 120) / 6,
    last = s.kept.at(-1)?.end;
  return (
    <>
      {[0, 2, 4, 6, 8, 10].map((t) => (
        <g key={t}>
          {line(x(t), top - 4, x(t), top + dy * 6 - 3, pale, 1, '3 5')}
          {type(x(t), top - 21, t, { size: 19, color: muted })}
        </g>
      ))}
      {data.map((a, i) => {
        const yy = top + i * dy,
          kept = s.kept.includes(a),
          passed = s.considered.includes(a);
        return (
          <g key={a.id}>
            {type(margin + 6, yy + 12, a.id, { size: 19 })}
            {pill(
              x(a.start),
              yy,
              x(a.end) - x(a.start),
              24,
              kept ? leaf : passed ? '#e8e7de' : paper,
              kept ? green : pale,
            )}
            {passed &&
              !kept &&
              line(x(a.start) + 5, yy + 12, x(a.end) - 5, yy + 12, muted, 1.5, '3 5')}
          </g>
        );
      })}
      {last !== undefined && line(x(last), top - 4, x(last), top + dy * 6 - 3, ochre, 2.5)}
      {equation(
        f,
        s.kept.length
          ? label(f, '已选 ', 'Kept  ') + s.kept.map((a) => a.id).join(' · ')
          : label(f, '同一间房 · 六场候选', 'One room · six offers'),
      )}
    </>
  );
};

export const towers: Drawing = (f) => {
  const { w, h, margin } = screen(f),
    n = integer(f.value, 1, 5),
    all = hanoi(n),
    middle = 2 ** (n - 1),
    i =
      f.chapter === 0
        ? index(middle, f.progress)
        : f.chapter === 1
          ? middle + index(all.length - middle, f.progress)
          : all.length - 1;
  const s = all[i],
    col = (w - 2 * margin) / 3,
    base = h * 0.7,
    dh = f.narrow ? 18 : 22,
    x = (p: number) => margin + col * (p + 0.5);
  return (
    <>
      {line(margin, base + 2, w - margin, base + 2, muted, 3)}
      {[0, 1, 2].map((p) => (
        <g key={p}>
          {pill(x(p) - 3, base - 5 * dh - 18, 6, 5 * dh + 18, pale)}
          {s.pegs[p].map((d, k) => {
            const width = col * (0.23 + d * 0.13),
              yy = base - (k + 1) * dh;
            return (
              <g key={d}>
                {pill(
                  x(p) - width / 2,
                  yy,
                  width,
                  dh - 2,
                  d === n ? gold : d === s.disk ? leaf : '#c8dcd3',
                  d === n ? ochre : green,
                  7,
                )}
              </g>
            );
          })}
          {type(x(p), base + 23, station(p), { color: muted })}
        </g>
      ))}
      {equation(
        f,
        i + ' / ' + (all.length - 1) + (f.en ? (all.length === 2 ? ' move' : ' moves') : ' 步'),
      )}
    </>
  );
};
