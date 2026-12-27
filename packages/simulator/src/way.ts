import { clamp, mix, smooth, type Point } from './geometry.ts';

/** A place on a way: where it is, which way it goes there in radians, and how much it bends, in 1/m. */
export interface Place {
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  readonly bend: number;
}

/** What someone follows: a way, or the line of a road, by the metres along it. */
export interface Track {
  /** How long it is, in metres. */
  readonly length: number;
  /** The place that lies so many metres along it. */
  at: (metres: number) => Place;
}

/** Where a way passes a point. */
export interface Passing {
  /** How far along the way, in metres. */
  readonly at: number;
  /** How far from the way the point is, in metres. */
  readonly off: number;
}

/** The least turn from one angle to another, between minus pi and pi. */
function turnTo(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

/** Moves each number towards its neighbours, so that a line through them has no corners. */
function soften(values: number[]): void {
  let before = values[0]!;
  for (let index = 1; index < values.length - 1; index += 1) {
    const now = values[index]!;
    values[index] = now / 2 + (before + values[index + 1]!) / 4;
    before = now;
  }
}

/**
 * The way of someone who drives: a soft line through points, by its length.
 * Before its start and after its end it goes straight on.
 *
 * It keeps its points as two lists of numbers, because a phone reads those
 * many times faster than pairs, and a drive asks for thousands of places.
 */
export class Way implements Track {
  /** How long the way is, in metres. */
  readonly length: number;
  /** How far it is between two of its points, in metres. */
  readonly step: number;
  /** How much the way bends at each of its points, in 1/m. */
  readonly bends: readonly number[];
  private readonly xs: readonly number[];
  private readonly ys: readonly number[];
  private readonly angles: readonly number[];

  constructor(through: readonly Point[], step = 0.25) {
    const corners = through.filter(
      ([x, y], index) =>
        index === 0 || Math.hypot(x - through[index - 1]![0], y - through[index - 1]![1]) > 1e-6,
    );
    const far = [0];
    for (let index = 1; index < corners.length; index += 1) {
      const [[x0, y0], [x1, y1]] = [corners[index - 1]!, corners[index]!];
      far.push(far[index - 1]! + Math.hypot(x1 - x0, y1 - y0));
    }
    this.length = far.at(-1)!;
    const last = Math.max(2, Math.round(this.length / step));
    this.step = this.length / last;

    const xs: number[] = [];
    const ys: number[] = [];
    let corner = 0;
    for (let index = 0; index <= last; index += 1) {
      const at = index * this.step;
      while (corner < corners.length - 2 && far[corner + 1]! < at) corner += 1;
      const part = clamp((at - far[corner]!) / (far[corner + 1]! - far[corner]!), 0, 1);
      const [[x0, y0], [x1, y1]] = [corners[corner]!, corners[corner + 1]!];
      xs.push(mix(x0, x1, part));
      ys.push(mix(y0, y1, part));
    }
    for (let round = 0; round < 14; round += 1) {
      soften(xs);
      soften(ys);
    }
    this.xs = xs;
    this.ys = ys;

    let angle = 0;
    this.angles = xs.map((_, index) => {
      const before = Math.max(0, index - 1);
      const after = Math.min(last, index + 1);
      const now = Math.atan2(ys[after]! - ys[before]!, xs[after]! - xs[before]!);
      // The angle goes on past pi, so that the difference between two points is the turn.
      angle = index === 0 ? now : angle + turnTo(angle, now);
      return angle;
    });
    this.bends = this.angles.map((_, index) => {
      const from = Math.max(0, index - 3);
      const to = Math.min(last, index + 3);
      return (this.angles[to]! - this.angles[from]!) / ((to - from) * this.step);
    });
  }

  /** The place that lies `metres` along the way. */
  at(metres: number): Place {
    const { xs, ys, angles, bends } = this;
    const last = xs.length - 1;
    if (metres < 0 || metres > this.length) {
      const end = metres < 0 ? 0 : last;
      const angle = angles[end]!;
      const on = metres - end * this.step;
      return {
        x: xs[end]! + Math.cos(angle) * on,
        y: ys[end]! + Math.sin(angle) * on,
        angle,
        bend: 0,
      };
    }
    const index = clamp(Math.floor(metres / this.step), 0, last - 1);
    const part = metres / this.step - index;
    return {
      x: mix(xs[index]!, xs[index + 1]!, part),
      y: mix(ys[index]!, ys[index + 1]!, part),
      angle: mix(angles[index]!, angles[index + 1]!, part),
      bend: mix(bends[index]!, bends[index + 1]!, part),
    };
  }

  /** Where the way passes nearest to a point. */
  near(x: number, y: number): Passing {
    const { xs, ys, angles } = this;
    let nearest = 0;
    let least = Infinity;
    const look = (from: number, to: number, by: number): void => {
      for (let index = from; index < to; index += by) {
        const east = xs[index]! - x;
        const north = ys[index]! - y;
        const square = east * east + north * north;
        if (square < least) {
          least = square;
          nearest = index;
        }
      }
    };
    // The nearest of every eighth point, and then of those round it.
    const count = xs.length;
    look(0, count, 8);
    look(Math.max(0, nearest - 7), Math.min(count, nearest + 8), 1);

    let passing = { at: nearest * this.step, off: Math.sqrt(least) };
    for (let end = 0; end < count; end += count - 1) {
      const east = x - xs[end]!;
      const north = y - ys[end]!;
      const cos = Math.cos(angles[end]!);
      const sin = Math.sin(angles[end]!);
      const on = east * cos + north * sin;
      const off = Math.abs(north * cos - east * sin);
      const outside = end === 0 ? on < 0 : on > 0;
      if (outside && off < passing.off) passing = { at: end * this.step + on, off };
    }
    return passing;
  }
}

/** How far to the left of a way a point is, below zero to its right, in metres. */
export function asideOf(way: Way, x: number, y: number): number {
  const { x: east, y: north, angle } = way.at(way.near(x, y).at);
  return (y - north) * Math.cos(angle) - (x - east) * Math.sin(angle);
}

/**
 * A way that lies so many metres to the left of another one up to a place on
 * it, and then comes over to it `within` some metres. It is as a car drives that
 * goes on along another way than before.
 */
export function comingOver(way: Way, aside: number, from: number, within: number): Way {
  const count = Math.round(way.length / way.step);
  return new Way(
    Array.from({ length: count + 1 }, (_, index): Point => {
      const at = index * way.step;
      const { x, y, angle } = way.at(at);
      const off = aside * (1 - smooth(from, from + within, at));
      return [x - Math.sin(angle) * off, y + Math.cos(angle) * off];
    }),
    way.step,
  );
}

/** The points of a soft curve from a point with its direction to another. */
export function curve(
  from: Point,
  outwards: Point,
  to: Point,
  onwards: Point,
  pieces = 30,
): Point[] {
  const pull = Math.hypot(to[0] - from[0], to[1] - from[1]) * 1.12;
  return Array.from({ length: pieces + 1 }, (_, index): Point => {
    const t = index / pieces;
    const [t2, t3] = [t * t, t * t * t];
    const on = (axis: 0 | 1): number =>
      (2 * t3 - 3 * t2 + 1) * from[axis] +
      (t3 - 2 * t2 + t) * outwards[axis] * pull +
      (3 * t2 - 2 * t3) * to[axis] +
      (t3 - t2) * onwards[axis] * pull;
    return [on(0), on(1)];
  });
}
