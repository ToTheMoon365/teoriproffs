// The motorway of the simulator: two lanes in each direction, with a slip road
// on to it, an exit, and a second slip road whose acceleration lane is short.
// It is one long road, and every situation has its own stretch of it, so the
// picture of it is built only once.
import { smooth, type Point } from '../geometry.ts';

import { Line } from './line.ts';
import {
  laneWide,
  stripeAlong,
  type Along,
  type Asphalt,
  type Lane,
  type Road,
  type RoadPost,
  type Stripe,
} from './road.ts';

const half = laneWide / 2;
/**
 * How wide the lines at the edges are, and those between the lanes: pieces of
 * 3 metres with 9 between them. Beside a lane on to the motorway or off it the
 * line is twice as wide (TSFS 2010:171, 2 kap. 3 §, 4 § and 20 §).
 */
const edgeWide = 0.3;
const laneLineWide = 0.15;
const pieces = [3, 12] as const;
/** The shoulders to the right, to the left and beside a slip road, in metres. */
const shoulders = { right: 2.75, left: 1, slip: 1 };
/** How far the asphalt of a slip road goes on to the left of its lane, in metres. */
const slipEdge = 0.7;
/** Where the middle between the two directions is. What is on one side of it is on the other too. */
export const median = 8.4;
const mirrored = (d: number): number => 2 * median - d;

const long = 3200;

/** A slip road on to the motorway: where it comes beside it, how long the lane beside it is, and in how many metres that lane ends. */
interface SlipOn {
  readonly from: number;
  readonly nose: number;
  readonly to: number;
  readonly ends: number;
}
const slipOn: SlipOn = { from: 200, nose: 520, to: 820, ends: 890 };
const shortSlipOn: SlipOn = { from: 2100, nose: 2350, to: 2490, ends: 2550 };
/** The exit: where its lane begins to open and is open, where it leaves the motorway, and how far one can drive on it. */
export const exit = { opens: 1700, from: 1760, leaves: 1900, to: 2062 } as const;
/**
 * The roads that cross the motorway's slip roads, from the middle of each one:
 * nobody drives there, but every slip road comes from somewhere. The exit goes on
 * to the same one from which the short slip road comes.
 */
const crossroads = [
  { at: slipOn.from, near: -98 },
  { at: shortSlipOn.from, near: -58 },
] as const;
const crossroad = { half: 4.2, far: -190 };
/** Where the asphalt of the exit ends, at the road that crosses it. */
const exitEnds = shortSlipOn.from + crossroad.half;
/** Where the exit has its lower speed, and which one, in km/h. */
export const exitLimit = { from: 1962, most: 60 } as const;
/** The highest speed on the motorway in km/h (9 kap. 1 §). */
export const motorwayLimit = 110;

/** How far a slip road is from its place beside the motorway, so many metres away from where they part. */
const parts = (metres: number, softness: number): number =>
  metres <= 0 ? 0 : metres ** 2 / (2 * softness);
const onAt =
  ({ nose }: SlipOn): Along =>
  (s) =>
    -laneWide - parts(nose - s, 515);
const offAt: Along = (s) => -laneWide - parts(s - exit.leaves, 310);

const lanes = {
  right: (): Lane => ({
    id: 'right',
    from: 0,
    to: long,
    middle: () => 0,
    beside: {
      left: { to: 'left', from: 0, until: long },
      // The front wheels may come into the lane of the exit as soon as it is wide enough.
      right: { to: 'off', from: exit.opens + 22, until: exit.leaves - 8 },
    },
  }),
  left: (): Lane => ({
    id: 'left',
    from: 0,
    to: long,
    middle: () => laneWide,
    beside: { right: { to: 'right', from: 0, until: long } },
  }),
  on: (slip: SlipOn): Lane => ({
    id: 'on',
    from: slip.from,
    to: slip.ends,
    middle: onAt(slip),
    beside: { left: { to: 'right', from: slip.nose, until: slip.ends } },
  }),
  off: (): Lane => ({
    id: 'off',
    from: exit.opens,
    to: exit.to,
    middle: offAt,
    beside: {},
  }),
};

/** The asphalt of a slip road, whose lane is as wide as it can be between `opens` and `closes`. */
function slipAsphalt(from: number, to: number, middle: Along, wideness: Along): Asphalt {
  return {
    from,
    to,
    right: (s) => middle(s) - wideness(s) * (half + shoulders.slip) + (1 - wideness(s)) * 0.9,
    left: (s) => middle(s) + half + slipEdge,
  };
}

const chevron = { wide: 0.4, every: 2.4 };
/** The striped ground between the motorway and a slip road, where nobody drives (3 kap. 11 §, and TSFS 2010:171, 2 kap. 22 §). */
function chevrons(from: number, to: number, middle: Along, ahead: 1 | -1): Stripe[] {
  const stripes: Stripe[] = [];
  for (let s = from; s < to; s += chevron.every) {
    const [right, left] = [middle(s) + half + 0.3, -half - 0.3];
    const wide = left - right;
    if (wide < 0.5 || wide > 3.2) continue;
    const tip: Point = [s + ahead * wide * 0.5, (left + right) / 2];
    stripes.push({ points: [[s, left], tip, [s, right]], wide: chevron.wide });
  }
  return stripes;
}

/** The lines of a slip road on to the motorway. */
function paintOn(slip: SlipOn): Stripe[] {
  const middle = onAt(slip);
  const { from, nose, to, ends } = slip;
  const right: Along = (s) =>
    middle(s) -
    (half + edgeWide / 2) * (1 - smooth(to, ends, s)) +
    smooth(to, ends, s) * (half - edgeWide / 2);
  return [
    stripeAlong([from, ends], right, 0.2),
    stripeAlong([from, nose], (s) => middle(s) + half + edgeWide / 2, edgeWide),
    // The broken line between the two lanes, which one may drive over.
    stripeAlong([nose, ends - 12], () => -half, 2 * laneLineWide, pieces),
    ...chevrons(nose - 60, nose - 6, middle, 1),
  ];
}

/** The lines of the exit. */
function paintOff(): Stripe[] {
  const { opens, from, leaves } = exit;
  const to = exitEnds - 2 * crossroad.half;
  const right: Along = (s) =>
    offAt(s) -
    (half + edgeWide / 2) * smooth(opens, from, s) +
    (1 - smooth(opens, from, s)) * (half - edgeWide / 2);
  return [
    stripeAlong([opens, to], right, 0.2),
    stripeAlong([leaves, to], (s) => offAt(s) + half + edgeWide / 2, edgeWide),
    stripeAlong([opens + 12, leaves], () => -half, 2 * laneLineWide, pieces),
    ...chevrons(leaves + 6, leaves + 60, offAt, -1),
  ];
}

/** Where the right edge of the motorway has a whole line: everywhere but beside the lanes on to it and off it. */
const edges: readonly (readonly [from: number, to: number])[] = [
  [0, slipOn.nose],
  [slipOn.ends, exit.opens],
  [exit.leaves, shortSlipOn.nose],
  [shortSlipOn.ends, long],
];

/** Each way of driving has the same lines, so what is painted on one side is painted on the other. */
const across = ({ points, ...stripe }: Stripe): Stripe => ({
  ...stripe,
  points: points.map(([s, d]): Point => [s, mirrored(d)]),
});

function paint(): Stripe[] {
  const between = stripeAlong([0, long], () => half, laneLineWide, pieces);
  const left = stripeAlong([0, long], () => laneWide + half + edgeWide / 2, edgeWide);
  const right: Along = () => -half - edgeWide / 2;
  return [
    between,
    across(between),
    left,
    across(left),
    across(stripeAlong([0, long], right, edgeWide)),
    ...edges.map((stretch) => stripeAlong(stretch, right, edgeWide)),
    ...paintOn(slipOn),
    ...paintOn(shortSlipOn),
    ...paintOff(),
  ];
}

function asphalt(): Asphalt[] {
  const [right, left] = [-half - shoulders.right, laneWide + half + shoulders.left];
  const slips = [slipOn, shortSlipOn].map((slip) =>
    slipAsphalt(slip.from, slip.ends, onAt(slip), (s) => 1 - smooth(slip.to, slip.ends, s)),
  );
  return [
    { from: 0, to: long, right: () => right, left: () => left },
    { from: 0, to: long, right: () => mirrored(left), left: () => mirrored(right) },
    ...slips,
    slipAsphalt(exit.opens, exitEnds, offAt, (s) => smooth(exit.opens, exit.from, s)),
    ...crossroads.map(({ at, near }) => ({
      from: at - crossroad.half,
      to: at + crossroad.half,
      right: () => crossroad.far,
      left: () => near,
    })),
  ];
}

/**
 * Where the signs stand, as TSFS 2019:74 has it. The board before the exit
 * stands 500 metres before it and at the double distance (8 kap. 12 §), and
 * names how far it is. The screen stands where the two roads part (16 kap. 4 §),
 * the sign with the name behind it, where the exit begins (8 kap. 17 §), and
 * then the motorway ends (6 kap. 4 §).
 */
const exitSigns = { parts: 1961, name: 1992, ends: 2036 };
/**
 * The same at a slip road: the motorway begins where that does (6 kap. 3 §), and
 * the sign that tells of it stands 200 metres before it joins (8 kap. 31 §). After
 * it the speed and the motorway stand again, within 100 metres (1 kap. 18 §), and
 * then the board with the distances. In metres from where it begins, joins and ends.
 */
const slipSigns = { begins: 16, tells: 200, speed: 45, again: 90, distances: 160 };
/** How far from the edge of the asphalt a sign stands, and a board with a way (1 kap. 13 § and 17 §), in metres. */
const [besideSign, besideBoard] = [0.8, 3];
/** The boards have letters of 0.4 metres, and a motorway asks for 0.3 at least (7 kap. 12 §). */
const boards = {
  F4: { wide: { 1000: 4.19, 500: 3.82 }, low: 1.7 },
  // One reads it over the screen that stands before it.
  F7: { wide: 3.97, low: 2 },
  F13: { wide: 4.21, low: 1.7 },
} as const;

/** The signs. A sign stands to the right of the road that it is for, and the speed of the motorway on both sides of it (4 kap. 25 §). */
function posts(): RoadPost[] {
  const speed = { code: 'C31', wide: 0.9, low: 1.9 };
  const motorwaySign = { wide: 1.2, low: 1.9 };
  /** To the right of the motorway, for a sign that is so wide. */
  const aside = (wide: number, beside = besideSign): number =>
    -half - shoulders.right - beside - wide / 2;
  /** To the right of a slip road or of the exit. */
  const asideSlip = (middle: Along, s: number, wide: number): number =>
    middle(s) - half - shoulders.slip - besideSign - wide / 2;
  /** In the middle of the ground between the motorway and the exit. */
  const between = (s: number): number => (offAt(s) + slipEdge - shoulders.right) / 2;
  const signs = (slip: SlipOn): RoadPost[] => {
    const [begins, after] = [slip.from + slipSigns.begins, slip.ends + slipSigns.speed];
    const { wide } = motorwaySign;
    return [
      { ...motorwaySign, s: begins, d: asideSlip(onAt(slip), begins, wide), code: 'E1' },
      {
        s: slip.nose - slipSigns.tells,
        d: aside(1.27, besideBoard),
        code: 'F19',
        wide: 1.27,
        low: 1.7,
      },
      ...[aside(speed.wide), median].map((d) => ({ ...speed, s: after, d, says: motorwayLimit })),
      { ...motorwaySign, s: slip.ends + slipSigns.again, d: aside(wide), code: 'E1' },
    ];
  };
  return [
    ...signs(slipOn),
    ...signs(shortSlipOn),
    {
      ...boards.F13,
      s: slipOn.ends + slipSigns.distances,
      d: aside(boards.F13.wide, besideBoard),
      code: 'F13',
    },
    ...([1000, 500] as const).map((says) => {
      const { low, wide } = boards.F4;
      return {
        s: exit.leaves - says,
        d: aside(wide[says], besideBoard),
        code: 'F4',
        says,
        wide: wide[says],
        low,
      };
    }),
    { s: exitSigns.parts, d: between(exitSigns.parts), code: 'X4', wide: 1.2, low: 0.1 },
    {
      ...speed,
      s: exitLimit.from,
      d: asideSlip(offAt, exitLimit.from, speed.wide),
      says: exitLimit.most,
    },
    { ...boards.F7, s: exitSigns.name, d: between(exitSigns.name), code: 'F7' },
    {
      ...motorwaySign,
      s: exitSigns.ends,
      d: asideSlip(offAt, exitSigns.ends, motorwaySign.wide),
      code: 'E2',
    },
  ];
}

/** How the road bends: softly, so that one sees far. */
const bends = [
  [0, 0],
  [620, 0],
  [820, 1 / 1500],
  [1180, 1 / 1500],
  [1380, -1 / 1700],
  [1620, -1 / 1700],
  [1760, 0],
  [2100, 0],
  [2260, 1 / 1900],
  [2700, 1 / 1900],
  [2900, 0],
] as const;

let built: Road | undefined;

/** The motorway. It is the same one each time. */
export function motorway(): Road {
  built ??= {
    kind: 'motorway',
    line: new Line(long, bends),
    lanes: {
      right: [lanes.right()],
      left: [lanes.left()],
      on: [lanes.on(slipOn), lanes.on(shortSlipOn)],
      off: [lanes.off()],
      towards: [
        { id: 'towards', from: 0, to: long, middle: () => mirrored(0), towards: true, beside: {} },
      ],
      towardsLeft: [
        {
          id: 'towardsLeft',
          from: 0,
          to: long,
          middle: () => mirrored(laneWide),
          towards: true,
          beside: {},
        },
      ],
    },
    asphalt: asphalt(),
    stripes: paint(),
    rails: [
      { from: 0, to: long, middle: () => laneWide + half + shoulders.left + 0.7 },
      { from: 0, to: long, middle: () => mirrored(laneWide + half + shoulders.left + 0.7) },
    ],
    posts: posts(),
    limit: (lane, s) => (lane === 'off' && s >= exitLimit.from ? exitLimit.most : motorwayLimit),
  };
  return built;
}
