import type { ReactNode } from 'react';
import type { Frame } from '../types';
import { norm, minus, plus, times, type Point } from './models';
export const ink = '#203d42',
  teal = '#227871',
  mint = '#b9d9c6',
  amber = '#b8662d',
  rust = '#aa4b42',
  gold = '#efca8e',
  paper = '#f7f6ef',
  muted = '#6a7874',
  faint = '#d7ddd1';
export type Project = (p: Point) => Point;
export const size = (f: Frame) => (f.narrow ? { w: 360, h: 300 } : { w: 600, h: 360 });
export const lang = (f: Frame, zh: string, en: string) => (f.en ? en : zh);
export function project(
  box: [number, number, number, number],
  world: [number, number, number, number],
) {
  const [x, y, w, h] = box,
    [xmin, ymin, xmax, ymax] = world;
  const k = Math.min(w / (xmax - xmin), h / (ymax - ymin));
  const fn: Project = ([px, py]) => [
    x + w / 2 + (px - (xmax + xmin) / 2) * k,
    y + h / 2 - (py - (ymax + ymin) / 2) * k,
  ];
  return { p: fn, k };
}
export function line(a: Point, b: Point, color = ink, width = 2, dashes?: string) {
  return (
    <line
      x1={a[0]}
      y1={a[1]}
      x2={b[0]}
      y2={b[1]}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeDasharray={dashes}
    />
  );
}
export function circle(
  p: Point,
  r: number,
  fill = ink,
  stroke = 'none',
  width = 1.5,
  dash?: string,
) {
  return (
    <circle
      cx={p[0]}
      cy={p[1]}
      r={r}
      fill={fill}
      stroke={stroke}
      strokeWidth={width}
      strokeDasharray={dash}
    />
  );
}
export function path(points: Point[], stroke = ink, width = 2, fill = 'none', dashes?: string) {
  return (
    <polyline
      points={points.map((p) => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' ')}
      fill={fill}
      stroke={stroke}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={dashes}
    />
  );
}
export function arrow(a: Point, b: Point, color = teal, width = 3, head = 8) {
  const vec = minus(b, a),
    n = norm(vec);
  if (n < 0.15) return circle(a, 1.5, color);
  const u = times(vec, 1 / n),
    v: Point = [-u[1], u[0]],
    h = Math.min(head, n * 0.42),
    base = minus(b, times(u, h));
  return (
    <g>
      {line(a, base, color, width)}
      {path([plus(base, times(v, h * 0.48)), b, minus(base, times(v, h * 0.48))], color, 1, color)}
    </g>
  );
}
export function label(
  at: Point,
  text: string,
  color = ink,
  anchor: 'start' | 'middle' | 'end' = 'start',
  weight = 500,
) {
  return (
    <text
      x={at[0]}
      y={at[1]}
      fill={color}
      textAnchor={anchor}
      fontFamily="system-ui, sans-serif"
      fontSize={18}
      fontWeight={weight}
      style={{ fontVariantNumeric: 'tabular-nums' }}
    >
      {text}
    </text>
  );
}
export function crosshair(pos: Point, color = rust) {
  return (
    <g>
      {circle(pos, 8, 'none', color, 1.5)}
      {line(plus(pos, [-13, 0]), plus(pos, [13, 0]), color, 1)}
      {line(plus(pos, [0, -13]), plus(pos, [0, 13]), color, 1)}
    </g>
  );
}
export function link(a: Point, b: Point, color = ink, width = 15) {
  return (
    <g>
      {line(a, b, color, width)}
      {line(a, b, paper, Math.max(1, width * 0.18))}
    </g>
  );
}
export function joint(a: Point, color = ink, r = 7) {
  return (
    <g>
      {circle(a, r, paper, color, 2.6)}
      {circle(a, 2.1, color)}
    </g>
  );
}
export function grate(
  p: Project,
  xmin: number,
  xmax: number,
  ymin: number,
  ymax: number,
  step = 0.5,
) {
  const lines: ReactNode[] = [];
  for (let x = Math.ceil(xmin / step) * step; x <= xmax; x += step)
    lines.push(<g key={'x' + x}>{line(p([x, ymin]), p([x, ymax]), faint, 0.8)}</g>);
  for (let y = Math.ceil(ymin / step) * step; y <= ymax; y += step)
    lines.push(<g key={'y' + y}>{line(p([xmin, y]), p([xmax, y]), faint, 0.8)}</g>);
  return <g opacity={0.7}>{lines}</g>;
}
export function bot(pos: Point, heading: number, pixelsPerM: number, width = 0.8) {
  const w = pixelsPerM * width,
    halfLength = w * 0.62;
  return (
    <g transform={`translate(${pos[0]} ${pos[1]}) rotate(${(-heading * 180) / Math.PI})`}>
      <rect
        x={-halfLength}
        y={-w * 0.47}
        width={halfLength * 2}
        height={w * 0.94}
        fill={mint}
        stroke={ink}
        strokeWidth={2}
        rx={w * 0.24}
      />
      {[-0.5, 0.5].map((y, i) => (
        <rect
          key={i}
          x={-w * 0.24}
          y={y * w - w * 0.07}
          width={w * 0.48}
          height={w * 0.14}
          fill={i ? amber : teal}
          stroke={ink}
          strokeWidth={1}
          rx={3}
        />
      ))}
      {line([0, -w * 0.4], [0, w * 0.4], ink, 1.3)}
      {arrow([0, 0], [halfLength * 0.85, 0], ink, 2, 6)}
      {circle([0, 0], 3, paper, ink)}
    </g>
  );
}
export function keys(f: Frame, items: [string, string][], y?: number) {
  const { w, h } = size(f),
    gap = w / items.length;
  return (
    <g>
      {items.map(([s, color], i) => (
        <g key={i}>{label([(i + 0.5) * gap, y ?? h - 14], s, color, 'middle', 650)}</g>
      ))}
    </g>
  );
}
