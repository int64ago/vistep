import type { Frame } from '../types';
import * as m from './models';

const sky = '#182c3c',
  light = '#e4ece8',
  gold = '#f2bc68',
  aqua = '#79d5cd',
  faint = '#597785',
  coral = '#ee967a';
export const size = (f: Frame) => ({ w: f.narrow ? 360 : 600, h: f.narrow ? 300 : 360 });
export const words = (f: Frame, zh: string, en: string) => (f.en ? en : zh);
export function label(
  x: number,
  y: number,
  value: string,
  color = light,
  anchor: 'start' | 'middle' | 'end' = 'start',
) {
  return (
    <text x={x} y={y} fill={color} textAnchor={anchor} fontSize={20} fontFamily="sans-serif">
      {value}
    </text>
  );
}
export function line(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 1,
  dash?: string,
) {
  return (
    <line
      {...{ x1, y1, x2, y2 }}
      stroke={color}
      strokeWidth={width}
      strokeDasharray={dash}
      strokeLinecap="round"
    />
  );
}
export function path(points: number[][]) {
  return points.map((p, i) => (i ? 'L' : 'M') + p.map((n) => n.toFixed(2)).join(' ')).join(' ');
}
export const samples = (n: number, fn: (t: number) => number[]) =>
  Array.from({ length: n + 1 }, (_, i) => fn(i / n));
function disk(x: number, y: number, r: number, color: string) {
  return <circle cx={x} cy={y} r={r} fill={color} />;
}
function ring(x: number, y: number, r: number, color: string, dash?: string) {
  return (
    <circle
      cx={x}
      cy={y}
      r={r}
      fill="none"
      stroke={color}
      strokeWidth={1.4}
      strokeDasharray={dash}
    />
  );
}
function cross(x: number, y: number, c: string) {
  return (
    <>
      {line(x - 6, y, x + 6, y, c, 1.5)}
      {line(x, y - 6, x, y + 6, c, 1.5)}
    </>
  );
}
function field(f: Frame) {
  const { w, h } = size(f);
  return (
    <>
      <rect width={w} height={h} rx="14" fill={sky} />
      {Array.from({ length: 47 }, (_, i) => (
        <circle
          key={i}
          cx={(((i * 179 + 37) % 599) / 600) * w}
          cy={(((i * i * 13 + 11) % 353) / 360) * h}
          r={i % 6 === 0 ? 1.35 : 0.7}
          fill={light}
          opacity={i % 3 === 0 ? 0.4 : 0.22}
        />
      ))}
    </>
  );
}
function trace(points: number[][], color: string, width = 2) {
  return (
    <path
      d={path(points)}
      stroke={color}
      strokeWidth={width}
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  );
}
function signal(
  f: Frame,
  getter: (fraction: number) => number,
  low: number,
  high: number,
  time: number,
  suffix: string,
  color = aqua,
) {
  const { w, h } = size(f),
    x = 26,
    length = w - 52,
    top = h - (f.narrow ? 75 : 86),
    height = f.narrow ? 46 : 53;
  const pt = (t: number) => [x + t * length, top + height * (1 - (getter(t) - low) / (high - low))];
  const now = pt(time);
  return (
    <>
      {line(x, top + height, x + length, top + height, faint)}
      {trace(samples(110, pt), faint, 1.2)}
      {trace(
        samples(80, (t) => pt(t * time)),
        color,
        2.8,
      )}
      {disk(now[0], now[1], 4, color)}
      {label(w - 24, h - 7, suffix, light, 'end')}
    </>
  );
}

export function transitScene(f: Frame) {
  const { w, h } = size(f),
    r = f.narrow ? 58 : 77,
    cy = h * 0.38,
    cx = w / 2;
  const t = f.chapter === 0 ? f.progress * 0.12 : f.chapter === 1 ? f.progress : 0.5;
  const offset = 3.2 * t - 1.6,
    planetX = cx + offset * r,
    k = f.value;
  return (
    <>
      {field(f)}
      {disk(cx, cy, r + 9, '#273c44')}
      {disk(cx, cy, r + 3, '#8a704c')}
      {k > 0 && ring(planetX, cy, k * r, light)}
      {disk(cx, cy, r, '#ffc571')}
      {line(cx - 1.6 * r, cy, cx + 1.6 * r, cy, '#be985d', 1, '3 6')}
      {disk(planetX, cy, k * r, '#182533')}
      {signal(
        f,
        (t) => 100 * m.transit(k, 3.2 * t - 1.6),
        90,
        100,
        t,
        words(f, '相对光度 ', 'Flux ') + (100 * m.transit(k, offset)).toFixed(2) + '%',
      )}
    </>
  );
}
export function velocityScene(f: Frame) {
  const { w, h } = size(f),
    t = f.progress,
    rv = m.radialVelocity(f.value, t);
  const x = w * 0.5,
    y = h * 0.29,
    r = f.narrow ? 62 : 82;
  const spectrumY = h * 0.57,
    shift = (rv.shiftPm / 0.051) * (w * 0.18);
  return (
    <>
      {field(f)}
      <ellipse
        cx={x}
        cy={y}
        rx={r}
        ry={Math.max(0.3, r * Math.cos((f.value * Math.PI) / 180))}
        stroke={faint}
        fill="none"
        strokeWidth="2"
      />
      {cross(x, y, light)}
      {disk(x + rv.x * r, y - rv.y * r, 9, gold)}
      {Array.from({ length: 100 }, (_, i) => (
        <rect
          key={i}
          x={w * 0.15 + i * w * 0.007}
          y={spectrumY - 12}
          width={w * 0.007 + 1}
          height={24}
          fill={'hsl(' + (230 - i * 2.35) + ' 48% 67%)'}
        />
      ))}
      {line(x, spectrumY - 19, x, spectrumY + 18, light, 1, '3 3')}
      {line(x + shift, spectrumY - 12, x + shift, spectrumY + 12, sky, 4)}
      {signal(
        f,
        (t) => m.radialVelocity(f.value, t).velocity,
        -31,
        31,
        t,
        rv.velocity.toFixed(1) + ' m/s',
      )}
    </>
  );
}
export function lensScene(f: Frame) {
  const { w, h } = size(f),
    x = w / 2,
    y = h * 0.34,
    scale = f.narrow ? 24 : 31;
  const t = f.chapter === 0 ? f.progress * 0.24 : f.chapter === 1 ? f.progress : 0.5,
    along = 6 * t - 3;
  const l = m.lens(f.value, along),
    cy = y - f.value * scale;
  return (
    <>
      {field(f)}
      {ring(x, y, scale, faint, '3 5')}
      {cross(x, y, coral)}
      {line(x - 3 * scale, cy, x + 3 * scale, cy, faint, 1, '3 4')}
      {ring(x + along * scale, cy, 5, light)}
      {l.images.map((v, i) => (
        <g key={i}>
          {ring(x + v.x * scale, y - v.y * scale, 4 + 3 * Math.sqrt(v.gain), i === 0 ? gold : aqua)}
          {disk(x + v.x * scale, y - v.y * scale, 1 + 2 * Math.sqrt(v.gain), i === 0 ? gold : aqua)}
        </g>
      ))}
      {label(18, 29, words(f, '点透镜', 'Point lens'))}
      {signal(
        f,
        (t) => Math.log10(m.lens(f.value, 6 * t - 3).amplification),
        0,
        1.02,
        t,
        words(f, '放大率 ', 'Gain ') + l.amplification.toFixed(2) + '×',
        gold,
      )}
    </>
  );
}
export function retrogradeScene(f: Frame) {
  const { w, h } = size(f),
    x = w * 0.5,
    y = h * 0.33,
    scale = (f.narrow ? 76 : 98) / 2.25;
  const t =
    f.chapter === 0 ? 0.37 * f.progress : f.chapter === 1 ? 0.23 + 0.54 * f.progress : f.progress;
  const day = t * 240 - 120,
    s = m.sightline(f.value, day);
  const pos = (p: number[]) => [x + p[0] * scale, y - p[1] * scale];
  const [ex, ey] = pos(s.earth),
    [mx, my] = pos(s.outer);
  const length = Math.hypot(mx - ex, my - ey),
    extra = 20;
  return (
    <>
      {field(f)}
      {ring(x, y, scale, faint)}
      {ring(x, y, scale * f.value, faint)}
      {disk(x, y, 6, gold)}
      {line(
        ex,
        ey,
        mx + (extra * (mx - ex)) / length,
        my + (extra * (my - ey)) / length,
        light,
        1.5,
      )}
      {disk(ex, ey, 5, aqua)}
      {disk(mx, my, 6, coral)}
      {signal(
        f,
        (t) => m.sightline(f.value, t * 240 - 120).longitude,
        -75,
        75,
        t,
        words(f, '视黄经 ', 'Longitude ') + s.longitude.toFixed(1) + '°',
        coral,
      )}
    </>
  );
}
export function lockedScene(f: Frame) {
  const { w, h } = size(f),
    x = w * 0.5,
    y = h * 0.5,
    r = f.narrow ? 85 : 115;
  const s = m.synchronousOrbit(f.value, f.progress),
    mx = x + s.x * r,
    my = y - s.y * r;
  return (
    <>
      {field(f)}
      {ring(x, y, r, faint, '4 6')}
      {disk(x, y, 19, '#398285')}
      {ring(x, y, 22, aqua)}
      {line(x, y, mx, my, faint, 1.5)}
      {disk(mx, my, 17, '#bdc6bf')}
      {disk(mx + s.spotX * 16, my - s.spotY * 16, 5, gold)}
      {line(mx, my, mx + s.spotX * 27, my - s.spotY * 27, gold, 2)}
      {label(18, 29, words(f, '月面标记', 'Surface marker'), gold)}
      {label(
        w - 18,
        h - 14,
        words(f, '相对转角 ', 'Relative turn ') + s.relativeDeg.toFixed(0) + '°',
        light,
        'end',
      )}
    </>
  );
}
export function trailsScene(f: Frame) {
  const { w, h } = size(f),
    x = w * 0.48,
    y = h * 0.51,
    scale = f.narrow ? 1 : 1.21;
  return (
    <>
      {field(f)}
      {Array.from({ length: 46 }, (_, i) => {
        const radius = (12 + ((i * 19) % 98)) * scale;
        const a = i * 2.399,
          b = a + m.trail(f.value, radius).angle;
        const pts = samples(50, (t) => [
          x + radius * Math.cos(a + (b - a) * t),
          y + radius * Math.sin(a + (b - a) * t),
        ]);
        return (
          <g key={i}>
            {trace(pts, i % 5 === 0 ? gold : i % 3 === 0 ? aqua : '#a4bacf', i % 5 === 0 ? 2.1 : 1)}
            {disk(pts[50][0], pts[50][1], i % 5 === 0 ? 2.3 : 1.4, light)}
          </g>
        );
      })}
      {cross(x, y, light)}
      {label(18, 29, words(f, '天极', 'Celestial pole'))}
      {label(
        w - 18,
        h - 14,
        ((m.trail(f.value, 1).angle * 180) / Math.PI).toFixed(1) + '°',
        light,
        'end',
      )}
    </>
  );
}
export function solarScene(f: Frame) {
  const { w, h } = size(f),
    left = 30,
    right = w - 30,
    top = 55,
    bottom = h - 65;
  const days = f.chapter === 2 ? 21 : 21 * f.progress,
    s = m.solarTracer(f.value, days);
  const x = (deg: number) => left + (right - left) * (deg / 360),
    y = (deg: number) => bottom - ((bottom - top) * deg) / 80;
  return (
    <>
      {field(f)}
      <rect x={left} y={top} width={right - left} height={bottom - top} fill="#553e31" rx={10} />
      {[0, 20, 40, 60, 80].map((d) => (
        <g key={d}>{line(left, y(d), right, y(d), '#9b7560', 1, '3 6')}</g>
      ))}
      {[0, 90, 180, 270, 360].map((d) => (
        <g key={d}>{line(x(d), top, x(d), bottom, '#9b7560', 1, '3 6')}</g>
      ))}
      {line(left, bottom, x(s.equator), bottom, gold, 3)}
      {line(left, y(f.value), x(s.tracer), y(f.value), aqua, 3)}
      {line(x(s.equator), bottom, x(s.tracer), y(f.value), light, 1.2, '4 5')}
      {disk(x(s.equator), bottom, 8, gold)}
      {disk(x(s.tracer), y(f.value), 5, aqua)}
      {label(left, 30, words(f, '日面经纬网', 'Solar longitude grid'))}
      {label(left, h - 16, words(f, '日数 ', 'Day ') + days.toFixed(0))}
      {label(right, h - 16, words(f, '经度差 ', 'Drift ') + s.drift.toFixed(1) + '°', aqua, 'end')}
    </>
  );
}
export function echoScene(f: Frame) {
  const { w, h } = size(f),
    delay = f.chapter === 0 ? 0.12 * f.progress : f.chapter === 1 ? f.progress : 1,
    e = m.echo(f.value, delay);
  const split = f.narrow ? w * 0.59 : w * 0.57,
    cx = split * 0.5,
    cy = h * 0.7,
    scale = f.narrow ? 27 : 38;
  const sy = cy - f.value * scale,
    ringX = split + (w - split) / 2,
    ringY = h * 0.45;
  return (
    <>
      {field(f)}
      {label(16, 29, words(f, '光路剖面', 'Light paths'))}
      {line(10, sy, split - 4, sy, faint, 3)}
      {line(cx, cy, cx, 46, light, 1, '4 6')}
      {[-1, 1].map((sign) => (
        <g key={sign}>
          {trace(
            [
              [cx, cy],
              [cx + sign * e.radius * scale, sy],
              [cx + sign * e.radius * scale, 48],
            ],
            gold,
            1.8,
          )}
          {disk(cx + sign * e.radius * scale, sy, 4, aqua)}
        </g>
      ))}
      {disk(cx, cy, 7, gold)}
      {cross(ringX, ringY, light)}
      {ring(ringX, ringY, e.radius * (f.narrow ? 21 : 28), aqua)}
      {label(
        ringX,
        ringY + (f.narrow ? 83 : 99),
        words(f, '天空投影', 'Sky view'),
        light,
        'middle',
      )}
      {label(
        w - 18,
        h - 16,
        words(f, '半径 ', 'Radius ') + e.radius.toFixed(2) + ' ly',
        aqua,
        'end',
      )}
    </>
  );
}
export function pulsarScene(f: Frame) {
  const { w, h } = size(f),
    x = w * 0.5,
    y = h * 0.33,
    scale = f.narrow ? 0.9 : 1.13;
  const t = f.progress,
    phase = m.tau * t;
  const bx = x + 45 * scale * Math.cos(phase),
    by = y + 45 * scale * Math.sin(phase);
  return (
    <>
      {field(f)}
      {ring(x, y, 75 * scale, faint, '3 6')}
      {ring(x, y, 45 * scale, faint)}
      {disk(x, y, 4, light)}
      {disk(bx, by, 12 * scale, '#305761')}
      {disk(bx, by, 6 * scale, aqua)}
      {line(x, y, bx, by, aqua, 1.5)}
      {cross(x + f.value * scale, y, gold)}
      {signal(
        f,
        (t) => m.pulse(f.value, t).intensity,
        0,
        1,
        t,
        words(f, '接收强度 ', 'Reception ') +
          (100 * m.pulse(f.value, t).intensity).toFixed(0) +
          '%',
        gold,
      )}
    </>
  );
}
