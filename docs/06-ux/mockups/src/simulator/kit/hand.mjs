// The hand that holds the steering wheel, and the arm behind it, with the measures of a grown-up.
// This is the left one. Its axes follow the rim where it holds: x away from the driver, y out from the
// middle of the wheel and z up along the rim. In here everything is in millimetres.
import { clamp, limb, mix, smax, smin, ss } from './solid.mjs';

/** From the middle of the wheel to the middle of its rim. */
const rim = 182;
/** Where on the rim the hand is, in radians above a quarter to three. */
export const held = 0.33;

const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const minus = (a, b) => plus(a, b, -1);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a) => {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
};
/** A direction without the part of it that goes along another. */
const beside = (a, b) => unit(plus(a, b, -dot(a, b)));

/** A place round the rim: how far round it from its outside towards its front in degrees, how far from its middle, and how far along it. */
const round = (turn, far, along) => {
  const [a, f] = [along / rim, (turn * Math.PI) / 180],
    out = rim + far * Math.cos(f);
  return [far * Math.sin(f), out * Math.cos(a) - rim, out * Math.sin(a)];
};

/** The joints of the fingers from the knuckle to the tip, the first finger first, and how thick each is there. */
const fingers = [
  [
    [round(-22, 31.6, 28.6), round(56, 31.8, 27.4), round(106, 27.2, 25), round(143, 24.4, 23.2)],
    [10.4, 9.3, 8.3, 7.3],
  ],
  [
    [round(-20, 33.2, 9.6), round(61, 33, 9), round(112, 27.6, 7.8), round(150, 24.6, 7)],
    [10.6, 9.6, 8.6, 7.6],
  ],
  [
    [round(-18, 31.8, -9.2), round(59, 31.9, -9), round(109, 26.8, -9), round(146, 24, -8.8)],
    [10.1, 9.1, 8.1, 7.1],
  ],
  [
    [
      round(-14, 29, -26.8),
      round(53, 29.2, -25.4),
      round(97, 24.8, -24.2),
      round(130, 22.6, -23.4),
    ],
    [9, 8, 7.1, 6.3],
  ],
].map(([joints, thick]) => ({ joints, thick }));
/** The wrist, and where the elbow is. */
export const wrist = [-97, 6, -26];
export const elbow = [-349, 34, -58];

const along = unit(minus(fingers[1].joints[0], wrist)),
  // Across the back of the hand, from the little finger to the first one, and out from it.
  across = beside([0, 0, 1], along),
  back = unit(cross(across, along));
/** From the wrist: so far towards the knuckles, so far towards the first finger and so far out from the back of the hand. */
const from = (a, b, c = 0) => plus(plus(plus(wrist, along, a), across, b), back, c);

/** The thumb: where it leaves the wrist, its two joints and its tip. It lies over the rim. */
const thumb = {
  joints: [from(24, 15, -8), [-38, 7, 20], [-28, -15.5, 36], [-16.5, -30.5, 44]],
  thick: [14, 11.4, 10.2, 8.6],
};
const tip = unit(minus(thumb.joints[3], thumb.joints[2])),
  // Out from the nail of the thumb, and across it.
  nailUp = beside([-0.66, -0.3, 0.62], tip),
  nailAcross = cross(tip, nailUp);

/** A bone with its flesh, a little slimmer between its joints. */
const bone = (x, y, z, A, B, r1, r2, slim) => {
  const b = minus(B, A),
    t = clamp(((x - A[0]) * b[0] + (y - A[1]) * b[1] + (z - A[2]) * b[2]) / dot(b, b), 0, 1);
  return (
    Math.sqrt(
      (x - A[0] - b[0] * t) ** 2 + (y - A[1] - b[1] * t) ** 2 + (z - A[2] - b[2] * t) ** 2,
    ) -
    mix(r1, r2, t) +
    slim * Math.sin(Math.PI * t)
  );
};
const ballAt = (x, y, z, [a, b, c], r) => Math.sqrt((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2) - r;

const bases = [11.5, 4, -4, -11].map((b) => from(18, b)),
  knuckles = fingers.map(({ joints: [first] }) => plus(first, back, 2.6)),
  // The sinews from the wrist to the knuckles.
  sinews = fingers.map(({ joints: [first] }, k) => [
    from(24, [7, 2.5, -2, -6][k], 11),
    plus(first, back, [9.6, 10, 9.4, 8.3][k]),
  ]);

const finger = (x, y, z, { joints: [a, b, c, d], thick: [p, q, r, s] }) =>
  smin(
    smin(bone(x, y, z, a, b, p, q, -0.5), bone(x, y, z, b, c, q, r, -0.2), 4),
    bone(x, y, z, c, d, r, s, -0.2),
    4,
  );
const palm = (x, y, z) => {
  let d = 1e3;
  fingers.forEach(({ joints: [first] }, k) => {
    d = smin(d, limb(x, y, z, bases[k], first, 12.4, [11, 11.4, 10.8, 9.8][k]), 10);
  });
  // The heel of the hand under the little finger.
  d = smin(d, limb(x, y, z, from(20, -9, -5), from(62, -18, -4), 13, 11), 12);
  knuckles.forEach((at, k) => {
    d = smin(d, ballAt(x, y, z, at, [8.9, 9.2, 8.7, 7.7][k]), 9);
  });
  for (const [A, B] of sinews) d = smin(d, limb(x, y, z, A, B, 2, 2.4), 5);
  // Towards the wrist the hand becomes as narrow as the arm.
  const on = dot(minus([x, y, z], wrist), along);
  return on > 30 ? d : mix(pair(x, y, z, wrist, from(26, 0), 17.6, 18.4), d, ss(2, 30, on));
};
/** Two bones side by side, as those of the arm, which is wider than it is thick. */
const pair = (x, y, z, A, B, r1, r2, apart = 8.5) =>
  smin(
    limb(x, y, z, plus(A, across, apart), plus(B, across, apart), r1, r2),
    limb(x, y, z, plus(A, across, -apart), plus(B, across, -apart), r1, r2),
    10,
  );

/** The last joint of the thumb is broad and flat. Gives how far a place is from its skin, along it from the joint, and across its nail. */
const last = (x, y, z) => {
  const [, , A, B] = thumb.joints,
    p = [x - A[0], y - A[1], z - A[2]],
    long = Math.hypot(...minus(B, A)),
    on = dot(p, tip),
    t = clamp(on / long, 0, 1),
    v = plus(p, tip, -t * long),
    out = dot(v, nailUp),
    side = dot(v, nailAcross),
    rest = on - t * long,
    r = mix(thumb.thick[2], thumb.thick[3] + 1, ss(0, 0.7, t));
  return [Math.sqrt(side * side + (out / 0.8) ** 2 + rest * rest) - r, on, side, out];
};
/** Where the nail is: below zero inside of its outline. */
const outline = (on, side) =>
  ((Math.abs(side) / 6.9) ** 2.6 + (Math.abs(on - 19.6) / 8.6) ** 2.6) ** (1 / 2.6) - 1;
const thumbAt = (x, y, z) => {
  const { joints, thick } = thumb;
  let d = bone(x, y, z, joints[0], joints[1], thick[0], thick[1], -0.6);
  d = smin(d, bone(x, y, z, joints[1], joints[2], thick[1], thick[2], 0.5), 6);
  const [skin, on, side, out] = last(x, y, z);
  if (out < 0) return smin(d, skin, 4);
  // The skin lies round the nail like a frame, and the nail rises towards its end.
  const edge = outline(on, side);
  return smin(
    d,
    skin + 0.5 * Math.exp(-((edge / 0.09) ** 2)) - 0.45 * ss(15, 27, on) * ss(0, -0.25, edge),
    4,
  );
};
/** Below zero where the skin of the hand is the nail of the thumb. */
export const nail = (x, y, z) => {
  const [skin, on, side, out] = last(x, y, z);
  return Math.max(outline(on, side) * 7, 1 - out, skin - 3);
};

/** How far a place is from the skin of the hand. */
export const hand = (x, y, z) => {
  let d = 1e3;
  // The fingers lie close together, with a fold between them.
  for (const each of fingers) d = smin(d, finger(x, y, z, each), 2.4);
  d = smin(d, palm(x, y, z), 8);
  // The skin between the thumb and the first finger is loose.
  return smin(d, thumbAt(x, y, z), 10);
};

const arm = unit(minus(elbow, wrist)),
  long = Math.hypot(...minus(elbow, wrist));
/** The sleeve: a soft pullover with a cuff round the wrist, where the hand can turn, and a few folds. */
export const sleeve = (x, y, z) => {
  const p = minus([x, y, z], wrist),
    t = dot(p, arm),
    side = Math.atan2(dot(p, across), dot(p, back)),
    round_ =
      Math.hypot(...plus(p, arm, -t)) -
      mix(29, 44, ss(0, long, t)) -
      3 * ss(30, 46, t) * ss(135, 46, t),
    flat = pair(x, y, z, wrist, plus(wrist, arm, 120), 25, 28.6),
    // Folds that wind a part of the way round the arm, each at a slant of its own.
    folds = [
      [66, 0.6, 9, 1.7],
      [94, 2.9, -13, 2],
      [121, -1.2, 12, 1.8],
      [154, 1.7, -10, 2.2],
      [190, -2.6, 14, 1.9],
    ].reduce((sum, [on, way, slant, high]) => {
      const off = Math.atan2(Math.sin(side - way), Math.cos(side - way));
      return sum + high * Math.exp(-(((t - on - slant * off) / 7) ** 2) - (off / 1.1) ** 2);
    }, 0),
    seam = 1 * Math.exp(-(((t - 33) / 2.4) ** 2)),
    whole = smax(mix(flat, round_, ss(20, 80, t)) - folds + seam, -3 - t, 7);
  return smax(whole, -pair(x, y, z, plus(wrist, arm, -20), plus(wrist, arm, 12), 20.4, 20), 4);
};
