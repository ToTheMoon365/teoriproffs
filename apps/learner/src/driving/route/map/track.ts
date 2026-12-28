// A recorded drive as the web part of the map gets it (EP-024): lines and
// places in degrees, and where the car was at each second.
import type { Ground } from '@teoriproffs/simulator/route';

import type { Met } from '../signs';

/** A place on the earth in degrees, the east first, as the map's library wants it. */
export type Degrees = [east: number, north: number];

/** A way that they drove without a gap. */
export interface TrackWay {
  readonly points: readonly Degrees[];
  /** How far from its start each point is, in metres. */
  readonly starts: readonly number[];
  /** When the car was how far along: seconds of the drive, and metres. */
  readonly at: readonly number[];
  readonly along: readonly number[];
}

export interface Track {
  /** Which drive it is. The web part gets a new copy of all its properties each time, and tells drives apart by this. */
  readonly of: string;
  /** The way in the parts that the page counts, and over them where they drove too fast. */
  readonly lines: readonly {
    readonly ground: Ground | 'over';
    readonly points: readonly Degrees[];
  }[];
  readonly ways: readonly TrackWay[];
  /** What they met: which signs it has, where, and when. */
  readonly places: readonly {
    readonly id: number;
    readonly mets: readonly Met[];
    readonly at: Degrees;
  }[];
}

/** Where the car is, and what it does there. */
export interface Seat {
  readonly at: Degrees;
  /** Which way it looks, in degrees with the clock from the north. */
  readonly bearing: number;
  /** How far it has come on its way, in metres. */
  readonly along: number;
  /** How much its front wheels steer, in radians to the left. */
  readonly steer: number;
  readonly brakes: boolean;
}

/** How far it is between the axles of a car, in metres, and the most that its front wheels steer. */
const axles = 2.7;
const steersMost = 0.55;
/** A car that slows down by so much has its brake lights lit, in m/s². */
const braking = 0.7;

/** Where the car was at a second of the drive, or nearest to it while the phone was silent. */
export function seatAt(ways: readonly TrackWay[], second: number): Seat | undefined {
  const way = nearestWay(ways, second);
  if (way === undefined) return undefined;
  // The phone says a place once a second and some metres wrong. A mean of four seconds goes softly.
  const steps = [-2, -1, 0, 1, 2];
  const alongAt = (at: number) =>
    steps.reduce((sum, step) => sum + between(way.at, way.along, at + step), 0) / steps.length;
  const along = alongAt(second);
  const [behind, here, ahead] = [
    pointAt(way, along - 5),
    pointAt(way, along + 2),
    pointAt(way, along + 9),
  ];
  const bends = ((bearingOf(here, ahead) - bearingOf(behind, here) + 540) % 360) - 180;
  const steer = Math.atan((-bends * Math.PI * axles) / (180 * 7));
  return {
    at: pointAt(way, along),
    bearing: bearingOf(behind, ahead),
    along,
    steer: Math.min(Math.max(steer, -steersMost), steersMost),
    brakes: 2 * along - alongAt(second - 1) - alongAt(second + 1) > braking,
  };
}

function nearestWay(ways: readonly TrackWay[], second: number): TrackWay | undefined {
  const away = ({ at }: TrackWay) => Math.max((at[0] ?? 0) - second, second - (at.at(-1) ?? 0), 0);
  return ways.reduce<TrackWay | undefined>(
    (best, way) => (best === undefined || away(way) < away(best) ? way : best),
    undefined,
  );
}

function pointAt({ points, starts }: TrackWay, along: number): Degrees {
  const east = points.map(([one]) => one);
  const north = points.map(([, one]) => one);
  return [between(starts, east, along), between(starts, north, along)];
}

/** The value at a place of a list that grows, straight between the two nearest. */
function between(keys: readonly number[], values: readonly number[], key: number): number {
  let [low, high] = [0, keys.length - 1];
  if (key <= (keys[low] ?? 0)) return values[low] ?? 0;
  if (key >= (keys[high] ?? 0)) return values[high] ?? 0;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if ((keys[middle] ?? 0) <= key) low = middle;
    else high = middle;
  }
  const [from = 0, to = 0] = [keys[low], keys[high]];
  const [one = 0, other = 0] = [values[low], values[high]];
  return one + ((other - one) * (key - from)) / Math.max(to - from, 1e-9);
}

export function bearingOf([east, north]: Degrees, [toEast, toNorth]: Degrees): number {
  const wide = Math.cos((north * Math.PI) / 180);
  return (Math.atan2((toEast - east) * wide, toNorth - north) * 180) / Math.PI;
}
