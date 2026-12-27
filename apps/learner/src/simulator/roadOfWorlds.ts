// Where the road of S34 goes (C82, D-224): from the card of a place to the
// world of each of its exercises, down the page, and where the learner's car is
// on it. Everything is in dp from the top of the road.
import { pointOn, type Curve } from '../home/road';

/** Where the road comes to a row of the page and where it goes on from it: under a world or a card, so that no end of it shows. */
export interface Passed {
  readonly x: number;
  readonly comes: number;
  readonly goes: number;
}

/** The road from one row to the next, which leaves the one and comes to the other straight from above. */
export function curveBetween(from: Passed, to: Passed): Curve {
  const bend = 0.55 * (to.comes - from.goes);
  return [
    [from.x, from.goes],
    [from.x, from.goes + bend],
    [to.x, to.comes - bend],
    [to.x, to.comes],
  ];
}

/** The way of the car down the road: points close to each other, how far along the way each of them lies, and which way it goes there. */
export interface CarWay {
  readonly x: readonly number[];
  readonly y: readonly number[];
  readonly at: readonly number[];
  /** In radians: 0 to the right, and a quarter turn straight down. */
  readonly turn: readonly number[];
}

/** How many points each curve has. */
const parts = 28;

export function wayAlong(curves: readonly Curve[]): CarWay {
  const points = curves.flatMap((curve) =>
    Array.from({ length: parts + 1 }, (_, part) => pointOn(curve, part / parts)),
  );
  const at: number[] = [];
  const turn: number[] = [];
  points.forEach(([x, y], index) => {
    const [x0, y0] = points[index - 1] ?? [x, y];
    const [x1, y1] = points[index + 1] ?? [x, y];
    at.push((at[index - 1] ?? 0) + Math.hypot(x - x0, y - y0));
    turn.push(Math.atan2(y1 - y0, x1 - x0));
  });
  return { x: points.map(([x]) => x), y: points.map(([, y]) => y), at, turn };
}

/** Where a value lies in a list that never goes down: after which of its values, and which share of the way to the next. */
function find(values: readonly number[], value: number): readonly [index: number, share: number] {
  'worklet';
  let [low, high] = [0, values.length - 1];
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if ((values[middle] ?? 0) <= value) low = middle;
    else high = middle;
  }
  const [from, to] = [values[low] ?? 0, values[high] ?? 0];
  const share = to > from ? (value - from) / (to - from) : 0;
  return [low, Math.min(1, Math.max(0, share))];
}

/** The place of the car when it has come so far, and which way it goes. */
export function placeOn(
  way: CarWay,
  far: number,
): { readonly x: number; readonly y: number; readonly turn: number } {
  'worklet';
  const [index, share] = find(way.at, far);
  const of = (values: readonly number[]): number => {
    const from = values[index] ?? 0;
    return from + ((values[index + 1] ?? from) - from) * share;
  };
  return { x: of(way.x), y: of(way.y), turn: of(way.turn) };
}

/** How far the car has come when it is so far down the page. The road only goes down. */
export function farAt(way: CarWay, y: number): number {
  const [index, share] = find(way.y, y);
  const from = way.at[index] ?? 0;
  return from + ((way.at[index + 1] ?? from) - from) * share;
}

/** How low one looks at the worlds and at the car, as the sine of 38 degrees (island.ts). */
const low = 0.616;

/**
 * Which picture of the car on its sheet shows it on its way there, and how much
 * that picture is turned, in radians. The sheet has it straight to the right
 * first and then by straight down to straight to the left.
 */
export function pictureOfCar(turn: number, count: number): readonly [index: number, more: number] {
  'worklet';
  // A road that goes down the page goes away over the ground, which one sees from the side.
  const over = Math.atan2(Math.sin(turn) / low, Math.cos(turn));
  const step = Math.PI / (count - 1);
  const index = Math.min(count - 1, Math.max(0, Math.round(over / step)));
  const shown = Math.atan2(Math.sin(index * step) * low, Math.cos(index * step));
  return [index, turn - shown];
}
