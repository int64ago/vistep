import type { Frame } from '../types';
import * as m from './models';
import { label, line, path, samples, size, words } from './sky';

const paper = '#f6efe2',
  ink = '#293e42',
  teal = '#337e78',
  water = '#5aaca5',
  pale = '#c7e1d7',
  red = '#a25c46',
  rock = '#c59674',
  gold = '#b88138',
  guide = '#a09580';
const ground = (f: Frame) => {
  const { w, h } = size(f);
  return <rect width={w} height={h} rx="14" fill={paper} />;
};
function trace(points: number[][], color: string, width = 2, dash?: string) {
  return (
    <path
      d={path(points)}
      stroke={color}
      strokeWidth={width}
      strokeDasharray={dash}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  );
}
function shape(points: number[][], fill: string) {
  return <path d={path(points) + 'Z'} fill={fill} />;
}
const smallDisk = (x: number, y: number, r: number, fill: string) => (
  <circle cx={x} cy={y} r={r} fill={fill} />
);

export function rootsScene(f: Frame) {
  const { w, h } = size(f),
    datum = h * 0.25,
    s = (h * 0.57) / 70,
    cx = w * 0.58;
  const x = Array.from({ length: 101 }, (_, i) => 18 + ((w - 36) * i) / 100);
  const heights = x.map((a) => Math.max(0, 1 - Math.abs(a - cx) / (w * 0.28)) * f.value);
  // The section preserves one vertical scale, including the root/baseline thickness ratio.
  const surface = x.map((a, i) => [a, datum - heights[i] * s]);
  const base = x.map((a, i) => [a, datum + (30 + m.isostasy(heights[i]).rootKm) * s]);
  const bottom = datum + 70 * s;
  return (
    <>
      {ground(f)}
      {shape([...base, [w - 18, bottom], [18, bottom]], '#b68367')}
      {shape([...surface, ...[...base].reverse()], '#e0bb91')}
      {trace(surface, ink, 2)}
      {trace(base, red, 2)}
      {[0.24, 0.51, 0.79].map((k) => (
        <g key={k}>
          {trace(
            base.map(([a, b], i) => [a, surface[i][1] + k * (b - surface[i][1])]),
            '#c6a480',
            1,
          )}
        </g>
      ))}
      {line(18, datum + 30 * s, w - 18, datum + 30 * s, guide, 1, '4 5')}
      {line(18, bottom, w - 18, bottom, ink, 1.4)}
      {[w * 0.18, cx].map((a, i) => (
        <g key={i}>
          {line(a, datum - (i ? f.value * s : 0), a, bottom, ink, 1.5, '3 4')}
          {smallDisk(a, bottom, 4, ink)}
        </g>
      ))}
      {label(18, 31, words(f, '地壳与地幔', 'Crust and mantle'), ink)}
      {label(
        w - 18,
        h - 13,
        words(f, '山根深度 ', 'Root depth ') + m.isostasy(f.value).rootKm.toFixed(1) + ' km',
        red,
        'end',
      )}
    </>
  );
}
export function seafloorScene(f: Frame) {
  const { w, h } = size(f),
    x = w / 2,
    top = h * 0.36,
    bottom = h * 0.68;
  const age =
    f.chapter === 0 ? 0.05 + 1.75 * f.progress : f.chapter === 1 ? 0.02 + 5.98 * f.progress : 6;
  const scale = (w * 0.46) / 30,
    bands = m.seafloor(f.value, age);
  const surface = (dist: number) => top + 18 * (1 - Math.exp(-dist / 4));
  const block = (sign: number, x1: number, x2: number) => [
    ...samples(10, (t) => {
      const d = x1 + t * (x2 - x1);
      return [x + sign * d * scale, surface(d)];
    }),
    [x + sign * x2 * scale, bottom],
    [x + sign * x1 * scale, bottom],
  ];
  return (
    <>
      {ground(f)}
      <rect
        x={w * 0.035}
        y={top - 24}
        width={w * 0.93}
        height={bottom - top + 24}
        rx="6"
        fill="#dee9e5"
      />
      {[1, -1].map((sign) => (
        <g key={sign}>
          {bands.map((b) => (
            <g key={b.start}>
              {shape(block(sign, b.inner, b.outer), b.normal ? '#4e7878' : '#d0ae87')}
            </g>
          ))}
        </g>
      ))}
      {line(x, top - 22, x, bottom + 9, red, 2, '4 5')}
      {label(x, top - 32, words(f, '脊轴', 'Ridge axis'), ink, 'middle')}
      {line(x - 5, bottom + 20, x - 5 - 18 * f.value, bottom + 20, teal, 2)}
      {line(x + 5, bottom + 20, x + 5 + 18 * f.value, bottom + 20, teal, 2)}
      {label(18, h - 16, words(f, '形成时间 ', 'Elapsed ') + age.toFixed(1) + ' Myr', ink)}
      {label(w - 18, h - 16, (age * f.value).toFixed(1) + ' km', teal, 'end')}
    </>
  );
}
export function glacierScene(f: Frame) {
  const { w, h } = size(f),
    left = 27,
    right = w - 27,
    // Keep both ±5.2 m extremes between the title and the elevation labels.
    zero = (h - 20) / 2,
    s = (zero - 56) / 5.2;
  const { bands, mean } = m.glacier(f.value),
    bw = (right - left) / bands.length;
  return (
    <>
      {ground(f)}
      {label(left, 31, words(f, '年度水当量', 'Annual water equivalent'), ink)}
      {[-4, -2, 0, 2, 4].map((v) => (
        <g key={v}>
          {line(
            left,
            zero - v * s,
            right,
            zero - v * s,
            v === 0 ? ink : '#d0c8b8',
            v === 0 ? 1.6 : 1,
            v === 0 ? undefined : '2 5',
          )}
        </g>
      ))}
      {bands.map((b, i) => {
        const y = zero - b.balance * s;
        const active = f.chapter !== 0 || i <= Math.floor(8 * f.progress);
        return (
          <g key={b.height} opacity={active ? 1 : 0.2}>
            <rect
              x={left + i * bw + 3}
              y={Math.min(zero, y)}
              width={bw - 6}
              height={Math.max(1, Math.abs(zero - y))}
              rx="3"
              fill={b.balance >= 0 ? water : '#cb9074'}
            />
            {line(
              left + i * bw + bw / 2,
              zero,
              left + i * bw + bw / 2,
              y,
              b.balance >= 0 ? teal : red,
              1.5,
            )}
            {smallDisk(left + i * bw + bw / 2, y, 3, b.balance >= 0 ? teal : red)}
          </g>
        );
      })}
      {label(left, h - 47, '1900 m', ink)}
      {label(right, h - 47, '3100 m', ink, 'end')}
      {label(
        right,
        h - 14,
        words(f, '全冰川均值 ', 'Glacier mean ') + (mean >= 0 ? '+' : '') + mean.toFixed(2) + ' m',
        mean >= 0 ? teal : red,
        'end',
      )}
    </>
  );
}
export function rainShadowScene(f: Frame) {
  const { w, h } = size(f),
    bottom = h * 0.73,
    peak = f.value,
    left = 25,
    right = w - 25,
    dx = right - left,
    scale = (h * 0.42) / 3;
  const p = f.progress,
    state = m.mountainParcel(peak, p);
  const profile = samples(100, (t) => [
    left + t * dx,
    bottom - m.mountainParcel(peak, t).height * scale,
  ]);
  const xy = profile[Math.round(p * 100)],
    cy = bottom - scale;
  return (
    <>
      {ground(f)}
      {shape([...profile, [right, bottom + 12], [left, bottom + 12]], '#bdab8e')}
      {shape(
        [...profile.map(([x, y]) => [x, y + 5]), [right, bottom + 12], [left, bottom + 12]],
        '#d2bea1',
      )}
      {trace(profile, ink, 2)}
      {line(left, cy, right, cy, teal, 1, '4 5')}
      {peak > 1 && (
        <>
          {trace(
            samples(55, (t) => {
              const time = 0.5 / peak + t * (0.5 - 0.5 / peak);
              return [left + time * dx, bottom - m.mountainParcel(peak, time).height * scale - 8];
            }),
            water,
            9,
          )}
          {Array.from({ length: 9 }, (_, i) => {
            const t = 0.5 / peak + ((i + 0.5) / 9) * (0.5 - 0.5 / peak);
            const y = bottom - m.mountainParcel(peak, t).height * scale;
            return <g key={i}>{line(left + t * dx, y - 3, left + t * dx - 4, y + 4, teal, 1.3)}</g>;
          })}
        </>
      )}
      {smallDisk(xy[0], xy[1] - 10, 7, state.saturated ? teal : gold)}
      {label(
        17,
        31,
        words(f, '空气团 ', 'Air parcel ') + state.temperature.toFixed(1) + ' °C',
        ink,
      )}
      {label(left, h - 21, '20.0 °C', ink)}
      {label(right, h - 21, state.endTemperature.toFixed(1) + ' °C', red, 'end')}
    </>
  );
}
export function strataScene(f: Frame) {
  const { w, h } = size(f),
    bottom = h * 0.79,
    left = w * 0.1,
    right = w * 0.9,
    layer = (h * 0.5) / 4;
  const n = Math.round(f.value),
    events =
      f.chapter === 0
        ? Math.min(n, 1 + Math.floor(f.progress * n))
        : f.chapter === 1
          ? Math.min(5, n + Math.floor(f.progress * (6 - n)))
          : 5;
  const state = m.stratigraphy(n, events);
  const colors = ['#9c8069', '#c1a27e', '#9da8a0', '#d7b989'];
  const dx = right - left,
    topY = (i: number) => bottom - i * layer;
  const dikeX = (i: number) => left + dx * (0.33 + 0.095 * i);
  return (
    <>
      {ground(f)}
      {label(18, 31, words(f, '地层剖面', 'Geological section'), ink)}
      {Array.from({ length: state.beds }, (_, i) => (
        <g key={i}>
          <rect x={left} y={topY(i + 1)} width={dx} height={layer} fill={colors[i]} />
          {Array.from({ length: 4 }, (_, j) => {
            const y = topY(i + 1) + (layer * (j + 0.5)) / 4;
            return (
              <path
                key={j}
                d={path(
                  samples(35, (t) => [left + (dx - 30) * t, y + 1.3 * Math.sin(5 * t + i + j)]),
                )}
                stroke={paper}
                strokeWidth=".9"
                opacity=".48"
                fill="none"
              />
            );
          })}
          {label(right - 8, topY(i) - layer / 2 + 7, 'ABCD'[i], ink, 'end')}
        </g>
      ))}
      {state.intrusion &&
        shape(
          [
            [dikeX(0) - 8, bottom],
            [dikeX(0) + 8, bottom],
            [dikeX(n) + 5, topY(n)],
            [dikeX(n) - 5, topY(n)],
          ],
          red,
        )}
      {line(left, bottom, right, bottom, ink, 1.6)}
      {label(right, h - 15, words(f, '被切岩层 ', 'Beds cut ') + state.cutBeds, red, 'end')}
    </>
  );
}
export function divideScene(f: Frame) {
  const { w, h } = size(f),
    left = 32,
    right = w - 32,
    top = 49,
    bottom = h - 57;
  const xa = (x: number) => (left + right) / 2 + (x * (right - left)) / 2.25,
    ya = (y: number) => top + (bottom - top) * y;
  const contour = (c: number) =>
    samples(170, (t) => {
      const x = t * 2.25 - 1.125;
      const y = ((x * x - 1) ** 2 - c) / 0.8;
      return [xa(x), ya(y)];
    });
  const route = m.watershed(f.value),
    stop = Math.round((f.chapter === 2 ? 1 : f.progress) * 100);
  const points = route.slice(0, stop + 1).map((v) => [xa(v.x), ya(v.y)]);
  return (
    <>
      {ground(f)}
      {label(18, 30, words(f, '分水岭', 'Drainage divide'), ink)}
      <svg
        x={left}
        y={top}
        width={right - left}
        height={bottom - top}
        viewBox={left + ' ' + top + ' ' + (right - left) + ' ' + (bottom - top)}
        overflow="hidden"
      >
        <rect x={left} y={top} width={right - left} height={bottom - top} fill="#e8e0c6" />
        {Array.from({ length: 21 }, (_, i) => (
          <g key={i}>{trace(contour(-0.85 + i * 0.1), '#b3a883', 1.2)}</g>
        ))}
        {line(xa(0), top, xa(0), bottom, red, 1.5, '4 5')}
        {[-1, 1].map((x) => (
          <g key={x}>{line(xa(x), top, xa(x), bottom, water, 3)}</g>
        ))}
        {trace(points, teal, 3.5)}
      </svg>
      {smallDisk(xa(f.value), top, 5, red)}
      {smallDisk(points.at(-1)![0], points.at(-1)![1], 6, teal)}
      {label(xa(-1), h - 19, 'A', teal, 'middle')}
      {label(xa(1), h - 19, 'B', teal, 'middle')}
    </>
  );
}
export function contourScene(f: Frame) {
  const { w, h } = size(f),
    { slices, spacing } = m.contours(f.value);
  const horizontal = f.narrow ? 0.33 : 0.46,
    cx = f.narrow ? w * 0.5 : w * 0.29,
    cy = f.narrow ? h * 0.33 : h * 0.5;
  const radius = slices[0].radius * horizontal;
  const sectionX = f.narrow ? w * 0.5 : w * 0.72,
    base = f.narrow ? h * 0.84 : h * 0.66;
  const count = f.chapter === 0 ? 1 + Math.floor(4 * f.progress) : 5;
  return (
    <>
      {ground(f)}
      {slices.slice(0, count).map((slice, i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r={slice.radius * horizontal}
          fill={['#dbe0c5', '#c4cba9', '#abb78d', '#90a07d', '#748c73'][i]}
          stroke="#667c64"
          strokeWidth="1.3"
        />
      ))}
      {smallDisk(cx, cy, 3, ink)}
      {shape(
        [
          [sectionX - radius, base],
          [sectionX, base - 100 * horizontal],
          [sectionX + radius, base],
        ],
        '#c8b396',
      )}
      {line(sectionX - radius, base, sectionX + radius, base, ink, 1.5)}
      {slices.slice(0, count).map((s) => (
        <g key={s.height}>
          {line(
            sectionX - s.radius * horizontal,
            base - s.height * horizontal,
            sectionX + s.radius * horizontal,
            base - s.height * horizontal,
            teal,
            1.8,
          )}
        </g>
      ))}
      {label(18, 29, words(f, '等高距 20 m', 'Contour interval 20 m'), ink)}
      {label(
        w - 18,
        h - 12,
        words(f, '水平线距 ', 'Spacing ') + spacing.toFixed(1) + ' m',
        teal,
        'end',
      )}
    </>
  );
}
export function soilScene(f: Frame) {
  const { w, h } = size(f),
    t = f.progress,
    s = m.soil(f.value, t),
    top = h * 0.37,
    base = h * 0.71;
  const x = w * 0.12,
    soilW = w * 0.4,
    outX = w * 0.65,
    outW = w * 0.23;
  const rainDrops = Math.round(f.value / 2);
  return (
    <>
      {ground(f)}
      {label(18, 31, words(f, '累计降水 ', 'Rain total ') + s.rain.toFixed(1) + ' mm', ink)}
      {Array.from({ length: rainDrops }, (_, i) => {
        const px = x + (((i * 43) % 101) / 101) * soilW,
          py = top - 6 - ((i * 37 + t * 52) % 58);
        return <g key={i}>{line(px, py - 4, px - 1.4, py + 3, water, 1.7)}</g>;
      })}
      <rect x={x} y={top} width={soilW} height={base - top} rx={6} fill="#d7bf9e" />
      <rect
        x={x}
        y={base - ((base - top) * s.stored) / 20}
        width={soilW}
        height={((base - top) * s.stored) / 20}
        fill="#86b6a2"
      />
      {Array.from({ length: 64 }, (_, i) => (
        <circle
          key={i}
          cx={x + 4 + (((i * 37) % 97) / 97) * (soilW - 8)}
          cy={top + 5 + (((i * i * 19 + i) % 97) / 97) * (base - top - 10)}
          r={i % 3 === 0 ? 2.1 : 1.2}
          fill="#907d69"
          opacity=".55"
        />
      ))}
      {trace(
        [
          [x + soilW, top],
          [x + soilW + 10, top],
          [outX + outW / 2, top + 15],
        ],
        s.runoff > 0 ? teal : guide,
        s.runoff > 0 ? 3 : 1.2,
      )}
      {trace(
        [
          [outX, top + 10],
          [outX, base],
          [outX + outW, base],
          [outX + outW, top + 10],
        ],
        guide,
        2,
      )}
      <rect
        x={outX + 2}
        y={base - ((base - top) * s.runoff) / 45}
        width={outW - 4}
        height={((base - top) * s.runoff) / 45}
        fill={water}
      />
      {label(x, base + 24, s.stored.toFixed(1) + ' mm', teal)}
      {label(outX, base + 24, s.runoff.toFixed(1) + ' mm', ink)}
      {label(x, h - 16, words(f, '土壤蓄水', 'In soil'), ink)}
      {label(outX, h - 16, words(f, '径流', 'Runoff'), ink)}
    </>
  );
}
