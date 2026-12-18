import type { Drawing } from '../types';
import { arrow, bars, colors, curve, label, line, probe, samples, size } from './graphics';
import * as M from '../../models/waves-next/optical-models';

const { ink, teal, mint, gold, rust, blue, soft, deep, line: rule } = colors;
const percent = (rate: number) => Math.round(rate * 100) + '%';

const tunneling: Drawing = (f) => {
  const { w, h } = size(f);
  const mid = w / 2;
  const gap = f.value * (f.narrow ? 93 : 141);
  const left = mid - gap / 2;
  const right = mid + gap / 2;
  const onY = f.narrow ? 111 : 121;
  const optical = M.opticalGap(f.value);
  const path = f.narrow ? 56 : 65;
  const angled = path * Math.tan(optical.theta);
  const exitY = onY;
  return (
    <>
      <rect x={24} y={49} width={left - 24} height={h - 143} fill={soft} rx="9" />
      <rect x={right} y={49} width={w - right - 24} height={h - 143} fill={soft} rx="9" />
      <rect x={left} y={49} width={gap} height={h - 143} fill="#f3e8d7" />
      {samples(28, (q) => q)
        .slice(0, -1)
        .map((q, i) => (
          <rect
            key={i}
            x={left + q * gap}
            y={onY - 19}
            width={gap / 27 + 0.3}
            height="37"
            fill={teal}
            opacity={Math.min(0.82, optical.gapIntensity(q * f.value) * 0.46)}
          />
        ))}
      {arrow(left - path, onY - angled, left, onY, gold, 4)}
      <g opacity={Math.sqrt(optical.reflection)}>
        {arrow(left, onY, left - path, onY + angled, rust, 3.6)}
      </g>
      <g opacity={Math.sqrt(optical.transmission)}>
        {arrow(right, exitY, right + path, exitY + angled, teal, 3.6)}
      </g>
      {line(left, 49, left, h - 94, ink, 2)}
      {line(right, 49, right, h - 94, ink, 2)}
      {label(f, mid, 34, '空气隙', 'Air gap', ink, 'middle')}
      {label(f, 32, h - 72, '反射', 'Reflected', rust)}
      {label(f, w - 32, h - 72, '透射', 'Transmitted', teal, 'end')}
      {bars(f, 33, h - 40, w - 66, [
        {
          zh: '透射能量',
          en: 'Transmitted power',
          color: teal,
          value: optical.transmission,
          readout: percent(optical.transmission),
        },
      ])}
    </>
  );
};

const airy: Drawing = (f) => {
  const { w } = size(f);
  const cx = f.narrow ? 98 : 157,
    cy = f.narrow ? 114 : 163,
    radius = f.narrow ? 75 : 112;
  const edge = M.airyRadiusMm(f.value);
  const max = 4,
    u = (mm: number) => (M.firstAiryZero * mm) / edge;
  const maxU = u(max);
  const ring = (r: number) =>
    Math.min(1, Math.log1p(95 * M.airyIntensity(r * maxU)) / Math.log(96));
  const x = f.narrow ? 29 : 317,
    y = f.narrow ? 226 : 76,
    bw = w - x - 27,
    bh = f.narrow ? 42 : 181;
  const graphX = (mm: number) => x + (mm * bw) / max;
  const graphY = (brightness: number) => y + bh * (1 - brightness);
  const profile = samples(91, (q) => q * max);
  return (
    <>
      <circle cx={cx} cy={cy} r={radius} fill={deep} />
      {samples(81, (q) => q)
        .reverse()
        .filter((q) => q > 0)
        .map((q, i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={q * radius}
            fill={`rgb(${Math.round(23 + 115 * ring(q))} ${Math.round(46 + 203 * ring(q))} ${Math.round(57 + 163 * ring(q))})`}
          />
        ))}
      <circle
        cx={cx}
        cy={cy}
        r={(radius * edge) / max}
        fill="none"
        stroke="#ffd694"
        strokeWidth="1.7"
        strokeDasharray="3 4"
      />
      {label(
        f,
        f.narrow ? 186 : cx,
        f.narrow ? 105 : cy + radius + 27,
        '第一暗环',
        'First dark ring',
        gold,
        f.narrow ? 'start' : 'middle',
        18,
      )}
      {f.narrow &&
        label(f, 186, 133, edge.toFixed(2) + ' mm', edge.toFixed(2) + ' mm', gold, 'start', 18)}
      {line(x, y + bh, x + bw, y + bh, rule, 1.5)}
      {curve(
        profile.map(graphX),
        profile.map((mm) => graphY(M.airyIntensity(u(mm)))),
        teal,
        3,
      )}
      {probe(graphX(edge), graphY(0), gold, 5)}
      {label(f, x, y - 10, '归一化径向光强', 'Radial intensity', ink, 'start', 18)}
      {label(f, x + bw, y + bh + 23, '离中心的距离 →', 'Distance from center →', ink, 'end', 17)}
    </>
  );
};

const etalon: Drawing = (f) => {
  const { w, h } = size(f),
    x = 32,
    y = f.narrow ? 68 : 83,
    bw = w - 64,
    bh = h - 155;
  const xAt = (v: number) => x + (bw * (v + 0.55)) / 2.1,
    yAt = (v: number) => y + bh * (1 - v);
  // Both integer resonances must land exactly on a sample, even for sharp peaks.
  const grid = samples(421, (_, i) => (i - 110) / 200);
  return (
    <>
      <rect x={x} y={y} width={bw} height={bh} rx="12" fill={soft} />
      {[0, 1].map((v) => (
        <g key={v}>
          {line(xAt(v), y, xAt(v), y + bh, rule, 1.4, '3 5')}
          {probe(xAt(v), yAt(1), gold, 5)}
        </g>
      ))}
      {curve(
        grid.map(xAt),
        grid.map((v) => yAt(M.etalon(v, f.value))),
        teal,
        3.3,
      )}
      {f.chapter === 0 &&
        label(f, x + 8, y + bh + 31, '较宽的透射峰', 'Broad transmission bands', teal, 'start', 18)}
      {f.chapter > 0 && (
        <>
          {line(xAt(0), y + bh + 10, xAt(1), y + bh + 10, gold, 1.7)}
          {label(
            f,
            (xAt(0) + xAt(1)) / 2,
            y + bh + 35,
            '相邻峰间隔',
            'Peak spacing',
            gold,
            'middle',
            18,
          )}
        </>
      )}
      {label(f, x, 44, '透射率', 'Transmission', teal)}
      {label(
        f,
        w - x,
        44,
        '镜面反射率 ' + percent(f.value),
        'Mirror R ' + percent(f.value),
        gold,
        'end',
      )}
      {label(f, w - x, h - 23, '扫描频率 →', 'Scan frequency →', ink, 'end', 18)}
    </>
  );
};

const mach: Drawing = (f) => {
  const { w } = size(f);
  const left = f.narrow ? 51 : 102,
    right = f.narrow ? 203 : 377;
  const upper = f.narrow ? 83 : 92,
    lower = f.narrow ? 176 : 215;
  const phaseX = (left + right) / 2;
  const s = M.interferometer(f.value);
  const glass = (x: number, y: number) => line(x - 10, y + 10, x + 10, y - 10, ink, 4);
  return (
    <>
      {arrow(left - 28, lower, left, lower, ink, 3)}
      <path
        d={`M${left} ${lower}V${upper}H${right}`}
        fill="none"
        stroke={teal}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d={`M${left} ${lower}H${right}V${upper}`}
        fill="none"
        stroke={blue}
        strokeWidth="3"
        strokeLinecap="round"
      />
      {glass(left, lower)}
      {glass(left, upper)}
      {glass(right, lower)}
      {glass(right, upper)}
      <circle cx={phaseX} cy={upper} r="11" fill={gold} stroke="#f7f6ef" strokeWidth="3" />
      {label(
        f,
        phaseX,
        upper - 19,
        '相移 ' + Math.round(f.value) + '°',
        (f.narrow ? 'Phase ' : 'Phase shift ') + Math.round(f.value) + '°',
        gold,
        'middle',
        18,
      )}
      <g opacity={0.19 + 0.81 * s.top}>
        {arrow(right, upper, right, upper - 50, teal, 2 + 4 * s.top)}
      </g>
      <g opacity={0.19 + 0.81 * s.bottom}>
        {arrow(right, upper, right + 74, upper, blue, 2 + 4 * s.bottom)}
      </g>
      {label(f, right + 13, upper - 41, 'A', 'A', teal)}
      {label(f, right + 82, upper + 6, 'B', 'B', blue)}
      {bars(
        f,
        40,
        f.narrow ? 221 : 269,
        w - 80,
        [
          { zh: '出口 A', en: 'Port A', color: teal, value: s.top, readout: percent(s.top) },
          { zh: '出口 B', en: 'Port B', color: blue, value: s.bottom, readout: percent(s.bottom) },
        ],
        f.narrow ? 43 : 44,
      )}
    </>
  );
};

const retarder: Drawing = (f) => {
  const { h } = size(f),
    cx = f.narrow ? 111 : 196,
    cy = f.narrow ? 130 : 165,
    r = f.narrow ? 91 : 140;
  const phase = M.tau * (0.15 + 0.85 * f.progress);
  const route = samples(141, (q) => q * M.tau).map((p) => M.retarder(f.value, p));
  const e = M.retarder(f.value, phase);
  const gx = f.narrow ? 236 : 405;
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill={soft} />
      {line(cx - r, cy, cx + r, cy, rule, 1.4, '3 5')}
      {line(cx, cy - r, cx, cy + r, rule, 1.4, '3 5')}
      {curve(
        route.map(([x]) => cx + x * r),
        route.map(([, y]) => cy - y * r),
        teal,
        3.6,
      )}
      {line(cx + e[0] * r, cy, cx + e[0] * r, cy - e[1] * r, blue, 1.5, '3 4')}
      {line(cx, cy - e[1] * r, cx + e[0] * r, cy - e[1] * r, gold, 1.5, '3 4')}
      {arrow(cx, cy, cx + e[0] * r, cy - e[1] * r, ink, 2.8)}
      {probe(cx + e[0] * r, cy - e[1] * r, gold, 6)}
      {label(f, cx + r - 4, cy + 24, 'Eₓ', 'Eₓ', blue, 'end', 18)}
      {label(f, cx + 12, cy - r + 12, 'Eᵧ', 'Eᵧ', gold, 'start', 18)}
      {label(
        f,
        gx,
        f.narrow ? 107 : 128,
        '相位延迟',
        f.narrow ? 'Delay' : 'Relative delay',
        ink,
        'start',
        f.narrow ? 17 : 20,
      )}
      {label(
        f,
        gx,
        f.narrow ? 140 : 167,
        Math.round(f.value) + '°',
        Math.round(f.value) + '°',
        teal,
        'start',
        27,
      )}
      {label(f, cx, h - 28, '迎着光观察', 'Looking into the beam', ink, 'middle', 18)}
    </>
  );
};

const caustic: Drawing = (f) => {
  const { w, h } = size(f),
    cx = w * 0.51,
    cy = h * 0.48,
    r = f.narrow ? 110 : 135;
  const extent = M.radians(f.value);
  const rays = samples(f.chapter === 0 ? 11 : 39, (q) => (q * 2 - 1) * extent).map(
    M.circularReflector,
  );
  const env = samples(91, (q) => (q * 2 - 1) * extent).map(M.circularReflector);
  const x = (a: number) => cx + r * a,
    y = (a: number) => cy - r * a;
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill="#ede5d6" />
      <path
        d={`M${cx} ${cy - r}A${r} ${r} 0 0 1 ${cx} ${cy + r}`}
        fill="none"
        stroke={ink}
        strokeWidth="3.4"
      />
      {rays.map((s, i) => (
        <g key={i}>
          {line(Math.max(13, x(-s.hit[0]) - 37), y(s.hit[1]), x(s.hit[0]), y(s.hit[1]), blue, 1.1)}
          <g opacity={f.chapter === 0 ? 0.68 : 0.39}>
            {line(x(s.hit[0]), y(s.hit[1]), x(s.next[0]), y(s.next[1]), gold, 1.5)}
          </g>
        </g>
      ))}
      {f.chapter > 0 &&
        curve(
          env.map((q) => x(q.envelope[0])),
          env.map((q) => y(q.envelope[1])),
          rust,
          3.9,
        )}
      {f.chapter > 0 && probe(x(0.5), y(0), rust, 6)}
      {label(f, 25, 28, '平行入射', 'Parallel input', blue, 'start', 18)}
      {f.chapter > 0 && label(f, w - 27, h - 22, '反射焦散', 'Reflected caustic', rust, 'end', 18)}
    </>
  );
};

const doublet: Drawing = (f) => {
  const { w, h } = size(f),
    x = 88,
    b = w - 37,
    cy = f.narrow ? 104 : 123;
  const s = M.doublet(f.value);
  const focusBase = f.narrow ? w - 89 : w - 122;
  const fx = (distance: number) => x + ((focusBase - x) * distance) / s.midpoint;
  const rays = [
    { focus: s.red, color: rust },
    { focus: s.midpoint, color: teal },
    { focus: s.blue, color: blue },
  ];
  const positions = [
    { x: 37, y: cy - 47 },
    { x: 37, y: cy + 47 },
  ];
  const bandY = f.narrow ? h - 88 : h - 107;
  const scale = f.narrow ? 26 : 45;
  const focusRange = (distance: number) => w / 2 + scale * (distance - s.midpoint);
  return (
    <>
      {line(28, cy, b, cy, rule, 1.4, '4 5')}
      {rays.map(({ focus, color }) => (
        <g key={color}>
          {positions.map((mark, i) => {
            const slope = (cy - mark.y) / (fx(focus) - x);
            return (
              <g key={i}>
                {line(mark.x, mark.y, x, mark.y, color, 1.8)}
                {line(x, mark.y, b, mark.y + slope * (b - x), color, 1.8)}
              </g>
            );
          })}
        </g>
      ))}
      <path
        d={`M${x} ${cy - 60}Q${x + 18} ${cy} ${x} ${cy + 60}Q${x - 17} ${cy} ${x} ${cy - 60}Z`}
        fill="#c1decf"
        opacity=".79"
        stroke={teal}
        strokeWidth="1.8"
      />
      <path
        d={`M${x + 10} ${cy - 56}Q${x + 4} ${cy} ${x + 10} ${cy + 56}H${x + 22}Q${x + 16} ${cy} ${x + 22} ${cy - 56}Z`}
        fill="#f0d4b6"
        stroke={gold}
        strokeWidth="1.6"
        opacity={Math.min(1, f.value * 2)}
      />
      {label(f, 29, 27, '薄透镜光路', 'Thin-lens rays', ink, 'start', 18)}
      {label(f, w - 32, bandY - 10, '放大的焦点位置', 'Magnified focal positions', ink, 'end', 18)}
      <rect x={32} y={bandY} width={w - 64} height="42" rx="10" fill={soft} />
      {line(42, bandY + 21, w - 42, bandY + 21, rule, 1.5)}
      {rays.map(({ focus, color }, i) => (
        <g key={color}>
          {line(focusRange(focus), bandY + 4, focusRange(focus), bandY + 37, color, 1.5)}
          {probe(focusRange(focus), bandY + 12 + i * 9, color, 5)}
        </g>
      ))}
      {label(
        f,
        w - 32,
        h - 17,
        '红蓝焦距差 ' + Math.abs(s.separation).toFixed(2) + ' mm',
        'Red–blue focus gap ' + Math.abs(s.separation).toFixed(2) + ' mm',
        gold,
        'end',
        17,
      )}
    </>
  );
};

const zone: Drawing = (f) => {
  const { w, h } = size(f),
    cx = f.narrow ? 100 : 167,
    cy = f.narrow ? 126 : 166,
    r = f.narrow ? 74 : 120;
  const zones = M.fresnelZones(f.value);
  let re = 0,
    im = 0;
  const pts = zones
    .filter((v) => v.open)
    .map(({ real, imaginary }) => {
      const previous = [re, im];
      re += real;
      im += imaginary;
      return [previous, [re, im]];
    });
  const d = f.narrow ? 14 : 21,
    gx = f.narrow ? 240 : 400,
    gy = f.narrow ? 193 : 238;
  return (
    <>
      {zones
        .slice()
        .reverse()
        .map((z, i) => (
          <circle key={i} cx={cx} cy={cy} r={r * z.outerRadius} fill={z.open ? '#bcd9c8' : ink} />
        ))}
      {line(gx - d * 3, gy, gx + d * 3, gy, rule, 1.3, '3 5')}
      {line(gx, gy + 30, gx, gy - d * 6, rule, 1.3, '3 5')}
      {pts.map(([[a, b], [x, y]], i) => (
        <g key={i}>
          {arrow(gx + d * a, gy - d * b, gx + d * x, gy - d * y, i % 2 ? teal : blue, 2.6)}
        </g>
      ))}
      {arrow(gx, gy, gx + d * re, gy - d * im, gold, 2.7)}
      {probe(gx + d * re, gy - d * im, gold, 5)}
      {label(
        f,
        cx,
        h - 50,
        '交替开闭的环',
        f.narrow ? 'Ring mask' : 'Alternating rings',
        ink,
        'middle',
        18,
      )}
      {label(f, gx, h - 50, '轴上相干相加', 'On-axis sum', teal, 'middle', 18)}
      {label(
        f,
        w - 29,
        h - 21,
        '屏距 ' + f.value.toFixed(2) + ' × f',
        'Screen ' + f.value.toFixed(2) + ' × f',
        gold,
        'end',
        18,
      )}
    </>
  );
};

const fourier: Drawing = (f) => {
  const { w } = size(f),
    x = 32,
    bw = w - 64;
  const y0 = f.narrow ? 49 : 54,
    y1 = f.narrow ? 222 : 255;
  const hStrip = f.narrow ? 40 : 48;
  const intensityStrip = (y: number, cutoff: number) => (
    <g shapeRendering="crispEdges">
      {samples(120, (q) => q).map((q, i) => {
        const gray = Math.round(28 + 215 * M.coherentImage(q, cutoff));
        return (
          <rect
            key={i}
            x={x + (i * bw) / 120}
            y={y}
            width={bw / 120 + 0.2}
            height={hStrip}
            fill={`rgb(${gray} ${gray} ${gray})`}
          />
        );
      })}
    </g>
  );
  const spectrumY = f.narrow ? 147 : 169;
  const xAt = (frequency: number) => w / 2 + (frequency * bw) / 20;
  const gate = Math.min(f.value, 10);
  return (
    <>
      {intensityStrip(y0, Infinity)}
      <rect
        x={xAt(-gate)}
        y={spectrumY - 21}
        width={2 * (xAt(gate) - w / 2)}
        height="43"
        rx="7"
        fill={mint}
      />
      {line(x, spectrumY, w - x, spectrumY, rule, 1.5)}
      {probe(w / 2, spectrumY, teal, 6)}
      {M.objectTerms.flatMap(({ frequency, amplitude }) =>
        [-1, 1].map((sgn) => (
          <g key={frequency * sgn}>
            {probe(
              xAt(frequency * sgn),
              spectrumY,
              frequency <= gate ? teal : gold,
              amplitude * 26 + 2,
            )}
          </g>
        )),
      )}
      {intensityStrip(y1, f.value)}
      {label(f, x, y0 - 12, '物体透射图样', 'Object intensity', ink, 'start', 18)}
      {label(f, x, spectrumY - 29, '傅里叶面', 'Fourier plane', teal, 'start', 18)}
      {label(f, x, y1 - 12, '成像强度', 'Image intensity', ink, 'start', 18)}
    </>
  );
};

const coherence: Drawing = (f) => {
  const { w, h } = size(f),
    x = 33,
    bw = w - 66;
  const y0 = f.narrow ? 76 : 88,
    y1 = f.narrow ? 181 : 208;
  const a = f.narrow ? 30 : 40,
    ticks = samples(381, (q) => q * 24 - 12),
    at = (d: number) => x + (bw * (d + 12)) / 24;
  return (
    <>
      {M.coherenceCases.map((_, i) => {
        const yy = i === 0 ? y0 : y1,
          color = i === 0 ? blue : teal;
        const values = ticks.map((d) => M.coherence(d, i));
        const current = M.coherence(f.value, i);
        return (
          <g key={i}>
            <rect x={x} y={yy - a} width={bw} height={a * 2} rx="10" fill={soft} />
            {curve(
              ticks.map(at),
              values.map((v) => yy - a * v.visibility),
              rule,
              1.2,
              '3 5',
            )}
            {curve(
              ticks.map(at),
              values.map((v) => yy + a * v.visibility),
              rule,
              1.2,
              '3 5',
            )}
            {curve(
              ticks.map(at),
              values.map((v) => yy - a * (2 * v.intensity - 1)),
              color,
              2,
            )}
            {line(at(f.value), yy - a, at(f.value), yy + a, gold, 1.5)}
            {probe(at(f.value), yy - a * (2 * current.intensity - 1), gold, 5)}
            {label(
              f,
              x,
              yy - a - 10,
              i === 0 ? '窄谱' : '宽谱',
              i === 0
                ? f.narrow
                  ? 'Narrow'
                  : 'Narrow spectrum'
                : f.narrow
                  ? 'Broad'
                  : 'Broad spectrum',
              color,
              'start',
              18,
            )}
            {label(
              f,
              w - x,
              yy - a - 10,
              '可见度 ' + percent(current.visibility),
              'Visibility ' + percent(current.visibility),
              color,
              'end',
              17,
            )}
          </g>
        );
      })}
      {label(
        f,
        x,
        h - 28,
        '光程差 →',
        f.narrow ? 'Path difference →' : 'Optical path difference →',
        ink,
        'start',
        18,
      )}
      {label(
        f,
        w - x,
        h - 28,
        f.value.toFixed(2) + ' μm',
        f.value.toFixed(2) + ' μm',
        gold,
        'end',
        18,
      )}
    </>
  );
};

export const opticalArt: Record<string, Drawing> = {
  'optical-tunneling-gap': tunneling,
  'airy-diffraction-rings': airy,
  'fabry-perot-etalon': etalon,
  'mach-zehnder-ports': mach,
  'quarter-wave-retarder': retarder,
  'coffee-cup-caustic': caustic,
  'achromatic-doublet': doublet,
  'fresnel-zone-plate': zone,
  'fourier-plane-stop': fourier,
  'michelson-coherence-envelope': coherence,
};
