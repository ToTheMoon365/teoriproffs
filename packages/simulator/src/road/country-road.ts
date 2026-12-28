// The country road of the simulator: one lane in each direction, with a line
// between them that one may drive over where one sees far enough. It is one
// long road, and every situation has its own stretch of it: soft bends with a
// side road, a sharp bend, a long straight with a lay-by, a railway with
// barriers, a forest, a railway without barriers, a village, and the way out of
// it into the forest.
import { smooth, type Point } from '../geometry.ts';

import { between, Line, type Bends } from './line.ts';
import {
  laneWide,
  stripeAlong,
  type Along,
  type Asphalt,
  type Lane,
  type Notice,
  type Railway,
  type Road,
  type RoadPost,
  type SideRoad,
  type Stretch,
  type Stripe,
} from './road.ts';

const half = laneWide / 2;
const long = 3620;
/** How wide the asphalt is outside the line at each edge, in metres. */
const shoulder = 0.75;
const edges = { right: -half - shoulder, left: laneWide + half + shoulder };

/** The highest speed on the road and in the village, in km/h. */
export const countryLimits = { road: 80, village: 50 } as const;

/** The sharp bend: from where to where, how round it is, and which speed its sign advises, in metres and km/h. */
export const sharpBend = { from: 760, to: 890, radius: 95, sign: 610, advises: 50 } as const;
/** The two railways, by the middle of their rails. */
export const railways = {
  barriers: { at: 1880, barriers: true, train: 'left' },
  open: { at: 2560, barriers: false, train: 'right' },
} as const satisfies Readonly<Record<string, Railway>>;
/** Where their warning signs stand. */
const warnedOf = { barriers: 1640, open: 2320 };
/** Where the forest with the animals begins and ends, and where they come over the road. */
export const wild = { from: 1980, sign: 1996, at: 2170, to: 2290 } as const;
/** Where the village begins and ends, with its signs. */
export const village = { from: 2900, to: 3262 } as const;
/**
 * The lay-by to the right of the long straight: from where to where it goes, over
 * how many metres it opens and closes, and how wide it is. One can come into it
 * and out of it until so far along the road, and stands in it before `stops`.
 * It lies so far after the side road to the farm that an arrow to the right shows
 * the way to the lay-by, and nothing else.
 */
export const layBy = {
  from: 1500,
  to: 1610,
  softly: 24,
  wide: 3.1,
  into: 1540,
  stops: 1578,
  out: 1582,
} as const;
/** The side roads: to both sides after the soft bends, to a farm, and to the left after the first railway. */
export const sideRoads = {
  first: { at: 470, side: 'right', half: 2.75, long: 130 },
  across: { at: 470, side: 'left', half: 2.75, long: 130 },
  farm: { at: 1400, side: 'right', half: 2.4, long: 90 },
  station: { at: 1925, side: 'left', half: 2.75, long: 130 },
} as const satisfies Readonly<Record<string, SideRoad>>;

/** How the road bends. Between two places it changes evenly. */
const bends: Bends = [
  [0, 0],
  [120, 0],
  [200, -1 / 650],
  [330, -1 / 650],
  [410, 0],
  [530, 0],
  [570, 1 / 900],
  [620, 1 / 900],
  [660, 0],
  [sharpBend.from, 0],
  [sharpBend.from + 30, 1 / sharpBend.radius],
  [sharpBend.to - 30, 1 / sharpBend.radius],
  [sharpBend.to, 0],
  [1560, 0],
  [1620, -1 / 800],
  [1720, -1 / 800],
  [1780, 0],
  [1980, 0],
  [2060, 1 / 520],
  [2200, 1 / 520],
  [2270, 0],
  [2660, 0],
  [2730, -1 / 700],
  [2830, -1 / 700],
  [2880, 0],
  [3400, 0],
  [3460, 1 / 450],
  [3560, 1 / 450],
  [3620, 0],
];

/**
 * Where the line in the middle is whole for those who drive the learner's way,
 * so that nobody drives past somebody there: by the sharp bend, by the railways
 * and in the village (3 kap. 39 § TF, and TSFS 2010:171, 2 kap. 14 §).
 */
const whole: readonly Stretch[] = [
  [650, 905],
  [1700, 1935],
  [2390, 2600],
  [2840, village.to + 8],
];
/** So far before a whole line the broken one has longer pieces, to warn of it (4 kap. 4 § VMF, and TSFS 2010:171, 2 kap. 8 §), in metres. */
const warns = 156;

/** How far to the right of the middle of the lane one keeps who drives slowly: as near the edge as it can (3 kap. 7 §). */
const nearTheEdge = -1.25;

/** Where somebody walks who has no pavement: on the shoulder outside the line at the edge, in metres. */
export const onShoulder = -half - 0.42;

/** How wide the lay-by is at a place, in metres. */
const layByAt: Along = (s) =>
  layBy.wide *
  smooth(layBy.from, layBy.from + layBy.softly, s) *
  (1 - smooth(layBy.to - layBy.softly, layBy.to, s));

const lanes = {
  right: (): Lane => ({
    id: 'right',
    from: 0,
    to: long,
    middle: () => 0,
    beside: { left: { to: 'left', from: 0, until: long, whole } },
  }),
  /** The lane of those who come towards the learner, for the time that it takes to drive past somebody. */
  left: (): Lane => ({
    id: 'left',
    from: 0,
    to: long,
    middle: () => laneWide,
    beside: { right: { to: 'right', from: 0, until: long } },
  }),
  edge: (): Lane => ({
    id: 'edge',
    from: 0,
    to: long,
    middle: () => nearTheEdge,
    beside: { right: { to: 'aside', from: layBy.from, until: layBy.into } },
  }),
  /** The lay-by, in which a slow one lets the others drive past (3 kap. 38 §). */
  aside: (): Lane => ({
    id: 'aside',
    from: layBy.from,
    to: layBy.to,
    middle: (s) => edges.right - layByAt(s) / 2,
    beside: { left: { to: 'edge', from: layBy.from, until: layBy.out } },
  }),
  towards: (): Lane => ({
    id: 'towards',
    from: 0,
    to: long,
    middle: () => laneWide,
    towards: true,
    beside: {},
  }),
};

/** How wide the lines are: in the middle, at the edges and where one stops, in metres. */
const wide = { middle: 0.15, edge: 0.15, stop: 0.4 };
/** The pieces of the broken lines: in the middle, before a whole line, and at the edges (4 kap. 4 § VMF, and TSFS 2010:171, 2 kap. 3, 6 and 8 §§). */
const pieces = { middle: [3, 12], warns: [9, 12], edge: [1, 3] } as const;

/** Where a line lies for those who wait at a railway, in metres from the middle of its rails: before the signal, which stands before the barrier. */
export const railsPlaces = { line: 7, signal: 5.6, barrier: 4.9, safe: 4 } as const;

function paint(): Stripe[] {
  const middle: Along = () => half;
  const ends = whole.flatMap(([from]) => [
    stripeAlong([from - warns, from], middle, wide.middle, pieces.warns),
  ]);
  // What is left of the road between the whole lines and the pieces that warn of them.
  const broken = whole.map(([from], index) => {
    const start = index === 0 ? 0 : whole[index - 1]![1];
    return stripeAlong([start, from - warns], middle, wide.middle, pieces.middle);
  });
  const doubled = whole.flatMap(([from, to]) =>
    [-1, 1].map((side) => stripeAlong([from, to], () => half + side * wide.middle, wide.middle)),
  );
  const outer = [-half - wide.edge / 2, laneWide + half + wide.edge / 2].map((d) =>
    stripeAlong([0, long], () => d, wide.edge, pieces.edge),
  );
  const stops = Object.values(railways).flatMap(({ at }): Stripe[] => {
    const line = (s: number, from: number, to: number): Stripe => ({
      points: [
        [s, from],
        [s, to],
      ] satisfies Point[],
      wide: wide.stop,
    });
    return [
      line(at - railsPlaces.line + wide.stop / 2, -half, half - 0.2),
      line(at + railsPlaces.line - wide.stop / 2, half + 0.2, laneWide + half),
    ];
  });
  return [...broken, ...ends, ...doubled, ...outer, ...stops];
}

const asphalt: readonly Asphalt[] = [
  { from: 0, to: long, right: (s) => edges.right - layByAt(s), left: () => edges.left },
];

/** The signs for those who drive the learner's way. Each stands beside the road, to its right. */
function posts(): RoadPost[] {
  const d = edges.right - 1.5;
  const triangle = { wide: 1.1, low: 1.6, d };
  const limit = { code: 'C31', wide: 0.8, low: 1.8, d };
  const { barriers, open } = railways;
  /** The boards that count down to a railway, in thirds of the way from its warning sign. */
  const counts = (at: number, sign: number): RoadPost[] =>
    [3, 2, 1].map((left) => ({
      s: at - ((at - sign) * left) / 3,
      d,
      code: `A38-${String(left)}`,
      wide: 0.3,
      low: 0.6,
    }));
  const railway = ({ at }: Railway, sign: number, code: string): RoadPost[] => [
    { ...triangle, s: sign, code },
    ...counts(at, sign),
    { s: at - railsPlaces.signal, d: edges.right - 1, code: 'A39', wide: 1.2, low: 2.2 },
  ];
  // The arrows stand on the outer side of the bend, which is to the right of the learner.
  const arrows = Array.from({ length: 6 }, (_, index): RoadPost => ({
    s: sharpBend.from + 14 + index * 18,
    d: edges.right - 2.2,
    code: 'X1',
    wide: 0.75,
    low: 0.9,
  }));
  return [
    { ...limit, s: 60, says: countryLimits.road },
    { ...triangle, s: sharpBend.sign, code: 'A1' },
    { s: sharpBend.sign + 0.1, d, code: 'E11', says: sharpBend.advises, wide: 0.7, low: 0.8 },
    ...arrows,
    ...railway(barriers, warnedOf.barriers, 'A35'),
    { ...triangle, s: wild.sign, code: 'A19' },
    ...railway(open, warnedOf.open, 'A36'),
    { s: village.from, d: d - 0.6, code: 'E5', wide: 2, low: 1.6 },
    { ...limit, s: village.from + 0.1, d: d + 0.9, says: countryLimits.village },
    // Beside the lay-by the sign stands to the right of it.
    { s: layBy.from + layBy.softly, d: d - layBy.wide, code: 'E19', wide: 0.7, low: 1.8 },
    { s: village.to, d: d - 0.6, code: 'E6', wide: 2, low: 1.6 },
    { ...limit, s: village.to + 0.1, d: d + 0.9, says: countryLimits.road },
  ];
}

/** From so far away a driver reads a sign, the signs of a village, and the next board that counts down, in metres. */
const reads = { sign: 90, village: 150, board: 25 };

/** What the signs of the learner's way warn of, until it is past. */
function notices(): Notice[] {
  const rails = ({ at }: Railway, sign: number, code: string): Notice[] =>
    [3, 2, 1].map((left) => ({
      from: left === 3 ? sign - reads.sign : at - ((at - sign) * left) / 3 - reads.board,
      to: at + railsPlaces.safe,
      signs: [{ code }, { code: `A38-${String(left)}` }],
    }));
  return [
    {
      from: sharpBend.sign - reads.sign,
      to: sharpBend.to,
      signs: [{ code: 'A1' }, { code: 'E11', says: sharpBend.advises }],
    },
    ...rails(railways.barriers, warnedOf.barriers, 'A35'),
    { from: wild.sign - reads.sign, to: wild.to, signs: [{ code: 'A19' }] },
    ...rails(railways.open, warnedOf.open, 'A36'),
    {
      from: village.from - reads.village,
      to: village.from,
      signs: [{ code: 'E5' }, { code: 'C31', says: countryLimits.village }],
    },
    {
      from: village.to - reads.sign,
      to: village.to,
      signs: [{ code: 'E6' }, { code: 'C31', says: countryLimits.road }],
    },
  ];
}

const limitAt = (s: number): number =>
  s >= village.from && s < village.to ? countryLimits.village : countryLimits.road;

/** What those who know the road take in a bend, and how softly they slow down for it, in m/s². */
const others = { bend: 2.2, brake: 1.4 };

/** What the limits and the bends allow at a place, in m/s. */
const speedAt = (s: number): number =>
  Math.min(limitAt(s) / 3.6, Math.sqrt(others.bend / Math.max(Math.abs(between(bends, s)), 1e-6)));

/**
 * The speed that others have at each place, by the metre: what the limits and
 * the bends allow, and slower in time before they come there. `way` is 1 for
 * those who drive the learner's way.
 */
function paceOf(way: 1 | -1): Along {
  const speeds = Array.from({ length: long + 1 }, (_, s) => speedAt(s));
  const from = way === 1 ? long - 1 : 1;
  for (let s = from; s >= 0 && s <= long; s -= way) {
    const next = speeds[s + way]!;
    speeds[s] = Math.min(speeds[s]!, Math.sqrt(next * next + 2 * others.brake));
  }
  return (s) => speeds[Math.min(Math.max(Math.round(s), 0), long)]!;
}

let built: Road | undefined;

/** The country road. It is the same one each time. */
export function countryRoad(): Road {
  built ??= {
    kind: 'countryRoad',
    line: new Line(long, bends),
    lanes: {
      right: [lanes.right()],
      left: [lanes.left()],
      edge: [lanes.edge()],
      aside: [lanes.aside()],
      towards: [lanes.towards()],
    },
    asphalt,
    stripes: paint(),
    rails: [],
    posts: posts(),
    limit: (_, s) => limitAt(s),
    pace: { along: paceOf(1), towards: paceOf(-1), there: speedAt },
    railways: Object.values(railways),
    sideRoads: Object.values(sideRoads),
    notices: notices(),
  };
  return built;
}

/** How much the road bends at a place, softly from nothing, in 1/m and never below zero. */
export const bendAt = (s: number): number => Math.abs(between(bends, s));

/** How much of the forest stands beside the road at a place, from 0 to 1, for the drawing. */
export const forestAt = (s: number): number =>
  Math.max(
    smooth(wild.from - 60, wild.from, s) * (1 - smooth(wild.to, wild.to + 60, s)),
    1 - smooth(820, 960, s),
    smooth(village.to + 40, village.to + 110, s),
  );
