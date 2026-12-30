// A small town for the tests of a recorded drive (EP-024), drawn by hand, so
// that the right answer is known. All lengths are in metres.
import {
  marks,
  roadFlags,
  roadKinds,
  Roads,
  type Felt,
  type Fix,
  type Lanes,
  type Mark,
  type RoadKind,
  type RoadPack,
} from '../src/route/index.ts';

import { must } from './must.ts';

type Spot = readonly [x: number, y: number];

interface Street {
  readonly name: string;
  readonly through: readonly string[];
  readonly kind?: RoadKind;
  readonly limit?: number;
  readonly is?: readonly (keyof typeof roadFlags)[];
  /** How its lanes lie, first as the street is written and then against that. */
  readonly lanes?: readonly [as: Lanes, against?: Lanes];
}

interface Town {
  readonly spots: Readonly<Record<string, Spot>>;
  readonly streets: readonly Street[];
  readonly marks?: Readonly<Record<string, readonly Mark[]>>;
  readonly parks?: readonly Spot[];
  /** Whether a register says where the town is, as in the pilot's region. */
  readonly knowsTowns?: boolean;
}

const middle = [57.66, 11.91] as const;
const empty: RoadPack = {
  area: 'Test',
  day: '2026-12-28',
  credit: 'Nobody',
  names: [''],
  points: middle.map((degrees) => String(Math.round(degrees * 1e6))).join(' '),
  marks: '',
  roads: '',
  parks: '',
};
const degree = new Roads(empty).placeOf(middle[0] + 1, middle[1] + 1);

/** A place of a town as degrees. */
export function earthOf([x, y]: Spot): readonly [north: number, east: number] {
  return [middle[0] + y / degree.y, middle[1] + x / degree.x];
}

/** Numbers as steps north and east from the place before, in millionths of a degree. */
function stepped(spots: readonly Spot[]): string {
  let last = [0, 0];
  return spots
    .flatMap((spot) => {
      const here = earthOf(spot).map((degrees) => Math.round(degrees * 1e6));
      const step = here.map((one, i) => one - must(last[i]));
      last = here;
      return step;
    })
    .join(' ');
}

export function townOf({
  spots,
  streets,
  marks: stand = {},
  parks = [],
  knowsTowns = false,
}: Town): Roads {
  const ids = Object.keys(spots);
  const names = ['', ...streets.map(({ name }) => name)];
  return new Roads({
    ...empty,
    knowsTowns,
    names,
    points: stepped(Object.values(spots)),
    marks: Object.entries(stand)
      .flatMap(([id, all]) => all.flatMap((mark) => [ids.indexOf(id), marks.indexOf(mark)]))
      .join(' '),
    roads: streets
      .flatMap(({ name, through, kind = 'residential', limit = 40, is = [] }) => {
        const points = through.map((id) => ids.indexOf(id));
        return [
          roadKinds.indexOf(kind),
          is.reduce((sum, flag) => sum + roadFlags[flag], 0),
          limit,
          names.indexOf(name),
          points.length,
          ...points.map((point, i) => point - (points[i - 1] ?? 0)),
        ];
      })
      .join(' '),
    parks: stepped(parks),
    lanes: lanesOn(streets),
  });
}

/** The lanes of the streets, as the file of the phone has them. */
function lanesOn(streets: readonly Street[]): string {
  const written = (lanes: Lanes | undefined) =>
    lanes === undefined ? [0, 0, 0, 0] : [lanes.count, lanes.right, lanes.left, lanes.halves];
  let last = 0;
  return streets
    .flatMap(({ lanes }, i) => {
      if (lanes === undefined) return [];
      const step = i - last;
      last = i;
      return [step, ...written(lanes[0]), ...written(lanes[1])];
    })
    .join(' ');
}

interface Trip {
  /** How fast the car is at a place on its way, in km/h, or one speed for the whole way. */
  readonly kmh?: number | ((along: number) => number);
  /** Where the car waits, and for how many seconds. */
  readonly waits?: Readonly<Record<number, number>>;
  /** How far to the left of the line it drives at a second, in metres. */
  readonly left?: (at: number) => number;
  /** How wrong the phone is at a second, in metres east and north. */
  readonly wrong?: (at: number) => Spot;
}

/** The line from spot to spot, and where on it, or beside it, a car is after so many metres. */
function lineThrough(through: readonly Spot[]) {
  const starts = [0];
  for (let i = 1; i < through.length; i += 1) {
    const [one, other] = [must(through[i - 1]), must(through[i])];
    starts.push(must(starts.at(-1)) + Math.hypot(other[0] - one[0], other[1] - one[1]));
  }
  const at = (along: number, left = 0) => {
    const next = starts.findIndex((start) => start >= along);
    const i = Math.max(1, next < 0 ? starts.length - 1 : next);
    const [one, other] = [must(through[i - 1]), must(through[i])];
    const long = must(starts[i]) - must(starts[i - 1]);
    const part = (along - must(starts[i - 1])) / long;
    const [east, north] = [other[0] - one[0], other[1] - one[1]];
    return {
      x: one[0] + part * east - (left * north) / long,
      y: one[1] + part * north + (left * east) / long,
      angle: Math.atan2(north, east),
    };
  };
  return { whole: must(starts.at(-1)), at };
}

/** What a phone says once a second of a car that drives from spot to spot in a straight line. */
export function tripOf(
  through: readonly Spot[],
  { kmh = 35, waits = {}, left = () => 0, wrong = () => [0, 0] }: Trip = {},
): Fix[] {
  const paceAt = typeof kmh === 'number' ? () => kmh : kmh;
  const line = lineThrough(through);
  const fixes: Fix[] = [];
  const stops = new Map(Object.entries(waits).map(([along, lasts]) => [Number(along), lasts]));
  const says = (along: number, speed: number) => {
    const at = fixes.length;
    const { x, y, angle } = line.at(along, left(at));
    const [east, north] = wrong(at);
    // A car that goes over to the side points a little to that side.
    const over = Math.atan2(left(at + 0.5) - left(at - 0.5), Math.max(speed, 1));
    const heading = 90 - ((angle + over) * 180) / Math.PI;
    const [up, right] = earthOf([x + east, y + north]);
    fixes.push({
      at,
      north: up,
      east: right,
      speed,
      heading: speed > 1 ? (heading + 360) % 360 : undefined,
      accuracy: 5,
    });
  };
  for (let along = 0; along <= line.whole;) {
    const speed = paceAt(along) / 3.6;
    says(along, speed);
    const wait = [...stops].find(([place]) => place >= along && place < along + speed);
    if (wait === undefined) along += speed;
    else {
      const [place, lasts] = wait;
      stops.delete(place);
      for (let i = 0; i < lasts; i += 1) says(place, 0);
      // The car sets off from where it stood.
      along = place + 0.01;
    }
  }
  return fixes;
}

/**
 * How the gyroscope of the phone felt the car turn on such a trip at one speed,
 * five times a second. It is never quite at zero, in radians a second, and the
 * places come so much later than what it feels, in seconds.
 */
export function feltOn(
  through: readonly Spot[],
  { kmh, left = () => 0 }: { readonly kmh: number } & Pick<Trip, 'left'>,
  { zero = 0, late = 0 }: { readonly zero?: number; readonly late?: number } = {},
): Felt[] {
  const line = lineThrough(through);
  const speed = kmh / 3.6;
  const angleAt = (at: number) => {
    const spot = (time: number) => line.at(Math.max(time, 0) * speed, left(time));
    const [one, other] = [spot(at - 0.5), spot(at + 0.5)];
    return Math.atan2(other.y - one.y, other.x - one.x);
  };
  return Array.from({ length: Math.floor((5 * line.whole) / speed) }, (_, i) => {
    const at = i / 5;
    const turned = angleAt(at + late) - angleAt(at + late - 0.2);
    return { at, turned: turned + zero / 5 };
  });
}

/** The same numbers from 0 to 1 for each seed. */
export function numbers(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}
