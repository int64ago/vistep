import type { ReactNode } from 'react';
import type { Frame } from '../types';

export const ink = '#244242',
  green = '#24796c',
  leaf = '#9bcabb',
  light = '#dce8de',
  paper = '#fffdf5',
  ochre = '#ab612e',
  gold = '#efc28d',
  pale = '#d4d8c9',
  muted = '#65776d',
  red = '#a65240',
  plum = '#815675';
export function screen(f: Frame) {
  const w = f.narrow ? 360 : 600,
    h = f.narrow ? 300 : 360;
  return { w, h, margin: f.narrow ? 22 : 43, mid: w / 2 };
}
export const label = (f: Frame, zh: string, en: string) => (f.en ? en : zh);
export const stage = (f: Frame, firstEnd = 0.33) =>
  f.chapter === 0
    ? f.progress * firstEnd
    : f.chapter === 1
      ? firstEnd + f.progress * (1 - firstEnd)
      : 1;
// The director switches chapters before progress reaches 1. Reserve a real
// interval for the result, including the collected radix pass and final move.
export const index = (n: number, ratio: number) =>
  Math.max(0, Math.min(n - 1, Math.floor(n * ratio)));
export function type(
  x: number,
  y: number,
  value: ReactNode,
  options: {
    size?: number;
    color?: string;
    align?: 'start' | 'end' | 'middle';
    bold?: boolean;
  } = {},
) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={options.align ?? 'middle'}
      dominantBaseline="middle"
      fontFamily="system-ui, sans-serif"
      fontWeight={options.bold === false ? 450 : 650}
      fontSize={options.size ?? 20}
      fill={options.color ?? ink}
      style={{ fontVariantNumeric: 'tabular-nums' }}
    >
      {value}
    </text>
  );
}
export function line(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color = pale,
  width = 2,
  dash?: string,
) {
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeDasharray={dash}
    />
  );
}
export function pill(
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  stroke = 'none',
  radius = 8,
) {
  return (
    <rect
      x={x}
      y={y}
      width={Math.max(0, w)}
      height={Math.max(0, h)}
      rx={Math.min(radius, h / 2, w / 2)}
      fill={fill}
      stroke={stroke}
      strokeWidth={1.5}
    />
  );
}
export function circle(
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke = 'none',
  weight = 1.5,
) {
  return <circle cx={x} cy={y} r={r} fill={fill} stroke={stroke} strokeWidth={weight} />;
}
export function equation(f: Frame, value: ReactNode, color = ink) {
  const { w, h } = screen(f);
  return type(w / 2, h - 28, value, { size: f.narrow ? 22 : 25, color });
}
export function row(
  values: readonly (number | string)[],
  x: number,
  y: number,
  width: number,
  active: (i: number) => string,
  options: { height?: number; textSize?: number } = {},
) {
  const gap = 4,
    cell = width / values.length,
    h = options.height ?? 36;
  return values.map((v, i) => (
    <g key={i}>
      {pill(x + i * cell + gap / 2, y, cell - gap, h, active(i))}
      {type(x + (i + 0.5) * cell, y + h / 2, v, { size: options.textSize ?? 20 })}
    </g>
  ));
}
