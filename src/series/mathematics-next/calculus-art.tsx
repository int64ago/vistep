import type { Drawing } from '../types';
import {
  accumulated,
  circleTangent,
  coolingExact,
  eulerCooling,
  flow,
  midpointRule,
  newtonFunction,
  newtonOrbit,
  powerTail,
  quadratureCurve,
  secantCurve,
  secantSlope,
  sinePolynomial,
} from '../../models/mathematics-next/calculus';
import type { Point } from '../../models/mathematics-next/calculus';
import {
  bead,
  blue,
  circle,
  dimensions,
  faint,
  gold,
  ink,
  label,
  number,
  path,
  plane,
  readout,
  samples,
  stroke,
  teal,
  words,
} from './art';

const secant: Drawing = (f) => {
  const { pt, axes } = plane(f, -0.2, 2.4, -0.23, 2.9);
  const first = pt(1, secantCurve(1));
  const h = f.value;
  const second = pt(1 + h, secantCurve(1 + h));
  const elbow: Point = [second[0], first[1]];
  const start = Math.min(0.65, 1 + h - 0.1);
  return (
    <>
      {axes}
      {path(
        samples(42, -0.2, 2.4, (x) => pt(x, secantCurve(x))),
        blue,
        3,
      )}
      {f.chapter >= 1 && stroke(pt(-0.05, -0.55), pt(2.37, 1.87), faint, 2, '5 5')}
      {stroke(
        pt(start, 0.5 + (start - 1) * secantSlope(h)),
        pt(2.26, 0.5 + 1.26 * secantSlope(h)),
        gold,
        2,
      )}
      {path([first, elbow, second], teal, 1.5)}
      {h > 0.36 && label([(first[0] + elbow[0]) / 2, elbow[1] + 24], 'Δx', 'middle', teal)}
      {h !== 0 && bead(second, gold, 6)}
      {bead(first, blue, 6)}
      {readout(
        f,
        words(f, `斜率 ${number(secantSlope(h), 4)}`, `Slope ${number(secantSlope(h), 4)}`),
      )}
    </>
  );
};

const accumulation: Drawing = (f) => {
  const { w, h } = dimensions(f);
  const l = f.narrow ? 25 : 68,
    r = w - l;
  const x = (t: number) => l + ((r - l) * t) / 2;
  const rateY = f.narrow ? 83 : 94;
  const areaY = h - 66;
  const rate = (t: number): Point => [x(t), rateY - 38 * flow(t)];
  const total = (t: number): Point => [x(t), areaY - 132 * accumulated(t)];
  const end = f.value;
  return (
    <>
      {stroke([l, rateY], [r, rateY], faint)}
      {stroke([l, areaY], [r, areaY], faint)}
      {label(
        [l, rateY - 45],
        words(f, '净流入率', 'Inflow rate'),
        'start',
        ink,
        f.narrow ? 21 : 17,
      )}
      {label([l, areaY - 67], words(f, '累计量', 'Total'), 'start', ink, f.narrow ? 21 : 17)}
      {path(
        [[x(0), rateY], rate(0), rate(Math.min(1, end)), [x(Math.min(1, end)), rateY]],
        teal,
        0.6,
        '#b9d7c8',
      )}
      {end > 1 && path([[x(1), rateY], rate(end), [x(end), rateY]], gold, 0.6, '#e8c6a5')}
      {stroke(rate(0), rate(2), ink, 2.2)}
      {path(samples(60, 0, 2, total), faint)}
      {path(samples(60, 0, end, total), teal, 3)}
      {stroke([x(end), rateY - 35], [x(end), areaY + 12], gold, 1.3, '4 4')}
      {bead(total(end), gold, 6)}
      {bead(rate(end), end <= 1 ? teal : gold)}
      {readout(f, `t = ${number(end, 3)}   ·   A = ${number(accumulated(end), 3)}`)}
    </>
  );
};

const quadrature: Drawing = (f) => {
  const { pt, axes } = plane(f, -0.08, 1.08, 0, 1.28);
  const n = Math.round(f.value);
  const { intervals, sum, error } = midpointRule(n);
  return (
    <>
      {axes}
      {intervals.map(({ start, end, height }) => {
        const lower = pt(start, 0);
        const upper = pt(end, height);
        const middle = (start + end) / 2;
        return (
          <g key={start}>
            <rect
              x={lower[0]}
              y={upper[1]}
              width={upper[0] - lower[0]}
              height={lower[1] - upper[1]}
              fill="#cbded0"
              stroke={teal}
              strokeWidth=".9"
            />
            {f.chapter > 0 &&
              path(
                [
                  pt(start, height),
                  ...samples(10, start, end, (t) => pt(t, quadratureCurve(t))),
                  pt(end, height),
                ],
                'none',
                0,
                '#bf855559',
              )}
            {bead(pt(middle, height), gold, n > 12 ? 3 : 4.4)}
          </g>
        );
      })}
      {path(
        samples(80, 0, 1, (x) => pt(x, quadratureCurve(x))),
        ink,
        2.8,
      )}
      {readout(
        f,
        f.chapter < 2
          ? `n = ${n}   ·   A ≈ ${number(sum, 5)}`
          : `n = ${n}   ·   ` +
              words(f, `少算 ${number(error, 5)}`, `Under by ${number(error, 5)}`),
      )}
    </>
  );
};

const taylor: Drawing = (f) => {
  const { pt, axes } = plane(f, -3.2, 3.2, -1.72, 1.72, f.cover ? 0 : 26);
  const degree = Math.round((f.value - 1) / 2) * 2 + 1;
  const polynomial = (x: number) => sinePolynomial(x, degree);
  const maxVisible =
    Array.from({ length: 160 }, (_, i) => (i + 1) / 50).find(
      (x) => Math.abs(polynomial(x)) > 1.69,
    ) ?? 3.2;
  const x = Math.min(f.chapter === 0 ? 1.2 : 2.3, maxVisible);
  return (
    <>
      {axes}
      {path(
        samples(100, -3.2, 3.2, (t) => pt(t, Math.sin(t))),
        ink,
        3,
      )}
      {path(
        samples(100, -maxVisible, maxVisible, (t) => pt(t, polynomial(t))),
        teal,
        2.4,
      )}
      {stroke(pt(x, Math.sin(x)), pt(x, polynomial(x)), gold, 3)}
      {bead(pt(x, polynomial(x)), teal)}
      {bead(pt(x, Math.sin(x)), gold)}
      {bead(pt(0, 0), blue, 4)}
      {!f.cover && label([pt(-3.2, 1.6)[0], 29], 'sin x', 'start', ink)}
      {!f.cover &&
        label(
          [pt(3.2, 1.6)[0], 29],
          `P${['', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'][degree]}`,
          'end',
          teal,
        )}
      {readout(
        f,
        `x = ${number(x)}   ·   |Δ| = ${number(Math.abs(polynomial(x) - Math.sin(x)), 5)}`,
      )}
    </>
  );
};

const newton: Drawing = (f) => {
  const { pt, axes } = plane(f, -2.49, 1.65, -8.8, 4.7);
  const count = Math.max(1, Math.ceil(f.progress * (f.chapter === 0 ? 2 : 6)));
  const orbit = newtonOrbit(f.value, count);
  const visible = (x: number, y: number) => x >= -2.49 && x <= 1.65 && y >= -8.8 && y <= 4.7;
  return (
    <>
      {axes}
      {path(
        samples(90, -2.49, 1.65, (x) => pt(x, newtonFunction(x))),
        ink,
        3,
      )}
      {orbit.slice(0, -1).map((x, i) => {
        const y = newtonFunction(x);
        const next = orbit[i + 1];
        return (
          visible(x, y) && (
            <g key={i}>
              {stroke(pt(x, 0), pt(x, y), blue, 1.6, '4 4')}
              {stroke(
                pt(x, y),
                pt(
                  Math.min(1.65, Math.max(-2.49, next)),
                  (y * (next - Math.min(1.65, Math.max(-2.49, next)))) / (next - x || 1),
                ),
                i === orbit.length - 2 ? gold : teal,
                1.9,
              )}
              {bead(pt(x, y), blue, 4)}
              {visible(next, 0) && bead(pt(next, 0), gold, 5)}
            </g>
          )
        );
      })}
      {orbit.length === 1 &&
        visible(orbit[0], newtonFunction(orbit[0])) &&
        bead(pt(orbit[0], newtonFunction(orbit[0])), gold, 6)}
      {readout(
        f,
        orbit.length === 1
          ? words(f, '切线水平', 'Horizontal tangent')
          : `x₀ = ${number(orbit[0])}   →   x${'₀₁₂₃₄₅₆'[orbit.length - 1]} = ${number(orbit.at(-1)!, 3)}`,
      )}
    </>
  );
};

const euler: Drawing = (f) => {
  const n = Math.round(f.value);
  const { pt, axes } = plane(f, -0.04, 2.08, -1.1, 1.15);
  const history = eulerCooling(n);
  const show = f.chapter === 0 ? Math.max(1, Math.ceil(f.progress * n)) : n;
  const shown = history.slice(0, show + 1);
  return (
    <>
      {axes}
      {path(
        samples(70, 0, 2, (t) => pt(t, coolingExact(t))),
        ink,
        3,
      )}
      {path(
        shown.map(([x, y]) => pt(x, y)),
        teal,
        2.8,
      )}
      {shown.map(([x, y], i) => (
        <g key={x}>
          {bead(pt(x, y), i === shown.length - 1 ? gold : teal, i === shown.length - 1 ? 6 : 3.5)}
        </g>
      ))}
      {f.chapter > 0 && stroke(pt(2, history[n][1]), pt(2, coolingExact(2)), gold, 2.4, '4 4')}
      {readout(
        f,
        `Δt = ${number(2 / n, 3)}   ·   y(${number(history[show][0])}) ≈ ${number(history[show][1], 4)}`,
      )}
    </>
  );
};

const implicit: Drawing = (f) => {
  const { w, h } = dimensions(f);
  const center: Point = [w / 2, (h - 50) / 2];
  const r = f.narrow ? 77 : 101;
  const { anchor, tangent, slope } = circleTangent(f.value);
  const local = (p: Point): Point => [center[0] + r * p[0], center[1] - r * p[1]];
  const at = (k: number): Point => local([anchor[0] + k * tangent[0], anchor[1] + k * tangent[1]]);
  return (
    <>
      {stroke([center[0] - 1.6 * r, center[1]], [center[0] + 1.6 * r, center[1]], faint)}
      {stroke([center[0], center[1] - 1.2 * r], [center[0], center[1] + 1.2 * r], faint)}
      {circle(center, r, blue)}
      {stroke(center, local(anchor), blue, 3)}
      {stroke(at(-0.77), at(0.77), gold, 3)}
      {bead(local(anchor), gold, 5.5)}
      {f.chapter > 0 &&
        path(
          [
            at(0.15),
            local([anchor[0] * 0.85 + 0.15 * tangent[0], anchor[1] * 0.85 + 0.15 * tangent[1]]),
            local([anchor[0] * 0.85, anchor[1] * 0.85]),
          ],
          teal,
          1.8,
        )}
      {readout(
        f,
        slope === null ? words(f, '竖直切线', 'Vertical tangent') : `dy/dx = ${number(slope, 3)}`,
      )}
    </>
  );
};

const tail: Drawing = (f) => {
  const { w, h } = dimensions(f);
  const p = f.value;
  const end = f.chapter < 2 ? 2 ** (1 + 7 * f.progress) : 256;
  const slot = (w - (f.narrow ? 46 : 115)) / 8;
  const start = (w - slot * 8) / 2;
  const bottom = h - 74;
  const reference = Math.max(
    1,
    ...Array.from({ length: 8 }, (_, i) => powerTail(p, 2 ** (i + 1)) - powerTail(p, 2 ** i)),
  );
  return (
    <>
      {stroke([start, bottom], [w - start, bottom], faint)}
      {Array.from({ length: 8 }, (_, i) => {
        const a = 2 ** i,
          b = 2 ** (i + 1);
        const x = start + i * slot;
        const band = Math.max(0, powerTail(p, Math.min(end, b)) - powerTail(p, a));
        const height = ((h - 108) * band) / reference;
        return (
          <g key={i}>
            <rect
              x={x + 4}
              y={bottom - height}
              width={slot - 8}
              height={height}
              rx="4"
              fill={b > end ? '#ddb78c' : '#8bb6a5'}
            />
            {!f.cover &&
              (i % 2 === 0 || !f.narrow) &&
              label([x, bottom + 24], String(a), 'middle', ink, f.narrow ? 21 : 16)}
          </g>
        );
      })}
      {!f.cover && label([w - start, bottom + 24], '256', 'middle', ink, f.narrow ? 21 : 16)}
      {readout(f, `p = ${number(p)}   ·   A = ${number(powerTail(p, end), 3)}`)}
    </>
  );
};

export const calculusDrawings: Record<string, Drawing> = {
  'secant-limit': secant,
  'signed-accumulation': accumulation,
  'midpoint-quadrature': quadrature,
  'sine-taylor-polynomial': taylor,
  'newton-cycle': newton,
  'forward-euler': euler,
  'implicit-circle-tangent': implicit,
  'improper-tail-area': tail,
};
