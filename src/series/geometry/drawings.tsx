import type { ReactNode } from 'react';
import type { Drawing, Frame } from '../types';
import {
  bezierControls,
  casteljau,
  chordProducts,
  cloud,
  coast,
  cycloid,
  dissection,
  distance,
  foldHeight,
  foot,
  gasket,
  globe,
  hull,
  inverse,
  measureLattice,
  mix,
  parabolaPoint,
  polar,
  reuleaux,
  seededDisk,
  simplifyReport,
  survey,
  tau,
  triangleCenters,
  turn,
} from './model';
import type { Point } from './model';

const ink = '#243e44',
  blue = '#286c76',
  teal = '#2f8680',
  light = '#afc6ba',
  gold = '#b86932',
  soft = '#d4a05b',
  faint = '#c9d2c9',
  paper = '#f8f6ef';
const line = (a: Point, b: Point, color = ink, width = 1.6, dash?: string) => (
  <line
    x1={a[0]}
    y1={a[1]}
    x2={b[0]}
    y2={b[1]}
    stroke={color}
    strokeWidth={width}
    strokeDasharray={dash}
    strokeLinecap="round"
  />
);
const dot = (p: Point, color = teal, r = 3.7, rim = paper) => (
  <circle cx={p[0]} cy={p[1]} r={r} fill={color} stroke={rim} strokeWidth={1.3} />
);
const ring = (p: Point, r: number, color: string, fill = 'none', dash?: string) => (
  <circle
    cx={p[0]}
    cy={p[1]}
    r={r}
    fill={fill}
    stroke={color}
    strokeWidth={1.4}
    strokeDasharray={dash}
  />
);
const path = (pts: Point[], color = ink, width = 2, fill = 'none', close = false) => (
  <path
    d={pts.map((p, i) => (i ? 'L' : 'M') + p.join(' ')).join(' ') + (close ? ' Z' : '')}
    stroke={color}
    strokeWidth={width}
    fill={fill}
    strokeLinejoin="round"
    strokeLinecap="round"
  />
);
const tag = (p: Point, text: string, color = ink, anchor: 'start' | 'middle' | 'end' = 'start') => (
  <text
    x={p[0]}
    y={p[1]}
    textAnchor={anchor}
    fill={color}
    fontSize="20"
    fontWeight="550"
    stroke={paper}
    strokeWidth="3"
    paintOrder="stroke"
  >
    {text}
  </text>
);
const sample = (n: number, fn: (t: number) => Point) =>
  Array.from({ length: n + 1 }, (_, i) => fn(i / n));
const signed = (n: number) => Number(n.toFixed(2)).toString();
const coord =
  (origin: Point, s: number) =>
  (p: Point): Point => [origin[0] + p[0] * s, origin[1] - p[1] * s];
const points = (pts: Point[], fn: (p: Point, i: number) => ReactNode) =>
  pts.map((p, i) => <g key={i}>{fn(p, i)}</g>);
function plate(f: Frame, figure: ReactNode, readout: string) {
  const w = f.narrow ? 360 : 600,
    h = f.narrow ? 300 : 360;
  const scale = f.narrow ? 0.96 : 1.47;
  const y = f.narrow ? 23 : 4;
  return (
    <g>
      <g transform={`translate(${(w - 360 * scale) / 2} ${y}) scale(${scale})`}>{figure}</g>
      {!f.cover && (
        <text
          x={w / 2}
          y={h - (f.narrow ? 17 : 12)}
          textAnchor="middle"
          fill={ink}
          fontSize={f.narrow ? 19 : 22}
          fontWeight="570"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {readout}
        </text>
      )}
    </g>
  );
}

const bezier: Drawing = (f) => {
  const t = f.value,
    layers = casteljau(bezierControls, t),
    tip = layers[3][0];
  return plate(
    f,
    <>
      {path(bezierControls, faint, 1.6)}
      {points(bezierControls, (p) => dot(p, ink, 3.7))}
      {path(layers[1], teal, 1.8)}
      {points(layers[1], (p) => dot(p, teal))}
      {f.chapter > 0 && (
        <>
          {path(layers[2], gold, 2)}
          {points(layers[2], (p) => dot(p, gold))}
        </>
      )}
      {path(
        sample(55, (k) => casteljau(bezierControls, k * t)[3][0]),
        ink,
        3.1,
      )}
      {dot(tip, soft, 6)}
    </>,
    `t = ${t.toFixed(2)}`,
  );
};
const inversion: Drawing = (f) => {
  const O: Point = [164, 107],
    P: Point = [0.68, f.value],
    q = inverse(P, 1)!,
    m = coord(O, 47),
    z = m([0, 0]),
    p = m(P),
    image = m(q);
  return plate(
    f,
    <>
      {/* Opposing guides keep the two labels legible even at a fixed point. */}
      {line([105, p[1]], p, blue, 1, '3 5')}
      {line(image, [249, image[1]], gold, 1, '3 5')}
      {ring(z, 47, faint)}
      {ring(m([1 / 1.36, 0]), 47 / 1.36, gold)}
      {line(m([0.68, -2.12]), m([0.68, 2.12]), blue, 2)}
      {line(z, m([P[0] * 1.12, P[1] * 1.12]), ink, 1, '4 3')}
      {line(z, image, gold, 2.4)}
      {dot(z, ink, 3)}
      {dot(p, blue, 5)}
      {dot(image, gold, 5)}
      {dot([z[0] - 22, z[1]], paper, 11)}
      {tag([z[0] - 22, z[1] + 7], 'O', ink, 'middle')}
      {tag([98, p[1] + 7], 'P', blue, 'end')}
      {tag([256, image[1] + 7], 'P′', gold)}
    </>,
    `OP × OP′ = ${(Math.hypot(...P) * Math.hypot(...q)).toFixed(2)}`,
  );
};
const shoelace: Drawing = (f) => {
  const n = Math.round(f.value),
    m = coord([66, 190], 32),
    o = m([0, 0]);
  const parts = survey.map((v, i) => turn([0, 0], v, survey[(i + 1) % 5]) / 2);
  return plate(
    f,
    <>
      {path(survey.map(m), ink, 2.6, '#e7ede3', true)}
      {survey.slice(0, n).map((p, i) => (
        <g key={i} opacity={i === n - 1 ? 0.69 : 0.22}>
          {path(
            [o, m(p), m(survey[(i + 1) % 5])],
            parts[i] > 0 ? blue : gold,
            1.3,
            parts[i] > 0 ? '#6fa9a6' : '#e3a66a',
            true,
          )}
        </g>
      ))}
      {path(survey.map(m), ink, 2, 'none', true)}
      {points(survey.map(m), (p) => dot(p, ink, 3))}
      {dot(o, gold)}
      {tag([o[0] - 5, o[1] + 19], 'O', gold)}
    </>,
    `${f.en ? 'Signed sum' : '有向面积和'}  ${signed(parts.slice(0, n).reduce((a, b) => a + b, 0))}`,
  );
};
const pick: Drawing = (f) => {
  const model = measureLattice(Math.round(f.value)),
    m = coord([47, 193], 27);
  return plate(
    f,
    <>
      {Array.from({ length: 10 }, (_, i) => (
        <g key={i}>
          {line(m([i, 0]), m([i, 6]), faint, 0.7)}
          {i < 7 && line(m([0, i]), m([9, i]), faint, 0.7)}
        </g>
      ))}
      {path(model.polygon.map(m), teal, 2, '#dbe9dd', true)}
      {model.grid.map(({ point, kind }) => (
        <g key={point.join()}>
          {kind === 'inside'
            ? dot(m(point), teal, 4.3)
            : kind === 'edge'
              ? ring(m(point), 4.1, ink, paper)
              : dot(m(point), '#9eaaa3', 1.6, 'none')}
        </g>
      ))}
    </>,
    `${model.interior} + ${model.boundary}/2 − 1 = ${signed(model.area)}`,
  );
};
const euler: Drawing = (f) => {
  const a: Point = [-1.9, -0.9],
    b: Point = [1.9, -0.9],
    c: Point = [f.value, 1.65];
  const m = coord([174, 111], 41),
    { o, g, h } = triangleCenters(a, b, c)!;
  return plate(
    f,
    <>
      {ring(m(o), distance(a, o) * 41, faint)}
      {path([a, b, c].map(m), ink, 2, '#e4eee3', true)}
      {f.chapter === 0 && (
        <>
          {points([a, b, c], (p, i) => (
            <>
              {line(m(o), m(p), blue, 1.4, '4 3')}
              {line(m(o), m(mix(p, [b, c, a][i], 0.5)), gold, 1.2)}
              {dot(m(p), ink, 3)}
            </>
          ))}
          {tag([m(a)[0] - 8, m(a)[1] + 13], 'A', ink, 'end')}
          {tag([m(b)[0] + 8, m(b)[1] + 13], 'B')}
          {tag([m(c)[0], m(c)[1] - 10], 'C', ink, 'middle')}
        </>
      )}
      {f.chapter === 1 && (
        <>
          {line(m(c), m(mix(a, b, 0.5)), teal, 1.4, '4 3')}
          {line(m(a), m(mix(c, b, 0.5)), teal, 1.4, '4 3')}
          {line(m(c), m(foot(c, a, b)), gold, 1.4, '4 3')}
          {line(m(a), m(foot(a, c, b)), gold, 1.4, '4 3')}
        </>
      )}
      {f.chapter > 1 && line(m(mix(o, h, -0.25)), m(mix(o, h, 1.25)), blue, 2)}
      {line([78, m(o)[1] - 12], m(o), blue, 1.1)}
      {tag([74, m(o)[1] - 6], 'O', blue, 'end')}
      {dot(m(o), blue)}
      {f.chapter > 0 && (
        <>
          {line([m(g)[0] + 24, 160], m(g), teal, 1.1)}
          {line([m(h)[0] + 12, 72], m(h), gold, 1.1)}
          {dot(m(g), teal)}
          {tag([m(g)[0] + 27, 178], 'G', teal, 'middle')}
          {dot(m(h), gold)}
          {tag([m(h)[0] + 12, 67], 'H', gold, 'middle')}
        </>
      )}
    </>,
    f.chapter === 0
      ? `OA = OB = OC = ${distance(a, o).toFixed(2)}`
      : f.chapter === 1
        ? 'G · H'
        : `OG : GH = 1 : ${signed(distance(g, h) / distance(o, g))}`,
  );
};
const rolling: Drawing = (f) => {
  const theta = f.value * tau,
    r = 32,
    ground = 159,
    center: Point = [54 + r * theta, ground - r],
    m = (p: Point): Point => [54 + p[0], ground - p[1]],
    p = m(cycloid(r, theta));
  return plate(
    f,
    <>
      {line([12, ground], [330, ground], ink, 1.5)}
      {Array.from({ length: 18 }, (_, i) => (
        <g key={i}>{line([17 + i * 18, ground + 7], [25 + i * 18, ground], faint, 0.9)}</g>
      ))}
      {ring(center, r, blue, '#dce8de')}
      {ring(center, r - 4, light)}
      {line(center, p, ink, 2.2)}
      {path(
        sample(64, (t) => m(cycloid(r, t * theta))),
        gold,
        3,
      )}
      {dot(center, ink, 3)}
      {dot(p, gold, 5.5)}
      {line([54, ground + 22], [54 + tau * r, ground + 22], light, 1)}
      {tag([54 + (tau * r) / 2, ground + 42], '2πr', ink, 'middle')}
    </>,
    `${f.en ? 'Height' : '离地高度'}  ${cycloid(1, theta)[1].toFixed(2)} r`,
  );
};
const pythagoras: Drawing = (f) => {
  const a = f.value,
    b = 3,
    { size, triangles, vertices } = dissection(a, b);
  const m = (p: Point): Point => [94 + (p[0] * 164) / size, 32 + (p[1] * 164) / size];
  return plate(
    f,
    <>
      {triangles.map((t, i) => (
        <g key={i}>
          {path(t.map(m), paper, 1.4, ['#619590', '#85a898', '#6b9489', '#9eb6a6'][i], true)}
        </g>
      ))}
      {path(vertices.map(m), gold, 2.4, '#f2dbb3', true)}
      {tag([176, 122], 'c²', ink, 'middle')}
      {tag([94 + (82 * a) / size, 24], 'a', teal, 'middle')}
      {tag([94 + (164 * (a + b / 2)) / size, 24], 'b', ink, 'middle')}
    </>,
    `${signed(a * a)} + 9 = ${signed(a * a + 9)}`,
  );
};
const sieve: Drawing = (f) => {
  const n = Math.round(f.value),
    tri: Point[] = [
      [180, 14],
      [72, 201],
      [288, 201],
    ],
    triangles = gasket(tri, n);
  return plate(
    f,
    <>
      {path(tri, 'none', 0, '#ebe1c9', true)}
      {triangles.map((t, i) => (
        <g key={i}>{path(t, 'none', 0, i === 0 ? gold : teal, true)}</g>
      ))}
    </>,
    `${3 ** n} ${f.en ? (n === 0 ? 'piece' : 'pieces') : '块'}  ·  ${(100 * 0.75 ** n).toFixed(1)}%`,
  );
};
const convex: Drawing = (f) => {
  const n = Math.round(f.value),
    active = cloud.slice(0, n),
    boundary = hull(active),
    m = coord([35, 200], 34);
  return plate(
    f,
    <>
      {points(cloud.map(m), (p) => ring(p, 3.4, faint))}
      {path(boundary.map(m), teal, 2.6, '#dce9db', true)}
      {points(active.map(m), (p, i) => dot(p, i === n - 1 ? gold : ink, i === n - 1 ? 5.8 : 3.7))}
      {ring(m(active.at(-1)!), 10, gold, 'none', '2 3')}
    </>,
    `${f.en ? 'Points' : '输入点'}  ${n}   ·   ${f.en ? 'Hull vertices' : '凸包顶点'}  ${boundary.length}`,
  );
};
const parabola: Drawing = (f) => {
  const u = f.value,
    m = coord([180, 144], 48),
    src: Point = [0, 1],
    dst: Point = [u, -1],
    p = parabolaPoint(u);
  const crease = (v: number, col: string, width: number) => {
    // Clip to the sheet before mapping to the screen.
    const xLimit = 2.8;
    const bounds = [-xLimit, xLimit];
    if (Math.abs(v) > 0.00001)
      for (const y of [-1.05, 2.5]) bounds.push(((y + (v * v) / 4) * 2) / v);
    const hits = bounds
      .map((x) => [x, foldHeight(v, x)] as Point)
      .filter(([x, y]) => Math.abs(x) <= xLimit + 1e-8 && y >= -1.051 && y <= 2.501)
      .sort((a, b) => a[0] - b[0]);
    return hits.length > 1 ? line(m(hits[0]), m(hits.at(-1)!), col, width) : null;
  };
  return plate(
    f,
    <>
      {f.chapter === 2 &&
        Array.from({ length: 21 }, (_, i) => <g key={i}>{crease(-2 + i * 0.2, light, 0.85)}</g>)}
      {line(m([-2.8, -1]), m([2.8, -1]), blue, 2)}
      {crease(u, gold, 2)}
      {f.chapter > 0 && (
        <>
          {path(
            sample(60, (t) => m(parabolaPoint(-2.4 + t * 4.8))),
            teal,
            2.2,
          )}
          {line(m(src), m(p), ink, 1.6, '4 3')}
          {line(m(p), m(dst), ink, 1.6, '4 3')}
          {dot(m(p), gold, 5)}
        </>
      )}
      {dot(m(src), teal, 4.6)}
      {dot(m(dst), blue, 4.6)}
      {tag([m(src)[0] + 8, m(src)[1] - 6], 'F', teal)}
    </>,
    `${f.en ? 'Focus / directrix' : '焦距与准线距离'}  ${distance(src, p).toFixed(2)} = ${distance(p, dst).toFixed(2)}`,
  );
};
const reuleauxWidth: Drawing = (f) => {
  const a = (f.value * Math.PI) / 180,
    w = 115,
    m = coord([180, 114], 1),
    contour = reuleaux(w, a);
  const lo = contour.reduce((x, p) => (x[1] < p[1] ? x : p)),
    hi = contour.reduce((x, p) => (x[1] > p[1] ? x : p));
  const centers = [0, 1, 2].map((i) => polar([0, 0], w / Math.sqrt(3), a + (i * tau) / 3));
  return plate(
    f,
    <>
      {path(contour.map(m), ink, 2.3, '#dbe8da', true)}
      {path(centers.map(m), light, 1.4, 'none', true)}
      {[lo, hi].map((p, i) => (
        <g key={i}>
          {line([50, m(p)[1]], [306, m(p)[1]], blue, 2.6)}
          {dot(m(p), gold, 4.7)}
        </g>
      ))}
      {line([298, m(lo)[1]], [298, m(hi)[1]], gold, 1.3, '3 3')}
      {f.chapter === 0 && points(centers.map(m), (p) => dot(p, teal, 3))}
    </>,
    `${f.en ? 'Width / side' : '宽度 / 边长'}  ${((hi[1] - lo[1]) / w).toFixed(3)}`,
  );
};
const shear: Drawing = (f) => {
  const k = f.value,
    m = coord([109, 177], 27),
    move = (x: number, y: number): Point => m([x + k * y, y]);
  const polygon = [move(0, 0), move(4, 0), move(4, 4), move(0, 4)];
  return plate(
    f,
    <>
      {path([m([0, 0]), m([4, 0]), m([4, 4]), m([0, 4])], light, 1, 'none', true)}
      {Array.from({ length: 12 }, (_, i) => {
        const y = i / 3;
        return (
          <g key={i}>
            {path(
              [move(0, y), move(4, y), move(4, y + 1 / 3), move(0, y + 1 / 3)],
              paper,
              0.8,
              i === 7 ? soft : i % 2 ? '#88b3a3' : '#95beaf',
              true,
            )}
          </g>
        );
      })}
      {path(polygon, ink, 1.7, 'none', true)}
      {line(m([-3.45, 0]), m([7.8, 0]), faint, 1)}
      {dot(move(0, 2.5), gold, 3.6)}
      {dot(move(4, 2.5), gold, 3.6)}
      {line([322, 69], [322, 177], teal, 1.3, '4 3')}
      {tag([326, 129], '4', teal)}
    </>,
    `${f.en ? 'Area' : '面积'}  4 × 4 = 16`,
  );
};
const ptolemy: Drawing = (f) => {
  const { points: vs, red, blue: b, diagonals } = chordProducts(f.value),
    m = coord([180, 91], 70);
  const bars = (y: number, w: number, col: string, start = 68) => (
    <rect x={start} y={y} width={w} height={8} rx={2} fill={col} />
  );
  return plate(
    f,
    <>
      {ring(m([0, 0]), 70, faint)}
      {vs.map((p, i) => (
        <g key={i}>{line(m(p), m(vs[(i + 1) % 4]), i % 2 ? blue : gold, 2.8)}</g>
      ))}
      {f.chapter > 1 && (
        <>
          {line(m(vs[0]), m(vs[2]), teal, 1.6, '4 2')}
          {line(m(vs[1]), m(vs[3]), teal, 1.6, '4 2')}
        </>
      )}
      {points(vs.map(m), (p, i) => (
        <>
          {dot(p, i === 3 ? gold : ink, 4)}
          {tag(
            [p[0] + (p[0] < 180 ? -8 : 8), p[1] + (p[1] < 90 ? -5 : 12)],
            'ABCD'[i],
            ink,
            p[0] < 180 ? 'end' : 'start',
          )}
        </>
      ))}
      {f.chapter > 0 && (
        <>
          {bars(184, red * 53, gold)}
          {bars(184, b * 53, blue, 68 + red * 53)}
        </>
      )}
      {f.chapter > 1 && bars(199, diagonals * 53, teal)}
    </>,
    `${red.toFixed(2)} + ${b.toFixed(2)} ≈ ${diagonals.toFixed(2)}`,
  );
};
const sphere: Drawing = (f) => {
  const d = (f.value * Math.PI) / 180,
    m = coord([177, 111], 92),
    p = (lon: number, lat: number) => m(globe(lon, lat));
  const arc = (lon: number) => sample(40, (t) => p(lon, (t * Math.PI) / 2));
  const edge = sample(40, (t) => p(-d / 2 + d * t, 0));
  const shape = [...arc(-d / 2), ...arc(d / 2).reverse(), ...edge.slice().reverse()];
  return plate(
    f,
    <>
      {ring(m([0, 0]), 92, blue, '#dce9e2')}
      {[-60, -30, 0, 30, 60].map((lon) => (
        <g key={lon}>
          {path(
            sample(45, (t) => p((lon * Math.PI) / 180, -1 + t * (1 + Math.PI / 2))),
            light,
            0.8,
          )}
        </g>
      ))}
      {[0, 0.4, 0.8].map((lat) => (
        <g key={lat}>
          {path(
            sample(50, (t) => p(-Math.PI / 2 + Math.PI * t, lat)),
            light,
            1,
          )}
        </g>
      ))}
      {path(shape, teal, 1.9, '#95bcae', true)}
      {path(edge, gold, 2.8)}
      {dot(edge[0], gold, 3.5)}
      {dot(edge.at(-1)!, gold, 3.5)}
      {dot(p(0, Math.PI / 2), ink, 4)}
      {tag([p(0, Math.PI / 2)[0] + 9, p(0, Math.PI / 2)[1] + 4], 'N', ink)}
    </>,
    f.chapter === 2
      ? `A = (${signed(f.value)}° × π/180°) ≈ ${d.toFixed(2)}`
      : `90° + 90° + ${Math.round(f.value)}° = ${Math.round(180 + f.value)}°`,
  );
};
const draws = seededDisk(512);
const disk: Drawing = (f) => {
  const r = 90,
    o: Point = [180, 111],
    coords = draws.map(({ u, theta }) => polar(o, u ** f.value * r, theta));
  const inside = draws.filter((p) => p.u ** f.value <= 0.5).length;
  return plate(
    f,
    <>
      {ring(o, r, ink, '#e5ebe1')}
      {ring(o, r / 2, light, '#f3ecd8')}
      {points(coords, (p, i) => (
        <circle
          cx={p[0]}
          cy={p[1]}
          r={draws[i].u ** f.value <= 0.5 ? 1.9 : 1.8}
          fill={draws[i].u ** f.value <= 0.5 ? gold : teal}
          opacity=".85"
        />
      ))}
      {ring(o, r / 2, ink, 'none', '3 4')}
      {ring(o, r, ink)}
    </>,
    `${f.en ? 'Inner disk' : '中央圆盘'}  ${inside}/512 = ${((inside / 512) * 100).toFixed(1)}%`,
  );
};
const sector = (center: Point, r: number, start: number, end: number, fill: string) => {
  const a = polar(center, r, start),
    b = polar(center, r, end);
  return (
    <path
      d={`M ${center.join(' ')} L ${a.join(' ')} A ${r} ${r} 0 0 1 ${b.join(' ')} Z`}
      fill={fill}
      stroke={paper}
      strokeWidth=".65"
      strokeLinejoin="round"
    />
  );
};
const sectors: Drawing = (f) => {
  const n = Math.round(f.value),
    ang = Math.PI / n,
    colors = ['#448981', '#d5a163'];
  // The second row uses the radial edges of the first row in reverse.
  const r = f.narrow ? 48 : 51,
    half = r * Math.sin(ang / 2),
    height = r * Math.cos(ang / 2),
    span = (2 * n + 1) * half;
  const start = f.narrow ? 180 - span / 2 : 256 - span / 2,
    baseline = f.narrow ? 178 : 133;
  const diskOrigin: Point = f.narrow ? [180, 62] : [75, 104];
  return plate(
    f,
    <>
      {Array.from({ length: 2 * n }, (_, i) => (
        <g key={i}>{sector(diskOrigin, r, i * ang, (i + 1) * ang, colors[i % 2])}</g>
      ))}
      {Array.from({ length: n }, (_, i) => (
        <g key={i}>
          {sector(
            [start + half * (1 + i * 2), baseline],
            r,
            -Math.PI / 2 - ang / 2,
            -Math.PI / 2 + ang / 2,
            colors[0],
          )}
          {sector(
            [start + half * (2 + i * 2), baseline - height],
            r,
            Math.PI / 2 - ang / 2,
            Math.PI / 2 + ang / 2,
            colors[1],
          )}
        </g>
      ))}
    </>,
    `${2 * n} ${f.en ? 'sectors' : '个扇形'}  ·  A = πr²`,
  );
};
const coastDrawing: Drawing = (f) => {
  // Inspect the unsplit chord first, then measure each surviving subchain.
  const scale = 39,
    candidate = f.chapter === 0,
    data = simplifyReport(coast, candidate ? Infinity : f.value),
    m = coord([20, 184], scale),
    shore = coast.map(m);
  return plate(
    f,
    <>
      {path([...shore, [332, 192], [20, 192]], 'none', 0, '#dbe9e3', true)}
      {candidate && (
        <line
          x1={shore[0][0]}
          y1={shore[0][1]}
          x2={shore.at(-1)![0]}
          y2={shore.at(-1)![1]}
          stroke={blue}
          strokeWidth={2 * scale * f.value}
          opacity="0.15"
        />
      )}
      {path(shore, '#93aaa0', 2)}
      {points(shore, (p) => dot(p, light, 2.3))}
      {path(data.kept.map(m), blue, 2.3)}
      {points(data.kept.map(m), (p) => dot(p, ink, 3.6))}
      {data.worst > 0.0001 && (
        <>
          {line(m(data.from), m(data.to), gold, 2.3)}
          {dot(m(data.from), gold, 4.3)}
          {dot(m(data.to), gold, 3.5)}
        </>
      )}
    </>,
    candidate
      ? `d = ${data.worst.toFixed(2)} > ε = ${f.value.toFixed(2)}`
      : `${data.kept.length}/${coast.length}  ·  d = ${data.worst.toFixed(2)} ≤ ε = ${f.value.toFixed(2)}`,
  );
};
export const drawings: Record<string, Drawing> = {
  'bezier-construction': bezier,
  'circle-inversion': inversion,
  'shoelace-area': shoelace,
  'pick-lattice-area': pick,
  'euler-line': euler,
  'rolling-cycloid': rolling,
  'pythagorean-dissection': pythagoras,
  'sierpinski-sieve': sieve,
  'convex-hull-scan': convex,
  'parabola-fold': parabola,
  'reuleaux-width': reuleauxWidth,
  'affine-shear': shear,
  'ptolemy-chords': ptolemy,
  'spherical-excess': sphere,
  'uniform-disk-sampling': disk,
  'circle-sector-area': sectors,
  'polyline-simplification': coastDrawing,
};
