// People whose body is one soft shape. The app bends it at the joints as skin
// and cloth bend, so nobody comes in pieces. Each point says which bones carry
// it. They stand with the feet on the ground, look along x, and hold the arms a
// little out from the body.
import { DIR, Model } from './model.mjs';
import { box, bump, clamp, egg, limb, mix, smax, smin, ss } from './solid.mjs';

/** The bones, in the order in which the app sets them. Those of the limbs come in pairs, first the left one. */
const bones = ['pelvis', 'chest', 'head', 'tail'].concat(
  ['upper', 'fore', 'hand', 'thigh', 'shin', 'foot', 'toes'].flatMap((name) => [`${name}L`, `${name}R`]),
);
const at = Object.fromEntries(bones.map((name, index) => [name, index]));

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => a.map((v) => v / Math.hypot(...a));
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const on = (from, way, far) => from.map((v, i) => v + way[i] * far);
/** A tube of cloth that stands between two heights, each with how deep and how wide it is. */
const cone = (x, y, z, [z0, a0, b0], [z1, a1, b1], r) => {
  const t = clamp((z - z0) / (z1 - z0), 0, 1);
  const side = egg(x, y, 0, mix(a0, a1, t), mix(b0, b1, t), 1);
  return smax(side, Math.abs(z - (z0 + z1) / 2) - Math.abs(z1 - z0) / 2, r);
};

/**
 * Somebody. `k` is how large they are, where 1 is 1.70 m. `wide` is how far out
 * the shoulders are, `trunk`, `seat`, `arms` and `legs` how thick those are, and
 * `head` and `hands` how large.
 */
function person(name, o) {
  const { k = 1, wide = 0.17, trunk = 1, seat = 1, arms = 1, legs = 1, head = 1, hands = 1 } = o;
  const m = new Model(name);
  const hip = [0, 0.086, 0.905];
  const knee = [0.01, 0.09, 0.49];
  const ankle = [-0.01, 0.094, 0.085];
  const shoulder = [-0.014, wide, 1.375];
  const down = unit([0.06, 0.296, -0.955]);
  const [upper, fore] = [0.282, 0.245];
  const elbow = on(shoulder, down, upper);
  const wrist = on(shoulder, down, upper + fore);
  const skull = [-0.004, 0, 1.505];
  const nose = o.nose ?? 1;
  const crown = [0.01, 0, 1.595];

  // The body under the clothes, and the clothes.
  const chest = (x, a, z) => {
    let d = smin(
      egg(x + 0.004, a, z - 1.285, 0.119 * trunk, 0.158 * trunk, 0.165),
      egg(x - 0.004, a, z - 1.11, 0.106 * trunk * (o.waist ?? 1), 0.14 * trunk * (o.waist ?? 1), 0.16),
      0.09,
    );
    d = smin(d, egg(x, a, z - 0.955, 0.118 * seat, 0.156 * seat, 0.125), 0.09);
    d = smin(d, limb(x, a, z, [-0.018, 0.034, 1.436], [-0.014, wide - 0.006, 1.374], 0.041, 0.044 * arms), 0.055);
    d = smin(d, egg(x + 0.045, a, z - 1.33, 0.078 * trunk, 0.125 * trunk, 0.1), 0.06);
    if (o.bust) d = smin(d, egg(x - 0.064, a - 0.052, z - 1.282, 0.05, 0.056, 0.054), 0.05);
    return d;
  };
  const along = (x, a, z) => dot([x - shoulder[0], a - shoulder[1], z - shoulder[2]], down);
  const sleeve = (x, a, z) => {
    const t = along(x, a, z);
    let d = smin(
      limb(x, a, z, shoulder, elbow, 0.051 * arms, 0.0445 * arms),
      limb(x, a, z, elbow, wrist, 0.0445 * arms, 0.0355 * arms),
      0.02,
    );
    d += 0.0032 * Math.sin(t * 92 + x * 34) * bump(t, upper + 0.01, 0.07);
    d += 0.0018 * Math.sin(t * 70 - x * 40) * bump(t, 0.12, 0.08);
    return smax(d, t - (upper + fore - 0.014), 0.012);
  };
  const [hem, hemDeep, hemWide] = o.hem;
  const top = (x, y, z) => {
    const a = Math.abs(y);
    const skirt = cone(x + 0.007 * ss(1.05, 0.93, z), a, z, [hem, hemDeep, hemWide], [1.07, 0.1 * trunk, 0.135 * trunk], 0.016);
    let d = smin(chest(x, a, z) - 0.011, skirt, 0.05);
    d = smax(d, hem - z, 0.014);
    // The cloth falls in a few soft folds.
    const round = Math.atan2(y, x);
    d += 0.0035 * Math.sin(round * 7 + z * 9) * ss(1.05, hem, z);
    d += 0.0026 * Math.sin(z * 58 + Math.sin(round * 2) * 2.2) * bump(z, 1.06, 0.07);
    return smin(d, sleeve(x, a, z), 0.04);
  };
  const leg = (x, y, z) => {
    let d = limb(x, y, z, [0.004, 0.083, 0.9], knee, 0.086 * legs, 0.06 * legs);
    d = smin(d, limb(x, y, z, knee, [-0.012, 0.094, 0.1], 0.059 * legs, 0.049 * (o.cuffs ?? legs)), 0.03);
    d = smin(d, egg(x + 0.022, y - 0.093, z - 0.38, 0.05 * legs, 0.05 * legs, 0.1), 0.045);
    d += 0.0032 * Math.sin(z * 66 + x * 26) * bump(z, 0.485, 0.06) * ss(0.045, -0.03, x);
    d += 0.0034 * Math.sin(z * 88 + x * 30) * bump(z, 0.125, 0.05);
    return smax(d, 0.056 - z, 0.008);
  };
  const trousers = (x, y, z) => {
    const a = Math.abs(y);
    const hips = smin(
      egg(x, a, z - 0.965, 0.106 * seat, 0.15 * seat, 0.1),
      egg(x + 0.04, a - 0.066, z - 0.905, 0.078 * seat, 0.078 * seat, 0.082),
      0.05,
    );
    return smin(hips, smin(leg(x, y, z), leg(x, -y, z), 0.012), 0.05);
  };

  // A foot points a little outwards.
  const [turnC, turnS] = [Math.cos(0.1), Math.sin(0.1)];
  const inShoe = (x, y) => {
    const [p, q] = [x - ankle[0], y - ankle[1]];
    return [p * turnC + q * turnS, q * turnC - p * turnS];
  };
  const shoe = (x, y, z) => {
    const [u, v] = inShoe(x, y);
    let d = egg(u - 0.054, v, z - 0.05, 0.116, 0.0435, 0.043);
    d = smin(d, egg(u + 0.01, v, z - 0.06, 0.058, 0.041, 0.056), 0.035);
    d = smin(d, limb(u, v, z, [-0.012, 0, 0.055], [-0.004, 0, o.boots ? 0.2 : 0.1], 0.042, o.boots ? 0.05 : 0.043), 0.03);
    return smax(smax(d, 0.02 - z, 0.005), z - (o.boots ? 0.205 : 0.112), 0.01);
  };
  const sole = (x, y, z) => {
    const [u, v] = inShoe(x, y);
    const flat = smin(egg(u - 0.062, v, 0, 0.122, 0.051, 1), egg(u + 0.018, v, 0, 0.066, 0.045, 1), 0.03);
    return smax(flat, Math.abs(z - 0.0165) - 0.0165, 0.012);
  };

  // A hand hangs from its wrist with the palm towards the body and the thumb ahead.
  const ahead = unit(on([1, 0, 0], down, -down[0]));
  const palm = cross(down, ahead);
  const hand = (x, y, z) => {
    const p = [x - wrist[0], y - wrist[1], z - wrist[2]];
    const [u, v, w] = [dot(p, ahead) / hands, dot(p, palm) / hands, dot(p, down) / hands];
    let d = egg(u - 0.002, v, w - 0.05, 0.041, 0.017, 0.052);
    d = smin(d, limb(u, v, w, [0, 0, -0.05], [0, 0, 0.022], 0.0245, 0.0235), 0.02);
    for (const [out, long] of [[0.03, 0.148], [0.0105, 0.162], [-0.0095, 0.155], [-0.0275, 0.136]]) {
      const half = 0.078 + (long - 0.078) * 0.44;
      const finger = Math.min(
        limb(u, v, w, [out * 0.92, 0.001, 0.078], [out, 0.012, half], 0.0104, 0.0098),
        limb(u, v, w, [out, 0.012, half], [out * 0.94, 0.036, half + (long - half) * 0.55], 0.0098, 0.0092),
        limb(u, v, w, [out * 0.94, 0.036, half + (long - half) * 0.55], [out * 0.9, 0.054, half + (long - half) * 0.42], 0.0092, 0.008),
      );
      d = smin(d, finger, 0.0075);
    }
    const thumb = smin(
      limb(u, v, w, [0.026, 0.002, 0.022], [0.043, 0.017, 0.056], 0.0135, 0.0118),
      limb(u, v, w, [0.043, 0.017, 0.056], [0.042, 0.032, 0.083], 0.0115, 0.0092),
      0.006,
    );
    return smin(d, thumb, 0.012) * hands;
  };

  /** Shapes of the head are written round its middle, and grow from the neck. */
  const inHead = (f) => (x, y, z) =>
    f(
      (x - skull[0]) / head + skull[0] - crown[0],
      y / head,
      (z - skull[2]) / head + skull[2] - crown[2],
    ) * head;
  const face0 = (x, y, z) => {
    const a = Math.abs(y);
    let d = smin(egg(x + 0.013, a, z - 0.022, 0.0955, 0.076, 0.0865), egg(x - 0.024, a, z + 0.038, 0.0615, 0.0545 * (o.jaw ?? 1), 0.073), 0.05);
    d = smin(d, egg(x - 0.064, a, z + 0.092, 0.02, 0.0225, 0.0165), 0.032);
    d = smin(d, egg(x - 0.053, a - 0.035, z + 0.03, 0.026, 0.022, 0.026), 0.035);
    d = smax(d, -egg(x - 0.106, a - 0.0315, z - 0.004, 0.022, 0.0175, 0.0135), 0.02);
    d = smin(d, limb(x, a, z, [0.0825, 0, 0.012], [0.0905 + 0.007 * nose, 0, -0.019], 0.0072 * nose, 0.0102 * nose), 0.013);
    d = smin(d, egg(x - 0.0895, a - 0.009 * nose, z + 0.0225, 0.0085, 0.0064 * nose, 0.0062 * nose), 0.007);
    const ear = egg(x + 0.006 + 0.25 * (z + 0.01), a - 0.0775, z + 0.008, 0.0165, 0.0085, 0.0295);
    return smin(d, smax(ear, -egg(x - 0.001, a - 0.0865, z + 0.006, 0.009, 0.006, 0.017), 0.006), 0.009); };
  const face = inHead(face0);
  const neck = (x, y, z) =>
    limb(x, y, z, [-0.024, 0, 1.4], [-0.006, 0, 1.5 + 0.045 * head], 0.053 * (o.neck ?? 1), 0.0475 * (o.neck ?? 1));
  const skin = (x, y, z) => smin(face(x, y, z), neck(x, y, z), 0.03);
  /** Where the hair leaves the face, the ears and the neck free. */
  const line = (x, a, z, high = 0) => {
    const oval = egg(x - 0.108, a, z + 0.02 - high, 0.079, 0.069, 0.085);
    const ears = egg(x + 0.002, a - 0.083, z + 0.014, 0.022, 0.026, 0.034);
    const low = mix(-0.02, o.tail ? -0.052 : -0.07, ss(-0.012, -0.06, x)) - z;
    return Math.max(-oval, -ears, low);
  };
  const lock = (x, y, z) => 0.0024 * Math.sin(Math.atan2(y, x + 0.02) * 13 + z * 46);
  const hair = inHead((x, y, z) => {
    const a = Math.abs(y);
    if (o.tail) {
      // Combed back to a tail, with a lock on each side of the face.
      let d = smax(egg(x + 0.016, a, z - 0.029, 0.1, 0.0815, 0.089) + 0.6 * lock(x, y, z), line(x, a, z), 0.008);
      for (const side of [1, -1]) {
        const strand = smin(
          limb(x, side * y, z, [0.048, 0.012, 0.096], [0.0745, 0.05, 0.045], 0.016, 0.0135),
          limb(x, side * y, z, [0.0745, 0.05, 0.045], [0.052, 0.074, -0.034], 0.0135, 0.0045),
          0.012,
        );
        d = smin(d, strand, 0.014);
      }
      return smin(d, egg(x + 0.106, a, z - 0.05, 0.026, 0.024, 0.024), 0.012);
    }
    let d = egg(x + 0.017, a, z - 0.031, 0.1025, 0.0845, 0.09);
    if (!o.hat && !o.helmet)
      d = smin(d, egg(x - 0.038, y - 0.012, z - 0.1, 0.058, 0.056, 0.026), 0.035);
    return smax(d + 1.4 * lock(x, y, z), line(x, a, z), 0.009);
  });
  const tie = [-0.112, 0, 0.05];
  const tail = inHead((x, y, z) => {
    let d = limb(x, y, z, tie, [-0.145, 0, 0.03], 0.017, 0.026);
    d = smin(d, limb(x, y, z, [-0.145, 0, 0.03], [-0.162, 0, -0.06], 0.026, 0.033), 0.03);
    d = smin(d, limb(x, y, z, [-0.162, 0, -0.06], [-0.146, 0, -0.165], 0.032, 0.008), 0.03);
    return d + 0.0026 * Math.sin(y * 190 + z * 24);
  });
  const hat = inHead((x, y, z) => {
    const round = Math.atan2(y, x);
    const cap = smax(egg(x + 0.014, y, z - 0.034, 0.111, 0.0935, 0.1), 0.03 - z + 0.3 * (x + 0.05) * 0.1, 0.01);
    const brim = smax(egg(x + 0.013, y, z - 0.034, 0.1165, 0.0985, 0.12), Math.abs(z - 0.047) - 0.02, 0.012);
    return smin(cap + 0.002 * Math.sin(round * 22), brim + 0.0016 * Math.sin(round * 22), 0.004);
  });
  const helmet = inHead((x0, y, z0) => {
    const [x, a, z] = [x0 + 0.012, Math.abs(y), z0 + 0.113];
    let d = egg(x + 0.01, a, z - 0.142, 0.138, 0.106, 0.122);
    d = smax(d, -egg(x + 0.004, a, z - 0.13, 0.108, 0.088, 0.108), 0.006);
    d = smax(d, 0.13 - z - 0.045 * ss(0.02, -0.12, x) + 0.02 * ss(0.05, 0.13, x), 0.008);
    for (const c of [0, 0.045]) d = smax(d, -smax(Math.abs(a - c) - 0.0085, Math.abs(x + 0.012) - 0.072 + 0.4 * c, 0.01), 0.01);
    return d;
  });
  const scarf = (x, y, z) => {
    const ring = (r, tube, high, tilt) =>
      Math.hypot(Math.hypot(x + 0.014, y) - r, (z - high - tilt * x) * 0.9) - tube;
    let d = smin(ring(0.07, 0.031, 1.478, -0.22), ring(0.082, 0.032, 1.436, -0.3), 0.018);
    d += 0.003 * Math.sin(Math.atan2(y, x) * 9 + z * 90);
    const u = y - 0.04 - 0.05 * (1.42 - z);
    const end = box(x - 0.116 - 0.09 * (1.4 - z), u, z - 1.27, 0.014, 0.036, 0.15, 0.012);
    return smin(d, end + 0.0018 * Math.sin(u * 260), 0.025);
  };
  const pack = (x, y, z) =>
    smin(
      box(x + 0.21, y, z - 1.21, 0.085, 0.135, 0.18, 0.065),
      box(x + 0.292, y, z - 1.135, 0.034, 0.1, 0.085, 0.032),
      0.016,
    );

  /** Everything together, which says how much light reaches a point. */
  const whole = (x, y, z) => {
    let d = Math.min(top(x, y, z), z < 1.1 ? trousers(x, y, z) : 1, z > 1.35 ? skin(x, y, z) : 1);
    if (z > 1.4) d = Math.min(d, o.hat ? hat(x, y, z) : o.helmet ? helmet(x, y, z) : hair(x, y, z));
    if (o.scarf && z > 1.05) d = Math.min(d, scarf(x, y, z));
    if (o.pack && x < 0 && z > 0.95) d = Math.min(d, pack(x, y, z));
    if (z < 0.25) d = Math.min(d, shoe(x, Math.abs(y), z));
    return d;
  };

  // Which bones carry a point, and how much of it each.
  const ofTrunk = (z) => {
    const c = ss(0.99, 1.17, z);
    return { pelvis: 1 - c, chest: c };
  };
  const ofTop = (x, y, z) => {
    const a = Math.abs(y);
    const edge = wide - 0.03 + Math.max(0, 1.3 - z) * 0.23;
    const soft = mix(0.014, 0.034, ss(1.2, 1.3, z));
    const arm = ss(edge - soft, edge + soft, a);
    const bent = ss(upper - 0.05, upper + 0.05, along(x, a, z));
    const s = y > 0 ? 'L' : 'R';
    const { pelvis, chest: c } = ofTrunk(z);
    // What hangs over the legs goes along with them.
    const legsHave = 0.7 * ss(0.95, 0.62, z);
    const left = ss(-0.075, 0.075, y);
    return {
      [`upper${s}`]: arm * (1 - bent),
      [`fore${s}`]: arm * bent,
      chest: (1 - arm) * c,
      pelvis: (1 - arm) * pelvis * (1 - legsHave),
      thighL: (1 - arm) * pelvis * legsHave * left,
      thighR: (1 - arm) * pelvis * legsHave * (1 - left),
    };
  };
  const ofLegs = (x, y, z) => {
    const left = ss(-0.018, 0.018, y);
    const thigh = ss(0.975, 0.81, z);
    const bent = ss(0.55, 0.43, z);
    return {
      pelvis: 1 - thigh,
      thighL: thigh * left * (1 - bent),
      thighR: thigh * (1 - left) * (1 - bent),
      shinL: thigh * left * bent,
      shinR: thigh * (1 - left) * bent,
    };
  };
  const ofShoe = (x, y, z) => {
    const s = y > 0 ? 'L' : 'R';
    const toes = ss(0.085, 0.125, inShoe(x, Math.abs(y))[0]);
    const shin = ss(0.105, 0.16, z);
    return { [`shin${s}`]: shin, [`foot${s}`]: (1 - shin) * (1 - toes), [`toes${s}`]: (1 - shin) * toes };
  };
  const ofHand = (x, y, z) => {
    const s = y > 0 ? 'L' : 'R';
    const w = ss(upper + fore - 0.03, upper + fore + 0.012, along(x, Math.abs(y), z));
    return { [`fore${s}`]: 1 - w, [`hand${s}`]: w };
  };
  const ofHead = (x, y, z) => {
    const h = ss(1.43, 1.505, z);
    return { chest: 1 - h, head: h };
  };
  const ofTail = (x, y, z) => {
    const t = ss(-0.1, -0.16, (x - skull[0]) / head + skull[0] - crown[0]);
    return { head: 1 - t, tail: t };
  };

  /** Adds a surface, on the right side too when `twice`. */
  const put = (material, f, lo, hi, carried, { h = 0.013, error = 0.003, twice, keep, thick, reach = 0.3 } = {}) => {
    const first = m.parts.length;
    const big = (g) => (x, y, z) => g(x / k, y / k, z / k) * k;
    m.solid(material, big(f), {
      lo: lo.map((v) => v * k),
      hi: hi.map((v) => v * k),
      h: h * k,
      error: error * 2.9,
      ao: big(whole),
      reach,
      ...(keep && { keep: [keep].flat().map(big) }),
    });
    for (const part of m.parts.slice(first)) {
      if (thick) edged(part, thick * k);
      const parts = [part];
      if (twice) {
        const P = part.P.map((v, i) => (i % 3 === 1 ? -v : v));
        const N = part.N.map((v, i) => (i % 3 === 1 ? -v : v));
        const I = part.I.map((_, i) => part.I[i - (i % 3) + [0, 2, 1][i % 3]]);
        parts.push({ ...part, P, N, I });
        m.parts.push(parts[1]);
      }
      for (const each of parts) carry(each, carried);
    }
  };
  /** Turns the open edges of a piece inwards, so that nobody sees that it is thin. */
  const edged = (part, deep) => {
    const n = part.P.length / 3;
    const met = new Map();
    for (let i = 0; i < part.I.length; i += 3)
      for (let j = 0; j < 3; j++) {
        const [a, b] = [part.I[i + j], part.I[i + ((j + 1) % 3)]];
        met.set(a * n + b, [a, b]);
      }
    const [P, N, I, A] = ['P', 'N', 'I', 'A'].map((name) => [...part[name]]);
    const lower = new Map();
    const down = (i) => {
      if (!lower.has(i)) {
        lower.set(i, P.length / 3);
        for (let j = 0; j < 3; j++) P.push(part.P[3 * i + j] - part.N[3 * i + j] * deep);
        for (let j = 0; j < 3; j++) N.push(part.N[3 * i + j]);
        A.push(part.A[i] * 0.7);
      }
      return lower.get(i);
    };
    for (const [a, b] of met.values())
      if (!met.has(b * n + a)) I.push(a, down(b), b, a, down(a), down(b));
    Object.assign(part, { P: Float32Array.from(P), N: Float32Array.from(N), I: Uint32Array.from(I), A: Float32Array.from(A) });
  };
  const carry = (part, carried) => {
    const n = part.P.length / 3;
    part.B = new Uint8Array(n * 4);
    part.W = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      const by = carried(part.P[3 * i] / k, part.P[3 * i + 1] / k, part.P[3 * i + 2] / k);
      const most = Object.entries(by)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4);
      const all = most.reduce((sum, [, w]) => sum + w, 0);
      let left = 255;
      most.forEach(([bone, w], j) => {
        const share = Math.min(left, Math.round((255 * w) / all));
        part.B[4 * i + j] = at[bone];
        part.W[4 * i + j] = share;
        left -= share;
      });
      part.W[4 * i] += left;
    }
  };

  const wideTop = elbow[1] + 0.16;
  // The cuffs and the edges have a darker tone of the same cloth.
  const edges = (x, y, z) => {
    const cuff = upper + fore - 0.055 - along(x, Math.abs(y), z);
    return Math.min(Math.abs(y) > wide + 0.05 ? cuff : 1, o.bomber && Math.abs(y) < wide + 0.03 ? z - hem - 0.045 : 1);
  };
  const vest = (x, y, z) => Math.max(Math.abs(y) - wide + 0.03, 0.96 - z);
  // What lies under something else is left out, so that it never shows through.
  put('jacket', top, [-0.21, -wideTop, hem - 0.03], [0.21, wideTop, 1.5], ofTop, {
    h: 0.0135,
    error: 0.0017,
    keep: [(x, y, z) => -edges(x, y, z) - 0.005, (x, y, z) => (o.vest ? -vest(x, y, z) - 0.012 : -1)],
  });
  put('edge', (x, y, z) => top(x, y, z) - 0.003, [-0.21, -wideTop, hem - 0.03], [0.21, wideTop, 1.0], ofTop, { h: 0.018, error: 0.0011, thick: 0.009, keep: edges });
  if (o.scarf) put('scarf', scarf, [-0.15, -0.14, 1.08], [0.19, 0.15, 1.54], () => ({ chest: 1 }), { h: 0.0115, error: 0.0014 });
  else
    put(
      'edge',
      (x, y, z) => {
        const r = Math.hypot(x + 0.02, y);
        const lift = z - 1.468 + 0.24 * x;
        return smin(Math.max(Math.abs(r - 0.064) - 0.0125, Math.abs(lift) - 0.028) - 0.003, 1, 0.01);
      },
      [-0.12, -0.1, 1.4],
      [0.09, 0.1, 1.54],
      () => ({ chest: 1 }),
      { h: 0.014, error: 0.001 },
    );
  // The front closes in the middle, or a little to one side, and a vest covers it.
  const middle = o.scarf ? -0.024 : 0;
  if (!o.vest) put('dark', (x, y, z) => top(x, y, z) - 0.0024, [0.02, -0.05, hem - 0.02], [0.21, 0.03, 1.46], ofTop, {
    h: 0.03,
    error: 0.0012,
    keep: [
      (x, y) => y - middle - (o.scarf ? 0.003 : 0.0042),
      (x, y) => middle - y - (o.scarf ? 0.003 : 0.0042),
      (x) => 0.02 - x, (x, y, z) => hem + 0.004 - z, ],
    thick: 0.008,
  });
  if (o.belt) put('edge', (x, y, z) => top(x, y, z) - 0.005, [-0.2, -0.2, 1.02], [0.2, 0.2, 1.14], ofTop, { thick: 0.01,
      h: 0.024,
      error: 0.0012,
      keep: (x, y, z) => Math.max(Math.abs(z - 1.078) - 0.021, Math.abs(y) - 0.175),
    });
  // Pockets, which the hands could go into.
  const slit = (y, z) => {
    const [p, q] = [y - 0.098, z - o.pockets];
    return [p * 0.5 + q * 0.87, p * 0.87 - q * 0.5];
  };
  if (!o.vest) put('dark', (x, y, z) => top(x, y, z) - 0.003, [0, 0.03, 0.82], [0.2, 0.2, 1.08], ofTop, {
    h: 0.022,
    error: 0.0012,
    twice: true,
    keep: [
      (x, y, z) => slit(y, z)[1] - 0.0042,
      (x, y, z) => -slit(y, z)[1] - 0.0042,
      (x, y, z) => Math.abs(slit(y, z)[0]) - 0.052, (x) => 0.02 - x, ],
    thick: 0.007,
  });
  put('trousers', trousers, [-0.17, -0.2, 0.04], [0.16, 0.2, hem + 0.12], ofLegs, {
    h: 0.0135,
    error: 0.0016,
    keep: (x, y, z) => z - hem - 0.02,
  });
  put('shoe', shoe, [-0.1, 0.02, 0.005], [0.2, 0.19, o.boots ? 0.22 : 0.13], ofShoe, { h: 0.0095, error: 0.001, twice: true });
  put('sole', sole, [-0.12, 0.02, -0.01], [0.2, 0.19, 0.045], ofShoe, { h: 0.0085, error: 0.001, twice: true });
  const inHand = on(wrist, down, 0.06 * hands);
  put('skin', hand, on(inHand, [1, 1, 1.15], -0.115), on(inHand, [1, 1, 1.15], 0.115), ofHand, { h: 0.0058, error: 0.0007, twice: true, reach: 0.08 });
  const tall = skull[2] + (crown[2] - skull[2] + 0.14) * head;
  put('skin', skin, [-0.15, -0.12, 1.4], [0.13 * head + 0.02, 0.1 * head + 0.02, tall], ofHead, { h: 0.0072, error: 0.0006, reach: 0.12 });

  // The face: the eyes with their lids, the brows and the lips, which smile a little.
  const brow = o.brow ?? 1;
  const small = (material, f, h = 0.0038, error = 0.0003) =>
    put(material, inHead(f), [0.04, 0.0, skull[2]], [0.04 + 0.1 * head, 0.075 * head, tall - 0.05], () => ({ head: 1 }), { h: h * head, error, twice: true, reach: 0.02 });
  const eye = (x, y, z, r) => egg(x - 0.0775, y - 0.0315, z - 0.0035, r, r, r * 0.96);
  small('white', (x, y, z) => eye(x, y, z, 0.0142));
  small('iris', (x, y, z) => egg(x - 0.0893, y - 0.0308, z - 0.0032, 0.0036, 0.0068, 0.0074), 0.0022);
  small('skin', (x, y, z) => smax(eye(x, y, z, 0.0157), 0.0092 - z - 0.12 * (y - 0.031), 0.002));
  small('lash', (x, y, z) => smax(eye(x, y, z, 0.0163), Math.abs(z - 0.0093 + 0.12 * (y - 0.031)) - 0.0011, 0.001), 0.0026);
  small('hair', (x, y, z) =>
    Math.min(
      limb(x, y, z, [0.0915, 0.0165, 0.0262], [0.0875, 0.0335, 0.0292], 0.0028 * brow, 0.0032 * brow),
      limb(x, y, z, [0.0875, 0.0335, 0.0292], [0.0755, 0.0475, 0.0235], 0.0032 * brow, 0.0016),
    ),
  );
  const smile = (a) => -0.0575 + 0.0065 * (a / 0.024) ** 2;
  const mouth = (material, out, keep) =>
    put(material, inHead((x, y, z) => face0(x, y, z) - out), [0.05, -0.04 * head, skull[2]], [0.05 + 0.1 * head, 0.04 * head, skull[2] + 0.08 * head], () => ({ head: 1 }), { h: 0.0034 * head, error: 0.0003, reach: 0.02, keep: keep.map(inHead) });
  mouth('lips', 0.001, [
    (x, y, z) => Math.abs(z - smile(y)) - 0.0068 * Math.sqrt(Math.max(0, 1 - (y / 0.0245) ** 2)),
  ]);
  mouth('lash', 0.0018, [
    (x, y, z) => z - smile(y) - 0.0008,
    (x, y, z) => smile(y) - z - 0.0008,
    (x, y) => Math.abs(y) - 0.0245,
  ]);

  const aboveNeck = [
    [-0.16 * head, -0.13 * head, 1.45],
    [0.14 * head, 0.13 * head, tall + 0.05],
  ];
  const under = o.hat ? (x, y, z) => z - 0.044 : o.helmet ? (x, y, z) => z - 0.034 + 0.045 * ss(0.008, -0.132, x) : undefined;
  put('hair', hair, ...aboveNeck, () => ({ head: 1 }), {
    h: 0.0088,
    error: 0.0012,
    reach: 0.12,
    ...(under && { keep: inHead(under) }),
  });
  if (o.tail) {
    put('hair', tail, [-0.23, -0.06, 1.36], [-0.07, 0.06, 1.7], ofTail, { h: 0.0085, error: 0.0009 });
    put('scarf', inHead((x, y, z) => egg(x - tie[0] - 0.006, y, z - tie[2] + 0.004, 0.0135, 0.0235, 0.0235)), [-0.16, -0.05, 1.6], [-0.07, 0.05, 1.7], () => ({ head: 1 }), { h: 0.007, error: 0.0008 });
  }
  if (o.hat) {
    put('hat', hat, ...aboveNeck, () => ({ head: 1 }), { h: 0.012, error: 0.001 });
    put('pompom', inHead((x, y, z) => egg(x + 0.02, y, z - 0.148, 0.034, 0.034, 0.032) + 0.0025 * Math.sin(x * 210) * Math.sin(y * 210) * Math.sin(z * 210)), [-0.08, -0.06, tall - 0.06], [0.06, 0.06, tall + 0.09], () => ({ head: 1 }), { h: 0.0085, error: 0.001 });
  }
  if (o.helmet) put('helmet', helmet, ...aboveNeck, () => ({ head: 1 }), { h: 0.012, error: 0.001 });
  const ofChest = () => ({ chest: 1 });
  if (o.pack) {
    put('pack', pack, [-0.36, -0.17, 0.99], [-0.1, 0.17, 1.43], ofChest, { h: 0.0125 });
    put('strap', (x, y, z) => top(x, y, z) - 0.0085, [-0.2, 0.03, 1.02], [0.2, 0.16, 1.5], ofTop, {
      h: 0.03,
      twice: true,
      thick: 0.013,
      keep: [(x, y) => y - 0.107, (x, y) => 0.073 - y, (x, y, z) => 1.05 - z],
    });
  }
  if (o.vest)
    put('vest', (x, y, z) => top(x, y, z) - 0.006, [-0.21, -0.24, 0.93], [0.21, 0.24, 1.5], ofTop, {
      h: 0.026, thick: 0.012, keep: vest,
    });

  const big = (v) => v.map((n) => Number((n * k).toFixed(4)));
  m.save(DIR, {
    k,
    hip: big(hip),
    knee: big(knee),
    ankle: big(ankle),
    ball: big([ankle[0] + 0.105 * turnC, ankle[1] + 0.105 * turnS, 0.02]),
    waist: big([0, 0, 1.07]),
    shoulder: big(shoulder),
    elbow: big(elbow),
    wrist: big(wrist),
    skull: big(skull),
    tail: big(on(skull, on(on(tie, crown, 1), skull, -1), head)),
  });
}

person('body-woman', { k: 0.99, wide: 0.146, trunk: 0.92, waist: 0.9, seat: 0.97, arms: 0.9, legs: 0.88, cuffs: 0.8, hands: 0.9, neck: 0.88, jaw: 0.94, nose: 0.8, brow: 0.8, bust: true, hem: [0.655, 0.152, 0.178], pockets: 0.93, scarf: true, belt: true, tail: true, boots: true });
person('body-man', { k: 1.06, wide: 0.163, trunk: 1, seat: 0.97, arms: 1.04, legs: 1, hands: 1.02, neck: 1.04, hem: [0.86, 0.137, 0.169], pockets: 0.99, bomber: true });
person('body-child', { k: 0.7, wide: 0.146, trunk: 1.02, seat: 0.97, arms: 1.12, legs: 1.06, head: 1.38, hands: 1.08, jaw: 1.03, nose: 0.66, brow: 0.75, hem: [0.845, 0.141, 0.171], pockets: 0.98, bomber: true, hat: true, pack: true });
person('body-rider', { k: 1.06, wide: 0.162, trunk: 0.97, seat: 0.96, arms: 0.98, legs: 0.94, cuffs: 0.84, hands: 0.98, hem: [0.88, 0.132, 0.165], pockets: 1.01, helmet: true, vest: true });
