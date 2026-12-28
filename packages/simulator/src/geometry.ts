// The numbers and the flat shapes that the places are made of, in metres.

/** A point on the ground: metres to the east and to the north. */
export type Point = readonly [x: number, y: number];

/** `value`, or the nearer of the two limits when it lies outside them. */
export function clamp(value: number, least: number, most: number): number {
  return Math.min(Math.max(value, least), most);
}

/** The number that lies `part` of the way from `from` to `to`. */
export function mix(from: number, to: number, part: number): number {
  return from + (to - from) * part;
}

/** From 0 at `from` to 1 at `to`, slow at both ends. */
export function smooth(from: number, to: number, value: number): number {
  const part = clamp((value - from) / (to - from), 0, 1);
  return part * part * (3 - 2 * part);
}

/** From 0 to 1 as a hand turns a wheel: it neither begins nor ends with a jerk. */
export function gliding(value: number): number {
  const part = clamp(value, 0, 1);
  return part ** 3 * (part * (6 * part - 15) + 10);
}

/** A shape on the ground, such as a line of paint. */
export interface Shape {
  /** A box round it: its west, south, east and north edge. */
  readonly box: readonly [west: number, south: number, east: number, north: number];
  /** How far a point is from its edge, below zero inside. */
  readonly distance: (x: number, y: number) => number;
}

/** A straight line of paint from one point to another. */
export function bar([x0, y0]: Point, [x1, y1]: Point, width: number): Shape {
  const length = Math.hypot(x1 - x0, y1 - y0);
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const [ux, uy] = [(x1 - x0) / length, (y1 - y0) / length];
  return {
    box: [
      Math.min(x0, x1) - width,
      Math.min(y0, y1) - width,
      Math.max(x0, x1) + width,
      Math.max(y0, y1) + width,
    ],
    distance: (x, y) => {
      const along = Math.abs((x - cx) * ux + (y - cy) * uy) - length / 2;
      const across = Math.abs((y - cy) * ux - (x - cx) * uy) - width / 2;
      return (
        Math.hypot(Math.max(along, 0), Math.max(across, 0)) + Math.min(Math.max(along, across), 0)
      );
    },
  };
}

/** A line of paint that follows a circle round the middle of a place, from one angle to a larger one. */
export function arc(radius: number, width: number, from: number, to: number): Shape {
  const middle = (from + to) / 2;
  const half = (to - from) / 2;
  // It reaches farthest at one of its ends, or where it passes a quarter of the circle.
  const quarter = Math.PI / 2;
  const angles = [from, to];
  for (let at = Math.ceil(from / quarter) * quarter; at < to; at += quarter) angles.push(at);
  const xs = angles.map((angle) => Math.cos(angle) * radius);
  const ys = angles.map((angle) => Math.sin(angle) * radius);
  return {
    box: [
      Math.min(...xs) - width,
      Math.min(...ys) - width,
      Math.max(...xs) + width,
      Math.max(...ys) + width,
    ],
    distance: (x, y) => {
      const out = Math.hypot(x, y);
      const angle = Math.atan2(y, x) - middle;
      const off = Math.abs(angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI)));
      const along = (off - half) * out;
      const across = Math.abs(out - radius) - width / 2;
      return (
        Math.hypot(Math.max(along, 0), Math.max(across, 0)) + Math.min(Math.max(along, across), 0)
      );
    },
  };
}

/** The smaller of two distances, with a soft corner where the two shapes meet, `room` metres wide. */
export function softly(one: number, other: number, room: number): number {
  const part = Math.max(room - Math.abs(one - other), 0) / room;
  return Math.min(one, other) - (part * part * room) / 4;
}

/** A shape with straight sides and no corner that points inwards. */
export function wedge(corners: readonly Point[]): Shape {
  const next = (index: number): Point => corners[(index + 1) % corners.length]!;
  const area = corners.reduce(
    (sum, [x, y], index) => sum + x * next(index)[1] - next(index)[0] * y,
    0,
  );
  const sides = corners.map(([x, y], index) => {
    const [nx, ny] = next(index);
    // Outwards is to the right of a side when the corners go against the clock.
    const length = Math.hypot(nx - x, ny - y) * Math.sign(area);
    return { x, y, dx: (nx - x) / length, dy: (ny - y) / length };
  });
  const xs = corners.map(([x]) => x);
  const ys = corners.map(([, y]) => y);
  return {
    box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
    distance: (x, y) =>
      Math.max(...sides.map((side) => side.dy * (x - side.x) - side.dx * (y - side.y))),
  };
}
