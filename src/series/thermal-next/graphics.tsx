import type { Frame } from '../types';

export const ink = '#29434d';
export const muted = '#59727a';
export const aqua = '#317a8a';
export const water = '#c1e3e1';
export const hot = '#ac5035';
export const gold = '#aa762f';
export const grid = '#cedad5';

export const samples = (count: number) => Array.from({ length: count }, (_, i) => i / (count - 1));
export const path = (points: number[][]) =>
  points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join('');
export const title = (f: Frame, zh: string, en: string) => (f.en ? en : zh);

export function dimensions(f: Frame) {
  const width = f.narrow ? 360 : 600;
  const height = f.narrow ? 300 : 360;
  return {
    width,
    height,
    middle: width / 2,
    left: f.narrow ? 28 : 50,
    right: width - (f.narrow ? 28 : 50),
  };
}

export function Label({
  x,
  y,
  children,
  color = ink,
  anchor = 'start',
  size = 18,
}: {
  x: number;
  y: number;
  children: React.ReactNode;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  size?: number;
}) {
  return (
    <text x={x} y={y} fill={color} textAnchor={anchor} fontSize={size} fontWeight="560">
      {children}
    </text>
  );
}

export function Arrow({
  x,
  y,
  dx,
  dy = 0,
  color = aqua,
  weight = 2.6,
}: {
  x: number;
  y: number;
  dx: number;
  dy?: number;
  color?: string;
  weight?: number;
}) {
  const d = Math.hypot(dx, dy);
  if (d < 1) return null;
  const head = Math.min(7, d * 0.45);
  const backX = (dx / d) * head,
    backY = (dy / d) * head;
  return (
    <path
      d={`M${x},${y}l${dx},${dy}m${-backX + backY * 0.55},${-backY - backX * 0.55}l${backX - backY * 0.55},${backY + backX * 0.55}l${-backX - backY * 0.55},${-backY + backX * 0.55}`}
      stroke={color}
      strokeWidth={weight}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}
