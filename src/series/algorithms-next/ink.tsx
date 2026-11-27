import type { ReactNode } from 'react';
import type { Frame } from '../types';

export const ink = '#193c42';
export const secondary = '#4c6261';
export const teal = '#176964';
export const jade = '#d8e6d9';
export const amber = '#e9bc76';
export const rust = '#9e4833';
export const smoke = '#aab8ad';
export const paper = '#f7f6ef';
export const pearl = '#fffdf7';

export type Point = [number, number];

export function center(frame: Frame) {
  return frame.narrow ? 180 : 300;
}
export function at(value: number, size: number) {
  return Math.max(0, Math.min(size - 1, Math.round(value)));
}
export function local(frame: Frame, zh: string, en: string) {
  return frame.en ? en : zh;
}

export function Word({
  x,
  y,
  children,
  fill = ink,
  size = 18,
  align = 'middle',
  weight = 630,
}: {
  x: number;
  y: number;
  children: ReactNode;
  fill?: string;
  size?: number;
  align?: 'start' | 'middle' | 'end';
  weight?: number;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={align}
      dominantBaseline="central"
      fill={fill}
      fontSize={size}
      fontWeight={weight}
    >
      {children}
    </text>
  );
}

export function Tag({
  x,
  y,
  w = 42,
  h = 36,
  children,
  fill = pearl,
  stroke = smoke,
  color = ink,
  size = 20,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  children?: ReactNode;
  fill?: string;
  stroke?: string;
  color?: string;
  size?: number;
}) {
  return (
    <g>
      <rect
        x={x - w / 2}
        y={y - h / 2}
        width={w}
        height={h}
        rx={Math.min(w / 4, 8)}
        fill={fill}
        stroke={stroke}
      />
      {children !== undefined && (
        <Word x={x} y={y} fill={color} size={size}>
          {children}
        </Word>
      )}
    </g>
  );
}

export function Arrow({
  from,
  to,
  color = teal,
  width = 2,
  inset = 0,
}: {
  from: Point;
  to: Point;
  color?: string;
  width?: number;
  inset?: number;
}) {
  const dx = to[0] - from[0],
    dy = to[1] - from[1];
  const length = Math.hypot(dx, dy);
  if (length <= inset * 2 + 6) return null;
  const ux = dx / length,
    uy = dy / length;
  const x = to[0] - ux * inset,
    y = to[1] - uy * inset;
  return (
    <g fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      <path
        d={`M ${from[0] + ux * inset} ${from[1] + uy * inset} L ${x} ${y} M ${x - 8 * ux + 4 * uy} ${y - 8 * uy - 4 * ux} L ${x} ${y} L ${x - 8 * ux - 4 * uy} ${y - 8 * uy + 4 * ux}`}
      />
    </g>
  );
}
