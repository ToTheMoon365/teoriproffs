// The shape of the learner's road on the page of Hela vägen (C60, D-204): one
// curve across the page that rises to the end side, with the car, the barrier
// and the flag at places of their own. What moves the road and the car runs on
// the UI thread.
import { f, pointOn, type Curve } from '../home/road';

/** The measures of the drawing in dp at a fit of 1. */
export const wayMeasures = {
  height: 148,
  /** The road over the foot of the drawing: at its start, at its two control points and at its end. */
  edge: [36, 28, 84, 92],
  /** Where the control points stand on a page 393 dp wide, and how far the road goes past its sides. */
  controls: [146, 258],
  past: 24,
  /** The width of the road with its edge, and of the asphalt. */
  road: 31,
  asphalt: 25.5,
  /** The car before the purchase and once the road is open, and the barrier, from the start side. */
  car: 58,
  openCar: 196,
  barrier: 108,
  /** The flag of the test day, from the end side. */
  flagFromEnd: 71,
} as const;

/** The road in a drawing `width` wide and `height` tall. */
export function wayCurve(width: number, height: number, fit: number): Curve {
  const { edge, controls, past } = wayMeasures;
  return [
    [-past * fit, height - edge[0] * fit],
    [(width * controls[0]) / 393, height - edge[1] * fit],
    [(width * controls[1]) / 393, height - edge[2] * fit],
    [width + past * fit, height - edge[3] * fit],
  ];
}

/** Where on the curve, from 0 to 1, the road passes `x`. */
export function placeAt(curve: Curve, x: number): number {
  let low = 0;
  let high = 1;
  for (let step = 0; step < 32; step += 1) {
    const middle = (low + high) / 2;
    if (pointOn(curve, middle)[0] < x) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The direction of the road at `t`, in degrees: less than 0 where it rises. */
export function turnOn([p0, p1, p2, p3]: Curve, t: number): number {
  'worklet';
  const u = 1 - t;
  const along = (k: 0 | 1) =>
    u * u * (p1[k] - p0[k]) + 2 * u * t * (p2[k] - p1[k]) + t * t * (p3[k] - p2[k]);
  return (Math.atan2(along(1), along(0)) * 180) / Math.PI;
}

/** The whole road as a path. */
export function roadPath([a, b, c, d]: Curve): string {
  return `M${f(a[0])} ${f(a[1])}C${f(b[0])} ${f(b[1])} ${f(c[0])} ${f(c[1])} ${f(d[0])} ${f(d[1])}`;
}

/**
 * Where the road ends for an access that lasts `share` of the way from today
 * to the test day: past the page's side when it lasts, and otherwise between
 * the car and the flag, clear of the barrier and of the flag, after which only
 * the road's outline goes on.
 */
export function roadEnd(curve: Curve, share: number, car: number, flag: number): number {
  if (share >= 1) return 1;
  const shown = Math.min(0.84, Math.max(0.4, share));
  return placeAt(curve, car + (flag - car) * shown);
}
