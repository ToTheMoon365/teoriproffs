// The road of the mist (WP-257), without a picture: how far the eye turns from
// it to the signpost, and where the car is on its way over the hill. All sizes
// are dp of the stage.

/** How far the eye turns to the signpost. */
export const turn = 150;
/** The land beside the road is as wide as the stage and the turn. */
export const wideLand = { width: 393 + turn, height: 852 } as const;

/** The cells of the car's picture. */
export const cells = { across: 4, width: 378, height: 300 } as const;
/**
 * Where the car is on the road, one row for each of its cells: how many metres
 * ahead, and the box that its cell fills. The first is the car at rest, and in
 * the last it has gone behind the hill.
 */
const boxes = [
  [43.4, 137.32, 613.68, 126, 100],
  [45.13, 144.98, 603.93, 121.17, 96.17],
  [46.93, 152.93, 594.33, 116.53, 92.48],
  [48.8, 161.18, 584.62, 112.06, 88.94],
  [50.74, 169.36, 575.07, 107.76, 85.53],
  [52.77, 177.07, 565.81, 103.63, 82.25],
  [54.87, 184.39, 557.07, 99.66, 79.1],
  [57.06, 191.34, 548.73, 95.84, 76.06],
  [59.33, 197.65, 540.99, 92.17, 73.15],
  [61.7, 203.06, 535.49, 88.64, 70.35],
  [64.15, 207.64, 534.7, 85.24, 67.65],
  [66.71, 211.77, 538.03, 81.97, 65.06],
  [69.37, 215.96, 543.72, 78.83, 62.56],
  [72.14, 220.5, 550.83, 75.81, 60.16],
  [75.01, 223.86, 560.38, 72.9, 57.86],
  [78, 224.43, 588.14, 70.11, 55.64],
] as const;

/** The box and the cell of the car when it has driven `gone` of its way, from 0 to 1. */
export function carAt(gone: number): { box: [number, number, number, number]; cell: number } {
  'worklet';
  const metres = boxes[0][0] + gone * (78 - boxes[0][0]);
  let i = 0;
  while (i < boxes.length - 2 && (boxes[i + 1]?.[0] ?? 0) <= metres) i += 1;
  const here = boxes[i] ?? boxes[0];
  const there = boxes[i + 1] ?? here;
  const part = Math.min(1, Math.max(0, (metres - here[0]) / Math.max(0.01, there[0] - here[0])));
  const between = (at: 1 | 2 | 3 | 4) => here[at] + (there[at] - here[at]) * part;
  return {
    box: [between(1), between(2), between(3), between(4)],
    cell: part < 0.5 ? i : i + 1,
  };
}
