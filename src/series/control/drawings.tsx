import type { Drawing, Frame } from '../types';
import * as m from './models';
import type { Point } from './models';
import {
  ink,
  teal,
  mint,
  amber,
  rust,
  gold,
  paper,
  muted,
  faint,
  size,
  lang,
  project,
  line,
  circle,
  path,
  arrow,
  label,
  crosshair,
  link,
  joint,
  grate,
  bot,
  keys,
} from './art';

const O: Point = [0, 0];
const show = (x: number) => x.toFixed(2).replace(/^-0\.00$/, '0.00');
const scan = (f: Frame) => Math.min(1, 0.16 + f.progress * 1.3);
const group = <T,>(items: T[], render: (item: T, i: number) => React.ReactNode) =>
  items.map((item, i) => <g key={i}>{render(item, i)}</g>);

const drive: Drawing = (f) => {
  const { w, h } = size(f),
    end = 2.2 * (f.chapter === 0 ? scan(f) : 1);
  const world: [number, number, number, number] = [-1.0, -2.12, 2.95, 2.85];
  const { p, k } = project([18, 14, w - 36, h - 60], world);
  const trace = m.sample(80, (t) => m.drivePose(1, f.value, 0.8, t * end)),
    current = trace.at(-1)!;
  return (
    <>
      {grate(p, world[0], world[2], world[1], world[3])}
      {path(
        trace.map((v) => p(v.left)),
        teal,
        3,
      )}
      {path(
        trace.map((v) => p(v.right)),
        amber,
        3,
      )}
      {path(
        trace.map((v) => p(v.center)),
        muted,
        1.5,
        'none',
        '3 5',
      )}
      <g opacity={0.28}>{bot(p(O), 0, k)}</g>
      {bot(p(current.center), current.heading, k)}
      {keys(f, [
        [lang(f, '左轮 1.00 m/s', 'L 1.00 m/s'), teal],
        [lang(f, '右轮 ', 'R ') + show(f.value) + ' m/s', amber],
      ])}
    </>
  );
};
const omni: Drawing = (f) => {
  const { w, h } = size(f),
    { axes, speeds, velocity } = m.omniProjection(f.value);
  const c: Point = f.narrow ? [w * 0.5, 104] : [w * 0.34, h * 0.47],
    r = f.narrow ? 56 : 86,
    colors = [amber, teal, ink];
  const px = (pt: Point): Point => [c[0] + pt[0] * r, c[1] - pt[1] * r];
  const wheelPts = axes.map((a) => [-a[1], a[0]] as Point);
  const chartX = f.narrow ? w * 0.52 : w * 0.78,
    chartY = f.narrow ? 202 : 107,
    dy = f.narrow ? 30 : 60,
    bar = f.narrow ? 71 : 64;
  return (
    <>
      {path(
        [...wheelPts, wheelPts[0]].map((v) => px(m.times(v, 1.03))),
        ink,
        3,
        mint,
      )}
      {group(axes, (a, i) => {
        const ctr = px(wheelPts[i]);
        return (
          <g transform={`translate(${ctr[0]} ${ctr[1]}) rotate(${-i * 120})`}>
            <rect x={-18} y={-6} width={36} height={12} rx={6} fill={colors[i]} stroke={ink} />
            {[-10, 0, 10].map((x) => (
              <line key={x} x1={x - 2} x2={x + 2} y1={-4} y2={4} stroke={paper} strokeWidth={2} />
            ))}
          </g>
        );
      })}
      {arrow(c, px(m.times(velocity, 0.93)), ink, 4, 11)}
      {circle(c, 4, paper, ink)}
      {group(speeds, (s, i) => {
        const y = chartY + i * dy;
        return (
          <>
            {line([chartX - bar, y], [chartX + bar, y], faint, 5)}
            {line([chartX, y - 8], [chartX, y + 8], muted, 1)}
            {line([chartX, y], [chartX + bar * s, y], colors[i], 6)}
            {label([chartX - bar - 9, y + 6], ['A', 'B', 'C'][i], colors[i], 'end', 700)}
            {label([chartX + bar + 9, y + 6], show(s), colors[i])}
          </>
        );
      })}
    </>
  );
};
const ik: Drawing = (f) => {
  const { w, h } = size(f),
    target: Point = [f.value, 0],
    solutions = m.elbows(target),
    { p, k } = project([15, 12, w - 30, h - 57], [-1.17, -1.15, 3.02, 1.15]);
  return (
    <>
      {circle(p(O), k * 1.1, 'none', teal, 1.7, '5 4')}
      {circle(p(target), k * 0.8, 'none', amber, 1.7, '5 4')}
      {group(solutions, (elbow, i) => (
        <>
          {link(p(O), p(elbow), i ? amber : teal, 11)}
          {link(p(elbow), p(target), i ? amber : teal, 11)}
          {joint(p(elbow), i ? amber : teal)}
        </>
      ))}
      {joint(p(O))}
      {crosshair(p(target))}
      {keys(f, [
        [lang(f, '目标 ', 'Reach ') + show(f.value) + ' m', ink],
        [
          solutions.length +
            ' ' +
            lang(f, '个解', solutions.length === 1 ? 'solution' : 'solutions'),
          rust,
        ],
      ])}
    </>
  );
};
const ellipse: Drawing = (f) => {
  const { w, h } = size(f),
    model = m.velocityEllipse(f.value);
  const { p } = project([20, 20, w - 40, h - 76], [-0.42, -0.64, 2.46, 2.22]);
  const to = (v: Point) => p(m.plus(model.tip, m.times(v, 0.57)));
  const phase = (f.progress * 0.85 + 0.15) * Math.PI * 2;
  return (
    <>
      {link(p(O), p(model.elbow), ink)}
      {link(p(model.elbow), p(model.tip), teal)}
      {path(model.outline.map(to), amber, 3, '#edc38855')}
      {arrow(p(model.tip), to(model.velocity(phase)), rust, 3, 8)}
      {joint(p(O))}
      {joint(p(model.elbow))}
      {joint(p(model.tip), amber, 5)}
      {keys(f, [
        [lang(f, '肘角 ', 'Elbow ') + f.value.toFixed(0) + '°', teal],
        ['|det J| ' + show(Math.abs(model.det)), amber],
      ])}
    </>
  );
};
const torque: Drawing = (f) => {
  const { w, h } = size(f),
    a = m.externalTorques(f.value),
    { p } = project([30, 12, w - 60, h - 72], [-0.7, -0.43, 2.15, 2.19]);
  // Clip the infinite action line to the plotting rectangle in world coordinates.
  const ends: Point[] = [];
  for (const x of [-0.67, 2.12]) {
    if (Math.abs(a.force[0]) > 1e-8) {
      const t = (x - a.tip[0]) / a.force[0],
        q = m.plus(a.tip, m.times(a.force, t));
      if (q[1] >= -0.4 && q[1] <= 2.16) ends.push(q);
    }
  }
  for (const y of [-0.4, 2.16]) {
    if (Math.abs(a.force[1]) > 1e-8) {
      const t = (y - a.tip[1]) / a.force[1],
        q = m.plus(a.tip, m.times(a.force, t));
      if (q[0] >= -0.67 && q[0] <= 2.12) ends.push(q);
    }
  }
  return (
    <>
      {ends.length >= 2 && line(p(ends[0]), p(ends[1]), rust, 1.5, '6 4')}
      {link(p(O), p(a.elbow))}
      {link(p(a.elbow), p(a.tip), teal)}
      {group([O, a.elbow], (v, i) => line(p(v), p(a.feet[i]), i ? teal : amber, 2, '3 4'))}
      {joint(p(O), amber)}
      {joint(p(a.elbow), teal)}
      {arrow(p(a.tip), p(m.plus(a.tip, m.times(a.force, 0.62))), rust, 4, 10)}
      {f.narrow && f.en ? (
        <>
          {keys(
            f,
            [
              ['Shoulder', amber],
              ['Elbow', teal],
            ],
            h - 39,
          )}
          {keys(f, [
            [show(a.moments[0]) + ' N·m', amber],
            [show(a.moments[1]) + ' N·m', teal],
          ])}
        </>
      ) : (
        keys(f, [
          [lang(f, '肩 ', 'Shoulder ') + show(a.moments[0]) + ' N·m', amber],
          [lang(f, '肘 ', 'Elbow ') + show(a.moments[1]) + ' N·m', teal],
        ])
      )}
    </>
  );
};
const redundant: Drawing = (f) => {
  const { w, h } = size(f),
    { p, k } = project([24, 14, w - 48, h - 68], [-0.54, -0.35, 2.05, 1.77]);
  const s = m.redundantPose(f.value),
    trail = m.sample(72, (t) => m.redundantPose(-60 + 160 * t));
  return (
    <>
      {circle(p(s.tip), k * 0.5, 'none', amber, 1.5, '4 4')}
      {path(
        trail.map((t) => p(t.elbow)),
        muted,
        1.6,
        'none',
        '3 4',
      )}
      {link(p(O), p(s.elbow), ink)}
      {link(p(s.elbow), p(s.wrist), teal)}
      {link(p(s.wrist), p(s.tip), amber, 10)}
      {joint(p(O))}
      {joint(p(s.elbow))}
      {joint(p(s.wrist), teal, 6)}
      {crosshair(p(s.tip))}
      {keys(f, [
        [lang(f, '工具方位 ', 'Tool angle ') + f.value.toFixed(0) + '°', amber],
        [lang(f, '指尖固定', 'Fixed fingertip'), rust],
      ])}
    </>
  );
};
const frames: Drawing = (f) => {
  const { w, h } = size(f),
    { p } = project([18, 12, w - 36, h - 70], [-1.52, -0.38, 1.6, 1.58]),
    s = m.composedFrames(f.value);
  const traces = m.sample(72, (t) => m.composedFrames(t * f.value));
  return (
    <>
      {grate(p, -1.5, 1.5, 0, 1.5, 0.25)}
      {arrow(p([-1.45, 0]), p([1.5, 0]), muted, 1)}
      {arrow(p([0, -0.32]), p([0, 1.5]), muted, 1)}
      {line(p(s.initial), p(s.shifted), amber, 2, '5 4')}
      {path(
        traces.map((q) => p(q.shiftThenRotate)),
        amber,
        3,
      )}
      {path(
        traces.map((q) => p(q.rotated)),
        teal,
        2,
        'none',
        '4 3',
      )}
      {line(p(s.rotated), p(s.rotateThenShift), teal, 2, '5 4')}
      {path(
        traces.map((q) => p(q.rotateThenShift)),
        teal,
        3,
      )}
      {circle(p(s.initial), 5, paper, ink)}
      {circle(p(s.shiftThenRotate), 7, gold, amber, 2)}
      {circle(p(s.rotateThenShift), 4, teal)}
      {keys(f, [
        [lang(f, '先转后移', 'Rotate → shift'), teal],
        [lang(f, '先移后转', 'Shift → rotate'), amber],
      ])}
    </>
  );
};
const scaling: Drawing = (f) => {
  const { w, h } = size(f),
    laws = m.timeLaws(f.value),
    l = f.narrow ? 48 : 88,
    r = w - l,
    span = r - l;
  return (
    <>
      {group([laws.cubic, laws.quintic], (law, i) => {
        const y = h * (i ? 0.64 : 0.28),
          c = i ? teal : amber,
          x = l + law.s * span;
        return (
          <>
            {label(
              [l, y - 30],
              i ? lang(f, '五次', 'Quintic') : lang(f, '三次', 'Cubic'),
              c,
              'start',
              650,
            )}
            {line([l, y], [r, y], faint, 7)}
            {line([l, y], [x, y], c, 3)}
            {group([l, r], (v) => line([v, y - 7], [v, y + 7], muted, 1))}
            <rect
              x={x - 11}
              y={y - 11}
              width={22}
              height={22}
              rx={6}
              fill={c}
              stroke={ink}
              strokeWidth={1.5}
            />
            {arrow([x, y + 18], [x + law.a * 4.6, y + 18], rust, 2.5, 6)}
            {label([r, y - 30], 'v ' + show(law.v), muted, 'end')}
          </>
        );
      })}
      {arrow([l - 18, h - 21], [l + 10, h - 21], rust, 2.5, 7)}
      {label([l + 20, h - 14], lang(f, '加速度', 'Acceleration'), rust, 'start', 650)}
      {label([r + 18, h - 14], 't = ' + show(f.value), ink, 'end', 650)}
    </>
  );
};
const profile: Drawing = (f) => {
  const { w, h } = size(f),
    a = m.travelProfile(f.value),
    l = f.narrow ? 39 : 69,
    b = h * 0.77,
    gy = h * 0.52;
  const maxT = m.travelProfile(3.5).duration,
    x = (t: number) => l + (t / maxT) * (w - l - 24),
    y = (v: number) => b - (v / 1.52) * gy;
  const poly: Point[] = [
    [x(0), b],
    [x(a.ramp), y(a.peak)],
    [x(a.ramp + a.cruise), y(a.peak)],
    [x(a.duration), b],
  ];
  return (
    <>
      {line([l, y(1.2)], [w - 22, y(1.2)], muted, 1.5, '5 5')}
      {label([w - 22, y(1.2) - 8], '1.2 m/s', muted, 'end')}
      {path(poly, teal, 3, mint)}
      {group([a.ramp, a.ramp + a.cruise], (t) =>
        line([x(t), b], [x(t), y(a.peak)], teal, 1.4, '4 4'),
      )}
      {arrow([l, b], [w - 16, b], ink, 1.7)}
      {arrow([l, b], [l, h * 0.17], ink, 1.7)}
      {label([l + 8, h * 0.16], 'v', ink)}
      {label([w - 18, b + 24], 't', ink, 'end')}
      {keys(f, [
        [lang(f, '面积 ', 'Area ') + show(f.value) + ' m', teal],
        [lang(f, '峰速 ', 'Peak ') + show(a.peak) + ' m/s', amber],
      ])}
    </>
  );
};
const corridor: Drawing = (f) => {
  const { w, h } = size(f),
    a = m.centerCorridor(f.value),
    { p, k } = project([24, 4, w - 48, h - 42], [-1.85, -2.28, 1.85, 2.28]);
  const travel = f.chapter === 0 ? -0.95 + 1.9 * scan(f) : 0;
  return (
    <>
      {group([-1, 1], (y) => (
        <>
          {circle(p([0, y]), k * a.inflated, '#e3a76a3b', amber, 1.6, '5 3')}
          {circle(p([0, y]), k * a.post, ink)}
          {circle(p([0, y]), k * a.post * 0.65, 'none', '#78938c', 1)}
        </>
      ))}
      {line(p([-1.72, 0]), p([1.72, 0]), teal, 1.8, '4 4')}
      {circle(
        p([travel, 0]),
        k * a.radius,
        a.open ? '#88bfa766' : '#d2857766',
        a.open ? teal : rust,
        2.4,
      )}
      {crosshair(p([travel, 0]), a.open ? teal : rust)}
      {keys(f, [
        [lang(f, '车身半径 ', 'Body r ') + show(f.value) + ' m', teal],
        [lang(f, '净宽 ', 'Gap ') + show(a.clearance) + ' m', a.open ? amber : rust],
      ])}
    </>
  );
};
// Marching squares in the analytic potential. The grid vertices and levels do not pass through its saddle.
const land: [number, Point[][]][] = [-0.17, 0.04, 0.25, 0.5, 0.75, 1.01, 1.3, 1.65, 2.1, 2.8].map(
  (level) => {
    const segments: Point[][] = [],
      nx = 60,
      ny = 36;
    const at = (i: number, j: number): Point => [-1.55 + (i / nx) * 3.1, -1 + (j / ny) * 2];
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const corners = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        const hits: Point[] = [];
        for (let k = 0; k < 4; k++) {
          const a = corners[k],
            b = corners[(k + 1) % 4],
            va = m.potential(...a),
            vb = m.potential(...b);
          if (va < level !== vb < level)
            hits.push(m.plus(a, m.times(m.minus(b, a), (level - va) / (vb - va))));
        }
        if (hits.length === 2) segments.push(hits);
        if (hits.length === 4) {
          segments.push(hits.slice(0, 2), hits.slice(2));
        }
      }
    return [level, segments];
  },
);
const field: Drawing = (f) => {
  const { w, h } = size(f),
    { p } = project([16, 10, w - 32, h - 61], [-1.55, -1, 1.55, 1]);
  const trace = m.potentialTrace(f.value),
    shown = trace.slice(0, Math.max(2, Math.round(trace.length * (f.chapter === 0 ? scan(f) : 1))));
  return (
    <>
      {group(land, ([level, segments]) => (
        <path
          d={segments.map(([a, b]) => 'M' + p(a).join(',') + 'L' + p(b).join(',')).join('')}
          stroke={level < 0.5 ? '#b4c9a8' : '#bfc4aa'}
          strokeWidth={1.3}
          fill="none"
        />
      ))}
      {line(p([-0.0875, -0.93]), p([-0.0875, 0.93]), muted, 1.4, '4 5')}
      {circle(p([-1, 0]), 7, mint, teal, 2)}
      {crosshair(p([1, 0]), rust)}
      {path(shown.map(p), teal, 3.6)}
      {circle(p(shown[0]), 6, gold, amber, 2)}
      {circle(p(shown.at(-1)!), 4, teal)}
      {keys(f, [
        [lang(f, '释放点 ', 'Release ') + show(f.value), amber],
        [lang(f, '较深目标井', 'Deeper goal well'), rust],
      ])}
    </>
  );
};
const odometry: Drawing = (f) => {
  const { w, h } = size(f),
    { p, k } = project([23, 14, w - 46, h - 68], [-0.42, -1.63, 6.48, 1.63]);
  const end = 6 * (f.chapter === 0 ? scan(f) : 1),
    trace = m.sample(96, (t) => m.odometer(f.value, t * end)),
    actual = trace.at(-1)!;
  return (
    <>
      {grate(p, 0, 6, -1.4, 1.4, 0.5)}
      {line(p([0, 0]), p([end, 0]), amber, 3, '6 5')}
      {path(
        trace.map((s) => p(s.center)),
        teal,
        3,
      )}
      {circle(p([end, 0]), 6, paper, amber, 2)}
      {line(p([end, 0]), p(actual.center), rust, 1.6, '3 4')}
      {bot(p(actual.center), actual.heading, k, 0.56)}
      {keys(f, [
        [lang(f, '编码器估计', f.narrow ? 'Encoder path' : 'Encoder estimate'), amber],
        [
          lang(f, '真实航向 ', f.narrow ? 'Yaw ' : 'Ground yaw ') +
            ((actual.heading * 180) / Math.PI).toFixed(1) +
            '°',
          teal,
        ],
      ])}
    </>
  );
};
const load: Drawing = (f) => {
  const { w, h } = size(f),
    l = w * (f.narrow ? 0.11 : 0.13),
    r = w * (f.narrow ? 0.5 : 0.48),
    b = h * 0.82,
    top = h * 0.16,
    span = b - top;
  const a = m.liftResponse(f.value, 14 * (f.chapter === 0 ? scan(f) : 1)),
    y = (v: number) => b - v * span,
    yCar = y(a.height);
  return (
    <>
      {line([l, top - 12], [l, b], muted, 4)}
      {line([r, top - 12], [r, b], muted, 4)}
      {line([l - 12, b], [r + 12, b], muted, 3)}
      {line([l - 12, top], [w - 22, top], rust, 2, '7 5')}
      {label([w - 22, top - 9], lang(f, '目标 1 m', 'Target 1 m'), rust, 'end')}
      {line([l, y(a.equilibrium)], [w - 22, y(a.equilibrium)], teal, 1.7, '4 4')}
      <rect x={l + 6} y={yCar} width={r - l - 12} height={12} rx={4} fill={teal} />
      <rect
        x={(l + r) / 2 - 15}
        y={yCar - 23}
        width={30}
        height={22}
        rx={4}
        fill={gold}
        stroke={amber}
        strokeWidth={2}
      />
      {line([r + 16, top], [r + 16, y(a.equilibrium)], amber, 2)}
      {label([w - 22, h * 0.71], lang(f, '稳态误差', 'Steady error'), muted, 'end')}
      {label([w - 22, h * 0.81], show(a.error) + ' m', amber, 'end', 700)}
      {keys(f, [
        ['K = ' + show(f.value) + ' N/m', ink],
        [lang(f, '恒载 0.2 N', 'Load 0.2 N'), teal],
      ])}
    </>
  );
};
const basic = m.piTrace(false),
  protectedTrace = m.piTrace(true);
const windup: Drawing = (f) => {
  const { w, h } = size(f),
    l = f.narrow ? 31 : 56,
    r = w - 20,
    t = f.value,
    n = Math.min(900, Math.round(t * 100)),
    x = (t: number) => l + (t / 9) * (r - l);
  const top1 = h * 0.13,
    base1 = h * 0.52,
    top2 = h * 0.62,
    base2 = h * 0.83;
  const y = (s: number) => base1 - ((base1 - top1) * s) / 1.13,
    yi = (s: number) => base2 - ((base2 - top2) * s) / 8;
  // Show stored integral and actual output on independent, labelled vertical scales.
  const plot = (data: typeof basic, color: string) => (
    <>
      {path(
        data.filter((_, i) => i % 5 === 0 && i <= n).map((q) => [x(q.t), y(q.x)]),
        color,
        3,
      )}
      {path(
        data.filter((_, i) => i % 5 === 0 && i <= n).map((q) => [x(q.t), yi(q.integral)]),
        color,
        2.4,
      )}
      {circle([x(t), y(data[n].x)], 4, color)}
      {circle([x(t), yi(data[n].integral)], 3, color)}
    </>
  );
  return (
    <>
      {line([l, base1], [r, base1], faint, 1.5)}
      {line([l, base2], [r, base2], faint, 1.5)}
      {line([x(3), top1], [x(3), base2], muted, 1.3, '4 4')}
      {line([x(3), y(0.35)], [r, y(0.35)], rust, 1.3, '4 4')}
      {label([l, top1 - 5], lang(f, '实际输出', 'Plant output'), ink)}
      {label([l, top2 - 1], lang(f, '积分存量', 'Stored integral'), ink)}
      {plot(basic, amber)}
      {plot(protectedTrace, teal)}
      {line([x(t), top1], [x(t), base2], muted, 0.8)}
      {keys(f, [
        [lang(f, '持续积分', 'Plain PI'), amber],
        [lang(f, '条件积分', 'Conditional PI'), teal],
      ])}
    </>
  );
};
const gravity: Drawing = (f) => {
  const { w, h } = size(f),
    s = m.gravityArm(f.value),
    { p } = project([22, 10, w - 44, h - 62], [-0.3, -1.32, 1.13, 1.02]),
    end = p(s.end),
    vert = p([s.end[0], s.end[1] - 0.42]);
  return (
    <>
      {line(p([-0.21, 0]), p([1, 0]), muted, 1.3, '4 4')}
      {line(p(s.end), p([s.end[0], -0.86]), amber, 1.4, '5 4')}
      {link(p(O), end, ink, 14)}
      {joint(p(O), ink, 10)}
      {circle(end, 12, gold, amber, 2.4)}
      {arrow(end, vert, rust, 3, 9)}
      {line(p([0, -0.86]), p([s.end[0], -0.86]), amber, 3)}
      {group([0, s.end[0]], (x) => line(p([x, -0.89]), p([x, -0.83]), amber, 2))}
      {keys(f, [
        [lang(f, '力臂 ', 'Arm ') + show(s.end[0]) + ' m', amber],
        ['τ ' + show(s.moment) + ' N·m', ink],
      ])}
    </>
  );
};
const pursuit: Drawing = (f) => {
  const { w, h } = size(f),
    { p, k } = project([24, 10, w - 48, h - 61], [-0.52, -0.55, 3.07, 1.37]),
    a = m.pursuit(f.value);
  // Only the sector near the forward road is in view.
  const seen = m
    .sample(100, (t) => m.point(m.rad(-7 + 78 * t), f.value))
    .filter((q) => q[1] < 1.35);
  return (
    <>
      {line(p([-0.38, 0.6]), p([2.96, 0.6]), faint, 15)}
      {line(p([-0.38, 0.6]), p([2.96, 0.6]), muted, 1.5, '7 5')}
      {path(seen.map(p), amber, 1.8, 'none', '6 4')}
      {line(p(O), p(a.target), amber, 1.4, '4 4')}
      {path(a.arc.map(p), teal, 4)}
      {bot(p(O), 0, k, 0.38)}
      {crosshair(p(a.target), rust)}
      {keys(f, [
        [lang(f, '弦长 ', 'Chord ') + show(f.value) + ' m', amber],
        ['κ ' + show(a.curvature) + ' m⁻¹', teal],
      ])}
    </>
  );
};
export const drawings: Record<string, Drawing> = {
  'differential-drive-turn': drive,
  'omniwheel-mobility': omni,
  'planar-arm-ik': ik,
  'manipulability-ellipse': ellipse,
  'wrench-jacobian': torque,
  'redundant-arm-nullspace': redundant,
  'robot-frame-composition': frames,
  'quintic-time-scaling': scaling,
  'trapezoidal-motion-profile': profile,
  'configuration-obstacle': corridor,
  'potential-field-trap': field,
  'wheel-odometry-bias': odometry,
  'proportional-load-error': load,
  'integrator-windup': windup,
  'gravity-feedforward': gravity,
  'pure-pursuit-steering': pursuit,
};
