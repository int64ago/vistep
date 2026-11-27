import type { Frame } from '../types';

export const colors = {
  paper: '#f7f6ef',
  ink: '#213b42',
  line: '#b9c7be',
  teal: '#08766e',
  mint: '#b5d5c6',
  gold: '#a45a22',
  rust: '#a94434',
  blue: '#2d658e',
  soft: '#e8ebe0',
  deep: '#172e39',
  light: '#e5f3e9',
};

export const size = (frame: Frame) => (frame.narrow ? { w: 360, h: 300 } : { w: 600, h: 360 });
export const language = (f: Frame, zh: string, en: string) => (f.en ? en : zh);
export const samples = (count: number, fn: (ratio: number, i: number) => number) =>
  Array.from({ length: count }, (_, i) => fn(i / (count - 1), i));
export const px = (value: number) => value.toFixed(2);

export function label(
  f: Frame,
  x: number,
  y: number,
  zh: string,
  en: string,
  fill = colors.ink,
  anchor: 'start' | 'middle' | 'end' = 'start',
  fontSize = 19,
) {
  return f.cover ? null : (
    <text
      x={x}
      y={y}
      fill={fill}
      fontSize={f.narrow ? Math.max(21, fontSize) : fontSize}
      fontWeight="570"
      textAnchor={anchor}
    >
      {language(f, zh, en)}
    </text>
  );
}

export function line(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  stroke = colors.line,
  strokeWidth = 1.4,
  strokeDasharray?: string,
) {
  return (
    <line {...{ x1, y1, x2, y2, stroke, strokeWidth, strokeDasharray }} strokeLinecap="round" />
  );
}

export function arrow(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  stroke = colors.teal,
  width = 2,
  head = 8,
) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 1) return null;
  const dx = (x2 - x1) / length;
  const dy = (y2 - y1) / length;
  const back = Math.min(head, length * 0.65);
  return (
    <g>
      {line(x1, y1, x2, y2, stroke, width)}
      <path
        d={`M${x2 - back * dx - back * 0.43 * dy},${y2 - back * dy + back * 0.43 * dx} L${x2},${y2} L${x2 - back * dx + back * 0.43 * dy},${y2 - back * dy - back * 0.43 * dx}`}
        fill="none"
        stroke={stroke}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

export function curve(
  xs: number[],
  ys: number[],
  stroke: string,
  strokeWidth = 2.8,
  strokeDasharray?: string,
) {
  return (
    <polyline
      points={xs.map((x, i) => `${px(x)},${px(ys[i])}`).join(' ')}
      fill="none"
      {...{ stroke, strokeWidth, strokeDasharray }}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  );
}

export function probe(x: number, y: number, fill = colors.teal, r = 5) {
  return <circle cx={x} cy={y} r={r} fill={fill} stroke={colors.paper} strokeWidth="2" />;
}

export function resistor(
  x: number,
  y: number,
  length: number,
  vertical: boolean,
  stroke = colors.ink,
) {
  const steps = [0, 3, 6, 3, -3, -6, -3, 3, 6, 3, 0];
  return (
    <g transform={`translate(${x} ${y}) rotate(${vertical ? 90 : 0})`}>
      {curve(
        steps.map((_, i) => (i * length) / (steps.length - 1)),
        steps,
        stroke,
        2.6,
      )}
    </g>
  );
}

export function bars(
  f: Frame,
  x: number,
  y: number,
  w: number,
  rows: { zh: string; en: string; value: number; color: string; readout?: string }[],
  gap = 52,
) {
  return rows.map(({ zh, en, value, color, readout }, i) => (
    <g key={zh}>
      {label(f, x, y + i * gap, zh, en, color)}
      {readout && label(f, x + w, y + i * gap, readout, readout, color, 'end')}
      <rect x={x} y={y + 8 + i * gap} width={w} height={9} rx={4.5} fill={colors.soft} />
      <rect
        x={x}
        y={y + 8 + i * gap}
        width={Math.max(0, w * Math.min(value, 1))}
        height={9}
        rx={4.5}
        fill={color}
      />
    </g>
  ));
}
