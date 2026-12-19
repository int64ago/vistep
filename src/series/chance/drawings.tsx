import type { ReactNode } from 'react';
import type { Drawing, Frame } from '../types';
import * as m from './models';

const ink = '#243e46',
  teal = '#267873',
  mint = '#bcd8c6',
  gold = '#ce8737',
  pale = '#f4dfad',
  gray = '#a1b1a9',
  soft = '#e3e8df',
  paper = '#fffdf5',
  rust = '#a94e3b';
const palette = [teal, gold, '#6379a1', '#aa6d87', '#7e8651', '#ba6549'];
const wOf = (f: Frame) => (f.narrow ? 360 : 600);
const hOf = (f: Frame) => (f.narrow ? 300 : 360);
const l = (f: Frame, zh: string, en: string) => (f.en ? en : zh);
const pc = (v: number) => (v * 100).toFixed(1) + '%';
const fmt = (v: number) => Number(v.toFixed(2)).toString();
function txt(
  x: number,
  y: number,
  content: ReactNode,
  opts: { fill?: string; size?: number; anchor?: 'start' | 'middle' | 'end'; weight?: number } = {},
) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={opts.anchor ?? 'middle'}
      fontSize={opts.size ?? 20}
      fill={opts.fill ?? ink}
      fontWeight={opts.weight ?? 500}
    >
      {content}
    </text>
  );
}
function line(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color = gray,
  width = 1.5,
  dash?: string,
) {
  return (
    <line
      x1={x1}
      x2={x2}
      y1={y1}
      y2={y2}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeDasharray={dash}
    />
  );
}
function rect(x: number, y: number, w: number, h: number, fill: string, rx = 0) {
  return <rect x={x} y={y} width={Math.max(0, w)} height={Math.max(0, h)} fill={fill} rx={rx} />;
}
function dot(x: number, y: number, r: number, fill: string, stroke?: string) {
  return (
    <circle
      cx={x}
      cy={y}
      r={r}
      fill={fill}
      stroke={stroke}
      strokeWidth={stroke ? 1.5 : undefined}
    />
  );
}
function footer(f: Frame, content: ReactNode) {
  return f.cover
    ? null
    : txt(wOf(f) / 2, hOf(f) - 15, content, { size: f.narrow ? 19 : 22, weight: 650 });
}
const birthday: Drawing = (f) => {
  const a = m.birthday(f.value),
    w = wOf(f),
    h = hOf(f),
    cx = w / 2,
    cy = f.narrow ? 108 : 133,
    radius = f.narrow ? 77 : 98;
  const seats = m
    .sequence(a.count)
    .map((i) => [
      cx + radius * Math.sin((2 * Math.PI * i) / a.count),
      cy - radius * Math.cos((2 * Math.PI * i) / a.count),
    ]);
  const [x, y] = seats[a.count - 1],
    barX = f.narrow ? 32 : 74,
    bw = w - 2 * barX,
    by = h - 70;
  return (
    <>
      {dot(cx, cy, radius + 11, 'none', soft)}
      {dot(cx, cy, radius - 12, '#e8ede2')}
      {seats.slice(0, -1).map(([px, py], i) => (
        <g key={i}>{line(x, y, px, py, teal, a.count > 26 ? 0.65 : 1.4)}</g>
      ))}
      {seats.map(([px, py], i) => (
        <g key={i}>{dot(px, py, i === a.count - 1 ? 6 : 3.7, i === a.count - 1 ? gold : ink)}</g>
      ))}
      {dot(cx, cy, 26, '#e8ede2')}
      {txt(cx, cy + 9, a.count, { size: 31, weight: 700 })}
      {rect(barX, by, bw, 12, soft, 6)}
      {rect(barX, by, bw * a.match, 12, teal, 6)}
      {line(cx, by - 4, cx, by + 15, gold, 2)}
      {txt(barX, by - 9, l(f, '至少一对', 'Any match'), { anchor: 'start', size: 19 })}
      {txt(barX + bw, by - 9, pc(a.match), { anchor: 'end', size: 19, weight: 700 })}
      {footer(f, l(f, a.pairs + ' 对', a.pairs === 1 ? '1 pair' : a.pairs + ' pairs'))}
    </>
  );
};
function motif(i: number, x: number, y: number, s: number, color: string) {
  const angle = i + 3;
  if (i === 0) return dot(x, y, s, color);
  return (
    <polygon
      points={m
        .sequence(angle)
        .map((k) =>
          [
            x + s * Math.sin((2 * Math.PI * k) / angle),
            y - s * Math.cos((2 * Math.PI * k) / angle),
          ].join(','),
        )
        .join(' ')}
      fill={color}
    />
  );
}
const coupons: Drawing = (f) => {
  const a = m.coupons(6, f.value),
    w = wOf(f),
    h = hOf(f),
    left = f.narrow ? 22 : 38,
    slot = f.narrow ? 42 : 63,
    gap = f.narrow ? 9 : 13,
    by = f.narrow ? 61 : 75;
  const ww = 6 * slot + 5 * gap,
    sx = (w - ww) / 2,
    base = h - 63,
    maxH = f.narrow ? 78 : 102;
  return (
    <>
      {rect(sx - 8, by - 10, ww + 16, slot + 20, '#dce6d8', 10)}
      {m.sequence(6).map((i) => (
        <g key={i}>
          {rect(sx + i * (slot + gap), by, slot, slot, i < a.collected ? paper : '#ccd7c9', 6)}
          {motif(
            i,
            sx + i * (slot + gap) + slot / 2,
            by + slot / 2,
            slot * 0.27,
            i < a.collected ? palette[i] : '#b1c0ae',
          )}
          {rect(
            sx + i * (slot + gap),
            base - (maxH * a.stages[i]) / 6,
            slot,
            (maxH * a.stages[i]) / 6,
            i === a.collected ? gold : teal,
            4,
          )}
          {txt(
            sx + i * (slot + gap) + slot / 2,
            base - (maxH * a.stages[i]) / 6 - 7,
            fmt(a.stages[i]),
            { size: f.narrow ? 19 : 20 },
          )}
        </g>
      ))}
      {txt(left, by - 22, l(f, '集卡册', 'Album'), { anchor: 'start', size: 19 })}
      {txt(w - left, by - 22, a.collected + ' / 6', { anchor: 'end', size: 19 })}
      {line(sx, base, sx + ww, base)}
      {footer(
        f,
        a.collected === a.types
          ? l(
              f,
              '集齐平均需要 ' + fmt(a.total) + ' 包',
              'Mean to complete · ' + fmt(a.total) + ' packs',
            )
          : l(f, '下一包中新款 ' + pc(a.fresh), 'Next pack is new · ' + pc(a.fresh)),
      )}
    </>
  );
};
const doors: Drawing = (f) => {
  const n = m.doors(f.value, 0).count,
    w = wOf(f),
    h = hOf(f),
    cw = Math.min((w - 64) / n, f.narrow ? 52 : 66),
    rh = Math.min((h - 103) / n, f.narrow ? 44 : 56),
    x0 = (w - n * cw) / 2,
    y0 = 48;
  const reveal = f.chapter === 0 ? 0 : f.chapter === 1 ? Math.min(1, f.progress * 1.9) : 1;
  return (
    <>
      {m.sequence(n).map((i) => (
        <g key={i}>
          {txt(x0 + cw * (i + 0.5), 30, (i === 0 ? '• ' : '') + (i + 1), {
            size: 19,
            fill: i === 0 ? teal : ink,
          })}
        </g>
      ))}
      {m.sequence(n).map((i) => {
        const a = m.doors(n, i);
        return (
          <g key={i}>
            {m.sequence(n).map((j) => {
              const faded = a.opened.includes(j) ? 1 - reveal * 0.8 : 1;
              return (
                <g key={j} opacity={faded}>
                  {rect(
                    x0 + j * cw + 3,
                    y0 + i * rh,
                    cw - 6,
                    rh - 3,
                    j === 0 ? mint : j === a.other && reveal > 0.5 ? pale : soft,
                    4,
                  )}
                  {i === j
                    ? dot(
                        x0 + (j + 0.5) * cw,
                        y0 + (i + 0.48) * rh,
                        Math.max(4, Math.min(cw, rh) * 0.19),
                        gold,
                        ink,
                      )
                    : line(
                        x0 + (j + 0.5) * cw - 2,
                        y0 + (i + 0.48) * rh,
                        x0 + (j + 0.5) * cw + 2,
                        y0 + (i + 0.48) * rh,
                        gray,
                        2,
                      )}
                </g>
              );
            })}
          </g>
        );
      })}
      {footer(
        f,
        f.chapter === 0
          ? l(f, '• 门一为初选', '• Door one is the first pick')
          : l(
              f,
              '坚持 1/' + n + '　换门 ' + (n - 1) + '/' + n,
              'Stay 1/' + n + '    Switch ' + (n - 1) + '/' + n,
            ),
      )}
    </>
  );
};
const hats: Drawing = (f) => {
  const n = Math.round(f.value),
    count = m.hats(n, 0).total;
  const rank = Math.min(count - 1, Math.floor((f.chapter === 0 ? f.progress : 0.62) * count)),
    a = m.hats(n, rank),
    w = wOf(f),
    h = hOf(f);
  const spread = Math.min(w - 58, (n - 1) * (f.narrow ? 55 : 72)),
    p = (i: number) => (n === 1 ? w / 2 : (w - spread) / 2 + (spread * i) / (n - 1));
  const top = f.narrow ? 66 : 78,
    bottom = h - 96;
  return (
    <>
      {a.destinations.map((j, i) => (
        <path
          key={i}
          d={
            'M ' +
            p(i) +
            ' ' +
            (top + 12) +
            ' C ' +
            p(i) +
            ' ' +
            (top + 68) +
            ' ' +
            p(j) +
            ' ' +
            (bottom - 62) +
            ' ' +
            p(j) +
            ' ' +
            (bottom - 13)
          }
          fill="none"
          stroke={j === i ? gold : palette[i % 6]}
          strokeWidth={j === i ? 4 : 2.5}
          opacity=".85"
        />
      ))}
      {a.destinations.map((_, i) => (
        <g key={i}>
          {rect(p(i) - 13, top - 14, 26, 17, ink, 5)}
          {rect(p(i) - 18, top + 1, 36, 5, ink, 2)}
          {txt(p(i), top - 21, i + 1, { size: 19 })}
          {dot(p(i), bottom, 14, paper, teal)}
          {txt(p(i), bottom + 6, i + 1, { size: 19, weight: 700 })}
        </g>
      ))}
      {footer(
        f,
        l(f, '全部拿错  ' + a.avoid + ' / ' + a.total, 'All miss  ' + a.avoid + ' / ' + a.total),
      )}
    </>
  );
};
const dice: Drawing = (f) => {
  const a = m.dice(f.value),
    w = wOf(f),
    h = hOf(f),
    size = f.narrow ? 31 : 39,
    x0 = (w - 6 * size) / 2 + 10,
    y0 = f.narrow ? 39 : 44;
  return (
    <>
      {m.sequence(6).map((i) => (
        <g key={i}>
          {txt(x0 + (i + 0.5) * size, y0 - 7, i + 1, { size: 19 })}
          {txt(x0 - 11, y0 + (i + 0.68) * size, i + 1, { size: 19 })}
        </g>
      ))}
      {a.cells.map((q, i) => (
        <g key={i}>
          {rect(
            x0 + (q.a - 1) * size,
            y0 + (q.b - 1) * size,
            size - 2,
            size - 2,
            q.match ? teal : soft,
            5,
          )}
          {dot(
            x0 + (q.a - 0.5) * size - 1,
            y0 + (q.b - 0.5) * size - 1,
            q.match ? 4 : 1.7,
            q.match ? pale : gray,
          )}
        </g>
      ))}
      {txt(w / 2, y0 + 6 * size + 24, l(f, '点数和 ', 'Sum ') + a.total, { size: 20 })}
      {footer(f, l(f, '可行组合  ', 'Outcomes  ') + a.ways + ' / 36')}
    </>
  );
};
const urn: Drawing = (f) => {
  const a = m.urn(f.value),
    w = wOf(f),
    h = hOf(f);
  const left = f.narrow ? 34 : 63,
    bw = w - 2 * left,
    base = h - 67,
    maxH = f.narrow ? 83 : 112;
  const ballGap = f.narrow ? 23 : 30,
    x0 = (w - 11 * ballGap) / 2;
  return (
    <>
      {rect(x0 - 16, 36, 11 * ballGap + 32, 39, '#e0e7db', 20)}
      {m.sequence(12).map((i) => (
        <g key={i}>
          {dot(
            x0 + i * ballGap,
            55,
            f.narrow ? 9 : 11,
            i < a.red ? teal : paper,
            i < a.red ? teal : gray,
          )}
        </g>
      ))}
      {txt(w / 2, 106, l(f, '抽四颗，记录标记球数', 'Draw four · count marked balls'), {
        size: f.narrow ? 19 : 21,
      })}
      {a.pmf.map((v, i) => {
        const cx = left + ((i + 0.5) * bw) / 5;
        return (
          <g key={i}>
            {rect(cx - bw / 18, base - v * maxH, bw / 9, v * maxH, teal, 4)}
            {v === 0
              ? line(cx - 4, base, cx + 4, base, gray, 2)
              : dot(cx, base - v * maxH, 3, gold)}
            {txt(cx, base + 21, i, { size: 19 })}
            {v > 0.001 &&
              txt(cx, base - v * maxH - 8, Math.round(v * 100) + '%', { size: f.narrow ? 19 : 20 })}
          </g>
        );
      })}
      {footer(f, l(f, '标记库存  ', 'Marked stock  ') + a.red + ' / 12')}
    </>
  );
};
const inspection: Drawing = (f) => {
  const a = m.inspection(f.value),
    w = wOf(f),
    h = hOf(f),
    left = f.narrow ? 30 : 58,
    right = w - left,
    bottom = h - 87,
    yUnit = (bottom - 40) / 24;
  const x = (t: number) => left + ((right - left) * t) / a.cycle,
    y = (v: number) => bottom - v * yUnit;
  const segs = [
    [0, a.short, teal],
    [a.short, a.long, gold],
  ] as const;
  return (
    <>
      {segs.map(([s, g, c]) => (
        <g key={s}>
          <path
            d={'M ' + x(s) + ' ' + bottom + ' V ' + y(g) + ' L ' + x(s + g) + ' ' + bottom + ' Z'}
            fill={c}
            opacity=".25"
          />
          {line(x(s), y(g), x(s + g), bottom, c, 3.2)}
          {line(x(s), bottom, x(s), y(g), c, 2)}
          {txt((x(s) + x(s + g)) / 2, bottom + 24, g + ' min', { size: 19 })}
        </g>
      ))}
      {line(left, bottom, right, bottom, ink)}
      {line(left, y(a.wait), right, y(a.wait), rust, 2, '7 5')}
      {txt(right, y(a.wait) - 7, fmt(a.wait) + ' min', {
        anchor: 'end',
        fill: rust,
        size: 19,
        weight: 700,
      })}
      {footer(f, l(f, '落在长段  ', 'Long-gap share  ') + pc(a.longShare))}
    </>
  );
};
const absorbed: Drawing = (f) => {
  const t =
    f.chapter === 0
      ? Math.round(8 * f.progress)
      : f.chapter === 1
        ? Math.round(8 + 72 * f.progress)
        : 80;
  const a = m.absorbed(f.value, t),
    w = wOf(f),
    h = hOf(f),
    left = f.narrow ? 24 : 42,
    bw = w - 2 * left,
    cw = bw / 9,
    base = h - 85,
    maxH = base - 55;
  return (
    <>
      {a.mass.map((v, i) => {
        const cx = left + (i + 0.5) * cw;
        return (
          <g key={i}>
            {rect(
              cx - cw * 0.39,
              base - maxH * v,
              cw * 0.78,
              maxH * v,
              i === 0 || i === 8 ? gold : teal,
              4,
            )}
            {rect(cx - cw * 0.45, base + 4, cw * 0.9, 27, i === a.position ? mint : soft, 4)}
            {txt(cx, base + 24, i, { size: 19 })}
            {(i === 0 || i === 8) &&
              txt(cx, base - maxH * v - 8, Math.round(v * 100) + '%', { size: 19, fill: ink })}
          </g>
        );
      })}
      {txt(w / 2, 32, l(f, '步数  ', 'Step  ') + a.steps, { size: 20 })}
      {footer(f, l(f, '最终到右端  ', 'Eventually at 8  ') + pc(a.upper))}
    </>
  );
};
const leading: Drawing = (f) => {
  const a = m.leading(f.value),
    w = wOf(f),
    h = hOf(f),
    left = f.narrow ? 24 : 52,
    bw = w - 2 * left;
  const start = (d: number) => left + bw * Math.log10(d),
    log = (a.count - 1) * Math.log10(2),
    loc = left + bw * (log - Math.floor(log));
  const top = 55,
    base = h - 67,
    maxH = f.narrow ? 110 : 143,
    maxP = Math.max(0.4, ...a.bins.map((v) => v / a.count));
  return (
    <>
      {m.sequence(9).map((i) => {
        const width = start(i + 2) - start(i + 1);
        return (
          <g key={i}>
            {rect(
              start(i + 1),
              top,
              width - 1,
              24,
              i === a.digit - 1 ? gold : i % 2 ? mint : teal,
              2,
            )}
          </g>
        );
      })}
      <path d={'M ' + loc + ' ' + (top - 2) + ' l -5 -9 h 10 Z'} fill={ink} />
      {txt(w / 2, top - 18, l(f, '当前首位  ', 'Current digit  ') + a.digit, { size: 19 })}
      {a.bins.map((v, i) => {
        const col = bw / 9,
          x = left + (i + 0.5) * col,
          hh = (v / a.count / maxP) * maxH,
          eh = (a.expected[i] / maxP) * maxH;
        return (
          <g key={i}>
            {rect(x - col * 0.32, base - hh, col * 0.64, hh, i === a.digit - 1 ? gold : teal, 3)}
            {line(x - col * 0.39, base - eh, x + col * 0.39, base - eh, ink, 2)}
            {txt(x, base + 21, i + 1, { size: 19 })}
          </g>
        );
      })}
      {footer(f, l(f, '已统计 ', 'Powers counted  ') + a.count)}
    </>
  );
};
const simpson: Drawing = (f) => {
  const a = m.simpson(f.value),
    w = wOf(f),
    h = hOf(f),
    x0 = f.narrow ? 39 : 66,
    bw = w - x0 - (f.narrow ? 34 : 64),
    height = f.narrow ? 53 : 68,
    ys = f.narrow ? [76, 198] : [87, 222];
  return (
    <>
      {txt(w / 2, 33, l(f, '容易件  /  难件', 'Easy work  /  hard work'), { size: 20 })}
      {a.groups.map((gs, i) => {
        let offset = 0;
        return (
          <g key={i}>
            {txt(x0 - 9, ys[i] + height * 0.57, i === 0 ? 'A' : 'B', {
              anchor: 'end',
              weight: 700,
            })}
            {gs.map(({ n, rate }, j) => {
              const xpos = x0 + offset;
              const wid = (bw * n) / 100;
              offset += wid;
              return (
                <g key={j}>
                  {rect(xpos, ys[i], wid, height, j ? pale : mint)}
                  {rect(xpos, ys[i] + height * (1 - rate), wid, height * rate, j ? gold : teal)}
                  {txt(xpos + wid / 2, ys[i] - 6, Math.round(rate * 100) + '%', { size: 19 })}
                </g>
              );
            })}
            {txt(w / 2, ys[i] + height + 22, l(f, '合并 ', 'Pooled ') + pc(a.pooled[i]), {
              size: 19,
              weight: 650,
            })}
          </g>
        );
      })}
    </>
  );
};
const centers: Drawing = (f) => {
  const a = m.centers(f.value),
    w = wOf(f),
    h = hOf(f),
    margin = f.narrow ? 29 : 50,
    axisY = f.narrow ? 141 : 170;
  const x = (v: number) => margin + ((w - 2 * margin) * v) / 24;
  const radius = Math.min(8, (x(1) - x(0) - 2.5) / 2);
  const bw = (w - 2 * margin) / 7;
  const ranks = new Map<number, number>();
  return (
    <>
      {line(x(0), axisY, x(24), axisY, ink, 2)}
      {m.sequence(7).map((i) => (
        <g key={i}>
          {line(x(i * 4), axisY, x(i * 4), axisY + 6)}
          {txt(x(i * 4), axisY + 34, i * 4, { size: 19 })}
        </g>
      ))}
      {a.values.map((v, i) => {
        const rank = ranks.get(v) ?? 0;
        ranks.set(v, rank + 1);
        const y = axisY - radius - 2 - rank * (2 * radius + 3);
        return <g key={i}>{dot(x(v), y, radius, i === 6 ? gold : teal, ink)}</g>;
      })}
      <path d={'M ' + x(a.mean) + ' ' + (axisY + 1) + ' l -8 13 h 16 Z'} fill={rust} />
      {txt(w / 2, 37, l(f, '平均数  ', 'Mean  ') + fmt(a.mean), { weight: 700, fill: rust })}
      {a.ordered.map((v, i) => (
        <g key={i}>
          {rect(margin + i * bw, axisY + 48, bw - 3, 35, i === 3 ? teal : soft, 4)}
          {txt(margin + (i + 0.5) * bw - 1, axisY + 73, v, {
            fill: i === 3 ? paper : ink,
            size: 21,
          })}
        </g>
      ))}
      {footer(f, l(f, '中位数  ', 'Median  ') + a.median)}
    </>
  );
};
const residuals: Drawing = (f) => {
  const a = m.residuals(f.value),
    w = wOf(f),
    h = hOf(f),
    x = (v: number) => w / 2 + v * (f.narrow ? 59 : 99);
  const centerY = f.narrow ? 107 : 136,
    yScale = f.narrow ? 19 : 24,
    y = (v: number) => centerY - v * yScale,
    base = h - 55;
  return (
    <>
      {line(x(-2.4), y(0), x(2.4), y(0), gray, 1, '4 5')}
      {line(x(0), y(-4.05), x(0), y(4.05), gray, 1, '4 5')}
      {line(x(-2.04), y(a.intercept - 2.04 * a.m), x(2.04), y(a.intercept + 2.04 * a.m), ink, 2.5)}
      {a.rows.map((r, i) => {
        const cx = x(r.x),
          side = Math.abs(r.error) * (f.narrow ? 7 : 10);
        return (
          <g key={i}>
            {line(cx, y(r.y), cx, y(r.fitted), palette[i], 3)}
            {dot(cx, y(r.fitted), 3, ink)}
            {dot(cx, y(r.y), 6, palette[i], ink)}
            {rect(cx - side / 2, base - side, side, side, palette[i], 1)}
          </g>
        );
      })}
      {line(x(-2.35), base, x(2.35), base, gray)}
      {footer(f, l(f, '平方和  ', 'Squared error  ') + fmt(a.sse))}
    </>
  );
};
const pearson: Drawing = (f) => {
  const a = m.pearson(f.value),
    w = wOf(f),
    h = hOf(f),
    left = f.narrow ? 34 : 60,
    span = w - 2 * left;
  const x = (u: number) => left + ((u + 1) * span) / 2,
    y = (u: number) => (f.narrow ? 162 : 200) - u * (f.narrow ? 62 : 78),
    base = h - 79;
  const points = a.xs.map((v, i) => [x(v), y(a.ys[i])]);
  return (
    <>
      {line(left, y(a.ym), w - left, y(a.ym), gray, 1.5, '5 4')}
      {line(w / 2, 32, w / 2, y(-0.3), gray, 1.5, '5 4')}
      <polyline
        points={points.map((p) => p.join(',')).join(' ')}
        fill="none"
        stroke={mint}
        strokeWidth="3"
      />
      {points.map(([px, py], i) => (
        <g key={i}>{dot(px, py, 5.5, a.products[i] >= 0 ? teal : rust)}</g>
      ))}
      {line(left - 8, base, w - left + 8, base, gray)}
      {a.products.map((v, i) => {
        const bar = v * (f.narrow ? 18 : 23);
        return (
          <g key={i}>
            {rect(
              x(a.xs[i]) - 6,
              base - Math.max(0, bar),
              12,
              Math.abs(bar),
              v >= 0 ? teal : rust,
              2,
            )}
          </g>
        );
      })}
      {footer(f, 'r = ' + (Math.abs(a.r) < 1e-9 ? '0.00' : a.r.toFixed(2)))}
    </>
  );
};
const lorenz: Drawing = (f) => {
  const a = m.lorenz(f.value),
    w = wOf(f),
    h = hOf(f),
    side = f.narrow ? 167 : 207,
    left = f.narrow ? 48 : 78,
    base = h - 74;
  const x = (u: number) => left + side * u,
    y = (u: number) => base - side * u;
  const points = a.cumulative.map((v, i) => x(i / 5) + ',' + y(v)).join(' ');
  const barLeft = x(1) + (f.narrow ? 20 : 51),
    right = w - (f.narrow ? 15 : 39),
    ww = right - barLeft - 54;
  return (
    <>
      {line(x(0), y(0), x(1), y(0))}
      {line(x(0), y(0), x(0), y(1))}
      <polygon points={points} fill={pale} />
      {line(x(0), y(0), x(1), y(1), gray, 2, '5 4')}
      <polyline points={points} fill="none" stroke={teal} strokeWidth="3" />
      {a.cumulative.map((v, i) => (
        <g key={i}>{dot(x(i / 5), y(v), i === 4 ? 5 : 3, i === 4 ? gold : teal)}</g>
      ))}
      {txt(x(0), base + 23, '0', { size: 19 })}
      {txt(x(1), base + 23, '100%', { size: 19 })}
      {txt(x(0), y(1) - 9, '100%', { size: 19 })}
      {txt((barLeft + right) / 2, y(1) - 9, l(f, '持有量', 'Holdings'), { size: 19 })}
      {a.amounts.map((v, i) => {
        const yy = y(1) + (i * side) / 5 + 6;
        return (
          <g key={i}>
            {rect(barLeft, yy, ww, side / 6, soft, 4)}
            {rect(barLeft, yy, (ww * v) / 50, side / 6, i === 4 ? gold : teal, 4)}
            {txt(right, yy + side / 9 + 2, fmt(v), { anchor: 'end', size: 19 })}
          </g>
        );
      })}
      {footer(f, l(f, '基尼系数  ', 'Gini  ') + a.gini.toFixed(2))}
    </>
  );
};
const empirical: Drawing = (f) => {
  const a = m.empirical(f.value),
    w = wOf(f),
    h = hOf(f),
    left = f.narrow ? 29 : 49,
    base = h - 92;
  const x = (u: number) => left + ((w - 2 * left) * u) / 10,
    y = (p: number) => base - p * (f.narrow ? 146 : 185);
  const d =
    'M ' + x(0) + ' ' + y(0) + ' ' + a.levels.map((v, i) => 'H ' + x(i) + ' V ' + y(v)).join(' ');
  const stacks = new Map<number, number>();
  return (
    <>
      {line(x(0), base, x(10), base, gray)}
      {line(x(0), y(1), x(10), y(1), soft, 1, '5 5')}
      <path d={d} fill="none" stroke={teal} strokeWidth="3.5" strokeLinejoin="round" />
      {line(x(a.at), y(1) - 14, x(a.at), base + 38, gold, 2.5, '6 4')}
      {dot(x(a.at), y(a.pass / 10), 6, gold, ink)}
      {a.data.map((v, i) => {
        const level = stacks.get(v) ?? 0;
        stacks.set(v, level + 1);
        return <g key={i}>{dot(x(v), base + 12 + level * 12, 4.5, v <= a.at ? teal : gray)}</g>;
      })}
      {txt(x(0), y(1) - 9, '1', { size: 19 })}
      {txt(x(0), base - 8, '0', { size: 19 })}
      {footer(f, '≤ ' + fmt(a.at) + '     ·     ' + a.pass + ' / 10')}
    </>
  );
};
const bootstrap: Drawing = (f) => {
  const a = m.bootstrap(f.value),
    w = wOf(f),
    h = hOf(f),
    left = f.narrow ? 35 : 58,
    row1 = 44,
    row2 = f.narrow ? 113 : 133,
    base = h - 61;
  const x = (i: number) => left + ((w - 2 * left) * i) / 5;
  const y1 = row1 + 15,
    y2 = row2 - 16,
    max = Math.max(...a.bins, 1);
  const chartX = left,
    chartW = w - 2 * left,
    bw = chartW / 17,
    maxH = f.narrow ? 64 : 92;
  return (
    <>
      {a.last.indices.map((i, j) => (
        <path
          key={j}
          d={
            'M ' +
            x(i) +
            ' ' +
            y1 +
            ' C ' +
            x(i) +
            ' ' +
            (y1 + 25) +
            ' ' +
            x(j) +
            ' ' +
            (y2 - 25) +
            ' ' +
            x(j) +
            ' ' +
            y2
          }
          fill="none"
          stroke={palette[i]}
          strokeWidth="2"
          opacity=".8"
        />
      ))}
      {a.sample.map((v, i) => (
        <g key={i}>
          {dot(x(i), row1, 14, paper, palette[i])}
          {txt(x(i), row1 + 6, v, { size: 19 })}
          {rect(x(i) - 15, row2 - 14, 30, 28, pale, 6)}
          {txt(x(i), row2 + 6, a.sample[a.last.indices[i]], { size: 19 })}
        </g>
      ))}
      {txt(w / 2, row2 + 39, l(f, '本轮均值  ', 'Latest mean  ') + fmt(a.last.avg), { size: 19 })}
      {a.bins.map((v, i) => (
        <g key={i}>
          {rect(
            chartX + i * bw + 1,
            base - (maxH * v) / max,
            bw - 2,
            (maxH * v) / max,
            i === Math.min(16, Math.floor((a.last.avg - 2) * 2)) ? gold : teal,
            2,
          )}
        </g>
      ))}
      {line(chartX, base, chartX + chartW, base)}
      {txt(chartX, base + 18, '2', { anchor: 'start', size: 19 })}
      {txt(chartX + chartW, base + 18, '10', { anchor: 'end', size: 19 })}
      {footer(f, l(f, '样本组数  ', 'Resamples  ') + a.count)}
    </>
  );
};

export const drawings: Record<string, Drawing> = {
  'birthday-collision': birthday,
  'coupon-collector': coupons,
  'monty-hall': doors,
  'hat-derangements': hats,
  'dice-sums': dice,
  'finite-urn': urn,
  'inspection-paradox': inspection,
  'absorbing-walk': absorbed,
  'leading-digits': leading,
  'simpson-reversal': simpson,
  'mean-and-median': centers,
  'residual-squares': residuals,
  'pearson-correlation': pearson,
  'lorenz-curve': lorenz,
  'empirical-cdf': empirical,
  'bootstrap-means': bootstrap,
};
