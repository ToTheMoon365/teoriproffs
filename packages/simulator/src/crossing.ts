import { bar, smooth, wedge, type Point, type Shape } from './geometry.ts';
import type { Post } from './roundabout.ts';
import {
  outwards,
  quarters,
  roads,
  turnOf,
  type Place,
  type Road,
  type RoadUser,
  type Signs,
} from './scene.ts';
import type { WalkedRoad } from './walkers.ts';
import { Way, curve } from './way.ts';

/** Half the width of a road, how round the corners of the crossing are, and the middle of a lane, in metres. */
const half = 3.3;
const corner = 6.5;
const lane = 1.65;
/** How far from the middle one stops at the crossing. */
const line = half + 1.9;
/** Where something begins and ends on a road, in metres from the middle of the crossing. */
interface Across {
  readonly from: number;
  readonly to: number;
}
/** The crossing for those who walk over a road. A car has room between it and the line. */
const zebra: Across = { from: half + corner + 0.7, to: half + corner + 3.7 };
/** The one for those who cycle over it, which lies nearer the middle. Then that for those who walk is farther out. */
const passage: Across = { from: half + corner + 0.5, to: half + corner + 2.3 };
const beyond: Across = { from: passage.to + 0.6, to: passage.to + 3.6 };
/** How far before it one stops for them: on the way in, where one has more room, and on the way out. */
const stops = { in: 0.9, out: 0.6 };
/** Where one stands before one goes over a road: so far from its kerb. The way begins farther from it. */
const kerb = { waits: 0.45, begins: 2.3 };
/** How far out each way starts and ends. */
export const wayStart = 70;

/** The names of the two streets, as their signs have them. */
export type StreetSign = 'F11 Solgatan' | 'F11 Hemvägen';
/** How far from both streets the names stand: at a corner, behind the pavement. */
const atCorner = half + corner - (corner - 2.75) / Math.SQRT2;
/** The names of the streets on one post, each along its own street and for who comes from both sides. */
const streetPost: Post<StreetSign> = {
  signs: [
    { code: 'F11 Solgatan', wide: 1.07, turned: Math.PI / 2 },
    { code: 'F11 Hemvägen', wide: 1.26 },
  ],
  both: true,
  low: 2.2,
  // The far corner on the right, which stays in the picture of a phone all the way to the line.
  at: [atCorner, atCorner],
  angle: Math.PI / 2,
};

/** A crossing of two roads, worked out from its signs: the asphalt, the paint, the pavements and the ways through it. */
export interface Crossing {
  readonly signs: Signs;
  readonly turned: number;
  /** Half the width of a road, in metres. */
  readonly half: number;
  /** How far from the middle of a road one drives. */
  readonly lane: number;
  /** How far from the middle of the crossing one stops. */
  readonly line: number;
  /** The roads that have a crossing for those who walk, and where it begins and ends on them, from the middle. */
  readonly walks: readonly Road[];
  readonly zebra: Across;
  /** The same for those who cycle over a road. */
  readonly cycles: readonly Road[];
  readonly passage: Across;
  readonly walked: WalkedRoad;
  /** How far a point is from the edge of the asphalt, below zero on it. */
  readonly road: (x: number, y: number) => number;
  /** The lines on the asphalt. */
  readonly paint: readonly Shape[];
  /** How worn the asphalt is by wheels, from 0 to 1. */
  readonly worn: (x: number, y: number) => number;
  /** Above zero on the pavement, for a point that is `distance` from the edge of the asphalt. */
  readonly pavement: (distance: number) => number;
  /** The way of someone who comes in on one road and leaves by another. */
  readonly way: (from: Road, to: Road) => Way;
  /** The way of someone who goes over a road, where one waits on it, and where one has come over. */
  readonly wayOver: (
    user: Required<Pick<RoadUser, 'from' | 'to'>> & {
      readonly over: Road;
      readonly cycles: boolean;
    },
  ) => {
    readonly way: Way;
    readonly line: number;
    readonly through: number;
  };
  /** Where the sign of a road stands, and the angle that it faces. */
  readonly post: (road: Road) => { readonly at: Point; readonly angle: number };
  /** The signs on both sides of the crossings for those who walk, each for who comes in and for who drives out. */
  readonly walkPosts: readonly Post<'B3'>[];
  readonly streetPost: Post<StreetSign>;
  /** How far from the middle one stops for those who walk over a road, on the way in and on the way out. */
  readonly stopsAt: { readonly in: number; readonly out: number };
  /** A point on a road: `out` metres from the middle, and `aside` metres to the right of who drives in. */
  readonly on: (road: Road, out: number, aside: number) => Point;
}

/** A point on a road: `out` metres from the middle, and `aside` metres to the right of who drives in. */
function on(road: Road, out: number, aside: number): Point {
  const [cos, sin] = [Math.cos(outwards[road]), Math.sin(outwards[road])];
  return [cos * out - sin * aside, sin * out + cos * aside];
}

/** The stripes on which one walks over a road. */
function stripes(road: Road, { from, to }: Across): Shape[] {
  const count = 6;
  return Array.from({ length: count }, (_, index) => {
    const aside = ((2 * index + 1) / count - 1) * half;
    return bar(on(road, from, aside), on(road, to, aside), 0.5);
  });
}

/** The two rows of squares between which one cycles over a road. */
function squares(road: Road): Shape[] {
  const [wide, count] = [0.5, Math.round(half * 2)];
  return [passage.from, passage.to - wide].flatMap((out) =>
    Array.from({ length: count }, (_, index) => {
      const aside = ((2 * index + 1) / count - 1) * half;
      return bar(on(road, out, aside), on(road, out + wide, aside), wide);
    }),
  );
}

/** The paint of a crossing: the dashes in the middle of the roads, the line of each road that waits, and where one goes over them. */
function paintOf(
  signs: Signs,
  walks: readonly Road[],
  cycles: readonly Road[],
  walked: Across,
): Shape[] {
  const paint: Shape[] = [
    ...walks.flatMap((road) => stripes(road, walked)),
    ...cycles.flatMap(squares),
  ];
  for (let out = half + corner + 0.6; out < 58; out += 4) {
    for (const road of roads) {
      if (out < walked.to && (walks.includes(road) || cycles.includes(road))) continue;
      paint.push(bar(on(road, out, 0), on(road, out + 1, 0), 0.12));
    }
  }
  for (const road of roads) {
    if (signs[road] === 'B2') {
      paint.push(bar(on(road, line - 0.5, 0.1), on(road, line - 0.5, half - 0.1), 0.4));
    }
    if (signs[road] !== 'B1') continue;
    // The triangles of a road that gives way point at who comes.
    const count = Math.round((half - 0.2) / 0.62);
    const width = (half - 0.2) / count;
    for (let index = 0; index < count; index += 1) {
      const from = (part: number): number => 0.1 + (index + part) * width;
      paint.push(
        wedge([
          on(road, line - 0.9, from(0.14)),
          on(road, line - 0.9, from(0.86)),
          on(road, line - 0.28, from(0.5)),
        ]),
      );
    }
  }
  return paint;
}

/**
 * The signs at the crossing for those who walk over a road. Each stands right
 * before the stripes to the right of who comes there, and has the left sign of
 * who comes the other way on its back (TSFS 2019:74, 3 kap. 10 §).
 */
function walkPostsOf(road: Road, { from, to }: Across): Post<'B3'>[] {
  const sign = { signs: [{ code: 'B3', wide: 0.6 }], both: true, low: 2.1 } as const;
  const aside = half + 0.75;
  return [
    { ...sign, at: on(road, to + 0.35, aside), angle: outwards[road] + Math.PI },
    { ...sign, at: on(road, from - 0.35, -aside), angle: outwards[road] },
  ];
}

/** The way through the crossing: straight on, or in a soft bend from one lane to the other. */
function wayThrough(from: Road, to: Road): Way {
  const start = (out: number): Point => on(from, out, lane);
  const end = (out: number): Point => on(to, out, -lane);
  const turn = turnOf({ from, to });
  if (turn === 'straight') return new Way([start(wayStart), end(wayStart)]);
  const bend = turn === 'right' ? half + corner : 5.6;
  const inwards: Point = [-Math.cos(outwards[from]), -Math.sin(outwards[from])];
  const away: Point = [Math.cos(outwards[to]), Math.sin(outwards[to])];
  return new Way([start(wayStart), ...curve(start(bend), inwards, end(bend), away), end(wayStart)]);
}

/**
 * The way over a road `out` metres from the middle, from its side at one road to its side at another. It goes on
 * round the corner there, or away along the road when others cycle nearer the corner.
 */
function wayOver(
  over: Road,
  from: Road,
  to: Road,
  { out, away }: { readonly out: number; readonly away: boolean },
): ReturnType<Crossing['wayOver']> {
  const side = quarters(over, from) === 1 ? 1 : -1;
  const next = quarters(to, over) === 1 ? 1 : -1;
  const pavement = half + 1.9;
  const round = half + corner;
  return {
    way: new Way([
      on(over, out, side * (half + kerb.begins)),
      on(over, out, -side * (half + 1)),
      ...(away
        ? [on(over, out + 1.4, -side * pavement), on(over, wayStart, -side * pavement)]
        : [
            on(over, round, -side * pavement),
            on(over, round - 3.25, -side * (round - 3.25)),
            on(to, round, next * pavement),
            on(to, wayStart, next * pavement),
          ]),
    ]),
    line: kerb.begins - kerb.waits,
    through: kerb.begins + 2 * half + 0.6,
  };
}

/** Works out a crossing from its description. */
export function crossingOf({ signs, turned, walks = [], cycles = [] }: Place): Crossing {
  const walked = cycles.length > 0 ? beyond : zebra;
  /** The two tracks of wheels in each of the two lanes. */
  const tracks = [-lane, lane].flatMap((middle) => [middle - 0.78, middle + 0.78]);
  /** How worn a road is so far to the side of its middle. The ground asks this of every point of it. */
  const rut = (aside: number): number => {
    const on = smooth(half + 0.6, half - 0.4, Math.abs(aside));
    if (on === 0) return 0;
    const near = (most: number, track: number): number =>
      Math.max(most, Math.exp(-(((aside - track) / 0.3) ** 2)));
    return on * tracks.reduce(near, 0);
  };
  return {
    signs,
    turned,
    half,
    lane,
    line,
    walks,
    zebra: walked,
    cycles,
    passage,
    walked: { out: (walked.from + walked.to) / 2, half, island: 0 },
    stopsAt: { in: walked.to + stops.in, out: walked.from - stops.out },
    on,
    road: (x, y) => {
      const [east, north] = [Math.abs(x) - half, Math.abs(y) - half];
      return east < corner && north < corner
        ? corner - Math.hypot(east - corner, north - corner)
        : Math.min(east, north);
    },
    paint: paintOf(signs, walks, cycles, walked),
    worn: (x, y) => Math.max(rut(x), rut(y)),
    pavement: (distance) => 2.55 - distance,
    way: wayThrough,
    wayOver: ({ over, from, to, cycles: rides }) => {
      const across = rides ? passage : walked;
      const out = (across.from + across.to) / 2;
      return wayOver(over, from, to, { out, away: !rides && cycles.includes(over) });
    },
    post: (road) => ({ at: on(road, half + 4.9, half + 1.25), angle: outwards[road] + Math.PI }),
    walkPosts: walks.flatMap((road) => walkPostsOf(road, walked)),
    streetPost,
  };
}
