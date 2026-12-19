import type { Drawing } from '../types';
import {
  arrow,
  bars,
  colors,
  curve,
  label,
  line,
  probe,
  resistor,
  samples,
  size,
} from './graphics';
import * as M from '../../models/waves-next/electric-models';

const { ink, line: rule, teal, mint, gold, rust, blue, soft, deep } = colors;
const voltage = (n: number) => n.toFixed(2) + ' V';

const divider: Drawing = (f) => {
  const { w } = size(f);
  const x = f.narrow ? 78 : 122;
  const load = x + (f.narrow ? 95 : 125);
  const y = f.narrow ? 21 : 30;
  const outputY = f.narrow ? 104 : 126;
  const bottom = f.narrow ? 176 : 236;
  const s = M.divider(f.value);
  const open = f.chapter === 0;
  const v = open ? 5 : s.output;
  const currentScale = f.narrow ? 26 : 40;
  return (
    <>
      <path
        d={`M${x} ${y + 20}V${y}H40V${bottom}H${x}V${bottom - 14}M${x} ${y + 46}V${outputY + 18}M${x} ${outputY + 43}V${bottom - 14}`}
        fill="none"
        stroke={ink}
        strokeWidth="2"
      />
      <rect
        x={28}
        y={(y + bottom) / 2 - 18}
        width="24"
        height="36"
        rx="5"
        fill={soft}
        stroke={rule}
      />
      {line(33, (y + bottom) / 2 - 5, 47, (y + bottom) / 2 - 5, teal, 2)}
      {line(37, (y + bottom) / 2 + 4, 43, (y + bottom) / 2 + 4, teal, 3)}
      {resistor(x, y + 20, 26, true)}
      {resistor(x, outputY + 18, 25, true)}
      {line(x, outputY, load, outputY, teal, 2)}
      {open ? (
        <>
          {line(load, outputY, load + 16, outputY + 22, rust, 2)}
          {probe(load, outputY)}
          {probe(load, outputY + 32, rule)}
        </>
      ) : (
        <>
          <path
            d={`M${load} ${outputY}V${outputY + 18}M${load} ${outputY + 43}V${bottom}H${x}`}
            stroke={gold}
            fill="none"
            strokeWidth={2}
          />
          {resistor(load, outputY + 18, 25, true, gold)}
        </>
      )}
      {arrow(x, y + 47, x, y + 47 + currentScale * (open ? 0.5 : s.totalMa), teal, 3)}
      {arrow(
        x,
        outputY + 45,
        x,
        outputY + 45 + currentScale * (open ? 0.5 : s.referenceMa),
        teal,
        3,
      )}
      {!open && arrow(load, outputY + 45, load, outputY + 45 + currentScale * s.loadMa, gold, 3)}
      {probe(x, outputY, teal, 6)}
      {label(f, x + 11, outputY - 12, '输出', 'Output', teal)}
      {label(f, load + 11, outputY + 39, '负载', 'Load', gold)}
      {bars(
        f,
        f.narrow ? 34 : 325,
        f.narrow ? 214 : 130,
        f.narrow ? w - 68 : 235,
        [
          { zh: '空载', en: 'Unloaded', value: 0.5, color: blue, readout: '5.00 V' },
          { zh: '当前', en: 'Now', value: v / 10, color: teal, readout: voltage(v) },
        ],
        f.narrow ? 54 : 69,
      )}
    </>
  );
};

const power: Drawing = (f) => {
  const { w, h } = size(f);
  const x = f.narrow ? 44 : 69,
    y = f.narrow ? 51 : 64,
    bw = w - 2 * x,
    bh = h - y - 88;
  const s = M.transferPower(f.value);
  const xAt = (ratio: number) => x + (bw * ratio) / 4;
  const yAt = (mw: number) => y + bh - (bh * mw) / 40;
  const ratio = samples(121, (t) => t * 4);
  return (
    <>
      <rect x={x} y={y} width={bw} height={bh} rx="13" fill={soft} />
      {[0, 10, 20, 30, 40].map((m) => (
        <g key={m}>
          {line(x, yAt(m), x + bw, yAt(m), rule, 1, '2 5')}
          {label(f, x - 8, yAt(m) + 5, String(m), String(m), ink, 'end', 17)}
        </g>
      ))}
      {curve(
        ratio.map(xAt),
        ratio.map((r) => yAt(M.transferPower(r).internalMw)),
        rust,
        2,
        '4 6',
      )}
      {curve(
        ratio.map(xAt),
        ratio.map((r) => yAt(M.transferPower(r).loadMw)),
        teal,
        4,
      )}
      {line(xAt(1), y + 10, xAt(1), y + bh, teal, 1.5, '3 5')}
      {line(xAt(f.value), yAt(s.loadMw), xAt(f.value), y + bh, gold, 2)}
      {probe(xAt(f.value), yAt(s.loadMw), gold, 7)}
      {label(f, x + 14, y - 12, '功率（mW）', 'Power (mW)')}
      {label(
        f,
        x + bw,
        y + bh + 27,
        '负载 ÷ 内阻',
        f.narrow ? 'Load / source R' : 'Load / source resistance',
        ink,
        'end',
      )}
      {label(f, xAt(1), y + bh + 26, '1', '1', teal, 'middle')}
      {label(f, x + bw - 10, yAt(29), '负载耗散', 'At the load', teal, 'end')}
      {label(
        f,
        x + bw - 10,
        yAt(20),
        '内阻耗散（虚线）',
        'In the source (dashed)',
        rust,
        'end',
        18,
      )}
    </>
  );
};

const dac: Drawing = (f) => {
  const { w, h } = size(f);
  const step = f.narrow ? 75 : 104,
    start = (w - 3 * step - 25) / 2;
  const y = f.narrow ? 93 : 104;
  const { bits, volts, output } = M.ladder(f.value);
  return (
    <>
      {line(start - 23, y, start, y, teal, 3)}
      {[0, 1, 2, 3].map((i) => {
        const x = start + i * step;
        return (
          <g key={i}>
            {i < 3 && (
              <>
                {line(x, y, x + 9, y, ink, 2)}
                {resistor(x + 9, y, step - 18, false)}
                {line(x + step - 9, y, x + step, y, ink, 2)}
              </>
            )}
            {line(x, y, x, y + 16, ink, 2)}
            {resistor(x, y + 16, 26, true, bits[i] ? teal : ink)}
            {line(x, y + 42, x, y + 56, bits[i] ? teal : ink, 2)}
            <rect
              x={x - 18}
              y={y + 58}
              width="36"
              height="34"
              rx="8"
              fill={bits[i] ? teal : soft}
            />
            {label(
              f,
              x,
              y + 81,
              String(bits[i]),
              String(bits[i]),
              bits[i] ? '#ffffff' : ink,
              'middle',
            )}
            {label(
              f,
              x,
              y + 119,
              String(volts[i]) + ' V',
              String(volts[i]) + ' V',
              bits[i] ? teal : ink,
              'middle',
              17,
            )}
            {probe(x, y, bits[i] ? teal : rule, 4)}
          </g>
        );
      })}
      {line(start + 3 * step, y, start + 3 * step + 32, y, ink, 2)}
      {resistor(start + 3 * step + 32, y, 33, true)}
      {line(start + 3 * step + 32, y + 33, start + 3 * step + 32, y + 43, ink, 2)}
      {line(start + 3 * step + 23, y + 43, start + 3 * step + 41, y + 43, ink, 2)}
      {line(start + 3 * step + 27, y + 48, start + 3 * step + 37, y + 48, ink, 2)}
      {label(f, 31, 44, '输出 ' + voltage(output), 'Output ' + voltage(output), teal)}
      {label(f, start + 0.5 * step, y - 14, 'R', 'R', ink, 'middle')}
      {label(f, start + 11, y + 36, '2R', '2R')}
      {bars(f, 35, h - 39, w - 70, [
        { zh: '各位贡献相加', en: 'Binary contributions added', value: output / 4, color: teal },
      ])}
    </>
  );
};

const rlc: Drawing = (f) => {
  const { w, h } = size(f),
    s = M.seriesRlc(f.value);
  const gX = f.narrow ? 41 : 307,
    gY = f.narrow ? 162 : 70,
    gW = w - gX - 35,
    gH = h - gY - 56;
  const x = (ratio: number) => gX + (gW * (ratio - 0.35)) / 2.45;
  const y = (value: number) => gY + gH * (1 - value);
  const freq = samples(197, (t) => 0.35 + 2.45 * t);
  const ox = f.narrow ? 91 : 90,
    oy = f.narrow ? 77 : 168,
    scale = f.narrow ? 7.1 : 14;
  return (
    <>
      {line(ox - 34, oy, ox + 145, oy, rule, 1.5, '3 5')}
      {line(ox, oy - 65, ox, oy + 64, rule, 1.5, '3 5')}
      {arrow(ox - 11, oy, ox - 11, oy - scale * s.inductive, teal, 3)}
      {arrow(ox + 11, oy, ox + 11, oy + scale * s.capacitive, rust, 3)}
      {label(f, ox - 22, oy - 14, '线圈', 'Coil', teal, 'end', 18)}
      {label(f, ox + 22, oy + 22, '电容', 'Capacitor', rust, 'start', 18)}
      {arrow(ox + 130, oy, ox + 130, oy - scale * s.net, gold, 3)}
      {label(f, ox + 141, oy - 6, '净电抗', 'Net', gold, 'start', 18)}
      <rect x={gX} y={gY} width={gW} height={gH} fill={soft} rx="11" />
      {line(x(1), gY, x(1), gY + gH, rule, 1.5, '3 5')}
      {curve(
        freq.map(x),
        freq.map((r) => y(M.seriesRlc(r).current)),
        teal,
        3.6,
      )}
      {probe(x(f.value), y(s.current), gold, 6)}
      {label(f, gX, gY - 11, '电流幅值', 'Current amplitude', teal, 'start', 18)}
      {label(f, x(1), gY + gH + 25, '谐振', 'Resonance', teal, 'middle', 18)}
      {label(f, gX + gW, gY + gH + 25, '频率 →', 'Frequency →', ink, 'end', 18)}
    </>
  );
};

const limiter: Drawing = (f) => {
  const { w, h } = size(f);
  const x = 33,
    y = f.narrow ? 103 : 157,
    bw = f.narrow ? w - 66 : 349,
    a = f.narrow ? 59 : 95;
  const t = samples(151, (r) => r);
  const xs = t.map((r) => x + r * bw);
  const trace = t.map((r) => Math.sin(r * 2 * Math.PI));
  const phase = 0.05 + f.progress * 0.9;
  const measurement = M.clampWave(Math.sin(phase * 2 * Math.PI), f.value);
  const sx = f.narrow ? 83 : 414;
  const node = sx + (f.narrow ? 111 : 65);
  const branch = node + (f.narrow ? 80 : 58);
  const sy = f.narrow ? 225 : 103;
  const ground = f.narrow ? 279 : 229;
  const diode = (px: number, negative: boolean) => {
    const midpoint = (sy + ground) / 2;
    const [tail, tip] = negative ? [midpoint + 8, midpoint - 4] : [midpoint - 8, midpoint + 4];
    const conducting = (negative ? -1 : 1) * measurement.resistorV > 0;
    const color = conducting ? gold : ink;
    return (
      <g>
        {line(px, sy, px, midpoint - 8, color, 2.2)}
        {line(px, midpoint + 8, px, ground, color, 2.2)}
        <path
          d={`M${px - 8} ${tail}L${px + 8} ${tail}L${px} ${tip}Z`}
          stroke={color}
          strokeWidth="1.8"
          fill={conducting ? gold : soft}
        />
        {line(px - 9, tip, px + 9, tip, color, 2.2)}
      </g>
    );
  };
  return (
    <>
      {line(x, y, x + bw, y, rule)}
      {[-1, 1].map((sign) => {
        const guides = y - a * sign * f.value;
        const v = (sign > 0 ? '+' : '−') + voltage(f.value);
        return (
          <g key={sign}>
            {line(x, guides, x + bw, guides, gold, 1.5, '3 5')}
            {label(
              f,
              sign > 0 ? x + bw - 16 : x + 16,
              guides + (sign < 0 && f.value < 0.5 ? 24 : -8),
              v,
              v,
              gold,
              sign > 0 ? 'end' : 'start',
              18,
            )}
          </g>
        );
      })}
      {curve(
        xs,
        trace.map((v) => y - a * v),
        blue,
        2.4,
        '4 5',
      )}
      {curve(
        xs,
        trace.map((v) => y - a * M.clampWave(v, f.value).output),
        teal,
        4,
      )}
      {trace
        .filter((_, i) => i % 3 === 0)
        .map((v, i) =>
          Math.abs(v) > f.value ? (
            <g key={i}>
              {line(
                xs[i * 3],
                y - a * v,
                xs[i * 3],
                y - a * M.clampWave(v, f.value).output,
                gold,
                1.4,
              )}
            </g>
          ) : null,
        )}
      {probe(x + bw * phase, y - a * measurement.output, gold, 5)}
      {label(f, x, f.narrow ? 190 : h - 39, '虚线 · 输入', 'Dashed · Input', blue)}
      {label(f, x + bw, f.narrow ? 190 : h - 39, '实线 · 输出', 'Solid · Output', teal, 'end')}
      {line(sx - 23, sy, sx, sy, blue, 2)}
      {resistor(sx, sy, 34, false, measurement.resistorV ? gold : ink)}
      {line(sx + 34, sy, branch + (f.narrow ? 22 : 12), sy, teal, 2)}
      {probe(node, sy, teal, 4)}
      {diode(node, false)}
      {diode(branch, true)}
      {line(node, ground, branch, ground, ink, 2)}
      {line(branch, ground, branch, ground + 4, ink, 1.6)}
      {line(branch - 11, ground + 4, branch + 11, ground + 4, ink, 1.6)}
      {line(branch - 7, ground + 8, branch + 7, ground + 8, ink, 1.6)}
      {label(f, sx + 14, sy - 9, 'R', 'R', ink, 'middle', 18)}
    </>
  );
};

const reflection: Drawing = (f) => {
  const { w, h } = size(f),
    x = 38,
    y = h / 2,
    bw = w - x * 2;
  const resistance = Math.round(f.value);
  const gamma = M.lineReflection(resistance);
  const amplitude = f.narrow ? 55 : 75;
  const time =
    f.chapter === 0 ? 0.12 + 0.65 * f.progress : f.chapter === 1 ? 0.77 + 0.68 * f.progress : 1.45;
  const xs = samples(121, (t) => t);
  const states = xs.map((s) => M.travelingPulse(s, time, gamma.voltage));
  return (
    <>
      <path
        d={`M${x - 8} ${y - 42} Q${x - 8} ${y - 49} ${x} ${y - 49}H${w - x}V${y + 49}H${x}Q${x - 8} ${y + 49} ${x - 8} ${y + 42}Z`}
        fill={soft}
      />
      {line(x, y, w - x, y, rule, 2)}
      {line(w - x, y - 54, w - x, y + 54, ink, 3)}
      {curve(
        xs.map((t) => x + t * bw),
        states.map((s) => y - amplitude * s.incident),
        blue,
        2.3,
        '5 6',
      )}
      {curve(
        xs.map((t) => x + t * bw),
        states.map((s) => y - amplitude * s.reflected),
        rust,
        2.3,
        '5 6',
      )}
      {curve(
        xs.map((t) => x + t * bw),
        states.map((s) => y - amplitude * (s.incident + s.reflected)),
        f.chapter === 0 ? blue : teal,
        3.2,
      )}
      {label(f, x, 40, '电压脉冲', 'Voltage pulse', teal)}
      {label(f, w - x, 40, resistance + ' Ω', resistance + ' Ω', ink, 'end')}
      {bars(f, x, h - 46, bw, [
        {
          zh: '负载吸收的能量比例',
          en: f.narrow ? 'Energy into load' : 'Energy delivered to the load',
          value: gamma.delivered,
          color: teal,
          readout: Math.round(gamma.delivered * 100) + '%',
        },
      ])}
    </>
  );
};

const skin: Drawing = (f) => {
  const { w, h } = size(f);
  const x = 33,
    y = 58,
    bw = w - 66,
    bh = h - 138;
  const depth = M.skinDepth(f.value),
    mark = Math.min(3, depth);
  const lineX = (d: number) => x + (d * bw) / 3;
  const lineY = (amplitude: number) => y + bh * (1 - amplitude);
  const s = samples(76, (t) => t * 3);
  return (
    <>
      <rect x={x} y={y} width={bw} height={bh} rx="10" fill={soft} />
      {s.slice(0, -1).map((d, i) => (
        <rect
          key={i}
          x={lineX(d)}
          y={y + 2}
          width={bw / 75 + 0.4}
          height={bh - 4}
          fill={teal}
          opacity={0.44 * M.skinField(d, f.value)}
        />
      ))}
      {line(x, y, x, y + bh, ink, 3)}
      {curve(
        s.map(lineX),
        s.map((d) => lineY(M.skinField(d, f.value))),
        teal,
        3,
      )}
      {line(lineX(mark), y + 4, lineX(mark), y + bh, gold, 2, '4 5')}
      {probe(lineX(mark), lineY(M.skinField(mark, f.value)), gold, 6)}
      {label(f, x, y - 16, '铜表面', 'Copper surface')}
      {label(
        f,
        x + bw,
        y - 16,
        f.value.toFixed(0) + ' kHz',
        f.value.toFixed(0) + ' kHz',
        teal,
        'end',
      )}
      {label(f, x, y + bh + 28, '向内的深度 →', 'Depth into copper →')}
      {label(
        f,
        x + bw,
        y + bh + 56,
        '趋肤深度 ' + depth.toFixed(3) + ' mm',
        'Skin depth ' + depth.toFixed(3) + ' mm',
        gold,
        'end',
        18,
      )}
    </>
  );
};

const common: Drawing = (f) => {
  const { w, h } = size(f);
  const showMean = f.chapter === 0;
  const x = 29,
    bw = w - 58,
    high = h * 0.29,
    low = h * 0.685;
  const phases = samples(145, (q) => q * 2 * Math.PI);
  const states = phases.map((phase) => M.differentialInput(phase, f.value));
  const xs = phases.map((phase) => x + (bw * phase) / (2 * Math.PI));
  const cursor = 0.08 + 0.82 * f.progress;
  const cx = x + bw * cursor;
  const sample = M.differentialInput(cursor * 2 * Math.PI, f.value);
  return (
    <>
      {line(x, high, w - x, high, rule)}
      {line(x, low, w - x, low, rule)}
      {curve(
        xs,
        states.map((s) => high - 68 * s.positive),
        blue,
        2.4,
      )}
      {curve(
        xs,
        states.map((s) => high - 68 * s.negative),
        gold,
        2.4,
        '4 5',
      )}
      {showMean ? (
        <>
          {curve(
            xs,
            states.map((s) => low - 68 * s.common),
            teal,
            3,
          )}
          {line(cx, high - 68 * sample.common, cx, low - 68 * sample.common, teal, 1.5, '3 5')}
          {probe(cx, high - 68 * sample.positive, blue, 4)}
          {probe(cx, high - 68 * sample.negative, gold, 4)}
          {probe(cx, low - 68 * sample.common)}
        </>
      ) : (
        <>
          {curve(
            xs,
            states.map((s) => low - 112 * s.difference),
            rule,
            2.6,
            '4 5',
          )}
          {curve(
            xs,
            states.map((s) => low - 112 * s.output),
            teal,
            3,
          )}
        </>
      )}
      {label(f, x, 30, '两路输入', 'The two inputs')}
      {label(f, w - x, 30, '接近的共模摆动', 'Shared motion', blue, 'end', 18)}
      {showMean
        ? label(f, w / 2, h - 25, '两路平均值 · 共模', 'Input mean · common mode', teal, 'middle')
        : label(f, x, h - 25, '折算到输入端的输出', 'Input-referred output', teal, 'start', 18)}
      {!showMean &&
        label(
          f,
          w - x,
          h - 25,
          f.value.toFixed(0) + ' dB',
          f.value.toFixed(0) + ' dB',
          gold,
          'end',
          18,
        )}
    </>
  );
};

const coax: Drawing = (f) => {
  const { w, h } = size(f);
  const cx = f.narrow ? 115 : 150,
    cy = f.narrow ? 102 : 168,
    u = f.narrow ? 12 : 17;
  const radius = f.value;
  const gx = f.narrow ? 38 : 351,
    gy = f.narrow ? 228 : 104,
    gW = w - gx - 35,
    gH = f.narrow ? 39 : 165;
  const xr = (r: number) => gx + (gW * r) / 8;
  const yr = (v: number) => gy + gH * (1 - v / 8.1);
  const rr = [0, 0.999, ...samples(85, (t) => 1 + t * (radius - 1)), radius + 0.001, 8];
  return (
    <>
      <circle cx={cx} cy={cy} r={u * radius + 6} fill={ink} />
      <circle cx={cx} cy={cy} r={u * radius} fill={soft} />
      {Array.from({ length: 8 }, (_, i) => {
        const angle = (i * Math.PI) / 4;
        const dx = Math.cos(angle),
          dy = Math.sin(angle);
        const rings = [0.07, 0.42, 0.74].map((q) => 1 + q * (radius - 1));
        const fieldScale = ((radius - 1) * u * 0.3) / M.coaxialField(rings[0], radius).field;
        return (
          <g key={i}>
            {rings.map((r) => {
              const start = r * u;
              const length = M.coaxialField(r, radius).field * fieldScale;
              return (
                <g key={r}>
                  {arrow(
                    cx + start * dx,
                    cy + start * dy,
                    cx + (start + length) * dx,
                    cy + (start + length) * dy,
                    teal,
                    1.8,
                    5,
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
      <circle cx={cx} cy={cy} r={u} fill={gold} />
      {label(f, cx + u * radius + 12, cy + 5, '外屏蔽', 'Shield', ink, 'start', 18)}
      {line(gx, gy, gx, gy + gH, rule)}
      {line(gx, gy + gH, gx + gW, gy + gH, rule)}
      {curve(
        rr.map(xr),
        rr.map((r) => yr(M.coaxialField(r, radius).field)),
        teal,
        3,
      )}
      {line(xr(radius), gy, xr(radius), gy + gH, ink, 1, '3 5')}
      {label(f, gx, gy - 14, '径向电场', 'Radial field', teal)}
      {label(f, gx + gW, gy + gH + 25, '半径 →', 'Radius →', ink, 'end', 17)}
      {!f.narrow && label(f, cx, h - 30, '截面', 'Cross-section', ink, 'middle', 18)}
    </>
  );
};

const guide: Drawing = (f) => {
  const { w, h } = size(f);
  const x = 34,
    y = f.narrow ? 60 : 70,
    bw = w - 68,
    bh = f.narrow ? 90 : 120;
  const s = M.rectangularGuide(f.value);
  const phase = Math.PI * f.progress * 4;
  const length = 2.1;
  const amplitude = (az: number) => Math.exp(-s.decay * az);
  const value = (az: number, across: number) =>
    Math.sin(Math.PI * across) * amplitude(az) * Math.cos(phase - s.axialWavenumber * az);
  // At a zero crossing the instantaneous field can vanish everywhere.
  // Plot the peak on the centerline at the same longitudinal scale.
  const baseline = h - 84;
  const peakHeight = baseline - (y + bh + 26);
  return (
    <>
      <rect x={x - 7} y={y - 8} width={bw + 14} height={bh + 16} rx="12" fill={deep} />
      {Array.from({ length: 22 }, (_, col) =>
        Array.from({ length: 10 }, (_, row) => {
          const e = value((length * (col + 0.5)) / 22, (row + 0.5) / 10);
          return (
            <rect
              key={`${col}-${row}`}
              x={x + (col * bw) / 22}
              y={y + (row * bh) / 10}
              width={bw / 22 + 0.2}
              height={bh / 10 + 0.2}
              fill={e >= 0 ? '#59d5c0' : '#f3a76b'}
              opacity={0.11 + 0.86 * Math.abs(e)}
            />
          );
        }),
      )}
      {line(x, y, x + bw, y, mint, 2)}
      {line(x, y + bh, x + bw, y + bh, mint, 2)}
      {line(x, baseline, x + bw, baseline)}
      {line(x, baseline - peakHeight, x, baseline)}
      {curve(
        samples(61, (t) => x + bw * t),
        samples(61, (t) => baseline - peakHeight * amplitude(length * t)),
        teal,
      )}
      {label(f, x, h - 53, '中心线振幅', 'Peak field', teal)}
      {label(
        f,
        x,
        y - 28,
        '频率 ÷ 截止频率 = ' + f.value.toFixed(2),
        'Frequency / cutoff = ' + f.value.toFixed(2),
        teal,
      )}
      {label(
        f,
        x,
        h - 23,
        s.propagates ? '向前传播' : f.value < 1 ? '沿程消退' : '轴向波数为零',
        s.propagates ? 'Propagating' : f.value < 1 ? 'Decaying' : 'At cutoff',
        teal,
      )}
      {arrow(w - 97, h - 59, w - 35, h - 59, ink)}
      {label(f, w - 34, h - 23, '轴向距离', 'Distance', ink, 'end', 17)}
    </>
  );
};

export const electricArt: Record<string, Drawing> = {
  'loaded-voltage-divider': divider,
  'load-power-transfer': power,
  'resistor-ladder-dac': dac,
  'series-rlc-resonance': rlc,
  'diode-wave-limiter': limiter,
  'cable-pulse-reflection': reflection,
  'conductor-skin-depth': skin,
  'common-mode-rejection': common,
  'coaxial-electric-field': coax,
  'rectangular-waveguide-cutoff': guide,
};
