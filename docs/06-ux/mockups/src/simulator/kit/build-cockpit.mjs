// The driver's place of our own car, for the view through the windscreen. The same measures as car.mjs.
import { DIR, Model, joined, surface, tube } from './model.mjs';
import * as C from './car.mjs';
import { elbow, hand, held, nail, sleeve, wrist } from './hand.mjs';
import { box, bump, curve, egg, limb, mix, outline, rounded, smax, smin, ss } from './solid.mjs';
const m = new Model('cockpit'),
  not =
    (f, d = 0) =>
    (x, y, z) =>
      d - f(x, y, z),
  Y = 0.36;
// The dashboard: a soft top that falls towards the windscreen, a face with a band of wood, and a hood over the instrument.
const prof = outline(
  curve([
    [1.3, 0.955],
    [1.05, 0.965],
    [0.82, 0.958],
    [0.7, 0.935],
    [0.655, 0.9],
    [0.65, 0.855],
    [0.668, 0.8],
    [0.69, 0.72],
    [0.74, 0.6],
    [0.86, 0.5],
    [1.3, 0.5],
  ]),
);
const dash = (x, y, z) => {
  const a = Math.abs(y),
    q = 0.07 * (a / 0.8) ** 2.4;
  let d = smax(prof(x - q, z + 0.012 * (a / 0.8) ** 2), a - 0.775, 0.05);
  const hood = smax(egg(x - 0.79, y - Y, z - 0.935, 0.2, 0.215, 0.075), 0.62 - x, 0.02);
  d = smin(d, hood, 0.05);
  return smax(
    d,
    -smax(box(x - 0.6, y - Y, z - 0.93, 0.085, 0.155, 0.047, 0.03), -(x - 0.5), 0.01),
    0.012,
  );
};
const console_ = (x, y, z) =>
  smin(
    box(x - 0.42, y + 0.0, z - 0.56, 0.42, 0.105, 0.09, 0.05),
    box(x - 0.05, y, z - 0.63, 0.2, 0.1, 0.07, 0.05),
    0.06,
  );
const vents = [
    [-0.66, 0.11],
    [-0.24, 0.085],
    [0.09, 0.0],
    [0.665, 0.085],
  ].filter((v) => v[1] > 0),
  vent = (x, y, z) => {
    let d = 9;
    for (const [c, w] of vents)
      d = Math.min(d, box(x - 0.68, y - c, z - 0.805, 0.09, w, 0.026, 0.014));
    return d;
  };
const band = (x, y, z) =>
    Math.max(Math.abs(z - 0.862 + 0.01 * (Math.abs(y) / 0.8) ** 2) - 0.019, x - 0.8),
  screen = (x, y, z) => {
    const c = Math.cos(0.16),
      s = Math.sin(0.16),
      u = (x - 0.635) * c - (z - 0.985) * s,
      w = (x - 0.635) * s + (z - 0.985) * c;
    return box(u, y + 0.055, w, 0.009, 0.148, 0.088, 0.008);
  };
const face = (x, y, z) => smin(dash(x, y, z), console_(x, y, z), 0.04),
  all = (x, y, z) => Math.min(face(x, y, z), screen(x, y, z)),
  cavity = C.inside,
  shade = (x, y, z) => Math.min(all(x, y, z), -cavity(x, y, z));
const lo = [0.3, -0.82, 0.45],
  hi = [1.32, 0.82, 1.04],
  skin = surface(face, lo, hi, 0.017),
  front = (x, y, z) => Math.max(x - 0.79, 0.76 - z);
m.piece('top', face, skin, {
  keep: [not(band), not(vent), (x, y, z) => 0.755 - z - 0.4 * Math.max(0, x - 0.8)],
  ao: shade,
  error: 0.0012,
});
m.piece('low', face, skin, {
  keep: [not(vent), (x, y, z) => z - 0.755 + 0.4 * Math.max(0, x - 0.8)],
  ao: shade,
  error: 0.002,
});
m.piece('wood', face, skin, {
  keep: [band, not(vent), (x, y, z) => 0.755 - z - 0.4 * Math.max(0, x - 0.8)],
  ao: shade,
  error: 0.0012,
});
m.solid('dark', (x, y, z) => Math.max(vent(x, y, z) - 0.002, -(vent(x, y, z) + 0.004), x - 0.76), {
  lo: [0.58, -0.8, 0.76],
  hi: [0.8, 0.8, 0.85],
  h: 0.012,
  error: 0.005,
});
m.solid(
  'chrome',
  (x, y, z) => {
    let d = 9;
    for (const [c, w] of vents) {
      for (const k of [-0.013, 0, 0.013])
        d = Math.min(
          d,
          box(
            x - 0.682 - 0.07 * (Math.abs(c) / 0.8) ** 2.4,
            y - c,
            z - 0.805 - k,
            0.012,
            w - 0.006,
            0.0022,
            0.001,
          ),
        );
    }
    return d;
  },
  { lo: [0.62, -0.8, 0.77], hi: [0.78, 0.8, 0.84], h: 0.006, error: 0.0015 },
);
m.solid('dark', screen, {
  lo: [0.58, -0.23, 0.87],
  hi: [0.69, 0.12, 1.1],
  h: 0.009,
  error: 0.001,
  ao: shade,
});
const slab = (name, cx, cy, cz, w, h, tilt) => {
  const c = Math.cos(tilt),
    s = Math.sin(tilt),
    P = [],
    N = [];
  for (const [a, b] of [
    [1, -1],
    [-1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    P.push(cx + s * b * h, cy + a * w, cz + c * b * h);
    N.push(-c, 0, s);
  }
  m.add(name, P, N, [0, 1, 2, 0, 2, 3], null);
};
slab('map', 0.635 - 0.0102, -0.055, 0.985 + 0.0016, 0.142, 0.082, 0.16);
slab('gauge', 0.672, Y, 0.93, 0.14, 0.042, 0.1);
// The lining of the cabin: light above the windows' lower edge, and the doors under it.
const cave = surface(cavity, [-1.75, -0.92, 0.36], [1.3, 0.92, 1.52], 0.034),
  rest = (x, y, z) => {
    const a = Math.abs(y);
    return smin(
      box(x + 0.05, a - 0.735, z - 0.74, 0.34, 0.05, 0.035, 0.03),
      box(x - 0.22, a - 0.755, z - 0.9, 0.09, 0.02, 0.014, 0.01),
      0.01,
    );
  };
m.piece('lining', cavity, cave, {
  keep: [not(C.glass, -0.002), (x, y, z) => 1.012 - z, (x, y, z) => x - 1.2],
  flip: true,
  error: 0.0025,
  ao: shade,
});
m.piece('door', cavity, cave, {
  keep: [not(C.glass, -0.002), (x, y, z) => z - 1.012, (x, y, z) => x - 0.98],
  flip: true,
  error: 0.003,
  ao: shade,
});
m.solid('top', rest, {
  lo: [-0.5, -0.83, 0.65],
  hi: [0.4, 0.83, 0.96],
  h: 0.016,
  error: 0.002,
  ao: shade,
});
// The mirror under the roof, with a picture of its own.
const mir = (x, y, z) => {
  const c = Math.cos(0.32),
    s = Math.sin(0.32),
    u = (x - 0.33) * c + (y - 0.0) * s,
    v = -(x - 0.33) * s + (y - 0.0) * c;
  return smin(
    box(u - 0.012, v, z - 1.315, 0.016, 0.122, 0.034, 0.016),
    limb(x, y, z, [0.36, 0, 1.33], [0.42, 0, 1.385], 0.012, 0.018),
    0.02,
  );
};
m.solid('dark', mir, { lo: [0.24, -0.16, 1.26], hi: [0.5, 0.16, 1.42], h: 0.008, error: 0.001 });
{
  const c = Math.cos(0.32),
    s = Math.sin(0.32),
    P = [],
    N = [];
  for (const [a, b] of [
    [1, -1],
    [-1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const v = a * 0.116,
      u = -0.0052;
    P.push(0.33 + u * c - v * s, u * s + v * c, 1.315 + b * 0.028);
    N.push(-c, -s, 0);
  }
  m.add('rearview', P, N, [0, 1, 2, 0, 2, 3], null);
}
// The seat beside the driver, and the sun visors.
m.solid(
  'seat',
  (x, y, z) => {
    const a = Math.abs(y + 0.36),
      t = (z - 0.62) * 0.22;
    return smin(
      smin(
        box(x + 0.24 + t, a, z - 0.78, 0.055, 0.22, 0.3, 0.05),
        box(x + 0.32, a, z - 1.17, 0.04, 0.12, 0.075, 0.035),
        0.03,
      ),
      box(x - 0.04, a, z - 0.5, 0.26, 0.23, 0.07, 0.05),
      0.05,
    );
  },
  { lo: [-0.55, -0.62, 0.42], hi: [0.34, -0.1, 1.27], h: 0.024, error: 0.004, ao: shade },
);
m.solid(
  'lining',
  (x, y, z) =>
    box(x - 0.2, Math.abs(y) - Y, z - 1.375 + 0.05 * (x - 0.2), 0.075, 0.165, 0.006, 0.005),
  { lo: [0.1, -0.56, 1.34], hi: [0.32, 0.56, 1.41], h: 0.011, error: 0.002 },
);
// The steering wheel round its own middle, in the plane of y and z, with two hands on it.
const R = 0.182,
  ring = (x, y, z) => {
    const r = Math.hypot(y, z),
      a = Math.atan2(z, y);
    return (
      Math.hypot(r - R, x * 0.94) -
      0.0152 -
      0.0022 * (bump(a, held, 0.35) + bump(a, Math.PI - held, 0.35))
    );
  },
  spoke = (x, y, z) => {
    const side = smax(
        box(
          x - 0.006 - 0.05 * (1 - Math.min(1, Math.abs(y) / R)) * 0,
          Math.abs(y) - 0.11,
          z + 0.006 + 0.03 * ss(0.06, 0.17, Math.abs(y)) * 0,
          0.009,
          0.075,
          0.018,
          0.008,
        ),
        -1,
        0.01,
      ),
      down = box(x - 0.006, y, z + 0.11, 0.009, 0.02, 0.07, 0.008);
    return Math.min(side, down);
  },
  pad = (x, y, z) =>
    smax(egg(x - 0.012, y, z + 0.008, 0.036, 0.075, 0.062), Math.abs(x) - 0.024, 0.012);
const wb = { lo: [-0.06, -0.22, -0.22], hi: [0.07, 0.22, 0.22] };
m.solid('leather', ring, { ...wb, h: 0.006, error: 0.0003, extra: { turn: 1 } });
m.solid('spoke', spoke, { ...wb, h: 0.008, error: 0.001, extra: { turn: 1 } });
m.solid('leather', pad, { ...wb, h: 0.006, error: 0.0003, extra: { turn: 1 } });
m.solid(
  'chrome',
  (x, y, z) =>
    Math.min(
      ...[-0.012, 0.012].map((q) =>
        box(x + 0.004, Math.abs(y) - 0.115, z + 0.006 - q * 0.8, 0.004, 0.016, 0.0052, 0.003),
      ),
    ),
  { ...wb, h: 0.0024, error: 0.0002, extra: { turn: 1 } },
);
// The left hand on the rim with its arm, and the right one as in a mirror. The arm says so, because it
// bends at the wrist and the elbow when the wheel turns.
const [cos, sin] = [Math.cos(held), Math.sin(held)],
  /** Turns a shape round the middle of the wheel to where the hand holds it, from millimetres to metres. */
  onRim = (f, s) => (x, y, z) =>
    f(x * 1000, (s * y * cos + z * sin - R) * 1000, (z * cos - s * y * sin) * 1000) / 1000,
  place = ([x, y, z]) => [
    x / 1000,
    (y / 1000 + R) * cos - (z / 1000) * sin,
    (y / 1000 + R) * sin + (z / 1000) * cos,
  ];
for (const s of [1, -1]) {
  const [skin, cloth, own] = [hand, sleeve, nail].map((f) => onRim(f, s)),
    whole = (x, y, z) => Math.min(ring(x, y, z), skin(x, y, z), cloth(x, y, z)),
    of = (f, [x0, y0, z0], [x1, y1, z1], h) =>
      surface(f, [x0, s > 0 ? y0 : -y1, z0], [x1, s > 0 ? y1 : -y0, z1], h),
    fist = of(skin, [-0.14, 0.09, -0.06], [0.06, 0.26, 0.16], 0.0014),
    fine = { ao: whole, reach: 0.07, fine: 0.0006, extra: { hand: s } };
  m.piece('skin', skin, fist, { ...fine, keep: not(own), error: 0.00025 });
  m.piece('nail', skin, fist, { ...fine, keep: own, error: 0.0001 });
  m.piece('sleeve', cloth, of(cloth, [-0.42, 0.1, -0.08], [-0.06, 0.34, 0.18], 0.0024), {
    ao: whole,
    reach: 0.07,
    error: 0.0004,
    extra: { hand: s, arm: 1 },
  });
}
m.save(DIR, {
  wheel: [0.405, Y, 0.822],
  tilt: 0.42,
  eye: [-0.12, Y, 1.2],
  rim: R,
  wrist: place(wrist),
  elbow: place(elbow),
});
