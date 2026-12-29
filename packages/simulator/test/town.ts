// A small town for the tests of a recorded drive (EP-024), drawn by hand, so
// that the right answer is known. All lengths are in metres.
import {
  marks,
  roadFlags,
  roadKinds,
  Roads,
  type Fix,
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

function earthOf([x, y]: Spot): readonly [north: number, east: number] {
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
  });
}

interface Trip {
  /** How fast the car is at a place on its way, in km/h, or one speed for the whole way. */
  readonly kmh?: number | ((along: number) => number);
  /** Where the car waits, and for how many seconds. */
  readonly waits?: Readonly<Record<number, number>>;
  /** How wrong the phone is at a second, in metres east and north. */
  readonly wrong?: (at: number) => Spot;
}

/** What a phone says once a second of a car that drives from spot to spot in a straight line. */
export function tripOf(
  through: readonly Spot[],
  { kmh = 35, waits = {}, wrong = () => [0, 0] }: Trip = {},
): Fix[] {
  const paceAt = typeof kmh === 'number' ? () => kmh : kmh;
  const starts = [0];
  for (let i = 1; i < through.length; i += 1) {
    const [one, other] = [must(through[i - 1]), must(through[i])];
    starts.push(must(starts.at(-1)) + Math.hypot(other[0] - one[0], other[1] - one[1]));
  }
  const whole = must(starts.at(-1));
  const fixes: Fix[] = [];
  const left = new Map(Object.entries(waits).map(([along, lasts]) => [Number(along), lasts]));
  const says = (along: number, speed: number) => {
    const i = Math.max(
      1,
      starts.findIndex((start) => start >= along),
    );
    const [one, other] = [must(through[i - 1]), must(through[i])];
    const part = (along - must(starts[i - 1])) / (must(starts[i]) - must(starts[i - 1]));
    const [east, north] = wrong(fixes.length);
    const [x, y] = [
      one[0] + part * (other[0] - one[0]) + east,
      one[1] + part * (other[1] - one[1]) + north,
    ];
    const heading = 90 - (Math.atan2(other[1] - one[1], other[0] - one[0]) * 180) / Math.PI;
    const [up, right] = earthOf([x, y]);
    fixes.push({
      at: fixes.length,
      north: up,
      east: right,
      speed,
      heading: speed > 1 ? (heading + 360) % 360 : undefined,
      accuracy: 5,
    });
  };
  for (let along = 0; along <= whole;) {
    const speed = paceAt(along) / 3.6;
    says(along, speed);
    const wait = [...left].find(([place]) => place >= along && place < along + speed);
    if (wait === undefined) along += speed;
    else {
      const [place, lasts] = wait;
      left.delete(place);
      for (let i = 0; i < lasts; i += 1) says(place, 0);
      // The car sets off from where it stood.
      along = place + 0.01;
    }
  }
  return fixes;
}
