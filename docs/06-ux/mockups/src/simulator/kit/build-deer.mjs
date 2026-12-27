// A roe deer of soft shapes, in pieces that move at the joints: a doe, without antlers. node build-deer.mjs
import { DIR, Model } from './model.mjs';
import { ball, bump, egg, limb, smax, smin, ss } from './solid.mjs';
const m = new Model('deer'),
  /** Where the legs hang on the body, and how long their upper parts are, in metres over the ground. */
  shoulder = [0.27, 0.07, 0.56],
  knee = [0.262, 0.07, 0.3],
  hip = [-0.29, 0.074, 0.6],
  hock = [-0.405, 0.074, 0.315];
const not =
  (f, d = 0) =>
  (x, y, z) =>
    d - f(x, y, z);

const trunk = (x, y, z) => {
    let d = smin(
      egg(x - 0.24, y, z - 0.605, 0.235, 0.112, 0.17),
      egg(x + 0.02, y, z - 0.63, 0.3, 0.112, 0.14),
      0.12,
    );
    d = smin(d, egg(x + 0.29, y, z - 0.655, 0.205, 0.12, 0.165), 0.12);
    return smin(d, limb(x, y, z, [-0.47, 0, 0.71], [-0.505, 0, 0.665], 0.03, 0.018), 0.03);
  },
  neck = (x, y, z) =>
    smin(
      limb(x, y, z, [0.36, 0, 0.66], [0.5, 0, 0.84], 0.098, 0.064),
      limb(x, y, z, [0.5, 0, 0.84], [0.575, 0, 1.01], 0.064, 0.048),
      0.06,
    ),
  head = (x, y, z) => {
    const a = Math.abs(y);
    let d = smin(
      egg(x - 0.608, y, z - 1.055, 0.088, 0.055, 0.062),
      limb(x, y, z, [0.65, 0, 1.035], [0.785, 0, 0.982], 0.046, 0.026),
      0.05,
    );
    // The bones over the eyes, and the soft lines beside the nose.
    d = smin(d, egg(x - 0.645, a - 0.036, z - 1.078, 0.032, 0.018, 0.018), 0.02);
    return d + 0.005 * bump(x, 0.735, 0.03) * bump(z, 0.99, 0.02) * ss(0.006, 0.02, a);
  },
  /** An ear, which stands up and out like a leaf, with a hollow in front. */
  ear = (x, y, z) => {
    const a = Math.abs(y) - 0.04,
      q = z - 1.095,
      u = a * 0.86 - q * 0.5,
      v = a * 0.5 + q * 0.86,
      w = x - 0.572 + 0.12 * v,
      wide = 0.034 * Math.sin(Math.PI * Math.min(1, Math.max(0, (v + 0.02) / 0.185)) ** 0.8);
    return smax(
      smax(Math.abs(w + 9 * u * u) - 0.007, Math.abs(u) - wide, 0.012),
      Math.abs(v - 0.075) - 0.088,
      0.012,
    );
  },
  body = (x, y, z) => smin(smin(trunk(x, y, z), neck(x, y, z), 0.09), head(x, y, z), 0.035),
  /** The hair is lighter below, and white round the tail. */
  below = (x, y, z) =>
    z - (0.545 - 0.1 * ss(0.2, 0.42, x) + 0.012 * Math.sin(x * 21)) + 9 * ss(0.33, 0.45, x),
  rump = (x, y, z) => Math.hypot((x + 0.52) * 0.62, y * 1.02, (z - 0.645) * 0.92) - 0.094,
  chin = (x, y, z) => Math.max(z - 0.985 + 0.36 * (x - 0.72), 0.665 - x, x - 0.79),
  nose = (x) => 0.794 - x;
const lo = [-0.6, -0.2, 0.36],
  hi = [0.9, 0.2, 1.2],
  coat = (material, keep) =>
    m.solid(material, body, {
      lo,
      hi,
      h: 0.0125,
      keep,
      error: 0.0016,
      ao: (x, y, z) => Math.min(body(x, y, z), z),
      reach: 0.4,
      extra: { piece: 'body' },
    });
coat('fur', [not(below), not(rump), not(chin), not(nose)]);
coat('furlight', [below, not(rump), not(chin), not(nose)]);
coat('furwhite', [(x, y, z) => Math.min(rump(x, y, z), chin(x, y, z)), not(nose)]);
coat('nose', nose);
const small = (material, f, box, h) =>
  m.solid(material, f, { lo: box[0], hi: box[1], h, error: 0.0012, extra: { piece: 'body' } });
const ears = [
  [0.5, -0.2, 1.05],
  [0.66, 0.2, 1.3],
];
m.solid('fur', ear, {
  lo: ears[0],
  hi: ears[1],
  h: 0.006,
  error: 0.0012,
  keep: (x, y, z) => x - 0.572 + 0.12 * (z - 1.08),
  extra: { piece: 'body' },
});
m.solid('furlight', ear, {
  lo: ears[0],
  hi: ears[1],
  h: 0.006,
  error: 0.0012,
  keep: (x, y, z) => 0.572 - 0.12 * (z - 1.08) - x,
  extra: { piece: 'body' },
});
small(
  'eye',
  (x, y, z) => ball(x - 0.655, Math.abs(y) - 0.0415, z - 1.062, 0.0145),
  [
    [0.6, -0.08, 1.02],
    [0.7, 0.08, 1.1],
  ],
  0.006,
);

/** A piece of a leg, with its joint at the origin. It is the same to the left and to the right, and the body throws no shade on it, because it swings out from there. */
const leg = (piece, material, f, [ox, oy, oz], box, keep) =>
  m.solid(material, (x, y, z) => f(x + ox, y + oy, z + oz), {
    lo: box[0],
    hi: box[1],
    h: 0.0085,
    error: 0.0012,
    keep: keep && ((x, y, z) => keep(z + oz)),
    ao: (x, y, z) => Math.min(f(x + ox, y + oy, z + oz), z + oz),
    reach: 0.3,
    extra: { piece },
  });
const [sx, sy, sz] = shoulder,
  [hx, hy, hz] = hip,
  arm = (x, y, z) =>
    smin(
      egg(x - sx + 0.012, y - sy, z - sz + 0.005, 0.07, 0.034, 0.105),
      limb(x, y, z, [sx - 0.012, sy, sz - 0.07], [knee[0], sy, knee[2]], 0.036, 0.0205),
      0.05,
    ),
  thigh = (x, y, z) =>
    smin(
      smin(
        egg(x - hx - 0.012, y - hy, z - hz + 0.03, 0.105, 0.042, 0.14),
        limb(x, y, z, [hx + 0.045, hy, hz - 0.13], [hx - 0.02, hy, hz - 0.2], 0.05, 0.034),
        0.05,
      ),
      limb(x, y, z, [hx - 0.02, hy, hz - 0.2], [hock[0], hy, hock[2]], 0.034, 0.02),
      0.04,
    ),
  hoofAt = 0.036,
  shank =
    ([ax, ay, az], fx) =>
    (x, y, z) => {
      let d = limb(x, y, z, [ax, ay, az], [fx - 0.012, ay, 0.085], 0.0205, 0.0145);
      d = smin(
        d,
        limb(x, y, z, [fx - 0.012, ay, 0.085], [fx + 0.004, ay, 0.034], 0.0175, 0.0165),
        0.012,
      );
      return smax(
        smin(
          d,
          limb(x, y, z, [fx + 0.004, ay, 0.034], [fx + 0.016, ay, 0.012], 0.018, 0.021),
          0.01,
        ),
        -z,
        0.006,
      );
    },
  foreleg = shank(knee, 0.275),
  hindleg = shank(hock, -0.372);
leg('arm', 'fur', arm, shoulder, [
  [-0.14, -0.08, -0.32],
  [0.12, 0.06, 0.14],
]);
leg('thigh', 'fur', thigh, hip, [
  [-0.2, -0.1, -0.34],
  [0.16, 0.08, 0.16],
]);
for (const [piece, f, at] of [
  ['fore', foreleg, knee],
  ['hind', hindleg, hock],
]) {
  const box = [
    [-0.08, -0.05, -at[2] - 0.02],
    [0.1, 0.05, 0.05],
  ];
  leg(piece, 'fur', f, at, box, (z) => hoofAt - z);
  leg(piece, 'hoof', f, at, box, (z) => z - hoofAt);
}
m.together().save(DIR, { shoulder, knee, hip, hock });
