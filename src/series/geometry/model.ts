export type Point = [number, number];
export const tau = 2 * Math.PI;
export const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export function mix(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
export function polar(origin: Point, radius: number, angle: number): Point {
  return [origin[0] + radius * Math.cos(angle), origin[1] + radius * Math.sin(angle)];
}
export function turn(a: Point, b: Point, c: Point) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}
export function signedArea(points: Point[]) {
  return points.reduce((s, p, i) => s + turn([0, 0], p, points[(i + 1) % points.length]), 0) / 2;
}
export function casteljau(points: Point[], t: number) {
  const layers = [points];
  while (layers.at(-1)!.length > 1) {
    const row = layers.at(-1)!;
    layers.push(row.slice(1).map((p, i) => mix(row[i], p, t)));
  }
  return layers;
}
export function inverse(p: Point, radius: number): Point | undefined {
  const square = p[0] ** 2 + p[1] ** 2;
  if (square === 0) return undefined;
  return [(p[0] * radius ** 2) / square, (p[1] * radius ** 2) / square];
}
export function lattice(points: Point[], p: Point) {
  let inside = false;
  for (let i = 0; i < points.length; i++) {
    const a = points[i],
      b = points[(i + 1) % points.length];
    if (turn(a, b, p) === 0 && (a[0] - p[0]) * (b[0] - p[0]) + (a[1] - p[1]) * (b[1] - p[1]) <= 0)
      return 'edge';
    if (
      a[1] > p[1] !== b[1] > p[1] &&
      p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]
    )
      inside = !inside;
  }
  return inside ? 'inside' : 'outside';
}
export function triangleCenters(a: Point, b: Point, c: Point) {
  const d = 2 * turn(a, b, c);
  if (Math.abs(d) < 1e-9) return undefined;
  const [aa, bb, cc] = [a, b, c].map((p) => p[0] ** 2 + p[1] ** 2);
  const o: Point = [
    (aa * (b[1] - c[1]) + bb * (c[1] - a[1]) + cc * (a[1] - b[1])) / d,
    (aa * (c[0] - b[0]) + bb * (a[0] - c[0]) + cc * (b[0] - a[0])) / d,
  ];
  const g: Point = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
  // Intersect the altitude through C with the altitude through A. Keeping
  // this construction independent of O and G lets the diagram measure OG:GH.
  const ab: Point = [b[0] - a[0], b[1] - a[1]],
    bc: Point = [c[0] - b[0], c[1] - b[1]];
  const t = ((a[0] - c[0]) * bc[0] + (a[1] - c[1]) * bc[1]) / (d / 2);
  const h: Point = [c[0] - t * ab[1], c[1] + t * ab[0]];
  return { o, g, h };
}
export function cycloid(r: number, theta: number): Point {
  return [r * (theta - Math.sin(theta)), r * (1 - Math.cos(theta))];
}
export function gasket(triangle: Point[], depth: number): Point[][] {
  if (depth < 1) return [triangle];
  const [a, b, c] = triangle,
    ab = mix(a, b, 0.5),
    bc = mix(b, c, 0.5),
    ca = mix(c, a, 0.5);
  return [
    [a, ab, ca],
    [ab, b, bc],
    [ca, bc, c],
  ].flatMap((t) => gasket(t, depth - 1));
}
export function hull(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const chain = (sequence: Point[]) => {
    const result: Point[] = [];
    for (const p of sequence) {
      while (result.length > 1 && turn(result.at(-2)!, result.at(-1)!, p) <= 0) result.pop();
      result.push(p);
    }
    return result.slice(0, -1);
  };
  return sorted.length < 2 ? sorted : [...chain(sorted), ...chain(sorted.reverse())];
}
export function reuleaux(width: number, angle: number, resolution = 48) {
  const vertices = Array.from({ length: 3 }, (_, i) =>
    polar([0, 0], width / Math.sqrt(3), angle + (i * tau) / 3),
  );
  return vertices.flatMap((v, i) => {
    const a = vertices[(i + 1) % 3];
    const start = Math.atan2(a[1] - v[1], a[0] - v[0]);
    return Array.from({ length: resolution + 1 }, (_, k) =>
      polar(v, width, start + (k * Math.PI) / (3 * resolution)),
    );
  });
}
export function foot(p: Point, a: Point, b: Point): Point {
  const d = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
  const t = d ? ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / d : 0;
  return mix(a, b, Math.min(1, Math.max(0, t)));
}
export function simplify(points: Point[], tolerance: number): Point[] {
  if (points.length < 3) return points;
  const first = points[0],
    last = points.at(-1)!;
  const errors = points.map((p) => distance(p, foot(p, first, last)));
  const far = errors.indexOf(Math.max(...errors));
  if (errors[far] <= tolerance) return [first, last];
  return [
    ...simplify(points.slice(0, far + 1), tolerance).slice(0, -1),
    ...simplify(points.slice(far), tolerance),
  ];
}
export function seededDisk(count: number) {
  let seed = 57231;
  const next = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return (seed + 0.5) / 4294967296;
  };
  return Array.from({ length: count }, () => ({ u: next(), theta: tau * next() }));
}

export const bezierControls: Point[] = [
  [20, 167],
  [64, 8],
  [242, 220],
  [336, 43],
];
export const survey: Point[] = [
  [2, 1],
  [6, 1],
  [7, 4],
  [4, 3],
  [2, 5],
];
export const cloud: Point[] = [
  [0.8, 1.2],
  [3.8, 5.2],
  [6.4, 2.5],
  [4.8, 0.7],
  [2, 3.1],
  [6.8, 4.3],
  [1.6, 4.1],
  [2.9, 0.6],
  [4.1, 3.3],
  [5.4, 5.7],
  [6.3, 1.3],
  [4.2, 2.1],
  [7.6, 3.5],
];
export const coast: Point[] = [
  [0, 1],
  [0.4, 1.25],
  [0.65, 1.13],
  [1.1, 1.98],
  [1.45, 2.12],
  [1.8, 3.02],
  [2.14, 3.2],
  [2.5, 2.52],
  [2.85, 2.72],
  [3.1, 2.04],
  [3.42, 1.82],
  [3.71, 2.08],
  [4.15, 1.37],
  [4.43, 1.77],
  [4.85, 1.53],
  [5.21, 2.26],
  [5.57, 2.45],
  [5.94, 3.23],
  [6.29, 3.09],
  [6.59, 3.52],
  [6.94, 3.1],
  [7.25, 3.28],
  [7.6, 2.54],
  [8, 2.71],
];
export function measureLattice(top: number) {
  const polygon: Point[] = [
    [1, 1],
    [8, 1],
    [top, 5],
    [2, 4],
  ];
  const grid = [];
  for (let x = 0; x <= 9; x++)
    for (let y = 0; y <= 6; y++) {
      const point: Point = [x, y];
      grid.push({ point, kind: lattice(polygon, point) });
    }
  return {
    polygon,
    grid,
    interior: grid.filter((p) => p.kind === 'inside').length,
    boundary: grid.filter((p) => p.kind === 'edge').length,
    area: Math.abs(signedArea(polygon)),
  };
}
export function dissection(a: number, b: number) {
  const size = a + b;
  const vertices: Point[] = [
    [a, 0],
    [size, a],
    [b, size],
    [0, b],
  ];
  const corners: Point[] = [
    [0, 0],
    [size, 0],
    [size, size],
    [0, size],
  ];
  return {
    size,
    vertices,
    triangles: corners.map((corner, i) => [vertices[(i + 3) % 4], corner, vertices[i]]),
  };
}
export const parabolaPoint = (u: number): Point => [u, (u * u) / 4];
export const foldHeight = (u: number, x: number) => (u * x) / 2 - (u * u) / 4;
export function chordProducts(angle: number) {
  const points = [-25, 67, 145, angle].map((a) => polar([0, 0], 1, (a * Math.PI) / 180));
  const [a, b, c, d] = points;
  return {
    points,
    red: distance(a, b) * distance(c, d),
    blue: distance(b, c) * distance(d, a),
    diagonals: distance(a, c) * distance(b, d),
  };
}
export function globe(longitude: number, latitude: number): Point {
  const tilt = Math.PI / 8;
  return [
    Math.cos(latitude) * Math.sin(longitude),
    Math.sin(latitude) * Math.cos(tilt) - Math.cos(latitude) * Math.cos(longitude) * Math.sin(tilt),
  ];
}
export function simplifyReport(points: Point[], tolerance: number) {
  const kept = simplify(points, tolerance);
  let worst = 0,
    from = points[0],
    to = points[0],
    begin = 0;
  for (let i = 1; i < kept.length; i++) {
    const end = points.indexOf(kept[i]);
    for (let j = begin; j <= end; j++) {
      const f = foot(points[j], kept[i - 1], kept[i]);
      const e = distance(points[j], f);
      if (e > worst) {
        worst = e;
        from = points[j];
        to = f;
      }
    }
    begin = end;
  }
  return { kept, worst, from, to };
}
