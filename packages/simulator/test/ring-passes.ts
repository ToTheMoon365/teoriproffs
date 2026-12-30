// Made-up drives through a roundabout with two lanes that is drawn by hand
// (EP-024), so that the lanes are known: a driver who does not hold the middle of
// the lane, and a phone that is as wrong as a real one (tools/roads/README.md).
import { laneWide, ringLaneWide, type Felt, type Fix, type Roads } from '../src/route/index.ts';

import { must } from './must.ts';
import { earthOf, townOf } from './town.ts';

type Spot = readonly [x: number, y: number];
export type Turn = 'right' | 'straight' | 'left' | 'back';

/** The roundabout: how far from its middle its line is, and how many pieces that has. */
const ring = { radius: 18, pieces: 24 };
const onRing = (piece: number): Spot => {
  const angle = ((-75 + (360 / ring.pieces) * piece) * Math.PI) / 180;
  return [ring.radius * Math.cos(angle), ring.radius * Math.sin(angle)];
};
/** Where one leaves it for each road, by the piece, when one comes in from the south at the first one. */
const exits = { right: 4, straight: 10, left: 16, back: 22 } as const;
const far = 300;
/** So far beside its road's middle each roadway goes. */
const beside = -onRing(0)[0];
const ends: Readonly<Record<Turn | 'south', Spot>> = {
  south: [-beside, -far],
  right: [far, beside],
  straight: [-beside, far],
  left: [-far, -beside],
  back: [beside, -far],
};
const two = { count: 2, right: 0, left: 0, halves: 2 } as const;
const names = Array.from({ length: ring.pieces }, (_, i) => `r${String(i)}`);

/** The town around it, where every road has a roadway for each way with two lanes. The roundabout can have only one lane from one of its pieces to another. */
export const ringTownWith = ({
  single: [from, to] = [ring.pieces, ring.pieces],
}: {
  readonly single?: readonly [from: number, to: number];
} = {}): Roads => {
  const around = [...names, 'r0'];
  const pieces = [
    { through: around.slice(0, from + 1), count: 'twoLanes' },
    { through: around.slice(from, to + 1), count: 'oneLane' },
    { through: around.slice(to), count: 'twoLanes' },
  ] as const;
  return townOf({
    spots: {
      ...ends,
      ...Object.fromEntries(names.map((name, i) => [name, onRing(i)])),
    },
    streets: [
      ...pieces
        .filter(({ through }) => through.length > 1)
        .map(({ through, count }) => ({
          ...{ name: '', through, is: ['oneWay', 'ring', count] as const },
          ...(count === 'twoLanes' ? { lanes: [two] as const } : {}),
        })),
      { name: 'Vägen in', through: ['south', 'r0'], is: ['oneWay'], lanes: [two] },
      ...(['right', 'straight', 'left', 'back'] as const).map((turn) => {
        const through = [must(names[exits[turn]]), turn];
        return { name: `Vägen ${turn}`, through, is: ['oneWay'], lanes: [two] } as const;
      }),
    ],
  });
};
export const ringTown = ringTownWith();

/** The lanes of a drive through it, counted from the right: well before it, just before it, around it and after it. */
export interface Lanes {
  readonly far: 1 | 2;
  readonly near: 1 | 2;
  readonly ring: 1 | 2;
  readonly out: 1 | 2;
}

/** How wrong the driver and the phone are. */
export interface Errors {
  /** How far beside the middle of the lane the car goes in each part, in metres. */
  readonly drives: Readonly<Record<keyof Lanes, number>>;
  /** How wrong the places are at a second, in metres east and north. */
  readonly place: (at: number) => Spot;
  /** How wrong a speed is, in metres a second, and a heading, in degrees. */
  readonly speed: () => number;
  readonly heading: () => number;
  /** How much later than its places the speeds and the headings come, in seconds. */
  readonly late: number;
  /** What the gyroscope says when nothing turns, in radians a second, or nothing when the phone has none. */
  readonly zero: number | undefined;
}

export const noErrors: Errors = {
  drives: { far: 0, near: 0, ring: 0, out: 0 },
  place: () => [0, 0],
  speed: () => 0,
  heading: () => 0,
  ...{ late: 0.5, zero: undefined },
};

/** Softly from 0 to 1. */
const glide = (part: number) => {
  const held = Math.min(Math.max(part, 0), 1);
  return held - Math.sin(2 * Math.PI * held) / (2 * Math.PI);
};

/** Each number as the mean of those around it, twice. */
function softly(list: readonly number[], reach: number): readonly number[] {
  let from = list;
  for (let time = 0; time < 2; time += 1) {
    const sums = [0];
    for (const value of from) sums.push(must(sums.at(-1)) + value);
    from = from.map((_, i) => {
      const wide = Math.min(reach, i, from.length - 1 - i);
      return (must(sums[i + wide + 1]) - must(sums[i - wide])) / (2 * wide + 1);
    });
  }
  return from;
}

/** Where the car changes from its lane well before the roundabout to the one that it comes in from, in metres before it. */
export const goesOver = { from: 70, to: 34 };

/** The path of the car, half a metre at a time. */
function pathOf(turn: Turn, lanes: Lanes, drives: Errors['drives']): readonly Spot[] {
  const corners: Spot[] = [
    ends.south,
    ...Array.from({ length: exits[turn] + 1 }, (_, i) => onRing(i)),
    ends[turn],
  ];
  const starts = [0];
  corners.slice(1).forEach(([x, y], i) => {
    const [a, b] = must(corners[i]);
    starts.push(must(starts.at(-1)) + Math.hypot(x - a, y - b));
  });
  const [begins, stops] = [must(starts[1]), must(starts.at(-2))];
  const middle = (lane: 1 | 2, wide: number) => (lane === 1 ? -wide / 2 : wide / 2);
  const leftAt = (along: number) => {
    if (along > stops) return middle(lanes.out, laneWide) + drives.out;
    if (along > begins) return middle(lanes.ring, ringLaneWide) + drives.ring;
    const part = glide((along - begins + goesOver.from) / (goesOver.from - goesOver.to));
    const [one, other] = [
      middle(lanes.far, laneWide) + drives.far,
      middle(lanes.near, laneWide) + drives.near,
    ];
    return one + part * (other - one);
  };
  const steps = Array.from({ length: Math.floor(must(starts.at(-1)) * 2) }, (_, i) => i / 2);
  const lefts = softly(steps.map(leftAt), 14);
  let piece = 0;
  const line = steps.map((along, i): Spot => {
    while (piece < corners.length - 2 && must(starts[piece + 1]) <= along) piece += 1;
    const [[a, b], [c, d]] = [must(corners[piece]), must(corners[piece + 1])];
    const long = Math.hypot(c - a, d - b);
    const [east, north] = [(c - a) / long, (d - b) / long];
    const [on, left] = [along - must(starts[piece]), must(lefts[i])];
    return [a + on * east - left * north, b + on * north + left * east];
  });
  const [xs, ys] = [0, 1].map((side) =>
    softly(
      line.map((spot) => must(spot[side])),
      10,
    ),
  );
  return line.map((_, i) => [must(must(xs)[i]), must(must(ys)[i])]);
}

/** A drive through the roundabout from the south, and what the phone says of it. */
export function passOf(
  turn: Turn,
  lanes: Lanes,
  { drives, place, speed: speeds, heading: headings, late, zero }: Errors = noErrors,
  { kmh = 45, around = 23, waits = 0 } = {},
): { readonly fixes: readonly Fix[]; readonly felt: readonly Felt[] } {
  const path = pathOf(turn, lanes, drives);
  const gone = [0];
  path.slice(1).forEach(([x, y], i) => {
    const [a, b] = must(path[i]);
    gone.push(must(gone.at(-1)) + Math.hypot(x - a, y - b));
  });
  const whole = must(gone.at(-1));
  const begins = must(gone[Math.round((far - ring.radius) * 2)]);
  const stops = begins + must(gone[path.length - 1]) - 2 * begins;
  // As fast as the road allows, slowly in the roundabout, and softly in between.
  const paceAt = (far_: number) => {
    const calm = far_ < begins ? begins - far_ : Math.max(far_ - stops, 0);
    return Math.min(kmh / 3.6, Math.sqrt((around / 3.6) ** 2 + 2 * 1.3 * calm));
  };
  // Ten times a second: how far the car has come.
  const comes: number[] = [0];
  let waited = 0;
  while (must(comes.at(-1)) < whole - 2) {
    const here = must(comes.at(-1));
    if (here > begins - 3 && waited < waits * 10) {
      waited += 1;
      comes.push(here);
    } else comes.push(here + paceAt(here) / 10);
  }
  const farAt = (at: number) => {
    const i = Math.min(Math.max(at * 10, 0), comes.length - 1);
    const [one, other] = [must(comes[Math.floor(i)]), must(comes[Math.ceil(i)])];
    return one + (i - Math.floor(i)) * (other - one);
  };
  let k = 0;
  const spots = comes.map((metres): Spot => {
    while (k < gone.length - 2 && must(gone[k + 1]) <= metres) k += 1;
    const [[a, b], [c, d]] = [must(path[k]), must(path[k + 1])];
    const part = (metres - must(gone[k])) / Math.max(must(gone[k + 1]) - must(gone[k]), 1e-6);
    return [a + part * (c - a), b + part * (d - b)];
  });
  const spotAt = (at: number) =>
    must(spots[Math.round(Math.min(Math.max(at * 10, 0), spots.length - 1))]);
  let angle = Math.PI / 2;
  const angles = spots.map((_, i) => {
    const [[a, b], [c, d]] = [
      must(spots[Math.max(i - 3, 0)]),
      must(spots[Math.min(i + 3, spots.length - 1)]),
    ];
    // A car that stands still points where it did.
    if (Math.hypot(c - a, d - b) > 0.2) {
      const next = Math.atan2(d - b, c - a);
      angle += Math.atan2(Math.sin(next - angle), Math.cos(next - angle));
    }
    return angle;
  });
  const angleAt = (at: number) =>
    must(angles[Math.round(Math.min(Math.max(at * 10, 0), angles.length - 1))]);
  const lasts = Math.floor((comes.length - 1) / 10);
  const fixes = Array.from({ length: lasts }, (_, at): Fix => {
    const [x, y] = spotAt(at);
    const [east, north] = place(at);
    const [up, right] = earthOf([x + east, y + north]);
    const pace = Math.max(farAt(at - late + 0.5) - farAt(at - late - 0.5) + speeds(), 0);
    const heading = 90 - (angleAt(at - late) * 180) / Math.PI + headings();
    return {
      ...{ at, north: up, east: right, speed: pace, accuracy: 5 },
      heading: pace > 1 ? ((heading % 360) + 360) % 360 : undefined,
    };
  });
  const felt =
    zero === undefined
      ? []
      : Array.from({ length: lasts * 5 }, (_, i): Felt => {
          const at = i / 5;
          return { at, turned: angleAt(at) - angleAt(at - 0.2) + zero / 5 };
        });
  return { fixes, felt };
}
