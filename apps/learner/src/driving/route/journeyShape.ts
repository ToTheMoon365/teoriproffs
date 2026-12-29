// The way down the page of a drive (EP-024): from its start past the picture of
// each main kind of what it met to its end, as one soft line, and where on it the
// small car is as the page scrolls.

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Journey {
  /** The line in the words of SVG. */
  readonly path: string;
  /** Points along the line, each farther down the page than the one before, and which way it goes there, in degrees. */
  readonly xs: readonly number[];
  readonly ys: readonly number[];
  readonly turns: readonly number[];
}

/** How much of the way between two pictures it leaves the one and comes to the other straight down. */
const straight = 0.6;
/** So many points say where the car is on each bend. */
const steps = 18;

type Bend = readonly [Point, Point, Point, Point];

/** The way from its start through the middle of every picture to its end. */
export function journeyThrough(start: Point, pictures: readonly Point[], end: Point): Journey {
  const [first = end, last = start] = [pictures[0], pictures.at(-1)];
  const bends: readonly Bend[] = [
    [start, { x: start.x, y: start.y + 32 }, { x: first.x, y: start.y + 6 }, first],
    ...pictures.slice(1).map((to, i): Bend => {
      const from = pictures[i] ?? to;
      const down = straight * (to.y - from.y);
      return [from, { x: from.x, y: from.y + down }, { x: to.x, y: to.y - down }, to];
    }),
    [last, { x: last.x, y: last.y + 74 }, { x: end.x, y: end.y - 42 }, end],
  ];
  const points = bends.flatMap((bend, i) =>
    Array.from({ length: i === 0 ? steps + 1 : steps }, (_, step) =>
      on(bend, (step + (i === 0 ? 0 : 1)) / steps),
    ),
  );
  // The car needs a line that only goes down.
  const down = points.filter(
    ({ y }, i) => i === 0 || y > Math.max(...points.slice(0, i).map((one) => one.y)),
  );
  return {
    path: [
      `M${words(start)}`,
      ...bends.map(([, one, other, to]) => `C${words(one)} ${words(other)} ${words(to)}`),
    ].join(''),
    xs: down.map(({ x }) => x),
    ys: down.map(({ y }) => y),
    turns: down.map(({ turn }) => turn),
  };
}

const words = ({ x, y }: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** A point of a bend, and which way it goes there. */
function on([a, b, c, d]: Bend, part: number): Point & { readonly turn: number } {
  const left = 1 - part;
  const at = (of: (point: Point) => number) =>
    left ** 3 * of(a) +
    3 * left ** 2 * part * of(b) +
    3 * left * part ** 2 * of(c) +
    part ** 3 * of(d);
  const goes = (of: (point: Point) => number) =>
    left ** 2 * (of(b) - of(a)) + 2 * left * part * (of(c) - of(b)) + part ** 2 * (of(d) - of(c));
  const [across, down] = [goes(({ x }) => x), goes(({ y }) => y)];
  return {
    x: at(({ x }) => x),
    y: at(({ y }) => y),
    turn: (Math.atan2(down, across) * 180) / Math.PI,
  };
}
