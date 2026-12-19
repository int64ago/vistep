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
  path,
  readout,
  samples,
  stroke,
  teal,
  words,
} from './art';
import {
  barycentric,
  barycentricProbe,
  coneSection,
  crossRatio,
  det,
  determinantEdges,
  distance,
  greatArc,
  napoleonTriangle,
  powerDirection,
  projectiveMarks,
  projectiveRuler,
  roots,
  spherePoint,
  sphericalRoute,
  stereoProjection,
  tau,
  vertices,
} from '../../models/mathematics-next/geometry';
import type { Vec } from '../../models/mathematics-next/geometry';

const unity: Drawing = (f) => {
  const { w, h } = dimensions(f);
  const center: Point = [w / 2, (h - 48) / 2];
  const radius = f.narrow ? 96 : 119;
  const n = Math.round(f.value);
  const ring = roots(n).map(([x, y]): Point => [center[0] + x * radius, center[1] - y * radius]);
  const selected = Math.min(n - 1, Math.floor(f.progress * n));
  return (
    <>
      {stroke([center[0] - radius - 19, center[1]], [center[0] + radius + 19, center[1]], faint)}
      {stroke([center[0], center[1] - radius - 11], [center[0], center[1] + radius + 12], faint)}
      {circle(center, radius, blue)}
      {f.chapter > 0 && path([...ring, ring[0]], teal, 1.6, '#a8c8bb36')}
      {ring.map((p, i) => (
        <g key={i}>
          {stroke(center, p, i === selected ? gold : faint, i === selected ? 2.6 : 1.1)}
          {bead(p, i === selected ? gold : teal, i === selected ? 6 : 4)}
        </g>
      ))}
      {path(
        samples(25, (tau * selected) / n, (tau * (selected + 1)) / n, (a) => arc(a, 25, center)),
        gold,
        1.7,
      )}
      {readout(f, `n = ${n}   ·   Δθ = ${number(360 / n, 1)}°`)}
    </>
  );
};

const determinant: Drawing = (f) => {
  const { w, h } = dimensions(f);
  const o: Point = [w * 0.27, h * 0.49];
  const s = f.narrow ? 96 : 125;
  const pt = ([x, y]: Point): Point => [o[0] + s * x, o[1] - s * y];
  const [a, b] = determinantEdges(f.value);
  const c: Point = [a[0] + b[0], a[1] + b[1]];
  const signed = det(a, b);
  const color = signed >= 0 ? teal : gold;
  return (
    <>
      {path([pt([0, 0]), pt([1, 0]), pt([1, 1]), pt([0, 1]), pt([0, 0])], faint, 1.7)}
      {path([o, pt(a), pt(c), pt(b), o], color, 2.2, signed >= 0 ? '#a7cfbc83' : '#e4b5837d')}
      {arrow(o, pt(a), blue)}
      {arrow(o, pt(b), color)}
      {bead(pt(a), blue)}
      {bead(pt(b), color)}
      {bead(pt(c), ink, 3.5)}
      {f.chapter > 0 &&
        path(
          samples(22, Math.atan2(a[1], a[0]), Math.atan2(b[1], b[0]), (angle) => arc(angle, 42, o)),
          color,
          2,
        )}
      {!f.cover && label([pt(a)[0] + 11, pt(a)[1] + (signed >= 0 ? 21 : -10)], 'A', 'start', blue)}
      {!f.cover && label([pt(b)[0] - 9, pt(b)[1] + (signed >= 0 ? -10 : 21)], 'B', 'end', color)}
      {readout(
        f,
        `det = ${number(signed, 3)}   ·   ${words(f, '面积', 'Area')} ${number(Math.abs(signed), 3)}`,
      )}
    </>
  );
};

const power: Drawing = (f) => {
  const { w, h } = dimensions(f);
  const n = f.chapter === 1 ? 6 : Math.round(f.progress * 7);
  const origin: Point = [w * 0.38, h - 81];
  const radius = f.narrow ? 145 : 185;
  const results = Array.from({ length: n + 1 }, (_, i) => powerDirection(f.value, i));
  const pt = ([x, y]: Point): Point => [origin[0] + x * radius, origin[1] - y * radius];
  const last = pt(results[n]);
  return (
    <>
      {path(
        samples(55, 0, Math.PI / 2, (a) => arc(a, radius, origin)),
        faint,
        1.6,
      )}
      {arrow(origin, pt([1, 0]), teal, 2.5)}
      {arrow(origin, pt([0, 1]), blue, 2.5)}
      {path(results.map(pt), gold, 2)}
      {results.map((r, i) => (
        <g key={i}>{bead(pt(r), i === n ? gold : softDot, i === n ? 5.5 : 3.4)}</g>
      ))}
      {arrow(origin, last, gold, 2.1)}
      {!f.cover && label([pt([1, 0])[0], origin[1] + 27], '2', 'middle', teal)}
      {!f.cover && label([origin[0] - 15, pt([0, 1])[1] + 5], '1.1', 'end', blue)}
      {readout(
        f,
        `k = ${n}   ·   θ = ${number((Math.atan2(results[n][1], results[n][0]) * 180) / Math.PI, 3)}°`,
      )}
    </>
  );
};
const softDot = '#ae7954';

const barycentricArt: Drawing = (f) => {
  const { w, h } = dimensions(f);
  const s = f.narrow ? 103 : 138;
  const pt = ([x, y]: Point): Point => [w / 2 + s * x, h * 0.46 - s * y];
  const markers = vertices.map(pt);
  const p = barycentricProbe(f.value);
  const weights = barycentric(p);
  const colors = [blue, teal, gold];
  const fills = ['#94b7d47d', '#92c5ac88', '#e6b17e80'];
  return (
    <>
      {weights.map((weight, i) => (
        <g key={i}>
          {path(
            [markers[(i + 1) % 3], markers[(i + 2) % 3], pt(p), markers[(i + 1) % 3]],
            !f.chapter || weight < -0.0001 ? colors[i] : 'none',
            1.3,
            fills[i],
          )}
        </g>
      ))}
      {path([...markers, markers[0]], ink, 2.1)}
      {markers.map((v, i) => (
        <g key={i}>
          {bead(v, colors[i])}
          {!f.cover &&
            label(
              [v[0] - (i === 2 ? 22 : 0), v[1] + (i === 2 ? 6 : 24)],
              'ABC'[i],
              'middle',
              colors[i],
              f.narrow ? 21 : 17,
            )}
        </g>
      ))}
      {bead(pt(p), ink, 6)}
      {!f.cover &&
        weights.map((weight, i) => (
          <g key={i}>
            {label(
              [w / 2 + (i - 1) * 86, h - 15],
              `${'ABC'[i]} · ${number(weight, 2)}`,
              'middle',
              colors[i],
              f.narrow ? 21 : 18,
            )}
          </g>
        ))}
    </>
  );
};

const stereo: Drawing = (f) => {
  const { w, h } = dimensions(f);
  const scale = f.narrow ? 55 : 88;
  const center: Point = [w * 0.27, h * 0.53];
  const pt = ([x, y]: Point): Point => [center[0] + x * scale, center[1] - y * scale];
  const { sphere, projected } = stereoProjection(f.value);
  const target = pt([projected, 0]);
  const pole = pt([0, 1]);
  return (
    <>
      {circle(center, scale, blue, '#b6cbe540')}
      {stroke(pt([-1.18, 0]), pt([4.45, 0]), faint, 2.3)}
      {f.chapter > 0 &&
        [30, 45, 72, 95, 140].map((deg) => {
          const ref = stereoProjection(deg);
          return (
            <g key={deg}>
              {stroke(pole, pt([ref.projected, 0]), faint, 1.1)}
              {bead(pt([ref.projected, 0]), faint, 2.8)}
            </g>
          );
        })}
      {stroke(pole, target, gold, 2.5)}
      {bead(pole, ink, 4.6)}
      {bead(pt(sphere), blue, 6)}
      {bead(target, gold, 6)}
      {!f.cover && label([pole[0] - 10, pole[1] - 10], 'N', 'end', ink)}
      {readout(f, `θ = ${number(f.value, 1)}°   ·   x = ${number(projected, 3)}`)}
    </>
  );
};

const geodesic: Drawing = (f) => {
  const { w, h } = dimensions(f);
  const center: Point = [w / 2, (h - 43) / 2];
  const size = f.narrow ? 103 : 131;
  const tilt = 0.49;
  const proj = ([x, y, z]: Vec): Point => [
    center[0] + x * size,
    center[1] - (z * Math.cos(tilt) - y * Math.sin(tilt)) * size,
  ];
  const globe = (lat: number, lon: number) => proj(spherePoint(lat, lon));
  const { latitude, halfLongitude, start, end, greatLength, parallelLength } = sphericalRoute(
    f.value,
  );
  const track = f.chapter === 0 ? f.progress : 1;
  return (
    <>
      {circle(center, size, blue, '#e1eaf0')}
      {[-0.45, 0, 0.53, 0.95].map((lat) => (
        <g key={lat}>
          {path(
            samples(36, -Math.PI, Math.PI, (lon) => globe(lat, lon)),
            faint,
            1.2,
          )}
        </g>
      ))}
      {[-0.94, 0, 0.94].map((lon) => (
        <g key={lon}>
          {path(
            samples(32, -Math.PI / 2, Math.PI / 2, (lat) => globe(lat, lon)),
            faint,
            1.1,
          )}
        </g>
      ))}
      {path(
        samples(55, -halfLongitude, -halfLongitude + 2 * halfLongitude * track, (lon) =>
          globe(latitude, lon),
        ),
        gold,
        3.5,
      )}
      {f.chapter > 0 &&
        path(
          samples(55, 0, f.chapter === 1 ? f.progress : 1, (t) => proj(greatArc(start, end, t))),
          teal,
          4,
        )}
      {bead(proj(start), blue, 5.8)}
      {bead(proj(end), blue, 5.8)}
      {readout(
        f,
        f.chapter === 0
          ? `38° N   ·   Δλ = ${number(f.value, 1)}°`
          : words(
              f,
              `短 ${number(100 * (1 - greatLength / parallelLength), 1)}%`,
              `${number(100 * (1 - greatLength / parallelLength), 1)}% shorter`,
            ),
        teal,
      )}
    </>
  );
};

const cone: Drawing = (f) => {
  const { w, h } = dimensions(f);
  const r = f.narrow ? 40 : 49;
  const pt = ([x, y, z]: Vec): Point => [
    w * 0.5 + r * (0.9 * x + y * 0.35),
    (h - 38) * 0.5 - r * (0.89 * z - 0.4 * y + 0.05 * x),
  ];
  const top = (z: number, radius: number, a: number) =>
    pt([radius * Math.cos(a), radius * Math.sin(a), z]);
  const tilt = f.value;
  const cutoff = 2.2;
  const parts: Point[][] = [];
  let current: Point[] = [];
  for (let i = 0; i <= 192; i++) {
    const hit = coneSection(tilt, (i / 192) * tau);
    if (!hit || Math.abs(hit[2]) > cutoff) {
      if (current.length) parts.push(current);
      current = [];
    } else current.push(pt(hit));
  }
  if (current.length) parts.push(current);
  // The displayed plane covers the complete portion of the intersection
  // inside the finite cone, including its lower half at high inclinations.
  const span = cutoff + 0.07;
  const xMin = Math.max(-span, (-span - 1) / tilt);
  const xMax = Math.min(span, (span - 1) / tilt);
  const corner = (x: number, y: number): Vec => [x, y, 1 + tilt * x];
  const patch = [
    corner(xMin, -span),
    corner(xMax, -span),
    corner(xMax, span),
    corner(xMin, span),
    corner(xMin, -span),
  ];
  return (
    <>
      {[-cutoff, cutoff].map((z) => (
        <g key={z}>
          {path(
            samples(40, 0, tau, (a) => top(z, Math.abs(z), a)),
            faint,
            1.5,
            z < 0 ? '#adc1d22d' : 'none',
          )}
          {[0.15, 1.72, 3.28, 4.86].map((a) => (
            <g key={a}>{stroke(top(0, 0, a), top(z, Math.abs(z), a), faint, 1.2)}</g>
          ))}
        </g>
      ))}
      {path(patch.map(pt), blue, 1.3, '#a5bfd04d')}
      {parts.map((points, i) => (
        <g key={i}>{path(points, gold, 3.4)}</g>
      ))}
      {readout(
        f,
        Math.abs(tilt - 1) < 0.001
          ? words(f, '抛物线', 'Parabola')
          : tilt > 1
            ? words(f, '双曲线', 'Hyperbola')
            : tilt === 0
              ? words(f, '圆', 'Circle')
              : words(f, '椭圆', 'Ellipse'),
      )}
    </>
  );
};

const projective: Drawing = (f) => {
  const { w, h } = dimensions(f);
  // Frame both limiting tilts with one symmetric projection.
  const s = f.narrow ? 43 : 65;
  const base = h - 70;
  const pt = ([x, y]: Point): Point => [w / 2 + s * x, base - s * y];
  const tilt = f.value;
  const targets = projectiveMarks.map((x) => projectiveRuler(x, tilt));
  const points = [projectiveRuler(-1.34, tilt), projectiveRuler(1.34, tilt)];
  const colors = [blue, teal, gold, ink];
  return (
    <>
      {stroke(pt([-1.43, 1]), pt([1.43, 1]), blue, 2.1)}
      {stroke(pt(points[0]), pt(points[1]), gold, 2.5)}
      {projectiveMarks.map((x, i) => {
        const target = pt(targets[i]);
        return (
          <g key={x}>
            {stroke(pt([0, 0]), target, colors[i], 1.1, '4 4')}
            {bead(pt([x, 1]), colors[i], 5)}
            {bead(target, colors[i], 5)}
            {!f.cover &&
              label(
                [target[0], target[1] - 12],
                'ABCD'[i],
                'middle',
                colors[i],
                f.narrow ? 21 : 17,
              )}
          </g>
        );
      })}
      {bead(pt([0, 0]), ink, 6)}
      {readout(
        f,
        f.chapter < 2
          ? words(
              f,
              `外侧间隔 ${number(distance(targets[0], targets[1]), 2)} / ${number(distance(targets[2], targets[3]), 2)}`,
              `Outer gaps ${number(distance(targets[0], targets[1]), 2)} / ${number(distance(targets[2], targets[3]), 2)}`,
            )
          : words(
              f,
              `交比 ${number(crossRatio(targets.map((p) => p[0])), 3)}`,
              `Cross-ratio ${number(crossRatio(targets.map((p) => p[0])), 3)}`,
            ),
      )}
    </>
  );
};

const napoleon: Drawing = (f) => {
  const { w, h } = dimensions(f);
  const scale = f.narrow ? 72 : 90;
  const pt = ([x, y]: Point): Point => [w / 2 + scale * x, h * 0.4 - scale * y];
  const top: Point = [f.value, 0.48 + 0.24 * Math.cos(2 * f.value)];
  const { triangle, exterior } = napoleonTriangle(top);
  const centers = exterior.map((t) => pt(t.center));
  const palette = [teal, blue, gold];
  const fill = ['#b6d5c696', '#c0d2eb94', '#ecd0aa9c'];
  const count = f.chapter > 0 ? 3 : Math.max(1, Math.ceil(f.progress * 3));
  const lengths = exterior.map((p, i) => distance(p.center, exterior[(i + 1) % 3].center));
  return (
    <>
      {exterior.slice(0, count).map((t, i) => (
        <g key={i}>{path([t.start, t.tip, t.end, t.start].map(pt), palette[i], 1.8, fill[i])}</g>
      ))}
      {path([...triangle, triangle[0]].map(pt), ink, 2.1)}
      {f.chapter > 0 && path([...centers, centers[0]], gold, 3)}
      {exterior.slice(0, count).map((t, i) => (
        <g key={i}>{bead(pt(t.center), palette[i], f.chapter ? 5.4 : 3.8)}</g>
      ))}
      {bead(pt(top), ink, 6)}
      {f.chapter > 0 && readout(f, lengths.map((n) => number(n, 3)).join('   =   '))}
    </>
  );
};

export const geometryDrawings: Record<string, Drawing> = {
  'complex-roots-unity': unity,
  'determinant-orientation': determinant,
  'eigenvector-power-iteration': power,
  'barycentric-coordinates': barycentricArt,
  'stereographic-projection': stereo,
  'spherical-geodesic': geodesic,
  'conic-slices': cone,
  'projective-cross-ratio': projective,
  'napoleons-triangle': napoleon,
};
