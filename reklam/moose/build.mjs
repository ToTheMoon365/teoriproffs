// A moose for the promo film, built with the kit of the mockups. It looks along x, and its feet are at z = 0.
//   OUT=<a folder> node reklam/moose/build.mjs    writes models/moose.bin in it; put that here
import { DIR, Model } from '../../docs/06-ux/mockups/src/simulator/kit/model.mjs';
import { egg, limb, smin, smax } from '../../docs/06-ux/mockups/src/simulator/kit/solid.mjs';
const m = new Model('moose');
const many = (k, ...all) => all.reduce((a, b) => smin(a, b, k));
const side = (y) => Math.abs(y);
const trunk = (x, y, z) =>
  many(
    0.16,
    egg(x + 0.18, y, z - 1.4, 0.95, 0.35, 0.4),
    egg(x - 0.42, y, z - 1.58, 0.5, 0.29, 0.46),
    egg(x + 0.86, y, z - 1.42, 0.42, 0.33, 0.4),
    limb(x, y, z, [0.72, 0, 1.68], [1.24, 0, 1.86], 0.27, 0.17),
  );
const head = (x, y, z) =>
  many(
    0.07,
    limb(x, y, z, [1.24, 0, 1.92], [1.72, 0, 1.6], 0.14, 0.1),
    egg(x - 1.84, y, z - 1.5, 0.17, 0.1, 0.125),
    limb(x, side(y), z, [1.16, 0.13, 2.02], [1.04, 0.27, 2.14], 0.055, 0.03),
    egg(x - 1.3, y, z - 1.56, 0.06, 0.035, 0.2),
  );
const fur = (x, y, z) =>
  many(
    0.09,
    trunk(x, y, z),
    head(x, y, z),
    limb(x, y, z, [0.46, 0.19, 1.3], [0.62, 0.17, 0.86], 0.15, 0.08),
    limb(x, y, z, [0.46, -0.19, 1.3], [0.4, -0.17, 0.84], 0.15, 0.08),
    limb(x, y, z, [-0.86, 0.18, 1.3], [-0.86, 0.17, 0.84], 0.2, 0.085),
    limb(x, y, z, [-0.86, -0.18, 1.3], [-0.66, -0.17, 0.84], 0.2, 0.085),
    egg(x + 1.27, y, z - 1.5, 0.05, 0.05, 0.12),
  );
const shin = (x, y, z, a, b, c) => many(0.05, limb(x, y, z, a, b, 0.07, 0.045), limb(x, y, z, b, c, 0.045, 0.042), egg(x - c[0] - 0.03, y - c[1], z - 0.045, 0.09, 0.055, 0.05));
const legs = (x, y, z) =>
  Math.min(
    shin(x, y, z, [0.62, 0.17, 0.92], [0.72, 0.165, 0.5], [0.66, 0.16, 0.06]),
    shin(x, y, z, [0.4, -0.17, 0.9], [0.36, -0.165, 0.48], [0.24, -0.16, 0.06]),
    shin(x, y, z, [-0.86, 0.17, 0.9], [-1.04, 0.165, 0.56], [-1.08, 0.16, 0.06]),
    shin(x, y, z, [-0.66, -0.17, 0.9], [-0.84, -0.165, 0.56], [-0.74, -0.16, 0.06]),
  );
// The antlers: a beam to each side, a flat palm and its points.
const horn = (x, y, z) => {
  const a = side(y);
  // The palm lies flat, and rises outwards.
  const [u, v] = [(a - 0.72) * 0.86 + (z - 2.3) * 0.51, -(a - 0.72) * 0.51 + (z - 2.3) * 0.86];
  const palm = egg(x - 1.02, u, v, 0.27, 0.33, 0.05);
  const points = [
    [[1.2, 0.6, 2.24], [1.46, 0.66, 2.44]],
    [[1.22, 0.8, 2.36], [1.44, 0.96, 2.62]],
    [[1.1, 0.95, 2.44], [1.2, 1.2, 2.72]],
    [[0.95, 0.96, 2.44], [0.92, 1.22, 2.74]],
    [[0.82, 0.85, 2.38], [0.66, 1.05, 2.62]],
  ].reduce((sum, [from, to]) => smin(sum, limb(x, a, z, from, to, 0.05, 0.014), 0.05), 9);
  return many(0.05, limb(x, a, z, [1.16, 0.06, 2.02], [1.08, 0.46, 2.14], 0.045, 0.045), palm, points);
};
const eye = (x, y, z) => egg(x - 1.43, side(y) - 0.118, z - 1.84, 0.026, 0.014, 0.022);
m.solid('fur', fur, { lo: [-1.5, -0.6, 0.6], hi: [2.2, 0.6, 2.4], h: 0.034, error: 0.006 });
m.solid('leg', legs, { lo: [-1.4, -0.35, -0.02], hi: [1.0, 0.35, 1.05], h: 0.026, error: 0.004 });
m.solid('horn', (x, y, z) => horn(x, y, z), { lo: [0.5, -1.4, 1.9], hi: [1.7, 1.4, 2.95], h: 0.026, error: 0.004 });
m.solid('eye', eye, { lo: [1.36, -0.16, 1.78], hi: [1.5, 0.16, 1.9], h: 0.008, error: 0.002 });
m.save(DIR, {});
