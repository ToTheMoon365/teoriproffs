import type { Crossing } from './crossing.ts';
import { clamp, type Point } from './geometry.ts';

/** The corners of a square, against the clock from its lower left. */
const corners = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;
/** Each side of a square: the corner that it goes up or to the right from, and which of the two it does. */
const sides = [
  { from: corners[0], stands: false },
  { from: corners[1], stands: true },
  { from: corners[3], stands: false },
  { from: corners[0], stands: true },
] as const;

/** How much a line turns where it needs more points to be round there, in radians, and how short its pieces get, in metres. */
const round = { turn: 0.09, least: 0.12 };

/** How much a line turns at the middle one of three points, in radians. */
function turnAt([x0, y0]: Point, [x, y]: Point, [x1, y1]: Point): number {
  const [ax, ay, bx, by] = [x - x0, y - y0, x1 - x, y1 - y];
  return Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by));
}

/** Adds points to a line where it bends, each of them moved onto the edge, so that its corners are round. */
function rounded(line: Point[], settle: (point: Point) => Point): Point[] {
  const [first, last] = [line[0]!, line.at(-1)!];
  const closed = Math.hypot(first[0] - last[0], first[1] - last[1]) < 1e-9;
  let points = line;
  for (let times = 0; times < 3; times += 1) {
    const { length } = points;
    const turns = points.map((point, index) => {
      const inside = index > 0 && index < length - 1;
      if (!inside && !closed) return 0;
      return turnAt(
        points[index > 0 ? index - 1 : length - 2]!,
        point,
        points[index < length - 1 ? index + 1 : 1]!,
      );
    });
    points = points.flatMap((point, index) => {
      const before = points[index - 1];
      if (before === undefined) return [point];
      const long = Math.hypot(point[0] - before[0], point[1] - before[1]);
      if (Math.max(turns[index]!, turns[index - 1]!) < round.turn || long < round.least) {
        return [point];
      }
      return [settle([(before[0] + point[0]) / 2, (before[1] + point[1]) / 2]), point];
    });
  }
  return points;
}

/** Leaves out the points that lie on a straight line between those beside them, but for 2 mm. */
function bendsOf(line: readonly Point[]): Point[] {
  const kept = line.slice(0, 1);
  line.slice(1, -1).forEach(([x, y], index) => {
    const [x0, y0] = kept.at(-1)!;
    const [x1, y1] = line[index + 2]!;
    const area = Math.abs((x1 - x0) * (y - y0) - (x - x0) * (y1 - y0));
    if (area > 0.002 * Math.hypot(x1 - x0, y1 - y0)) kept.push([x, y]);
  });
  return [...kept, ...line.slice(-1)];
}

/**
 * The lines where the asphalt ends, with the land on their left. They are
 * looked for in squares of `square` metres, up to `reach` metres from the
 * middle to each side. Out there the roads are straight, and the lines go on
 * for `beyond` metres more.
 */
export function edgesOf(
  { road }: Pick<Crossing, 'road'>,
  { reach = 46, square = 0.4, beyond = 0 } = {},
): Point[][] {
  const count = Math.ceil((2 * reach) / square);
  const at = (step: number): number => step * square - reach;
  const field = Array.from({ length: (count + 1) ** 2 }, (_, index) =>
    road(at(index % (count + 1)), at(Math.floor(index / (count + 1)))),
  );
  const off = (column: number, row: number): number => field[row * (count + 1) + column]!;

  /** Moves a point that lies near the edge onto it, a few times nearer each time, because the land is not as steep everywhere. */
  const settle = (point: Point): Point => {
    let [x, y] = point;
    for (let times = 0; times < 4; times += 1) {
      const off = road(x, y);
      if (Math.abs(off) < 0.002) break;
      const e = 0.02;
      const east = (road(x + e, y) - road(x - e, y)) / (2 * e);
      const north = (road(x, y + e) - road(x, y - e)) / (2 * e);
      const steep = Math.max(east * east + north * north, 0.01);
      const far = clamp(off, -square, square) / steep;
      [x, y] = [x - far * east, y - far * north];
    }
    return [x, y];
  };

  const points = new Map<string, Point>();
  /** The name of the point where the edge crosses a side of a square, which the square beside it knows by the same name. */
  const crossed = (column: number, row: number, side: number): string => {
    const { from, stands } = sides[side]!;
    const [x, y] = [column + from[0], row + from[1]];
    const name = [x, y, stands].join(' ');
    if (!points.has(name)) {
      const [near, far] = [off(x, y), stands ? off(x, y + 1) : off(x + 1, y)];
      const part = near / (near - far);
      const place: Point = stands ? [at(x), at(y + part)] : [at(x + part), at(y)];
      points.set(name, settle(place));
    }
    return name;
  };

  // In each square the edge goes from the side where the land ends to the one
  // before it where the land begins, when one walks round against the clock.
  const next = new Map<string, string>();
  for (let row = 0; row < count; row += 1) {
    for (let column = 0; column < count; column += 1) {
      const paved = corners.map(([right, up]) => off(column + right, row + up) < 0);
      // Most squares lie wholly on the road or wholly beside it.
      if (paved.every((one) => one === paved[0])) continue;
      const begins = (side: number): boolean => paved[side]! && !paved[(side + 1) % 4]!;
      const ends = (side: number): boolean => !paved[side]! && paved[(side + 1) % 4]!;
      for (const side of [0, 1, 2, 3].filter(ends)) {
        const back = [3, 2, 1].map((step) => (side + step) % 4).find(begins)!;
        next.set(crossed(column, row, side), crossed(column, row, back));
      }
    }
  }

  const lines: Point[][] = [];
  const reached = new Set(next.values());
  const starts = [...next.keys()].filter((name) => !reached.has(name));
  // What is left when the lines from the starts are taken goes round in a ring.
  for (const start of [...starts, ...next.keys()]) {
    const line = [points.get(start)!];
    let name = start;
    while (next.has(name)) {
      const to: string = next.get(name)!;
      next.delete(name);
      line.push(points.get(to)!);
      name = to;
    }
    if (line.length > 1) {
      const whole = bendsOf(rounded(line, settle));
      lines.push(beyond > 0 ? goingOn(whole, { reach, beyond }) : whole);
    }
  }
  return lines;
}

/** Lets a line that ends where one looks no farther go straight on out from the middle. */
function goingOn(line: Point[], { reach, beyond }: { reach: number; beyond: number }): Point[] {
  const out = ([x, y]: Point): Point[] => {
    if (Math.abs(x) > reach - 0.01) return [[x + Math.sign(x) * beyond, y]];
    return Math.abs(y) > reach - 0.01 ? [[x, y + Math.sign(y) * beyond]] : [];
  };
  return [...out(line[0]!), ...line, ...out(line.at(-1)!)];
}
