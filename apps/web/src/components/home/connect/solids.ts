// The shapes the plug and its cable are made of: triangles, each corner with where it is, which way
// it faces, and where on the surface it is (8 numbers).

export type Vec = readonly [number, number, number];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec): Vec => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
type Corner = readonly [Vec, Vec, number, number];
/** Two triangles between each four corners of a grid. */
function skin(grid: readonly (readonly Corner[])[], out: number[] = []) {
  for (let i = 0; i + 1 < grid.length; i++) {
    const [a, b] = [grid[i] as readonly Corner[], grid[i + 1] as readonly Corner[]];
    for (let j = 0; j + 1 < a.length; j++) {
      const [p, q, r, s] = [a[j], a[j + 1], b[j], b[j + 1]] as Corner[] as [
        Corner,
        Corner,
        Corner,
        Corner,
      ];
      for (const [at, up, u, v] of [p, q, r, r, q, s]) out.push(...at, ...up, u, v);
    }
  }
  return out;
}

/** A block with round corners, `edge` the rounding between its face and its sides. The face bulges
    by `dome`, so that light changes across it. */
export function block(
  [w, h, d]: Vec,
  corner: number,
  edge: number,
  [mx, my, mz]: Vec,
  dome = 0,
): number[] {
  const turns = 9;
  const outline = [0, 1, 2, 3].flatMap((q) =>
    Array.from({ length: turns }, (_, i) => {
      const t = ((q + i / (turns - 1)) * Math.PI) / 2;
      const [c, s] = [Math.cos(t), Math.sin(t)];
      const [sx, sy] = [q === 0 || q === 3 ? 1 : -1, q < 2 ? 1 : -1];
      return [
        sx * (w / 2 - corner) + c * corner,
        sy * (h / 2 - corner) + s * corner,
        c,
        s,
      ] as const;
    }),
  );
  outline.push(outline[0] as (typeof outline)[number]);
  const slope = (dome * 4) / Math.min(w, h);
  /** One ring: how far in from the outline, how high, which way it faces. */
  const ring = (inside: number, z: number, out: number, up: number, part = 1): Corner[] =>
    outline.map(([x, y, nx, ny]) => [
      [mx + (x - nx * inside) * part, my + (y - ny * inside) * part, mz + z],
      unit([nx * out, ny * out, up]),
      part,
      z,
    ]);
  const face = (side: 1 | -1) => [
    ...[0, 0.25, 0.5, 0.75].map((t) =>
      ring(edge, side * (d / 2 + dome * (1 - t * t)), slope * t, side, t),
    ),
    ...Array.from({ length: 7 }, (_, i) => {
      const t = slope + (i / 6) * (Math.PI / 2 - slope);
      return ring(
        edge * (1 - Math.sin(t)),
        side * (d / 2 - edge + edge * Math.cos(t)),
        Math.sin(t),
        side * Math.cos(t),
      );
    }),
  ];
  return skin([...face(1), ...face(-1).reverse()]);
}

/** Turned like on a lathe: radius and length, from one end to the other, down from `from`. */
export function turned(
  outline: readonly (readonly [number, number])[],
  [x, y, z]: Vec,
  round = 28,
): number[] {
  const grid = outline.map(([r, l], i) => {
    const [a, b] = [outline[Math.max(i - 1, 0)], outline[Math.min(i + 1, outline.length - 1)]] as [
      readonly [number, number],
      readonly [number, number],
    ];
    const [dr, dl] = [b[0] - a[0], b[1] - a[1]];
    return Array.from({ length: round + 1 }, (_, j): Corner => {
      const t = (j / round) * Math.PI * 2;
      const [c, s] = [Math.cos(t), Math.sin(t)];
      return [[x + r * c, y + l, z + r * s], unit([dl * c, -dr, dl * s]), 1, l];
    });
  });
  return skin(grid);
}

/** A tube along points, its ends open. */
export function tube(points: readonly Vec[], r: number, round = 14): number[] {
  let side: Vec = [1, 0, 0];
  let long = 0;
  const grid = points.map((p, i) => {
    const [a, b] = [points[Math.max(i - 1, 0)], points[Math.min(i + 1, points.length - 1)]] as [
      Vec,
      Vec,
    ];
    const way = unit(sub(b, a));
    if (i) long += Math.hypot(...sub(p, a));
    // It doesn't twist: each ring is turned as little as can be from the one before.
    const over = unit(cross(way, side));
    side = unit(cross(over, way));
    return Array.from({ length: round + 1 }, (_, j): Corner => {
      const t = (j / round) * Math.PI * 2;
      const [c, s] = [Math.cos(t), Math.sin(t)];
      const up = [0, 1, 2].map((k) => (side[k] as number) * c + (over[k] as number) * s);
      const at = p.map((x, k) => x + (up[k] as number) * r);
      return [at as unknown as Vec, up as unknown as Vec, j / round, long];
    });
  });
  return skin(grid);
}

/** The shadow of a tube on the page: a band that is darkest in the middle, and softer and wider
    the further off the tube is. */
export function band(points: readonly Vec[], r: number, away: readonly [number, number]): number[] {
  const at = points.map((p) => [p[0] + p[2] * away[0], p[1] + p[2] * away[1], p[2]] as const);
  const grid = at.map((p, i) => {
    const [a, b] = [at[Math.max(i - 1, 0)], at[Math.min(i + 1, at.length - 1)]] as [Vec, Vec];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const wide = r * 1.3 + p[2] * 0.34;
    const [x, y] = [(-(b[1] - a[1]) / l) * wide, ((b[0] - a[0]) / l) * wide];
    const dark = r / wide;
    return [-1, 0, 1].map((s): Corner => [[p[0] + x * s, p[1] + y * s, 0], [0, 0, 1], s, dark]);
  });
  return skin(grid);
}
