import type { Drawing } from '../types';
import { arrow, bars, colors, curve, label, line, probe, samples, size } from './graphics';
import { tau } from '../../models/waves-next/optical-models';
import * as M from '../../models/waves-next/wave-models';

const { ink, line: rule, teal, mint, blue, gold, rust, soft, deep } = colors;

const packet: Drawing = (f) => {
  const { w, h } = size(f),
    x = 34,
    y = h * 0.46,
    bw = w - 68,
    height = f.narrow ? 75 : 92;
  const k = (n: number) => x + (bw * (n + 3.5)) / 14.5;
  const positions = samples(251, (q) => 14.5 * q - 3.5);
  const spread = f.chapter === 2 ? 0.65 : 0;
  const s = positions.map((p) => M.dispersivePacket(p, f.value, spread));
  const center = M.groupSpeed * f.value,
    ref = M.phaseSpeed * f.value;
  return (
    <>
      <rect
        x={x - 6}
        y={y - height - 9}
        width={bw + 12}
        height={height * 2 + 18}
        rx="12"
        fill={soft}
      />
      {line(x, y, w - x, y, rule)}
      {curve(
        positions.map(k),
        s.map((v) => y - height * v.envelope),
        teal,
        2,
        '4 5',
      )}
      {curve(
        positions.map(k),
        s.map((v) => y + height * v.envelope),
        teal,
        2,
        '4 5',
      )}
      {curve(
        positions.map(k),
        s.map((v) => y - height * v.value),
        blue,
        2.8,
      )}
      {line(k(center), y - height - 6, k(center), y + height + 6, teal, 1.7)}
      {probe(k(center), y, teal, 6)}
      {f.chapter < 2 && (
        <>
          {line(k(ref), y - 37, k(ref), y + 37, gold, 1.7)}
          {probe(k(ref), y - height * M.dispersivePacket(ref, f.value, 0).value, gold, 5)}
        </>
      )}
      {label(
        f,
        x,
        30,
        '虚线 · 包络',
        f.narrow ? 'Envelope' : 'Dashed · Envelope',
        teal,
        'start',
        18,
      )}
      {label(f, w - x, 30, '实线 · 载波', 'Solid · Carrier', blue, 'end', 18)}
      {arrow(w - 90, h - 48, w - 35, h - 48, ink)}
      {label(f, w - 34, h - 21, '空间位置', 'Position', ink, 'end', 18)}
      {label(
        f,
        x,
        h - 21,
        '时刻 ' + f.value.toFixed(1),
        'Time ' + f.value.toFixed(1),
        gold,
        'start',
        18,
      )}
    </>
  );
};

const chain: Drawing = (f) => {
  const { w, h } = size(f);
  const span = f.narrow ? 155 : 278,
    x = 34,
    y1 = f.narrow ? 53 : 98,
    y2 = f.narrow ? 109 : 194;
  const s = M.diatomic(f.value);
  const graphX = f.narrow ? 39 : 355,
    graphY = f.narrow ? 165 : 71;
  const graphW = w - graphX - 35,
    graphH = h - graphY - 58;
  const xAt = (q: number) => graphX + q * graphW,
    yAt = (omega: number) => graphY + graphH * (1 - omega / 1.85);
  const q = samples(91, (p) => p);
  const count = f.narrow ? 6 : 8,
    gap = span / (count - 1);
  const springs = (y: number, mode: number) => {
    const phase = f.progress * tau * 2 * (mode === 0 ? s.low : s.high);
    const pos = Array.from(
      { length: count },
      (_, i) => x + gap * (i + 0.32 * M.cellDisplacement(f.value, i, phase, mode)),
    );
    return (
      <g>
        {line(x, y, x + span, y, rule, 1.2, '2 6')}
        {pos.slice(0, -1).map((p, i) => {
          const xs = samples(8, (t) => p + t * (pos[i + 1] - p));
          return (
            <g key={i}>
              {curve(
                xs,
                xs.map((_, j) => y + [0, 4, -4, 4, -4, 4, -4, 0][j]),
                ink,
                1.3,
              )}
            </g>
          );
        })}
        {pos.map((p, i) => (
          <circle
            key={i}
            cx={p}
            cy={y}
            r={i % 2 ? 10 : 7}
            fill={i % 2 ? blue : gold}
            stroke="#f7f6ef"
            strokeWidth="2"
          />
        ))}
      </g>
    );
  };
  return (
    <>
      {springs(y1, 0)}
      {springs(y2, 1)}
      {label(
        f,
        f.narrow ? w - 22 : x,
        y1 + (f.narrow ? 6 : 36),
        '低频支',
        'Low branch',
        teal,
        f.narrow ? 'end' : 'start',
        18,
      )}
      {label(
        f,
        f.narrow ? w - 22 : x,
        y2 + (f.narrow ? 6 : 36),
        '高频支',
        'High branch',
        rust,
        f.narrow ? 'end' : 'start',
        18,
      )}
      <path
        d={`M${graphX} ${yAt(M.diatomic(1).high)}H${w - 35}V${yAt(M.diatomic(1).low)}H${graphX}Z`}
        fill="#e9dccc"
      />
      {line(graphX, graphY, graphX, graphY + graphH, rule)}
      {line(graphX, graphY + graphH, w - 35, graphY + graphH, rule)}
      {curve(
        q.map(xAt),
        q.map((v) => yAt(M.diatomic(v).low)),
        teal,
        3,
      )}
      {curve(
        q.map(xAt),
        q.map((v) => yAt(M.diatomic(v).high)),
        rust,
        3,
      )}
      {line(xAt(f.value), graphY, xAt(f.value), graphY + graphH, blue, 1.4, '3 5')}
      {probe(xAt(f.value), yAt(s.low), teal, 5)}
      {probe(xAt(f.value), yAt(s.high), rust, 5)}
      {label(f, graphX, graphY - 10, '角频率', 'Angular frequency', ink, 'start', 18)}
      {label(
        f,
        w - 35,
        graphY + graphH + 27,
        '相对波数 →',
        'Relative wavenumber →',
        ink,
        'end',
        18,
      )}
    </>
  );
};

const pendula: Drawing = (f) => {
  const { w, h } = size(f),
    s = M.coupled(f.value);
  const cx = w / 2,
    d = f.narrow ? 69 : 98,
    y = 44,
    length = f.narrow ? 119 : 148;
  const p = (x0: number, a: number, r: number) => [
    x0 + Math.sin(a * 0.38) * r,
    y + Math.cos(a * 0.38) * r,
  ];
  const weights = [
    { x: cx - d, a: s.left, color: teal },
    { x: cx + d, a: s.right, color: blue },
  ];
  const [a, b] = weights.map(({ x, a }) => p(x, a, length * 0.69));
  const rest = 2 * d,
    stretched = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const springX = samples(22, (q) => a[0] + q * (b[0] - a[0]));
  const springY = samples(
    22,
    (q, i) => a[1] + q * (b[1] - a[1]) + (i === 0 || i === 21 ? 0 : i % 2 === 0 ? 4 : -4),
  );
  const total = s.leftEnergy + s.rightEnergy + s.springEnergy;
  return (
    <>
      <rect x={cx - d - 44} y={y - 13} width={2 * d + 88} height="13" rx="5" fill={ink} />
      {weights.map(({ x, a, color }) => {
        const [bx, by] = p(x, a, length);
        return (
          <g key={x}>
            {line(x, y, x, y + length, rule, 1.5, '3 5')}
            {line(x, y, bx, by, color, 3)}
            <circle cx={bx} cy={by} r={15} fill={color} />
            {probe(x, y, ink, 4)}
          </g>
        );
      })}
      {curve(springX, springY, Math.abs(stretched - rest) > 12 ? gold : ink, 1.8)}
      {bars(
        f,
        35,
        h - (f.narrow ? 98 : 112),
        w - 70,
        [
          {
            zh: '左摆能量',
            en: 'Left pendulum',
            color: teal,
            value: s.leftEnergy / total,
            readout: Math.round((s.leftEnergy / total) * 100) + '%',
          },
          {
            zh: '右摆能量',
            en: 'Right pendulum',
            color: blue,
            value: s.rightEnergy / total,
            readout: Math.round((s.rightEnergy / total) * 100) + '%',
          },
        ],
        f.narrow ? 38 : 43,
      )}
      {label(f, w - 34, h - 14, '余量暂存在弹簧', 'Remainder in spring', gold, 'end', 17)}
    </>
  );
};

function membraneLayers(mode: number) {
  const groups = new Map<number, string[]>();
  const polar = (r: number, phi: number) =>
    [r * Math.cos(phi), r * Math.sin(phi)].map((x) => x.toFixed(3)).join(' ');
  for (let ring = 0; ring < 20; ring++)
    for (let slice = 0; slice < 64; slice++) {
      const r = ring / 20,
        R = (ring + 1) / 20,
        a = (slice * tau) / 64,
        b = ((slice + 1) * tau) / 64;
      const signed = Math.round(9 * M.drumDisplacement(mode, (r + R) / 2, (a + b) / 2));
      const paths = groups.get(signed) ?? [];
      paths.push(`M${polar(r, a)}L${polar(R, a)}L${polar(R, b)}L${polar(r, b)}Z`);
      groups.set(signed, paths);
    }
  return Array.from(groups, ([signed, paths]) => ({ signed, d: paths.join('') }));
}

const patterns = M.drumModes.map((_, i) => membraneLayers(i));
const membrane: Drawing = (f) => {
  const { h } = size(f),
    mode = Math.round(f.value),
    m = M.drumModes[mode];
  const phase = Math.cos((f.progress * 2 + 0.12) * tau);
  const cx = f.narrow ? 110 : 193,
    cy = f.narrow ? 126 : 171,
    r = f.narrow ? 87 : 136;
  const frequency = m.root / M.drumModes[0].root;
  return (
    <>
      <circle cx={cx} cy={cy} r={r + 5} fill={deep} />
      <g transform={`translate(${cx} ${cy}) scale(${r})`}>
        {patterns[mode].map(({ signed, d }) => (
          <path
            key={signed}
            d={d}
            fill={signed * phase >= 0 ? '#41d5bf' : '#e79566'}
            opacity={0.12 + 0.86 * Math.abs((signed * phase) / 9)}
          />
        ))}
      </g>
      {m.inner > 0 && (
        <circle
          cx={cx}
          cy={cy}
          r={(r * m.inner) / m.root}
          fill="none"
          stroke="#f5edd8"
          strokeWidth="2"
          strokeDasharray="4 6"
        />
      )}
      {Array.from({ length: m.order }, (_, i) => {
        const theta = ((i + 0.5) * Math.PI) / m.order;
        const dx = r * Math.cos(theta),
          dy = r * Math.sin(theta);
        return <g key={i}>{line(cx - dx, cy - dy, cx + dx, cy + dy, '#f5edd8', 2, '4 6')}</g>;
      })}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={mint} strokeWidth="2" />
      {label(
        f,
        f.narrow ? 214 : 374,
        f.narrow ? 103 : 149,
        '相对频率',
        f.narrow ? 'Frequency' : 'Frequency ratio',
        ink,
        'start',
        17,
      )}
      {label(
        f,
        f.narrow ? 214 : 374,
        f.narrow ? 137 : 189,
        frequency.toFixed(2) + '×',
        frequency.toFixed(2) + '×',
        teal,
        'start',
        26,
      )}
      {label(f, cx, h - 28, '虚线 · 节线', 'Dashed · Nodes', ink, 'middle', 18)}
    </>
  );
};

const room: Drawing = (f) => {
  const { w, h } = size(f),
    x = f.narrow ? 47 : 68,
    y = 48,
    bw = w - x - 34,
    bh = h - y - 65;
  const ref = 12,
    s = M.roomDecay(f.value, 0),
    time = 2.5 * f.progress;
  const xAt = (t: number) => x + (bw * t) / 3.2;
  const yAt = (d: number) => y + bh * Math.min(1, -d / 72);
  const samplesT = samples(111, (q) => 3.2 * q);
  return (
    <>
      <rect x={x} y={y} width={bw} height={bh} rx="10" fill={soft} />
      {[0, -20, -40, -60].map((d) => (
        <g key={d}>
          {line(x, yAt(d), x + bw, yAt(d), d === -60 ? gold : rule, 1.2, '3 5')}
          {label(f, x - 7, yAt(d) + 6, String(d), String(d), d === -60 ? gold : ink, 'end', 17)}
        </g>
      ))}
      {curve(
        samplesT.filter((t) => M.roomDecay(ref, t).decibels >= -72).map(xAt),
        samplesT
          .filter((t) => M.roomDecay(ref, t).decibels >= -72)
          .map((t) => yAt(M.roomDecay(ref, t).decibels)),
        blue,
        2.5,
        '4 5',
      )}
      {curve(
        samplesT.filter((t) => M.roomDecay(f.value, t).decibels >= -72).map(xAt),
        samplesT
          .filter((t) => M.roomDecay(f.value, t).decibels >= -72)
          .map((t) => yAt(M.roomDecay(f.value, t).decibels)),
        teal,
        3.1,
      )}
      {line(xAt(time), y, xAt(time), y + bh, gold, 1)}
      {probe(xAt(s.rt60), yAt(-60), teal, 6)}
      {label(f, x, y - 13, '声级变化（dB）', 'Level change (dB)', ink, 'start', 18)}
      {label(
        f,
        w - 32,
        y - 13,
        'T₆₀ ' + s.rt60.toFixed(2) + ' s',
        'T₆₀ ' + s.rt60.toFixed(2) + ' s',
        teal,
        'end',
        18,
      )}
      {label(f, x, h - 21, '声源停下以后', 'After source stops', ink, 'start', 18)}
      {label(f, w - 32, h - 21, '时间 →', 'Time →', ink, 'end', 18)}
    </>
  );
};

export const waveArt: Record<string, Drawing> = {
  'dispersive-wave-packet': packet,
  'alternating-mass-chain': chain,
  'coupled-pendulum-energy': pendula,
  'circular-drum-modes': membrane,
  'room-reverberation-decay': room,
};
