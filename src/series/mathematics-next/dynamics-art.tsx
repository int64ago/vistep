import type { Drawing } from '../types';
import type { Point } from '../../models/mathematics-next/calculus';
import {
  arc,
  arrow,
  bead,
  blue,
  circle,
  dimensions,
  faint,
  gold,
  ink,
  label,
  number,
  paper,
  path,
  plane,
  readout,
  samples,
  stroke,
  teal,
  words,
} from './art';
import {
  bake,
  bakerPiece,
  bandHalfWidth,
  bistableFlow,
  bistableRate,
  logisticBifurcation,
  logisticMax,
  logisticMin,
  logisticOrbit,
  mobiusPoint,
  modularProducts,
  predatorPreyOrbit,
  rotationOrbits,
  sqrtTwoConvergents,
} from '../../models/mathematics-next/dynamics';
import { tau } from '../../models/mathematics-next/geometry';
import type { Vec } from '../../models/mathematics-next/geometry';

const bifurcationMarks = logisticBifurcation
  .flatMap(({ rate, tail }) => {
    const x = (rate - logisticMin) / (logisticMax - logisticMin);
    const unique = new Set(tail.map((v) => ((1 - v) / 0.97).toFixed(4)));
    return [...unique].map((y) => `M${x.toFixed(4)},${y}h.00003`);
  })
  .join('');

const logistic: Drawing = (f) => {
  const rate = f.value;
  const stable = logisticOrbit(rate, 0.31, 600).slice(-22);
  if (f.chapter < 2) {
    // Exploration spans the full range of r, including the chaotic regime.
    const { pt, axes } = plane(f, -0.5, stable.length - 0.25, 0, 1);
    const visible = stable.slice(0, Math.max(1, Math.ceil(f.progress * stable.length)));
    return (
      <>
        {axes}
        {path(
          visible.map((v, i) => pt(i, v)),
          teal,
          2.4,
        )}
        {visible.map((v, i) => (
          <g key={i}>{bead(pt(i, v), i === visible.length - 1 ? gold : teal, 3.8)}</g>
        ))}
        {readout(f, `r = ${number(rate, 3)}`)}
      </>
    );
  }
  const { pt, left, right, top, bottom } = plane(f, logisticMin, logisticMax, 0.03, 1);
  return (
    <>
      {stroke([left, bottom], [right, bottom], faint)}
      <path
        d={bifurcationMarks}
        transform={`translate(${left} ${top}) scale(${right - left} ${bottom - top})`}
        fill="none"
        stroke={teal}
        opacity=".53"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        strokeWidth="1.65"
      />
      {stroke([pt(rate, 0)[0], top], [pt(rate, 0)[0], bottom], gold, 1.3, '4 5')}
      {stable.map((v, i) => (
        <g key={i}>{bead(pt(rate, v), gold, 2.9)}</g>
      ))}
      {readout(f, `r = ${number(rate, 3)}`)}
    </>
  );
};

const rotation: Drawing = (f) => {
  const { w, h } = dimensions(f);
  const steps = Math.round(f.value);
  const { rational, irrational } = rotationOrbits(steps);
  const radius = f.chapter === 0 ? (f.narrow ? 105 : 130) : f.narrow ? 70 : 111;
  const cy = (h - 42) / 2;
  const dial = (fractions: number[], center: Point, title: string, color: string) => {
    const marks = fractions.map((u) => arc(tau * u, radius, center));
    return (
      <g>
        {circle(center, radius, faint, '#fff8ea48')}
        {circle(center, radius - 16, faint, 'none', '2 5')}
        {f.chapter === 0 && path(marks.slice(-8), teal, 1.4)}
        {marks.map((p, i) => (
          <g key={i}>{bead(p, color, 3.6)}</g>
        ))}
        {bead(marks.at(-1)!, gold, 6)}
        {!f.cover && label([center[0], center[1] + 6], title, 'middle', ink, f.narrow ? 21 : 22)}
      </g>
    );
  };
  return (
    <>
      {dial(rational, [f.chapter === 0 ? w / 2 : w * 0.26, cy], '2/7', blue)}
      {f.chapter > 0 && dial(irrational, [w * 0.74, cy], '(√5 − 1)/2', teal)}
      {readout(f, words(f, `旋转 ${steps} 次`, `${steps} turns`))}
    </>
  );
};

const bakery: Drawing = (f) => {
  const { w, h } = dimensions(f);
  const stage = f.value;
  const size = f.narrow ? 142 : 175;
  const spread = stage <= 1 ? 1 + stage : 2 - Math.max(0, 2 * stage - 3);
  const base = (w - size * spread) / 2;
  const ordinate = (h - 36) / 2 + size / 2;
  const px = ([x, y]: Point): Point => [base + size * x, ordinate - size * y];
  const markers: Point[] = [
    [0.18, 0.78],
    [0.32, 0.32],
    [0.72, 0.59],
    [0.84, 0.22],
  ];
  return (
    <>
      {([0, 1] as const).map((half) => {
        const a = half * 0.5;
        const pt = (p: Point) => px(bakerPiece(p, half, stage));
        const color = half ? gold : teal;
        const corners: Point[] = [
          [a, 0],
          [a + 0.5, 0],
          [a + 0.5, 1],
          [a, 1],
          [a, 0],
        ];
        return (
          <g key={half}>
            {path(corners.map(pt), color, 2, half ? '#e7b87e90' : '#91beaf90')}
            {[0.25, 0.5, 0.75].map((d) => (
              <g key={d}>
                {stroke(pt([a, d]), pt([a + 0.5, d]), color, 0.65)}
                {stroke(pt([a + d / 2, 0]), pt([a + d / 2, 1]), color, 0.65)}
              </g>
            ))}
            {markers.slice(half * 2, half * 2 + 2).map((p, i) => (
              <g key={i}>{bead(pt(p), i ? color : ink, i ? 4.5 : 6)}</g>
            ))}
          </g>
        );
      })}
      {f.chapter > 1 &&
        stage === 2 &&
        markers.map((p, i) => (
          <g key={i}>
            {bead(px(bake(bake(p))), i < 2 ? teal : gold, 3.5)}
            {circle(px(bake(bake(p))), 10, i < 2 ? teal : gold, 'none', '3 4')}
          </g>
        ))}
      {readout(
        f,
        f.chapter === 0
          ? words(f, '总面积保持为 1', 'Total area stays 1')
          : f.chapter === 1 || stage < 2
            ? words(f, '切开后平移叠放', 'Cut and stack')
            : words(f, '虚线圈标出第二轮位置', 'Rings mark the second pass'),
      )}
    </>
  );
};

const bistability: Drawing = (f) => {
  const { w, h } = dimensions(f);
  const chart = plane(f, -1.36, 1.36, -0.9, 0.9);
  const pt = (x: number, y: number): Point => {
    const p = chart.pt(x, y);
    return [p[0], 13 + p[1] * 0.7];
  };
  const seed = f.value;
  const time = 4.5 * f.progress;
  const current = bistableFlow(seed, time);
  const positions = [-1, 0, 1];
  const centerLine = h * 0.73;
  const row = (x: number): Point => [pt(x, 0)[0], centerLine];
  const seedTime = (t: number): Point => [pt(bistableFlow(seed, t), 0)[0], centerLine];
  return (
    <>
      {stroke(pt(-1.34, 0), pt(1.34, 0), faint)}
      {path(
        samples(90, -1.3, 1.3, (a) => pt(a, bistableRate(a))),
        blue,
        2.8,
      )}
      {stroke(pt(seed, 0), pt(seed, bistableRate(seed)), gold, 1.9, '4 5')}
      {bead(pt(seed, bistableRate(seed)), gold, 5.4)}
      {stroke(row(-1.33), row(1.33), faint, 2)}
      {[-1.31, -0.47, 0.47, 1.31].map((x) => (
        <g key={x}>{arrow(row(x), row(x + Math.sign(bistableRate(x)) * 0.19), teal, 1.8)}</g>
      ))}
      {positions.map((x) => (
        <g key={x}>
          {circle(row(x), 6, x ? teal : ink, x ? teal : paper)}
          {!f.cover &&
            label([row(x)[0], centerLine + 30], String(x), 'middle', ink, f.narrow ? 21 : 17)}
        </g>
      ))}
      {f.chapter > 0 && (
        <>
          {stroke(seedTime(0), seedTime(time), gold, 2.8)}
          {bead(row(current), gold, 5.4)}
        </>
      )}
      {f.chapter === 2 &&
        [-0.07, 0.07].map((x) => (
          <g key={x}>
            {bead([row(bistableFlow(x, time))[0], centerLine - 13], x < 0 ? blue : teal, 4)}
          </g>
        ))}
      {!f.cover && label([w / 2, 28], 'ẋ = x(1 − x²)', 'middle', blue, f.narrow ? 21 : 18)}
      {readout(
        f,
        `x₀ = ${number(seed, 2)}   ·   x = ${number(f.chapter === 0 ? seed : current, 3)}`,
      )}
    </>
  );
};

const predatorPrey: Drawing = (f) => {
  const start: Point = [f.value, 1];
  const runTime = 12;
  const dt = 0.045;
  const orbit = predatorPreyOrbit(start, runTime, dt);
  const count = Math.max(
    1,
    Math.min(orbit.length - 1, Math.round(f.progress * (orbit.length - 1))),
  );
  const pointer = orbit[count];
  if (f.chapter === 2 && !f.cover) {
    const { pt, axes } = plane(f, -0.15, 12.1, 0, 2.7);
    return (
      <>
        {axes}
        {stroke(pt(0, 1), pt(12, 1), faint, 1.35, '4 4')}
        {path(
          orbit.map((p, i) => pt(Math.min(runTime, i * dt), p[0])),
          teal,
          2.55,
        )}
        {path(
          orbit.map((p, i) => pt(Math.min(runTime, i * dt), p[1])),
          gold,
          2.55,
        )}
        {stroke(pt(count * dt, 0), pt(count * dt, 2.7), faint, 1.2)}
        {bead(pt(count * dt, pointer[0]), teal, 5)}
        {bead(pt(count * dt, pointer[1]), gold, 5)}
        {readout(f, words(f, '绿色 猎物   ·   橙色 捕食者', 'Teal prey   ·   Gold predator'))}
      </>
    );
  }
  const { pt, axes } = plane(f, 0, 2.78, 0, 2.78);
  const visible = f.chapter === 0 ? orbit.slice(0, count + 1) : orbit;
  return (
    <>
      {axes}
      {stroke(pt(0, 1), pt(2.72, 1), faint, 1.5, '5 5')}
      {stroke(pt(1, 0), pt(1, 2.72), faint, 1.5, '5 5')}
      {bead(pt(1, 1), ink, 4.5)}
      {path(
        visible.map(([x, y]) => pt(x, y)),
        teal,
        2.9,
      )}
      {bead(pt(pointer[0], pointer[1]), gold, 6)}
      {!f.cover && label(pt(2.72, 0.08), words(f, '猎物', 'Prey'), 'end', teal, f.narrow ? 21 : 17)}
      {!f.cover &&
        label(pt(0.07, 2.6), words(f, '捕食者', 'Predator'), 'start', gold, f.narrow ? 21 : 17)}
      {readout(f, `x = ${number(pointer[0], 2)}   ·   y = ${number(pointer[1], 2)}`)}
    </>
  );
};

const modular: Drawing = (f) => {
  const { w, h } = dimensions(f);
  const m = Math.round(f.value);
  const { products, targetCounts, distinct } = modularProducts(m);
  const visible = f.chapter > 0 ? 12 : Math.max(1, Math.ceil(12 * f.progress));
  const emphasis = f.chapter === 0 ? products[visible - 1] : -1;
  const x = (i: number) => 24 + (i * (w - 48)) / 11;
  const from = h * 0.26,
    to = h * 0.68;
  return (
    <>
      {stroke([x(0), from], [x(11), from], faint, 1.8)}
      {stroke([x(0), to], [x(11), to], faint, 1.8)}
      {products.slice(0, visible).map((v, i) => {
        const color = targetCounts[v] > 1 || v === emphasis ? gold : teal;
        return <g key={i}>{stroke([x(i), from], [x(v), to], color, 1.45)}</g>;
      })}
      {targetCounts.map((count, i) => (
        <g key={i}>
          {bead([x(i), from], i < visible ? blue : faint, 4.5)}
          {bead([x(i), to], count > 1 || i === emphasis ? gold : count ? teal : faint, 5)}
          {!f.cover && label([x(i), from - 17], String(i), 'middle', blue, f.narrow ? 21 : 16)}
          {!f.cover &&
            label(
              [x(i), to + 24],
              String(i),
              'middle',
              count > 1 || i === emphasis ? gold : ink,
              f.narrow ? 21 : 16,
            )}
        </g>
      ))}
      {readout(
        f,
        words(f, `乘 ${m}   ·   ${distinct}/12 个不同余数`, `× ${m}   ·   ${distinct}/12 distinct`),
      )}
    </>
  );
};

const convergents: Drawing = (f) => {
  const { w, h } = dimensions(f);
  const count = Math.round(f.value);
  const approximations = sqrtTwoConvergents(count);
  const visible = f.narrow ? approximations.slice(-6) : approximations;
  const left = f.narrow ? 55 : 66;
  const width = w - left - 30;
  const baseline = h * 0.43;
  const spacing = width / (f.narrow ? 6 : 8);
  const ordinate = (error: number) =>
    baseline - Math.sign(error) * (Math.abs(error) / 0.415) ** 0.27 * (h * 0.32);
  return (
    <>
      {stroke([left, baseline], [w - 22, baseline], faint, 1.8)}
      {!f.cover && label([left - 8, baseline + 6], '√2', 'end', ink, f.narrow ? 21 : 17)}
      {visible.map(({ numerator, denominator, error }, i) => {
        const x = left + spacing * (i + 0.5);
        const y = ordinate(error);
        const selected = i === visible.length - 1;
        const color = error < 0 ? blue : teal;
        return (
          <g key={denominator}>
            {stroke([x, baseline], [x, y], color, 1.65)}
            {bead([x, y], selected ? gold : color, selected ? 6 : 4.2)}
            {!f.cover &&
              (f.chapter < 2 || selected) &&
              label(
                [x, y + (error < 0 ? 23 : -13)],
                `${numerator}/${denominator}`,
                'middle',
                color,
                f.narrow ? 21 : 18,
              )}
          </g>
        );
      })}
      {readout(
        f,
        words(
          f,
          `第 ${count} 项   ·   误差 ${approximations.at(-1)!.error.toExponential(2)}`,
          `Term ${count}   ·   Error ${approximations.at(-1)!.error.toExponential(2)}`,
        ),
      )}
    </>
  );
};

const mobius: Drawing = (f) => {
  const { w, h } = dimensions(f);
  const s = f.narrow ? 105 : 132;
  const center: Point = [w / 2, (h - 55) / 2];
  const tilt = 0.64;
  const depth = ([, y, z]: Vec) => y * Math.sin(tilt) + z * Math.cos(tilt);
  const pt = ([x, y, z]: Vec): Point => [
    center[0] + x * s,
    center[1] - (y * Math.cos(tilt) - z * Math.sin(tilt)) * s,
  ];
  const along = (a: number, side: number) => pt(mobiusPoint(a, side));
  const divisions = 84;
  const mesh = Array.from({ length: divisions }, (_, i) => {
    const a = (tau * i) / divisions,
      b = (tau * (i + 1)) / divisions;
    const front = depth(mobiusPoint((a + b) / 2, 0));
    return { a, b, front };
  }).sort((a, b) => a.front - b.front);
  const trip = f.value * tau;
  const runningSide = bandHalfWidth * 0.77;
  return (
    <>
      {mesh.map(({ a, b, front }) => {
        const q = bandHalfWidth;
        const color = front < 0 ? '#aac1d0' : '#6596a9';
        return (
          <g key={a}>
            {path(
              [along(a, -q), along(b, -q), along(b, q), along(a, q), along(a, -q)],
              color,
              0.5,
              color,
            )}
            {stroke(along(a, -q), along(b, -q), '#365c70', 1.1)}
            {stroke(along(a, q), along(b, q), '#365c70', 1.1)}
            {stroke(along(a, 0), along(b, 0), '#e1eeec', 0.85)}
          </g>
        );
      })}
      {stroke(along(0, -bandHalfWidth), along(0, bandHalfWidth), ink, 1.6, '3 3')}
      {circle(along(0, runningSide), 6, gold, 'none')}
      {f.chapter > 0 && circle(along(0, -runningSide), 6, gold, 'none')}
      {arrow(along(trip, 0), along(trip, runningSide), gold, 2.8)}
      {bead(along(trip, runningSide), gold, 6)}
      {readout(
        f,
        words(f, `沿环走 ${number(f.value, 2)} 圈`, `${number(f.value, 2)} turns around the band`),
      )}
    </>
  );
};

export const dynamicsDrawings: Record<string, Drawing> = {
  'logistic-period-doubling': logistic,
  'irrational-circle-rotation': rotation,
  'baker-map': bakery,
  'bistable-phase-line': bistability,
  'predator-prey-phase-orbit': predatorPrey,
  'modular-multiplication-clock': modular,
  'continued-fraction-convergents': convergents,
  'mobius-strip-loop': mobius,
};
