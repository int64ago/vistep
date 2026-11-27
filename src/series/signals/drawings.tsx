import type { Drawing, Frame } from '../types';
import * as M from './models';

const ink = '#243f49',
  teal = '#237c80',
  pale = '#b6d3c9',
  rust = '#bc5538',
  paper = '#f7f6ef',
  line = '#bac5ba';
const choose = (f: Frame, zh: string, en: string) => (f.en ? en : zh);
const bounds = (f: Frame) => (f.narrow ? { w: 360, h: 300, p: 18 } : { w: 600, h: 360, p: 36 });
const label = (
  x: number,
  y: number,
  text: string,
  anchor: 'start' | 'middle' | 'end' = 'start',
  fill = ink,
  size = 19,
) => (
  <text
    x={x}
    y={y}
    textAnchor={anchor}
    fill={fill}
    fontFamily="inherit"
    fontSize={size}
    fontWeight={560}
  >
    {text}
  </text>
);
const segment = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color = line,
  sw = 1,
  dash?: string,
) => (
  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={sw} strokeDasharray={dash} />
);
function trace(
  values: number[],
  x: number,
  y: number,
  w: number,
  h: number,
  lo: number,
  hi: number,
  color: string,
  sw = 2.6,
) {
  const points = values
    .map(
      (v, i) =>
        (x + (w * i) / (values.length - 1)).toFixed(2) +
        ',' +
        (y + (h * (hi - v)) / (hi - lo)).toFixed(2),
    )
    .join(' ');
  return (
    <polyline
      points={points}
      fill="none"
      stroke={color}
      strokeWidth={sw}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  );
}
const follow = (x: number, y: number, color: string, r = 5) => (
  <circle cx={x} cy={y} r={r} fill={color} stroke={paper} strokeWidth={2} />
);
const frameLabel = (f: Frame, zh: string, en: string) => (f.cover ? null : choose(f, zh, en));
const labeled = (
  f: Frame,
  x: number,
  y: number,
  zh: string,
  en: string,
  anchor: 'start' | 'middle' | 'end' = 'start',
  color = ink,
) => {
  const s = frameLabel(f, zh, en);
  return s ? label(x, y, s, anchor, color) : null;
};
const gray = (level: number) => {
  const v = Math.round(M.clamp(level) * 255);
  return 'rgb(' + v + ',' + v + ',' + v + ')';
};
const rgb = (v: number[]) => 'rgb(' + v.map((x) => Math.round(x)).join(',') + ')';
type Rect = { x: number; y: number; w: number; h: number };
// One path per ink, rather than hundreds of isolated nodes. Contiguous rows share edges.
function mosaic(cols: number, rows: number, color: (x: number, y: number) => string, box: Rect) {
  const layers = new Map<string, string[]>();
  for (let y = 0; y < rows; y++) {
    let start = 0;
    while (start < cols) {
      const fill = color(start, y);
      let end = start + 1;
      while (end < cols && color(end, y) === fill) end++;
      if (fill !== 'none') {
        const path = layers.get(fill) ?? [];
        path.push('M' + start + ' ' + y + 'h' + (end - start) + 'v1h-' + (end - start) + 'z');
        layers.set(fill, path);
      }
      start = end;
    }
  }
  return (
    <svg
      x={box.x}
      y={box.y}
      width={box.w}
      height={box.h}
      viewBox={'0 0 ' + cols + ' ' + rows}
      preserveAspectRatio="none"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      {Array.from(layers, ([fill, d]) => (
        <path key={fill} fill={fill} d={d.join('')} />
      ))}
    </svg>
  );
}
function spectrum(f: Frame) {
  const { w, h, p } = bounds(f),
    a = M.spectrum(f.value, false),
    b = M.spectrum(f.value, true),
    n = a.bins.length;
  const base = h - 46,
    bh = f.narrow ? 108 : 148,
    plot = w - 2 * p;
  const by = (amp: number) =>
    base - bh * M.clamp((20 * Math.log10(Math.max(amp, 0.001)) + 60) / 60);
  const bars = (data: number[], color: string, offset: number) =>
    data.map((v, i) => (
      <path
        key={i}
        d={'M' + (p + (plot * (i + 0.5)) / n + offset) + ' ' + base + 'V' + by(v)}
        stroke={color}
        strokeWidth={f.narrow ? 3 : 5}
        strokeLinecap="round"
      />
    ));
  return (
    <>
      {labeled(f, p, 28, '截取的波形', 'Windowed waveform')}
      {label(w - p, 28, f.value.toFixed(2) + ' ×', 'end', teal)}
      {trace(a.wave, p, 42, plot, 52, -1, 1, teal)}
      {f.chapter >= 2 && trace(b.wave, p, 42, plot, 52, -1, 1, rust, 2)}
      {segment(p, base, w - p, base)}
      {labeled(f, p, base - bh - 10, '矩形窗', 'Rectangular', 'start', teal)}
      {f.chapter >= 2 && labeled(f, w - p, base - bh - 10, 'Hann 窗', 'Hann', 'end', rust)}
      {bars(a.bins, teal, -2)}
      {f.chapter >= 2 && bars(b.bins, rust, 2)}
      {labeled(f, p, h - 13, '频格 0', 'Bin 0')}
      {label(w - p, h - 13, '26', 'end')}
      {!f.cover && label(w / 2, h - 13, '−60 … 0 dB', 'middle')}
    </>
  );
}
function spectrogram(f: Frame) {
  const { w, h, p } = bounds(f),
    bins = M.spectrogram(f.value);
  const lx = p + 28,
    top = 50,
    pw = w - lx - p,
    ph = h - top - 50;
  const at = (x: number, y: number) => {
    const s = M.clamp((10 * Math.log10(Math.max(1e-8, bins[x][25 - y])) + 40) / 40);
    const t = Math.round(s * 28) / 28;
    return rgb([22 + 215 * t, 49 + 156 * t, 68 + 48 * t]);
  };
  const pos = (f.chapter === 0 ? M.clamp(f.progress) : 0.6) * 0.93 + 0.03;
  const mw = Math.max(5, (pw * f.value) / 235);
  return (
    <>
      {labeled(f, lx, 28, '频率 ↑', 'Frequency ↑')}
      {label(w - p, 28, 'N = ' + Math.round(f.value), 'end', teal)}
      {mosaic(47, 26, at, { x: lx, y: top, w: pw, h: ph })}
      {f.chapter === 0 ? (
        <rect x={lx + pw * pos - 2} y={top} width={4} height={ph} fill="#fff4ba" opacity=".72" />
      ) : (
        <path
          d={'M' + (lx + pw * pos - mw / 2) + ' ' + (top - 3) + 'v-8h' + mw + 'v8'}
          fill="none"
          stroke={rust}
          strokeWidth="2"
        />
      )}
      {label(lx - 6, top + 16, '25', 'end', ink, 16)}
      {label(lx - 6, top + ph, '0', 'end', ink, 16)}
      {labeled(f, lx, h - 16, '时间 →', 'Time →')}
      {labeled(f, w - p, h - 16, '亮：能量高', 'Bright = more power', 'end')}
    </>
  );
}
function correlation(f: Frame) {
  const { w, h, p } = bounds(f),
    lag = Math.round(f.value),
    m = M.correlation(lag),
    plot = w - 2 * p,
    base = h - 42,
    bh = f.narrow ? 80 : 114;
  return (
    <>
      {labeled(f, p, 26, '记录', 'Recording', 'start', teal)}
      {labeled(f, w - p, 26, '移动模板', 'Shifted probe', 'end', rust)}
      {segment(p, 80, w - p, 80)}
      {trace(m.echo, p, 36, plot, 95, -1, 1, teal, 3)}
      {trace(m.shifted, p, 36, plot, 95, -1, 1, rust, 2)}
      {labeled(f, p, base - bh - 10, '互相关', 'Correlation')}
      {label(w - p, base - bh - 10, 'τ = ' + lag, 'end', rust)}
      {trace(m.scores, p, base - bh, plot, bh, -1.6, 2.6, teal, 3)}
      {segment(p, base - bh + (bh * 2.6) / 4.2, w - p, base - bh + (bh * 2.6) / 4.2)}
      {follow(p + (plot * lag) / 26, base - bh + (bh * (2.6 - m.score)) / 4.2, rust, 7)}
      {labeled(f, p, h - 10, '延迟 0', 'Lag 0')}
      {label(w - p, h - 10, '26', 'end')}
    </>
  );
}
function comb(f: Frame) {
  const { w, h, p } = bounds(f),
    pw = w - 2 * p,
    freq = 250,
    { phase, gain } = M.comb(f.value, freq),
    base = h - 48,
    gh = f.narrow ? 84 : 115;
  const wave = (shift: number) => M.list(129, (i) => Math.sin((i * 4 * Math.PI) / 128 - shift));
  const x = p + (pw * freq) / 2000;
  return (
    <>
      {label(p, 26, '250 Hz')}
      {label(w - p, 26, f.value.toFixed(2) + ' ms', 'end', rust)}
      {trace(wave(0), p, 43, pw, 54, -1, 1, teal)}
      {trace(wave(phase), p, 43, pw, 54, -1, 1, rust, 2)}
      {labeled(f, p, base - gh - 12, '平均后的幅度增益', 'Amplitude gain after mixing')}
      {segment(p, base, w - p, base)}
      {trace(
        M.list(401, (i) => M.comb(f.value, 5 * i).gain),
        p,
        base - gh,
        pw,
        gh,
        0,
        1,
        teal,
        3,
      )}
      {segment(x, base - gh, x, base, rust, 1.4, '3 4')}
      {follow(x, base - gh * gain, rust, 6)}
      {label(p, h - 13, '0 Hz')}
      {label(w - p, h - 13, '2 kHz', 'end')}
    </>
  );
}
function median(f: Frame) {
  const { w, h, p } = bounds(f),
    r = Math.round(f.value),
    m = M.medianRow(r),
    pw = w - 2 * p;
  const bars = (a: number[], y: number, height: number, c: string) =>
    a.map((v, i) => (
      <rect
        key={i}
        x={p + (i * pw) / 65}
        y={y + height * (1 - v)}
        width={pw / 65 + 0.15}
        height={height * v}
        fill={c}
      />
    ));
  const y1 = 50,
    y2 = h * 0.58;
  const target = f.chapter < 2 ? 9 : 18;
  return (
    <>
      {labeled(f, p, 29, '原始扫描线', 'Input scanline')}
      {bars(m.row, y1, 65, teal)}
      <rect
        x={p + (pw * (target - r)) / 65}
        y={y1 - 2}
        width={(pw * (2 * r + 1)) / 65}
        height={70}
        fill="none"
        stroke={rust}
        strokeWidth={2.5}
      />
      {labeled(f, p, y2 - 11, '取邻域中值', 'Local median')}
      {label(w - p, y2 - 11, 2 * r + 1 + ' px', 'end', rust)}
      {bars(m.filtered, y2, h * 0.24, rust)}
      {segment(p, h - 25, w - p, h - 25)}
      {follow(p + ((target + 0.5) * pw) / 65, h - 25, teal, 4)}
    </>
  );
}
function histogramBar(image: number[], box: Rect, color: string) {
  const h = M.histogram(image);
  const compact = M.list(64, (i) => M.sum(h.slice(4 * i, 4 * i + 4)));
  const max = Math.max(...compact, 1);
  return (
    <>
      {segment(box.x, box.y + box.h, box.x + box.w, box.y + box.h)}
      {compact.map((v, i) => (
        <rect
          key={i}
          x={box.x + (box.w * i) / 64}
          y={box.y + box.h * (1 - v / max)}
          width={(box.w / 64) * 0.85}
          height={(box.h * v) / max}
          fill={color}
        />
      ))}
    </>
  );
}
function equalization(f: Frame) {
  const { w, h, p } = bounds(f),
    out = M.equalize(M.landscape, f.value / 100);
  const gap = f.narrow ? 12 : 26,
    bw = (w - 2 * p - gap) / 2,
    bh = (bw * 16) / 26,
    top = f.narrow ? 68 : 54;
  return (
    <>
      {[M.landscape, out].map((a, i) => {
        const x = p + i * (bw + gap);
        return (
          <g key={i}>
            {labeled(f, x, top - 15, i ? '映射后' : '原图', i ? 'Remapped' : 'Original')}
            {mosaic(M.width, M.height, (x, y) => gray(a[x + y * M.width] / 255), {
              x,
              y: top,
              w: bw,
              h: bh,
            })}
            {histogramBar(
              a,
              { x, y: top + bh + 22, w: bw, h: Math.min(58, h - top - bh - 76) },
              i ? rust : teal,
            )}
          </g>
        );
      })}
      {labeled(f, p, h - 15, '暗 → 亮', 'Dark → light')}
      {label(w - p, h - 15, Math.round(f.value) + '%', 'end', rust)}
    </>
  );
}
const thresh = M.otsu(M.beadImage);
function otsu(f: Frame) {
  const { w, h, p } = bounds(f),
    v = Math.round(f.value),
    bh = f.narrow ? 92 : 140,
    bw = (bh * 26) / 16,
    left = f.narrow ? p : 46,
    right = w - left - bw,
    top = 46;
  const pw = w - 2 * p,
    y = h - 92,
    hh = 50,
    max = Math.max(...thresh.scores);
  return (
    <>
      {labeled(f, p, 28, '灰度珠子', 'Gray beads')}
      {labeled(f, w - p, 28, '候选掩膜', 'Trial mask', 'end')}
      {mosaic(26, 16, (x, y) => gray(M.beadImage[x + 26 * y] / 255), {
        x: left,
        y: top,
        w: bw,
        h: bh,
      })}
      {mosaic(26, 16, (x, y) => (M.beadImage[x + 26 * y] > v ? '#e4b87c' : ink), {
        x: right,
        y: top,
        w: bw,
        h: bh,
      })}
      {labeled(f, p, y - 10, '分离分数', 'Separation score')}
      {label(w - p, y - 10, 't = ' + v, 'end', rust)}
      {trace(thresh.scores, p, y, pw, hh, 0, max, teal)}
      {segment(
        p + (pw * thresh.best) / 255,
        y,
        p + (pw * thresh.best) / 255,
        y + hh,
        teal,
        1.5,
        '3 4',
      )}
      {follow(p + (pw * v) / 255, y + hh * (1 - thresh.scores[v] / max), rust)}
      {label(p, h - 12, '0')}
      {label(w - p, h - 12, '255', 'end')}
    </>
  );
}
function components(f: Frame) {
  const { w, h, p } = bounds(f),
    diag = f.value >= 0.5,
    m = M.components(diag);
  const colors = ['#e3e9dd', '#23797d', '#d99656', '#6686a5', '#856783'];
  const cw = Math.min((w - p * 2) / 26, (h - 100) / 16),
    left = (w - cw * 26) / 2,
    top = 49;
  return (
    <>
      {labeled(f, p, 28, diag ? '八邻域' : '四邻域', diag ? '8-neighbor' : '4-neighbor')}
      {label(w - p, 28, choose(f, '区域 ', 'Regions ') + m.count, 'end', teal)}
      {mosaic(26, 16, (x, y) => colors[m.labels[y * 26 + x]], {
        x: left,
        y: top,
        w: cw * 26,
        h: cw * 16,
      })}
      {[6, 10].map((x, i) => {
        const y = i ? 7 : 6,
          sign = i ? -1 : 1;
        return (
          <g key={x}>
            {segment(
              left + (x + 0.5) * cw,
              top + (y + 0.5) * cw,
              left + (x + 1.5) * cw,
              top + (y + 0.5 + sign) * cw,
              diag ? '#fff6ce' : rust,
              2.5,
              diag ? undefined : '3 2',
            )}
          </g>
        );
      })}
      {labeled(f, w / 2, h - 17, '相同颜色可沿前景相连', 'Same color = reachable', 'middle')}
    </>
  );
}
function dither(f: Frame) {
  const { w, h, p } = bounds(f),
    tone = f.value / 100,
    on = (x: number, y: number) => M.dotOn(x, y, tone),
    count = M.bayer.filter((_, i) => on(i % 4, Math.floor(i / 4))).length;
  const tile = f.narrow ? 110 : 160,
    gap = f.narrow ? 18 : 32,
    x2 = p + tile + gap,
    w2 = w - p - x2,
    top = f.narrow ? 80 : 62;
  const hh = f.narrow ? 133 : 200;
  return (
    <>
      {labeled(f, p, top - 20, '一块网屏', 'One tile')}
      {labeled(f, x2, top - 20, '重复铺印', 'Repeated tiles')}
      {M.bayer.map((_, i) => {
        const x = i % 4,
          y = Math.floor(i / 4);
        return (
          <rect
            key={i}
            x={p + (x * tile) / 4 + 1}
            y={top + (y * tile) / 4 + 1}
            width={tile / 4 - 2}
            height={tile / 4 - 2}
            rx="2"
            fill={on(x, y) ? '#fffdf4' : ink}
            stroke="#819488"
          />
        );
      })}
      {mosaic(48, 40, (x, y) => (on(x, y) ? '#fffdf4' : ink), { x: x2, y: top, w: w2, h: hh })}
      {label(p, top + tile + 36, count + ' / 16', 'start', teal)}
      {label(w - p, h - 18, Math.round(f.value) + '%', 'end', rust)}
    </>
  );
}
const warm = [205, 104, 60],
  cool = [42, 137, 142],
  backdrop = [235, 230, 211];
function compositing(f: Frame) {
  const { w, h, p } = bounds(f),
    a = f.value / 100,
    card = f.narrow ? 145 : 220,
    top = f.narrow ? 73 : 65,
    left = (w - 2 * card - (f.narrow ? 16 : 34)) / 2;
  const make = (warmFront: boolean, i: number) => {
    const x = left + i * (w - 2 * left - card),
      size = card;
    const blended = warmFront
      ? M.sourceOver(warm, M.sourceOver(cool, backdrop, 0.65), a)
      : M.sourceOver(cool, M.sourceOver(warm, backdrop, a), 0.65);
    const layers = [
      <circle
        key="c"
        cx={x + size * 0.4}
        cy={top + size * 0.43}
        r={size * 0.27}
        fill={rgb(cool)}
        opacity={0.65}
      />,
      <rect
        key="w"
        x={x + size * 0.37}
        y={top + size * 0.3}
        width={size * 0.42}
        height={size * 0.45}
        rx={size * 0.05}
        fill={rgb(warm)}
        opacity={a}
      />,
    ];
    return (
      <g key={i}>
        {labeled(
          f,
          x + size / 2,
          top - 16,
          warmFront ? '暖色在前' : '青色在前',
          warmFront ? 'Warm in front' : 'Teal in front',
          'middle',
        )}
        <rect x={x} y={top} width={size} height={size} rx={8} fill={rgb(backdrop)} />
        {warmFront ? layers : layers.reverse()}
        <circle
          cx={x + size * 0.49}
          cy={top + size * 0.48}
          r={5}
          fill="none"
          stroke="#fff9e7"
          strokeWidth={1.5}
        />
        <rect
          x={x + size * 0.16}
          y={top + size * 0.81}
          width={size * 0.68}
          height={size * 0.11}
          rx={size * 0.04}
          fill={rgb(blended)}
        />
      </g>
    );
  };
  return (
    <>
      {make(true, 0)}
      {make(false, 1)}
      {label(w / 2, h - 19, 'α = ' + a.toFixed(2), 'middle', rust)}
    </>
  );
}
function linearLight(f: Frame) {
  const { w, h, p } = bounds(f),
    u = f.value / 100,
    ph = f.narrow ? 39 : 48,
    pw = w - 2 * p,
    top = f.narrow ? 61 : 76;
  const stripe = (linear: boolean, y: number) => {
    const get = (t: number) => (linear ? M.encodeSRGB(t) : t);
    const v = get(u),
      x = p + pw * u;
    return (
      <g>
        {labeled(
          f,
          p,
          y - 11,
          linear ? '在线性光强中混合' : '在编码值中混合',
          linear ? 'Mix light intensities' : 'Mix sRGB codes',
        )}
        {label(w - p, y - 11, '' + Math.round(v * 255), 'end', rust)}
        {mosaic(128, 1, (x) => gray(get(x / 127)), { x: p, y, w: pw, h: ph })}
        <path d={'M' + (x - 5) + ' ' + (y + ph + 10) + 'l5 -8 5 8z'} fill={rust} />
      </g>
    );
  };
  return (
    <>
      {stripe(false, top)}
      {stripe(true, top + ph + 65)}
      {label(
        w / 2,
        h - 14,
        choose(f, '白光 ', 'White ') + Math.round(f.value) + '%',
        'middle',
        teal,
      )}
    </>
  );
}
function bilinear(f: Frame) {
  const { w, h, p } = bounds(f),
    u = f.value / 100,
    m = M.bilinear(u, u),
    size = f.narrow ? 173 : 224,
    left = f.narrow ? 32 : 71,
    top = (h - size) / 2,
    rx = f.narrow ? 238 : 361;
  return (
    <>
      {mosaic(30, 30, (x, y) => gray(M.bilinear(x / 29, y / 29).value), {
        x: left,
        y: top,
        w: size,
        h: size,
      })}
      {segment(left, top + size * u, left + size, top + size * u, '#74bbb3', 1.8, '3 4')}
      {segment(left + size * u, top, left + size * u, top + size, '#74bbb3', 1.8, '3 4')}
      {[0.08, 0.94, 0.73, 0.2].map((v, i) => (
        <circle
          key={i}
          cx={left + (i % 2) * size}
          cy={top + Math.floor(i / 2) * size}
          r={7}
          fill={gray(v)}
          stroke={teal}
          strokeWidth={2}
        />
      ))}
      <circle
        cx={left + size * u}
        cy={top + size * u}
        r={6}
        fill={gray(m.value)}
        stroke={rust}
        strokeWidth={3}
      />
      {labeled(f, rx, top - 7, '角点权重', 'Weights')}
      {m.weights.map((weight, i) => (
        <g key={i}>
          {label(rx, top + 33 + 34 * i, 'ABCD'[i])}
          {segment(rx + 24, top + 27 + 34 * i, w - p, top + 27 + 34 * i, line, 5)}
          {segment(
            rx + 24,
            top + 27 + 34 * i,
            rx + 24 + (w - p - rx - 24) * weight,
            top + 27 + 34 * i,
            teal,
            5,
          )}
        </g>
      ))}
      {['A', 'B', 'C', 'D'].map((name, i) => (
        <g key={name}>
          {label(
            left + (i % 2) * size,
            top + Math.floor(i / 2) * (size + 43) - 14,
            name,
            'middle',
            ink,
            17,
          )}
        </g>
      ))}
      {label(rx, top + size, Math.round(m.value * 255) + ' / 255', 'start', rust, 17)}
    </>
  );
}
function sobel(f: Frame) {
  const { w, h, p } = bounds(f),
    m = M.sobel(f.value),
    gap = f.narrow ? 16 : 28,
    rectW = f.narrow ? 137 : 178,
    rectH = (rectW * 16) / 26;
  const x1 = (w - 2 * rectW - gap) / 2,
    x2 = x1 + rectW + gap,
    y1 = f.narrow ? 36 : 34,
    y2 = f.narrow ? 168 : 202;
  const groups = [
    [choose(f, '原图', 'Input'), m.field],
    [choose(f, '水平梯度', 'Horizontal'), m.gx],
    [choose(f, '垂直梯度', 'Vertical'), m.gy],
    [choose(f, '合成幅值', 'Magnitude'), m.gx.map((v, i) => Math.hypot(v, m.gy[i]))],
  ] as const;
  return (
    <>
      {groups.map(([name, a], i) => {
        const x = i % 2 ? x2 : x1,
          y = i < 2 ? y1 : y2;
        return (
          <g key={name}>
            {!f.cover && label(x, y - 8, name)}
            {mosaic(
              26,
              16,
              (x, y) => {
                const t = M.clamp(a[x + 26 * y]);
                return i === 0
                  ? gray(0.17 + 0.68 * t)
                  : rgb([33 + 206 * t, 59 + 133 * t, 65 + 27 * t]);
              },
              { x, y, w: rectW, h: rectH },
            )}
          </g>
        );
      })}
      {label(w - p, h - 9, Math.round(f.value) + '°', 'end', teal, 17)}
    </>
  );
}
function sharpen(f: Frame) {
  const { w, h, p } = bounds(f),
    m = M.unsharp(f.value),
    pw = w - 2 * p,
    h1 = f.narrow ? 38 : 51,
    top = 42,
    gy = top + h1 + 51,
    gh = h - gy - 44;
  const strip = (a: number[], y: number) =>
    mosaic(a.length, 1, (i) => gray(a[i]), { x: p, y, w: pw, h: h1 });
  return (
    <>
      {labeled(f, p, 27, '亮度边界', 'Intensity boundary')}
      {label(w - p, 27, 'k = ' + f.value.toFixed(2), 'end', rust)}
      {strip(m.output, top)}
      {labeled(f, p, gy - 10, '原始 / 模糊', 'Source / blur', 'start', teal)}
      {labeled(f, w - p, gy - 10, '加回细节', 'Boosted', 'end', rust)}
      {trace(m.smooth, p, gy, pw, gh, 0.05, 0.92, '#879182', 2)}
      {trace(m.input, p, gy, pw, gh, 0.05, 0.92, teal, 2)}
      {trace(m.output, p, gy, pw, gh, 0.05, 0.92, rust, 2.8)}
      {segment(p, h - 34, w - p, h - 34)}
      {labeled(f, w - p, h - 10, '像素位置 →', 'Pixel position →', 'end')}
    </>
  );
}
function quantization(f: Frame) {
  const { w, h, p } = bounds(f),
    b = Math.round(f.value),
    levels = 2 ** b,
    pw = w - 2 * p,
    y = 59,
    ph = h - 126;
  const signal = (t: number) => 0.84 * Math.sin(Math.PI * (3 * t + 0.08));
  const place = (v: number) => y + (ph * (1 - v)) / 2;
  const data = M.list(49, (i) => signal(i / 48));
  return (
    <>
      {labeled(f, p, 29, '原始幅度', 'Original amplitude', 'start', teal)}
      {label(w - p, 29, b + ' bit', 'end', rust)}
      {levels <= 16 &&
        M.list(levels, (k) => (
          <g key={k}>
            {segment(
              p,
              place((2 * k) / (levels - 1) - 1),
              w - p,
              place((2 * k) / (levels - 1) - 1),
              line,
              1,
              '3 5',
            )}
          </g>
        ))}
      {trace(
        M.list(145, (i) => signal(i / 144)),
        p,
        y,
        pw,
        ph,
        -1,
        1,
        teal,
      )}
      {data.map((v, i) => {
        const q = M.quantize(v, b),
          x = p + (pw * i) / 48;
        return (
          <g key={i}>
            {segment(x, place(v), x, place(q), rust, 1.5)}
            <circle cx={x} cy={place(q)} r={f.narrow ? 2.2 : 3} fill={rust} />
          </g>
        );
      })}
      {labeled(f, p, h - 28, '49 个固定时刻', '49 fixed sample times')}
      {label(w - p, h - 28, levels + choose(f, ' 级', ' levels'), 'end', rust)}
    </>
  );
}
function compression(f: Frame) {
  const { w, h } = bounds(f),
    size = f.narrow ? 190 : 235,
    left = f.narrow ? 58 : 111,
    top = f.narrow ? 47 : 48,
    scale = (db: number) => ((db + 42) / 42) * size;
  const val = -6,
    out = M.compress(val, f.value),
    x = (db: number) => left + scale(db),
    y = (db: number) => top + size - scale(db);
  return (
    <>
      {labeled(f, left, top - 17, '输出 dBFS', 'Output dBFS')}
      {label(w - 16, top - 17, f.value.toFixed(1) + ' : 1', 'end', rust)}
      {[-36, -18, 0].map((db) => (
        <g key={db}>
          {segment(left, y(db), left + size, y(db), line, 1, '3 4')}
          {label(left - 9, y(db) + 5, String(db), 'end', ink, 16)}
          {label(x(db), top + size + 22, String(db), 'middle', ink, 16)}
        </g>
      ))}
      <path d={'M' + left + ' ' + top + 'v' + size + 'h' + size} fill="none" stroke={ink} />
      {segment(left, top + size, left + size, top, line, 1.4)}
      {trace(
        M.list(43, (i) => M.compress(i - 42, f.value)),
        left,
        top,
        size,
        size,
        -42,
        0,
        teal,
        3.5,
      )}
      {segment(x(val), top + size, x(val), y(out), rust, 1.5, '4 3')}
      {follow(x(val), y(out), rust, 7)}
      {label(left + size + 8, y(out) + 5, out.toFixed(1), 'start', rust, 17)}
      {labeled(f, left + size, h - 14, '输入 dBFS', 'Input dBFS', 'end')}
    </>
  );
}
function erosion(f: Frame) {
  const { w, h, p } = bounds(f),
    r = Math.round(f.value),
    out = M.erode(r);
  const cell = Math.min((w - 2 * p) / 26, (h - 95) / 16),
    left = (w - cell * 26) / 2,
    top = 46;
  const mid = 13,
    cy = 8;
  return (
    <>
      {labeled(f, p, 29, '可保留的中心', 'Surviving centers')}
      {label(w - p, 29, r * 2 + 1 + ' × ' + (r * 2 + 1), 'end', rust)}
      {mosaic(26, 16, (x, y) => (out[y * 26 + x] ? teal : M.ink(x, y) ? pale : '#e8eadf'), {
        x: left,
        y: top,
        w: 26 * cell,
        h: 16 * cell,
      })}
      <rect
        x={left + (mid - r) * cell}
        y={top + (cy - r) * cell}
        width={(r * 2 + 1) * cell}
        height={(r * 2 + 1) * cell}
        fill="none"
        stroke={rust}
        strokeWidth="2.8"
      />
      {follow(left + (mid + 0.5) * cell, top + (cy + 0.5) * cell, rust, 3.2)}
      {labeled(
        f,
        w / 2,
        h - 13,
        '探针中心固定在桥身',
        'The probe is centered on the bridge',
        'middle',
      )}
    </>
  );
}
export const drawings: Record<string, Drawing> = {
  'spectral-leakage': spectrum,
  'chirp-spectrogram': spectrogram,
  'echo-correlation': correlation,
  'delay-comb-filter': comb,
  'median-denoising': median,
  'histogram-equalization': equalization,
  'otsu-threshold': otsu,
  'pixel-connectivity': components,
  'ordered-dithering': dither,
  'alpha-compositing': compositing,
  'linear-light-blending': linearLight,
  'bilinear-resampling': bilinear,
  'sobel-edges': sobel,
  'unsharp-masking': sharpen,
  'pcm-quantization': quantization,
  'dynamic-compression': compression,
  'image-erosion': erosion,
};
