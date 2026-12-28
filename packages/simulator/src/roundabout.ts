import { arc, bar, clamp, mix, smooth, softly, wedge, type Point, type Shape } from './geometry.ts';
import type { Ground } from './ground.ts';
import { exitsFrom, outwards, roads, type Road } from './scene.ts';
import type { SlowStretch } from './traffic.ts';
import type { Crosses, WalkedRoad } from './walkers.ts';
import { Way, curve } from './way.ts';

/** The island in the middle, the ring of stone round it that a long vehicle may use, and the lane, in metres. */
const island = 7;
const apron = 1.5;
const width = 5.2;
/** Where the ring begins and ends, from the middle. */
const inner = island + apron;
const outer = inner + width;
/** Where one drives in the ring: a little nearer to the middle than to the edge. */
const driven = inner + width / 2 - 0.15;

/** The width of a lane on the roads, and of the islands between their two ways, and how long those are. */
const lane = 3.4;
const between = 2.4;
const tail = 15;
/** The crossing for those who walk over a road: where it begins and ends, from the middle. */
const crossing = { from: outer + 5.2, to: outer + 8.2 } as const;
/** How far before it one stops for them: on the way in, where one has more room, and on the way out. */
const stopsBefore = { in: 0.9, out: 0.6 } as const;
/** How far out each way starts and ends. */
const wayStart = 70;
/** Where the bends into and out of the ring meet the roads. */
const bend = outer + 1.8;
/** How far round it is from the middle of a road to where one has come into the ring, or begins to leave it, in radians. */
const mouth = 9.2 / driven;

const whole = 2 * Math.PI;
/** The turn against the clock from one angle to another, from 0 up to a whole turn. */
const round = (from: number, to: number): number => (((to - from) % whole) + whole) % whole;

/** A way through a roundabout with what one passes on it, in metres along the way. */
export interface Route {
  readonly way: Way;
  readonly from: Road;
  readonly to: Road;
  /** Where one stops for those who walk over the road, on the way in. */
  readonly crossingIn: number;
  /** The line where one yields to those in the ring. */
  readonly line: number;
  /** Where one has come into the ring, and where one begins to leave it. */
  readonly enters: number;
  readonly leaves: number;
  /** Where one stops for those who walk over the road, on the way out. */
  readonly crossingOut: number;
}

/** Where somebody on a route passes those who walk, on the way in and on the way out. */
export function crossesOn({ from, to, crossingIn, crossingOut }: Route): Crosses[] {
  const over = crossing.to - crossing.from + 0.2;
  return [
    { road: from, side: 1, stops: crossingIn, clear: crossingIn + stopsBefore.in + over },
    { road: to, side: -1, stops: crossingOut, clear: crossingOut + stopsBefore.out + over },
  ];
}

/** One slows down before the crossing and the line, to 22 km/h. */
export const slowlyIn = ({ crossingIn, line }: Route): SlowStretch => ({
  from: crossingIn - 6,
  to: line + 1,
  most: 6.2,
});

/**
 * Where someone shows to the right that they turn out, in metres along the way:
 * in good time, but not so early that others take it for the road before
 * (trafikförordningen 3 kap. 65 §).
 */
export function turnsOutAt(
  ring: Pick<Roundabout, 'exits'>,
  { from, to, line, enters, leaves, crossingOut }: Route,
): { readonly from: number; readonly to: number } {
  const first = ring.exits(from)[0] === to;
  return { from: first ? line - 26 : Math.max(leaves - 10.5, enters), to: crossingOut + 1 };
}

/** Where each road out of a roundabout leads: two of them to towns, and two to places in this one. */
const goals = {
  east: 'Centrum',
  north: 'Falun',
  west: 'Hamnen',
  south: 'Borlänge',
} as const satisfies Readonly<Record<Road, string>>;
/** The signs that stand at a roundabout, by their codes in Vägmärkesförordningen, and what the direction signs say. */
export type RingSign = 'B1' | 'B3' | 'D3' | 'X1' | `F5 ${(typeof goals)[Road]}`;

/** A post with its signs. */
export interface Post<Sign extends string = RingSign> {
  /** From the top: their codes, how wide they are in metres, and how a sign is turned from its post, in radians. */
  readonly signs: readonly {
    readonly code: Sign;
    readonly wide: number;
    readonly turned?: number;
  }[];
  /** Whether it has the same signs on its back, for who comes the other way. */
  readonly both?: boolean;
  /** How high the lowest sign hangs, in metres. */
  readonly low: number;
  readonly at: Point;
  /** How the post is turned, in radians. As at a crossing, its signs face against this angle. */
  readonly angle: number;
}

/** A roundabout with one lane where four roads meet. Everyone drives round it against the clock. */
export interface Roundabout extends Ground {
  /** How far from the middle the island ends, and where the ring begins and ends. */
  readonly island: number;
  readonly inner: number;
  readonly outer: number;
  /** How far from the middle one drives in the ring. */
  readonly driven: number;
  /** Where the crossing over each road begins and ends, from the middle. */
  readonly crossing: { readonly from: number; readonly to: number };
  readonly walked: WalkedRoad;
  /** The way in from one road, round against the clock and out by another. */
  readonly route: (from: Road, to: Road) => Route;
  /**
   * The way of someone who is in the ring already, at an angle: on round, and out by a road. The road
   * that they came in by lies behind them.
   */
  readonly onwards: (from: Road, at: number, to: Road) => Route;
  /** How far round it is from an angle to where one leaves the ring for a road, in radians. */
  readonly ahead: (at: number, to: Road) => number;
  /** The roads out in the order in which they come for who drives in from a road, which is the last of them. */
  readonly exits: (from: Road) => readonly Road[];
  /** A point on a road: `out` metres from the middle, and `aside` metres to the right of who drives in. */
  readonly on: (road: Road, out: number, aside: number) => Point;
  /** The signs at the lines and the crossings, and those that point round the island. */
  readonly posts: readonly Post[];
}

/** A point on a road: `out` metres from the middle, and `aside` metres to the right of who drives in. */
function on(road: Road, out: number, aside: number): Point {
  const [cos, sin] = [Math.cos(outwards[road]), Math.sin(outwards[road])];
  return [cos * out - sin * aside, sin * out + cos * aside];
}

/** Half the island between the two ways of a road, where it is still that wide. */
const parted = (out: number): number =>
  (between / 2) * smooth(outer + tail + 13, outer + tail - 1, out);

/** The middle of the lane that leads in, from the middle of the road. */
const aside = (out: number): number => parted(out) + lane / 2;

/** Half the width of a road, with the island between its two ways. */
const halfOf = (out: number): number => parted(out) + lane + 0.15;

/** How far a point is from the island between the two ways of a road, which the crossing cuts in two. */
function fromIsland(out: number, off: number): number {
  const begins = outer + 0.9;
  const half = mix(between / 2 - 0.1, 0.42, clamp((out - begins) / (tail - 1), 0, 1));
  const either = (one: number, other: number, room: number): number => -softly(-one, -other, room);
  const body = either(either(off - half, begins - out, 0.8), out - outer - tail, 0.7);
  const cut = Math.max(crossing.from - 0.1 - out, out - crossing.to - 0.1);
  return either(body, -cut, 0.25);
}

/** The paint of a road: the triangles at the ring, the crossing, and the lines in the middle. */
function paintOf(road: Road): Shape[] {
  const paint: Shape[] = [];
  const edge = between / 2;
  // The triangles follow the ring, and point at who comes.
  const across = lane - 0.2;
  const count = Math.round(across / 0.62);
  const triangle = across / count;
  const tooth = (part: number, out: number): Point => {
    const off = edge + 0.15 + part * triangle;
    return on(road, Math.sqrt((outer + 0.35) ** 2 - off * off) + out + 0.18, off);
  };
  for (let index = 0; index < count; index += 1) {
    paint.push(wedge([tooth(index + 0.14, 0), tooth(index + 0.86, 0), tooth(index + 0.5, 0.62)]));
  }
  const stripes = Math.round(lane);
  for (const side of [1, -1]) {
    for (let index = 0; index < stripes; index += 1) {
      const off = side * (edge + 0.1 + ((index + 0.5) * lane) / stripes);
      paint.push(bar(on(road, crossing.from, off), on(road, crossing.to, off), 0.5));
    }
  }
  for (let out = outer + tail + 0.6; out < 58; out += 4) {
    const half = parted(out);
    if (half < 0.35) {
      paint.push(bar(on(road, out, 0), on(road, out + 1, 0), 0.12));
      continue;
    }
    // Where the ways part, a line runs on each side of what lies between them.
    for (const side of [1, -1]) {
      paint.push(bar(on(road, out, side * half), on(road, out + 4, side * parted(out + 4)), 0.12));
    }
  }
  return paint;
}

/**
 * How wide the direction signs are, in metres. Their letters are 0.2 metres high, one size larger than the
 * least one in a town (TSFS 2019:74, 7 kap. 11 and 12 §§), so that they are read on a phone.
 */
const goalsWide = { Centrum: 2.05, Falun: 1.58, Hamnen: 1.89, Borlänge: 2.3 } as const;

/**
 * What a road has of signs: at its line, on both sides of each crossing for
 * those who walk (TSFS 2019:74, 3 kap. 10 §), on the island ahead, and between
 * its two ways the one that says where it leads.
 */
function postsOf(road: Road): Post[] {
  const [out, seen] = [outwards[road], outwards[road] + 0.42];
  const walk = { signs: [{ code: 'B3', wide: 0.6 }], low: 2.1 } as const;
  const goal = goals[road];
  return [
    {
      signs: [
        { code: 'B1', wide: 0.8 },
        { code: 'D3', wide: 0.6 },
      ],
      low: 2.1,
      at: on(road, outer + 1.8, halfOf(outer + 2) + 2),
      angle: out + Math.PI,
    },
    {
      ...walk,
      at: on(road, crossing.to + 0.35, halfOf(outer + 9) + 0.75),
      angle: out + Math.PI,
    },
    { ...walk, at: on(road, crossing.from - 0.35, -halfOf(outer + 5) - 0.85), angle: out },
    { ...walk, both: true, at: on(road, crossing.to + 0.7, 0), angle: out + Math.PI },
    {
      signs: [{ code: `F5 ${goal}`, wide: goalsWide[goal] }],
      low: 2.1,
      // Beside who waits at the line, so that it does not stand in their look to the left.
      at: on(road, outer + 3.9, 0),
      // Its arrow points out along the road, and it faces those who come round the ring.
      angle: out + 1.25,
    },
    {
      signs: [{ code: 'X1', wide: 1.5 }],
      low: 0.55,
      at: [Math.cos(seen) * (island - 0.35), Math.sin(seen) * (island - 0.35)],
      angle: seen + Math.PI - 0.25,
    },
  ];
}

/** Out of the ring at an angle and away on a road. */
function away(points: Point[], at: number, to: Road): void {
  const onRing: Point = [Math.cos(at) * driven, Math.sin(at) * driven];
  const angle = outwards[to];
  const lead = (out: number): Point => on(to, out, -aside(out));
  points.push(
    ...curve(
      onRing,
      [-Math.sin(at), Math.cos(at)],
      lead(bend),
      [Math.cos(angle), Math.sin(angle)],
      24,
    ),
  );
  for (let out = bend + 1; out <= wayStart; out += 1) points.push(lead(out));
}

/** Round the ring from one angle to another, without its two ends. */
function along(points: Point[], from: number, to: number): void {
  const pieces = Math.max(1, Math.round((to - from) / 0.05));
  for (let index = 1; index < pieces; index += 1) {
    const at = mix(from, to, index / pieces);
    points.push([Math.cos(at) * driven, Math.sin(at) * driven]);
  }
}

/** Where a way passes nearest to a point, in metres along it. */
const past = (way: Way, [x, y]: Point): number => way.near(x, y).at;
const ringPoint = (at: number): Point => [Math.cos(at) * driven, Math.sin(at) * driven];

/** What everyone passes on the way out. */
function leaving(way: Way, at: number, to: Road): Pick<Route, 'leaves' | 'crossingOut'> {
  const stop = crossing.from - stopsBefore.out;
  return { leaves: past(way, ringPoint(at)), crossingOut: past(way, on(to, stop, -aside(stop))) };
}

function through(from: Road, to: Road): Route {
  const [own, out] = [outwards[from], outwards[to]];
  let enters = own + mouth;
  let leaves = enters + round(enters, out - mouth);
  // The first road out comes so soon that one is in the ring only for a moment.
  if (leaves - enters > whole - 0.35) enters = leaves = own + round(own, out) / 2;
  const lead = (far: number): Point => on(from, far, aside(far));
  const points: Point[] = [];
  for (let far = wayStart; far > bend + 0.5; far -= 1) points.push(lead(far));
  points.push(
    ...curve(
      lead(bend),
      [-Math.cos(own), -Math.sin(own)],
      ringPoint(enters),
      [-Math.sin(enters), Math.cos(enters)],
      24,
    ),
  );
  along(points, enters, leaves);
  away(points, leaves, to);
  const way = new Way(points);
  const stop = crossing.to + stopsBefore.in;
  return {
    way,
    from,
    to,
    crossingIn: past(way, lead(stop)),
    line: past(way, lead(outer + 1)),
    enters: past(way, ringPoint(enters)),
    ...leaving(way, leaves, to),
  };
}

/** The ways through that somebody has asked for. Nobody changes a way, so each is worked out only once. */
const routes = new Map<string, Route>();

function route(from: Road, to: Road): Route {
  const name = `${from} ${to}`;
  const known = routes.get(name) ?? through(from, to);
  routes.set(name, known);
  return known;
}

const ahead = (at: number, to: Road): number => round(at, outwards[to] - mouth);

function onwards(from: Road, at: number, to: Road): Route {
  const back = at - 8 / driven;
  const leaves = at + ahead(at, to);
  const points: Point[] = [ringPoint(back)];
  along(points, back, leaves);
  away(points, leaves, to);
  const way = new Way(points);
  // Everything on the way in lies behind, before the start of this way.
  return { way, from, to, crossingIn: -99, line: -99, enters: 0, ...leaving(way, leaves, to) };
}

/** How far out along a road a point lies, and how far from the middle of it. */
function beside(road: Road, x: number, y: number): readonly [out: number, off: number] {
  const [cos, sin] = [Math.cos(outwards[road]), Math.sin(outwards[road])];
  return [x * cos + y * sin, y * cos - x * sin];
}

/** Works out a roundabout with one lane. */
export function roundaboutOf({ turned }: { readonly turned: number }): Roundabout {
  const near = (value: number, middle: number, wide: number): number =>
    Math.exp(-(((value - middle) / wide) ** 2));
  const ruts = [-0.78, 0.78];
  return {
    turned,
    island,
    inner,
    outer,
    driven,
    crossing,
    walked: {
      out: (crossing.from + crossing.to) / 2,
      half: halfOf(crossing.from),
      island: between / 2,
    },
    route,
    onwards,
    ahead,
    exits: exitsFrom,
    on,
    posts: roads.flatMap(postsOf),
    road: (x, y) => {
      const far = Math.hypot(x, y);
      let off = far - outer;
      let parts = Infinity;
      for (const road of roads) {
        const [out, side] = beside(road, x, y);
        if (out <= -2) continue;
        off = softly(off, Math.max(Math.abs(side) - halfOf(out), 2 - out), 7.5);
        if (out > outer - 1 && out < outer + tail + 2) {
          parts = Math.min(parts, fromIsland(out, Math.abs(side)));
        }
      }
      return Math.max(off, inner - far, -parts);
    },
    paint: [
      ...roads.flatMap(paintOf),
      // The edge of the lane at the stone in the middle.
      ...Array.from({ length: 72 }, (_, index) =>
        arc(inner + 0.22, 0.1, (Math.PI * index) / 36, (Math.PI * (index + 1.02)) / 36),
      ),
    ],
    worn: (x, y) => {
      const far = Math.hypot(x, y);
      const inRing = smooth(outer + 0.4, outer - 0.4, far);
      let most = Math.max(...ruts.map((rut) => near(far, driven + rut, 0.32))) * inRing;
      for (const road of roads) {
        const [out, side] = beside(road, x, y);
        if (out <= outer - 2) continue;
        const onRoad = smooth(outer - 1.5, outer + 1.5, out);
        for (const rut of ruts) {
          most = Math.max(most, near(Math.abs(side), aside(out) + rut, 0.3) * onRoad);
        }
      }
      return most;
    },
    pavement: (distance, x, y) => {
      const far = Math.hypot(x, y);
      if (far < inner + 0.5) return far - island + 0.5;
      // A strip of grass lies between the road and the pavement.
      let paved = Math.min(distance - 1.6, 4.3 - distance) + 0.5;
      for (const road of roads) {
        const [out, off] = beside(road, x, y);
        const side = Math.abs(off);
        if (out > outer - 1 && out < outer + tail + 2 && side < between / 2 + 0.6) return 1;
        if (out > 0 && side < parted(out) + lane + 3.15) {
          paved = Math.max(paved, Math.min(out - crossing.from, crossing.to - out) + 0.6);
        }
      }
      return paved;
    },
  };
}
