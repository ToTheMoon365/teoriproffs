// The way of a drive as a car takes it (EP-024): the lines of the roads with
// soft bends, a place for each metre, and where the car was at each moment.
import type { FilmWay } from '../../../driving/film/way';

export interface Pose {
  readonly x: number;
  readonly y: number;
  /** In radians against the clock from the east. */
  readonly angle: number;
}

type Spot = Pick<Pose, 'x' | 'y'>;

/** How far around a place its bend is spread, in metres, and how often that is done over again. */
export interface Softness {
  readonly reach: number;
  readonly times: number;
}
/** As a car drives on the road itself. */
const asOnTheRoad: Softness = { reach: 3, times: 3 };
/** Three numbers for each moment: when, where and how fast. */
const each = 3;

/** Every way of a drive after the other. A way that the phone lost goes straight on to the next. */
export class Track {
  /** How long it is, in whole metres. */
  readonly long: number;
  private readonly x: Float32Array;
  private readonly y: Float32Array;
  /** The line of its road, and how far to the right of that the car drives. */
  private readonly roadX: Float32Array;
  private readonly roadY: Float32Array;
  private readonly right: Float32Array;
  /** Where each way begins on the track, and where the drive itself was then. */
  private readonly begins: readonly { readonly at: number; readonly from: number }[];
  /** When, where on the track and how fast, for every moment of the drive. */
  private readonly when: Float32Array;
  private readonly where: Float32Array;
  private readonly fast: Float32Array;

  constructor(ways: readonly FilmWay[], soft = asOnTheRoad) {
    const [xs, ys, asides]: [number[], number[], number[]] = [[], [], []];
    const begins: { at: number; from: number }[] = [];
    for (const { line, aside, from } of ways) {
      if (xs.length > 0) {
        // From where the phone lost the car to where it found it again.
        walk([xs.at(-1)!, ys.at(-1)!, line[0]!, line[1]!], [0, 0], xs, ys, asides);
      }
      begins.push({ at: xs.length, from });
      walk(line, aside, xs, ys, asides);
    }
    this.begins = begins;
    this.long = Math.max(xs.length - 1, 0);
    let x: Float32Array = Float32Array.from(xs);
    let y: Float32Array = Float32Array.from(ys);
    let right: Float32Array = Float32Array.from(asides);
    for (let time = 0; time < soft.times; time += 1) {
      [x, y, right] = [
        spread(x, soft.reach),
        spread(y, soft.reach),
        spread(spread(right, soft.reach), soft.reach),
      ];
    }
    [this.roadX, this.roadY, this.right] = [x, y, right];
    // The car drives on the right half of its road.
    this.x = new Float32Array(x.length);
    this.y = new Float32Array(y.length);
    for (let i = 0; i < x.length; i += 1) {
      const [before, after] = [Math.max(i - 2, 0), Math.min(i + 2, x.length - 1)];
      const [dx, dy] = [x[after]! - x[before]!, y[after]! - y[before]!];
      const long = Math.max(Math.hypot(dx, dy), 1e-6);
      this.x[i] = x[i]! + (dy / long) * right[i]!;
      this.y[i] = y[i]! - (dx / long) * right[i]!;
    }

    const moments = ways.flatMap(({ moments: all }, way) =>
      Array.from({ length: all.length / each }, (_, i) => [
        all[i * each]!,
        this.on(way, all[i * each + 1]!),
        all[i * each + 2]!,
      ]),
    );
    this.when = Float32Array.from(moments, ([at]) => at!);
    this.where = Float32Array.from(moments, ([, along]) => along!);
    this.fast = Float32Array.from(moments, ([, , speed]) => speed!);
  }

  /** Where on the track a place of a way is. */
  on(way: number, along: number): number {
    const { at, from } = this.begins[way] ?? { at: 0, from: 0 };
    return Math.min(Math.max(at + along - from, 0), this.long);
  }

  /** Where the car is and which way it points, so many metres from the start. */
  pose(at: number): Pose {
    const { x, y, angle } = { ...this.spot(at), angle: this.angle(at, 2.2) };
    return { x, y, angle };
  }

  spot(at: number): Spot {
    return spotOn(this.x, this.y, at);
  }

  /** How far to the right of the line of its road the car drives there, in metres. */
  aside(at: number): number {
    return numberOn(this.right, at);
  }

  /** A place so many metres to the right of the line of the road. */
  beside(at: number, right: number): Spot {
    const { x, y } = spotOn(this.roadX, this.roadY, at);
    const angle = this.course(at, 2);
    return { x: x + Math.sin(angle) * right, y: y - Math.cos(angle) * right };
  }

  /** The way on from a place, by what lies so many metres before and after it. */
  angle(at: number, reach: number): number {
    return this.between(this.x, this.y, at, reach);
  }

  /** The same for the road itself, which does not turn where the car only goes over to another lane. */
  course(at: number, reach: number): number {
    return this.between(this.roadX, this.roadY, at, reach);
  }

  private between(x: Float32Array, y: Float32Array, at: number, reach: number): number {
    const [one, other] = [
      spotOn(x, y, Math.min(at - reach, this.long - 2 * reach)),
      spotOn(x, y, Math.max(at + reach, 2 * reach)),
    ];
    return Math.atan2(other.y - one.y, other.x - one.x);
  }

  /** Where the car was at a second of the drive. It speeds up and slows down softly between two seconds. */
  at(second: number): number {
    const { when, where, fast } = this;
    const i = this.before(when, second);
    if (i < 0) return where[0] ?? 0;
    if (i >= when.length - 1) return where.at(-1) ?? 0;
    const lasts = when[i + 1]! - when[i]!;
    const far = where[i + 1]! - where[i]!;
    const part = (second - when[i]!) / lasts;
    // A car never goes back, so a speed that the way does not have room for counts less.
    const most = (3 * far) / lasts;
    const [from, to] = [Math.min(fast[i]!, most) * lasts, Math.min(fast[i + 1]!, most) * lasts];
    const [two, three] = [part * part, part * part * part];
    return (
      where[i]! + far * (3 * two - 2 * three) + from * (three - 2 * two + part) + to * (three - two)
    );
  }

  /** The last second of the drive at which the car had not yet passed a place. */
  second(at: number): number {
    const i = Math.min(Math.max(this.before(this.where, at), 0), this.when.length - 2);
    if (i < 0) return 0;
    let [low, high] = [this.when[i]!, this.when[i + 1]!];
    for (let step = 0; step < 24; step += 1) {
      const middle = (low + high) / 2;
      if (this.at(middle) <= at) low = middle;
      else high = middle;
    }
    return low;
  }

  /** The last number of a growing list that is not above a value, or -1. */
  private before(list: Float32Array, value: number): number {
    let [low, high] = [-1, list.length - 1];
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if (list[middle]! <= value) low = middle;
      else high = middle - 1;
    }
    return low;
  }
}

/** A number of a list that has one for each metre, and between two of them. */
function numberOn(list: Float32Array, at: number): number {
  const last = Math.max(list.length - 1, 0);
  const here = Math.min(Math.max(at, 0), last);
  const i = Math.min(Math.floor(here), Math.max(last - 1, 0));
  return list[i]! + (list[Math.min(i + 1, last)]! - list[i]!) * (here - i);
}
const spotOn = (x: Float32Array, y: Float32Array, at: number): Spot => ({
  x: numberOn(x, at),
  y: numberOn(y, at),
});

/** Goes along a line metre by metre. */
function walk(
  line: readonly number[],
  aside: readonly number[],
  xs: number[],
  ys: number[],
  asides: number[],
): void {
  let left = 0;
  for (let i = 0; i + 3 < line.length; i += 2) {
    const [x, y, nextX, nextY] = [line[i]!, line[i + 1]!, line[i + 2]!, line[i + 3]!];
    const long = Math.hypot(nextX - x, nextY - y);
    for (; left < long; left += 1) {
      const part = left / long;
      xs.push(x + (nextX - x) * part);
      ys.push(y + (nextY - y) * part);
      asides.push(aside[i / 2] ?? 0);
    }
    left -= long;
  }
}

/** Each number as the mean of those around it. The two ends stay where they are. */
function spread(list: Float32Array, most: number): Float32Array {
  const next = new Float32Array(list.length);
  for (let i = 0; i < list.length; i += 1) {
    const reach = Math.min(most, i, list.length - 1 - i);
    let sum = 0;
    for (let k = i - reach; k <= i + reach; k += 1) sum += list[k]!;
    next[i] = sum / (2 * reach + 1);
  }
  return next;
}
