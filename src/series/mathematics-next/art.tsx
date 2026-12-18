import type { ReactNode } from 'react';
import type { Frame } from '../types';
import type { Point } from '../../models/mathematics-next/calculus';

export const ink = '#273d4c';
export const blue = '#315e95';
export const teal = '#397b6b';
export const gold = '#a75429';
export const faint = '#c7cfc7';
export const paper = '#f7f6ef';

export const words = (f: Frame, zh: string, en: string) => (f.en ? en : zh);
export const number = (n: number, p = 2) => Number(n.toFixed(p)).toString();
export const arc = (a: number, r: number, center: Point): Point => [
  center[0] + Math.cos(a) * r,
  center[1] - Math.sin(a) * r,
];
export const samples = (n: number, a: number, b: number, sample: (x: number) => Point) =>
  Array.from({ length: n + 1 }, (_, i) => sample(a + ((b - a) * i) / n));

export function stroke(a: Point, b: Point, color = ink, width = 1.5, dash?: string) {
  return (
    <line
      x1={a[0]}
      y1={a[1]}
      x2={b[0]}
      y2={b[1]}
      stroke={color}
      strokeWidth={width}
      strokeDasharray={dash}
      strokeLinecap="round"
    />
  );
}
export function bead(p: Point, color = gold, radius = 5) {
  return <circle cx={p[0]} cy={p[1]} r={radius} fill={color} stroke={paper} strokeWidth="1.2" />;
}
export function path(points: Point[], color = ink, width = 2.2, fill = 'none') {
  return (
    <path
      d={points.map((p, i) => `${i ? 'L' : 'M'} ${p[0]},${p[1]}`).join(' ')}
      stroke={color}
      strokeWidth={width}
      fill={fill}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  );
}
export function label(
  p: Point,
  value: ReactNode,
  anchor: 'start' | 'middle' | 'end' = 'middle',
  color = ink,
  size = 21,
) {
  return (
    <text x={p[0]} y={p[1]} textAnchor={anchor} fill={color} fontSize={size} fontWeight="560">
      {value}
    </text>
  );
}
export function circle(p: Point, radius: number, color = faint, fill = 'none', dash?: string) {
  return (
    <circle
      cx={p[0]}
      cy={p[1]}
      r={radius}
      stroke={color}
      fill={fill}
      strokeWidth="1.5"
      strokeDasharray={dash}
    />
  );
}
export function arrow(a: Point, b: Point, color = ink, width = 2) {
  const angle = Math.atan2(a[1] - b[1], b[0] - a[0]);
  return (
    <>
      {stroke(a, b, color, width)}
      {path(
        [arc(angle + Math.PI * 0.84, 8, b), b, arc(angle - Math.PI * 0.84, 8, b)],
        color,
        width,
      )}
    </>
  );
}
export const dimensions = (f: Frame) => ({ w: f.narrow ? 360 : 600, h: f.narrow ? 300 : 360 });
export const plane = (f: Frame, x0: number, x1: number, y0: number, y1: number, header = 0) => {
  const { w, h } = dimensions(f);
  const left = f.narrow ? 29 : 70;
  const right = w - left;
  const top = (f.narrow ? 23 : 29) + header;
  const bottom = h - 56;
  const pt = (x: number, y: number): Point => [
    left + ((x - x0) / (x1 - x0)) * (right - left),
    bottom - ((y - y0) / (y1 - y0)) * (bottom - top),
  ];
  const axes = (
    <>
      {y0 <= 0 && y1 >= 0 && stroke(pt(x0, 0), pt(x1, 0), faint, 1.7)}
      {x0 <= 0 && x1 >= 0 && stroke(pt(0, y0), pt(0, y1), faint, 1.7)}
    </>
  );
  return { pt, axes, w, h, left, right, bottom, top };
};

export function readout(f: Frame, text: string, color = ink) {
  const { w, h } = dimensions(f);
  return !f.cover && label([w / 2, h - 15], text, 'middle', color, 21);
}
