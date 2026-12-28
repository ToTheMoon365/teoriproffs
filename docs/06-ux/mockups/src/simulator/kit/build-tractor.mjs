// The tractor, of our own shape: no maker's form, name or mark. node build-tractor.mjs
import { DIR, Model, surface, tube, turned, joined } from './model.mjs';
import { box, disc, limb, mix, outline, rounded, smax, smin, ss } from './solid.mjs';
const m = new Model('tractor'),
  F = 1.35,
  B = -1.1,
  r1 = 0.6,
  r2 = 0.85,
  y1 = 0.88,
  y2 = 0.92;
const not =
    (f, d = 0) =>
    (x, y, z) =>
      d - f(x, y, z),
  round = (points) => outline(rounded(points));

/** A sheet that follows a wheel round: the profile is a closed line of [radius, y], from one angle to another. */
function swept(profile, [cx, cz], from, to, seg, sign) {
  const P = [],
    N = [],
    I = [],
    n = profile.length,
    quad = (points, normals) => {
      const first = P.length / 3;
      for (const p of points) P.push(...p);
      for (const q of normals) N.push(...q);
      I.push(first, first + 1, first + 2, first, first + 2, first + 3);
    },
    on = ([r, y], a) => [cx + r * Math.cos(a), y * sign, cz + r * Math.sin(a)];
  for (let j = 0; j < n; j++) {
    const [p, q] = [profile[j], profile[(j + 1) % n]],
      [dr, dy] = [q[0] - p[0], q[1] - p[1]],
      l = Math.hypot(dr, dy),
      out = (a) => [(dy / l) * Math.cos(a), (-dr / l) * sign, (dy / l) * Math.sin(a)];
    for (let i = 0; i < seg; i++) {
      const [a, b] = [mix(from, to, i / seg), mix(from, to, (i + 1) / seg)],
        points = [on(p, a), on(q, a), on(q, b), on(p, b)],
        normals = [out(a), out(a), out(b), out(b)];
      if (sign > 0) quad(points, normals);
      else quad(points.toReversed(), normals.toReversed());
    }
  }
  return { P, N, I };
}

/** A wheel with its face towards +y: a tyre with bars across it that point forward, and a steel dish. */
function wheel(R, w, bars, deep) {
  const r = R * 0.56,
    t = turned(
      [
        [r - 0.01, -w * 0.86],
        [r + 0.03, -w * 0.96],
        [mix(r, R, 0.5), -w],
        [R - 0.09, -w * 0.97],
        [R - 0.05, -w * 0.86],
        [R - 0.042, 0],
        [R - 0.05, w * 0.86],
        [R - 0.09, w * 0.97],
        [mix(r, R, 0.5), w],
        [r + 0.03, w * 0.96],
        [r - 0.01, w * 0.86],
      ],
      36,
    ),
    extra = { wheel: 1, deep };
  m.add('tyre', t.P, t.N, t.I, null, extra);
  // Each bar goes from the middle of the tyre to its edge, half a step from those of the other side.
  const P = [],
    N = [],
    I = [],
    step = (2 * Math.PI) / bars,
    on = (a, y, q) => [q * Math.cos(a), y, q * Math.sin(a)];
  for (const s of [-1, 1])
    for (let k = 0; k < bars; k++) {
      const a0 = (k + (s > 0 ? 0.5 : 0)) * step,
        lean = step * 1.05,
        wide = step * 0.36,
        low = R - 0.07,
        rows = [
          [a0, -0.01 * s, R],
          [a0 + lean * 0.5, w * 0.5 * s, R - 0.002],
          [a0 + lean, w * 0.95 * s, R - 0.018],
          [a0 + lean * 1.04, w * 1.01 * s, R - 0.1],
        ].map(([a, y, q]) => [
          on(a, y, low),
          on(a + wide * 0.08, y, q),
          on(a + wide * 0.92, y, q),
          on(a + wide, y, low),
        ]);
      const face = (a, b, c, d) => {
        const u = b.map((v, i) => v - a[i]),
          v = d.map((q, i) => q - a[i]),
          n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
          l = Math.hypot(...n) || 1,
          first = P.length / 3;
        for (const p of [a, b, c, d]) {
          P.push(...p);
          N.push(...n.map((q) => q / l));
        }
        I.push(first, first + 1, first + 2, first, first + 2, first + 3);
      };
      const quad = (a, b, c, d) => (s > 0 ? face(a, b, c, d) : face(d, c, b, a));
      for (let i = 1; i < rows.length; i++)
        for (let j = 0; j < 3; j++)
          quad(rows[i - 1][j], rows[i][j], rows[i][j + 1], rows[i - 1][j + 1]);
      quad(rows[0][3], rows[0][2], rows[0][1], rows[0][0]);
    }
  m.add('tyre', P, N, I, null, extra);
  const h = turned(
    [
      [r, w * 0.84],
      [r - 0.016, w * 0.86],
      [r - 0.03, w * 0.7],
      [r - 0.05, w * 0.24],
      [r * 0.72, w * 0.16],
      [r * 0.6, w * 0.34],
      [r * 0.42, w * 0.4],
      [r * 0.38, w * 0.72],
      [r * 0.3, w * 0.8],
      [0.001, w * 0.82],
    ],
    32,
  );
  m.add('load', h.P, h.N, h.I, null, extra);
  const nuts = joined(
    Array.from({ length: 8 }, (_, k) => {
      const a = (k * Math.PI) / 4,
        q = r * 0.51,
        at = (y) => [q * Math.cos(a), y, q * Math.sin(a)];
      return tube([at(w * 0.36), at(w * 0.52)], r * 0.036, 6);
    }),
  );
  m.add('steel', nuts.P, nuts.N, nuts.I, null, extra);
  const hub = tube(
    [
      [0, w * 0.7, 0],
      [0, w * 0.92, 0],
    ],
    r * 0.19,
    16,
  );
  m.add('steel', hub.P, hub.N, hub.I, null, extra);
}

const hoodTop = (x) => 1.68 - 0.2 * ss(0.8, 2.02, x) ** 1.4,
  hood = (x, y, z) => {
    const w = mix(0.47, 0.375, ss(0.6, 1.95, x)),
      low = 0.98;
    return smax(
      box(x - 1.24, y, z - (low + 1.7) / 2, 0.73, w, (1.7 - low) / 2, 0.11),
      z - hoodTop(x) + 0.12 * (Math.abs(y) / w) ** 3,
      0.12,
    );
  },
  grille = (x, y, z) =>
    Math.max(
      round([
        [-0.23, 1.05, 0.05],
        [0.23, 1.05, 0.05],
        [0.27, 1.34, 0.05],
        [-0.27, 1.34, 0.05],
      ])(y, z),
      1.7 - x,
    ),
  vent = (x, y, z) =>
    Math.max(
      round([
        [0.86, 1.08, 0.04],
        [1.66, 1.08, 0.04],
        [1.62, 1.32, 0.05],
        [0.92, 1.4, 0.05],
      ])(x, z),
      0.3 - Math.abs(y),
    ),
  lamp = (x, y, z) =>
    Math.max(
      round([
        [0.1, 1.375, 0.02],
        [0.33, 1.375, 0.03],
        [0.3, 1.47, 0.03],
        [0.1, 1.46, 0.02],
      ])(Math.abs(y), z),
      1.7 - x,
    );
const cab = (x, y, z) => {
    const a = Math.abs(y),
      up = ss(1.2, 2.6, z);
    return box(
      x + 0.44 + 0.05 * up * ss(-0.2, 0.4, x) - 0.05 * up * ss(-0.7, -1.3, x),
      a + 0.05 * up,
      z - 1.87,
      0.87,
      0.78,
      0.72,
      0.1,
    );
  },
  frontPane = (x, y, z) => Math.max(box(y, z - 1.98, 0, 0.62, 0.53, 1, 0.07), 0.1 - x),
  backPane = (x, y, z) => Math.max(box(y, z - 2.02, 0, 0.6, 0.47, 1, 0.07), x + 1.0),
  sideLine = round([
    [-1.12, 1.62, 0.12],
    [-0.52, 1.42, 0.1],
    [-0.44, 1.26, 0.05],
    [0.26, 1.26, 0.06],
    [0.2, 2.5, 0.07],
    [-1.1, 2.5, 0.07],
  ]),
  door = (x, z) => Math.abs(x + 0.47) - 0.022,
  sidePane = (x, y, z) => Math.max(sideLine(x, z), 0.5 - Math.abs(y), -door(x, z)),
  pane = (x, y, z) => Math.min(frontPane(x, y, z), backPane(x, y, z), sidePane(x, y, z)),
  roof = (x, y, z) =>
    smax(
      box(x + 0.4, y, z - 2.68, 1.03, 0.85, 0.115, 0.1),
      z - 2.795 + 0.05 * (Math.abs(y) / 0.85) ** 2 + 0.03 * ((x + 0.4) / 1.03) ** 2,
      0.05,
    );
const guard = (x, y, z) => {
    const q = Math.hypot(x - B, z - r2),
      a = Math.abs(y);
    return Math.min(
      Math.max(Math.abs(q - 0.97) - 0.018, Math.abs(a - 0.93) - 0.27, 0.98 - z),
      Math.max(q - 0.985, Math.abs(a - 0.67) - 0.016, 0.98 - z),
    );
  },
  under = (x, y, z) => {
    const a = Math.abs(y);
    return Math.min(
      box(x - 0.35, y, z - 0.8, 1.5, 0.23, 0.26, 0.06),
      box(x + 0.85, y, z - 0.88, 0.5, 0.36, 0.34, 0.1),
      box(x - F, y, z - 0.6, 0.09, 0.72, 0.075, 0.03),
      disc(x - B, a - 0.5, z - r2, 0.17, 0.3, 0.03),
      box(x - 1.9, y, z - 0.86, 0.1, 0.3, 0.17, 0.04),
      limb(x, a, z, [-1.35, 0.33, 0.68], [-1.92, 0.38, 0.5], 0.036),
      limb(x, a, z, [-1.4, 0.3, 1.05], [-1.72, 0.37, 0.58], 0.022),
      box(x + 1.5, y, z - 0.52, 0.28, 0.05, 0.03, 0.01),
    );
  },
  steps = (x, y, z) => {
    const a = Math.abs(y);
    return Math.min(
      box(x + 0.02, a - 0.72, z - 0.52, 0.17, 0.13, 0.016, 0.01),
      box(x + 0.02, a - 0.72, z - 0.8, 0.17, 0.13, 0.016, 0.01),
      box(x - 0.16, a - 0.72, z - 0.76, 0.014, 0.12, 0.27, 0.01),
      box(x + 0.2, a - 0.72, z - 0.76, 0.014, 0.12, 0.27, 0.01),
      box(x + 0.1, a - 0.68, z - 1.06, 0.62, 0.12, 0.05, 0.03),
      box(x - 0.5, a - 0.5, z - 0.74, 0.3, 0.2, 0.2, 0.08),
    );
  };
const wheels = (x, y, z) => {
    const a = Math.abs(y);
    return Math.min(
      disc(x - F, a - y1, z - r1, r1, 0.19, 0.05),
      disc(x - B, a - y2, z - r2, r2, 0.26, 0.06),
    );
  },
  inside = (x, y, z) => box(x + 0.44, y, z - 1.87, 0.81, 0.7, 0.66, 0.08),
  seat = (x, y, z) =>
    Math.min(
      smin(
        box(x + 0.98, y, z - 1.86, 0.06, 0.24, 0.32, 0.05),
        box(x + 0.74, y, z - 1.52, 0.24, 0.25, 0.07, 0.05),
        0.06,
      ),
      box(x - 0.18, y, z - 1.42, 0.14, 0.3, 0.2, 0.06),
      Math.max(
        Math.abs(Math.hypot((x + 0.14) * 0.86 + (z - 1.76) * 0.5, y) - 0.2) - 0.014,
        Math.abs(-(x + 0.14) * 0.5 + (z - 1.76) * 0.86) - 0.014,
      ),
    ),
  shade = (x, y, z) =>
    Math.min(
      hood(x, y, z),
      Math.max(cab(x, y, z), -inside(x, y, z), -pane(x, y, z)),
      roof(x, y, z),
      guard(x, y, z),
      under(x, y, z),
      steps(x, y, z),
      wheels(x, y, z),
      z,
    );

const H = 0.032,
  nose = { lo: [0.45, -0.6, 0.9], hi: [2.1, 0.6, 1.8], h: 0.024 },
  bonnet = surface(hood, nose.lo, nose.hi, nose.h),
  joint = (x, y, z) => Math.min(Math.abs(x - 0.8), Math.abs(z - 1.045));
m.piece('paint', hood, bonnet, {
  keep: [not(grille), not(vent), not(lamp), (x, y, z) => 0.005 - joint(x, y, z)],
  ao: shade,
});
m.piece('dark', hood, bonnet, {
  keep: [not(grille), not(vent), not(lamp), (x, y, z) => joint(x, y, z) - 0.005],
});
const inset = (material, deep, keep, more = {}) => {
  const f = (x, y, z) => hood(x, y, z) + deep;
  m.piece(material, f, surface(f, nose.lo, nose.hi, more.h ?? nose.h), { keep, ...more });
};
inset('dark', 0.035, (x, y, z) => Math.min(grille(x, y, z), vent(x, y, z)) - 0.02);
{
  // The bars over the openings.
  const bars = (x, y, z) => {
    let d = 9;
    for (let k = 0; k < 6; k++) d = Math.min(d, box(z - 1.09 - k * 0.05, 0, 0, 0.008, 1, 1, 0.004));
    return smax(d, Math.abs(hood(x, y, z) + 0.014) - 0.01, 0.008);
  };
  m.piece('plastic', bars, surface(bars, nose.lo, nose.hi, 0.011), {
    keep: (x, y, z) => Math.min(grille(x, y, z), vent(x, y, z)) - 0.004,
    error: 0.0015,
  });
}
inset('beam', 0.008, (x, y, z) => lamp(x, y, z) - 0.001, { h: 0.012, error: 0.001 });

const lo = [-1.45, -0.95, 1.05],
  hi = [0.6, 0.95, 2.7],
  shell = surface(cab, lo, hi, H),
  above = (x, y, z) => z - 2.6,
  belt = (x, y, z) => z - 1.24;
m.piece('gloss', cab, shell, { keep: [not(pane), above, not(belt)], error: 0.002 });
m.piece('plastic', cab, shell, { keep: [not(pane), belt], ao: shade, error: 0.003 });
{
  const f = (x, y, z) => cab(x, y, z) + 0.01;
  m.piece('glass', f, surface(f, lo, hi, H), {
    keep: (x, y, z) => pane(x, y, z) - 0.01,
    error: 0.002,
  });
  m.piece('lining', inside, surface(inside, lo, hi, 0.07), {
    keep: [not(pane, -0.004), above],
    flip: true,
    error: 0.006,
  });
}
m.solid('cloth', seat, {
  lo: [-1.2, -0.5, 1.15],
  hi: [0.4, 0.5, 2.3],
  h: 0.03,
  ao: shade,
  error: 0.004,
});
m.solid('load', roof, {
  lo: [-1.5, -0.95, 2.5],
  hi: [0.75, 0.95, 2.9],
  h: 0.035,
  ao: shade,
  error: 0.002,
});
for (const s of [-1, 1]) {
  // A mudguard: the sheet over the wheel, whose outer edge is turned down, and the wall towards the cab.
  const sheet = swept(
    [
      [0.93, 1.2],
      [0.958, 1.2],
      [0.978, 1.192],
      [0.986, 1.17],
      [0.99, 0.93],
      [0.986, 0.69],
      [0.974, 0.662],
      [0.95, 0.655],
      [0.95, 0.69],
      [0.966, 0.93],
      [0.964, 1.17],
      [0.93, 1.188],
    ].toReversed(),
    [B, r2],
    0.14,
    Math.PI - 0.2,
    26,
    s,
  );
  m.add('paint', sheet.P, sheet.N, sheet.I);
  const wall = { P: [], N: [], I: [] },
    ring = Array.from({ length: 27 }, (_, i) => mix(0.14, Math.PI - 0.2, i / 26)).map((a) => [
      B + 0.965 * Math.cos(a),
      r2 + 0.965 * Math.sin(a),
    ]);
  for (const [y, way] of [
    [0.66, -1],
    [0.685, 1],
  ]) {
    const first = wall.P.length / 3;
    for (const [x, z] of ring) {
      wall.P.push(x, y * s, z);
      wall.N.push(0, way * s, 0);
    }
    for (let k = 1; k < ring.length - 1; k++)
      wall.I.push(
        first,
        ...(way * s > 0 ? [first + k + 1, first + k] : [first + k, first + k + 1]),
      );
  }
  m.add('paint', wall.P, wall.N, wall.I);
  // The small one over a front wheel, and the arm that holds it.
  const small = swept(
    [
      [0.656, 1.075],
      [0.674, 1.07],
      [0.684, 1.05],
      [0.688, 0.9],
      [0.684, 0.75],
      [0.674, 0.73],
      [0.656, 0.725],
      [0.666, 0.9],
    ].toReversed(),
    [F, r1],
    0.95,
    Math.PI - 0.3,
    16,
    s,
  );
  m.add('plastic', small.P, small.N, small.I);
  const arm = tube(
    [
      [F - 0.02, s * 0.6, 0.66],
      [F - 0.05, s * 0.66, 1.1],
      [F - 0.05, s * 0.76, 1.262],
      [F - 0.05, s * 0.95, 1.268],
    ],
    0.018,
    7,
  );
  m.add('plastic', arm.P, arm.N, arm.I);
}
m.solid('steel', under, {
  lo: [-2, -0.9, 0.35],
  hi: [2.05, 0.9, 1.35],
  h: 0.034,
  ao: shade,
  error: 0.004,
});
m.solid('plastic', steps, {
  lo: [-0.9, -0.95, 0.4],
  hi: [0.9, 0.95, 1.2],
  h: 0.026,
  ao: shade,
  error: 0.004,
});

{
  // The exhaust at the right front pillar, and the arms of the mirrors.
  const pipe = joined([
    tube(
      [
        [0.62, -0.56, 1.35],
        [0.62, -0.56, 1.7],
      ],
      0.045,
      10,
    ),
    tube(
      [
        [0.62, -0.56, 1.7],
        [0.62, -0.56, 2.35],
      ],
      0.068,
      12,
    ),
    tube(
      [
        [0.62, -0.56, 2.35],
        [0.62, -0.56, 2.72],
        [0.58, -0.56, 2.86],
      ],
      0.04,
      10,
    ),
  ]);
  m.add('steel', pipe.P, pipe.N, pipe.I);
  const arms = joined(
    [-1, 1].map((s) =>
      tube(
        [
          [0.3, s * 0.74, 2.3],
          [0.42, s * 0.98, 2.34],
          [0.42, s * 1.04, 2.22],
        ],
        0.014,
        7,
      ),
    ),
  );
  m.add('plastic', arms.P, arms.N, arms.I);
}
m.solid(
  'plastic',
  (x, y, z) => box(x - 0.42, Math.abs(y) - 1.05, z - 2.04, 0.035, 0.1, 0.18, 0.03),
  {
    lo: [0.3, -1.25, 1.8],
    hi: [0.55, 1.25, 2.3],
    h: 0.02,
    error: 0.002,
  },
);
// The lamps behind, on the mudguards.
m.solid('tail', (x, y, z) => box(x + 1.93, Math.abs(y) - 1.02, z - 1.36, 0.03, 0.12, 0.05, 0.015), {
  lo: [-2.02, -1.2, 1.25],
  hi: [-1.85, 1.2, 1.46],
  h: 0.013,
  error: 0.001,
});
m.solid(
  'plastic',
  (x, y, z) => box(x + 1.83, Math.abs(y) - 1.02, z - 1.36, 0.075, 0.13, 0.06, 0.02),
  {
    lo: [-1.98, -1.22, 1.24],
    hi: [-1.7, 1.22, 1.48],
    h: 0.018,
    error: 0.002,
  },
);
// The lamp that warns, on the roof.
m.solid('beacon', (x, y, z) => disc(x + 0.95, z - 2.87, y - 0.5, 0.062, 0.075, 0.03), {
  lo: [-1.05, 0.4, 2.77],
  hi: [-0.85, 0.6, 2.98],
  h: 0.012,
  error: 0.001,
});

/** A flat shape behind the cab, towards who comes from behind. */
const flat = (material, points, x, y0, z0) => {
  const P = [],
    N = [],
    I = [];
  for (const [y, z] of points) {
    P.push(x, y0 - y, z0 + z);
    N.push(-1, 0, 0);
  }
  for (let k = 1; k < points.length - 1; k++) I.push(0, k, k + 1);
  m.add(material, P, N, I);
};
/** The triangle of a slow vehicle, whose corners are cut off (LGF). */
const slow = (side, cut) => {
  const high = side * 0.866,
    c = [
      [-side / 2, -high / 3],
      [side / 2, -high / 3],
      [0, (high * 2) / 3],
    ];
  return c.flatMap((p, i) => {
    const [q, r] = [c[(i + 2) % 3], c[(i + 1) % 3]],
      to = ([a, b]) => [p[0] + ((a - p[0]) * cut) / side, p[1] + ((b - p[1]) * cut) / side];
    return [to(q), to(r)];
  });
};
flat('slowrim', slow(0.47, 0.07), -1.402, 0, 1.4);
flat('slow', slow(0.29, 0.02), -1.406, 0, 1.4);
m.solid('plastic', (x, y, z) => box(x + 1.37, y, z - 1.42, 0.02, 0.2, 0.18, 0.01), {
  lo: [-1.42, -0.25, 1.2],
  hi: [-1.3, 0.25, 1.65],
  h: 0.02,
  error: 0.002,
});
flat(
  'plate',
  [
    [-0.13, -0.045],
    [0.13, -0.045],
    [0.13, 0.045],
    [-0.13, 0.045],
  ],
  -1.965,
  0.86,
  1.2,
);

const solid = (x, y, z) =>
  Math.min(
    hood(x, y, z),
    cab(x, y, z),
    roof(x, y, z),
    guard(x, y, z) - 0.04,
    under(x, y, z),
    wheels(x, y, z),
  );
m.piece('caster', solid, surface(solid, [-2.2, -1.35, -0.05], [2.15, 1.35, 2.95], 0.1), {
  error: 0.025,
});
wheel(r1, 0.18, 17, false);
wheel(r2, 0.25, 19, true);
m.together().save(DIR, {
  wheels: [
    [F, y1],
    [F, -y1],
    [B, y2, 1],
    [B, -y2, 1],
  ],
  radius: r1,
  large: r2,
  long: [-1.97, 2.02],
  half: 1.2,
});
