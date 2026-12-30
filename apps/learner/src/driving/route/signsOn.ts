// The signs that stand along the way of a drive (EP-024), in the order of the
// groups of signs. Only those that the map can be sure of are here: a hump, for
// one, may lie there without its sign. Where a sign has to stand is in TSFS
// 2019:74: the one of a roundabout together with that of giving way (5 kap. 8 §),
// those of a motorway and of a road for motor vehicles where it begins and ends,
// also on a slip road (6 kap. 3 to 6 §§), and the one of an exit where the exit
// begins (8 kap. 17 §). Those of a built-up area are where it begins and ends.
import type { Place, Road } from '@teoriproffs/simulator/route';

import { momentsOf, type MomentKind } from './lessons';
import type { Round } from './round';
import type { Picture } from './signs';

interface Kind {
  /** Its code, as Vägmärken names it. */
  readonly code: string;
  /** What stands for it where the package on the phone does not have the sign. */
  readonly picture: Picture | undefined;
  /** The moments of a drive that have it, and at which of their places it stands when not at all of them. */
  readonly of: readonly MomentKind[];
  readonly stands?: (place: Place) => boolean;
  /** What begins or ends at it on the road that they drove. */
  readonly at?: readonly [of: 'town' | 'motorRoad', does: 'begins' | 'ends'];
}
/** The map is not sure of every place where one walks over the road. */
const isSure = (place: Place) => place.kind === 'walkers' && place.sure;
const isMotorway = (place: Place) => 'isMotorway' in place && place.isMotorway;

const rings = ['ring', 'ringTwo', 'ringSmall'] as const;
const signs = {
  rail: { code: 'a39', picture: 'rail', of: ['rail'] },
  giveWay: { code: 'b1', picture: 'giveWay', of: ['giveWay', ...rings] },
  stop: { code: 'b2', picture: 'stop', of: ['stop'] },
  walkers: { code: 'b3', picture: 'walkers', of: ['walkers'], stands: isSure },
  mainRoad: { code: 'b4', picture: 'mainRoad', of: ['mainRoad'] },
  limit: { code: 'c31', picture: undefined, of: [] },
  ring: { code: 'd3', picture: 'ring', of: rings },
  motorway: { code: 'e1', picture: 'motorway', of: ['joins'], stands: isMotorway },
  motorwayEnds: {
    ...{ code: 'e2', picture: 'motorwayEnds', of: ['leaves', 'motorwayEnds'] },
    stands: (place) => place.kind === 'motorwayEnds' || isMotorway(place),
  },
  motorRoad: { code: 'e3', picture: undefined, of: [], at: ['motorRoad', 'begins'] },
  motorRoadEnds: { code: 'e4', picture: undefined, of: [], at: ['motorRoad', 'ends'] },
  town: { code: 'e5', picture: undefined, of: [], at: ['town', 'begins'] },
  townEnds: { code: 'e6', picture: undefined, of: [], at: ['town', 'ends'] },
  busStop: { code: 'e22', picture: 'busStop', of: ['busStop'] },
  camera: { code: 'e24', picture: 'camera', of: ['camera'] },
  exit: { code: 'f7', picture: 'leaves', of: ['leaves'] },
} as const satisfies Record<string, Kind>;

type SignName = keyof typeof signs;
const names = Object.keys(signs) as readonly SignName[];

/** A sign, with how often they met it or how far they drove by it, in metres. The map knows where a limit holds, and not how many signs say it. */
export interface SignOnWay {
  readonly name: SignName;
  readonly limit?: number;
  readonly times?: number;
  readonly metres?: number;
}

export const codeOf = ({ name }: SignOnWay): string => signs[name].code;

/** What stands for a sign that the package on the phone does not have, where the app has a drawing of it. */
export const pictureOn = ({ name, limit }: SignOnWay): Picture | undefined =>
  limit === undefined ? signs[name].picture : `limit-${String(limit)}`;

/** What tells it from the others of the drive. */
export const keyOf = ({ name, limit }: SignOnWay): string =>
  limit === undefined ? name : `${name}-${String(limit)}`;

export function signsOn(round: Round): readonly SignOnWay[] {
  const moments = momentsOf(round);
  return names.flatMap((name): readonly SignOnWay[] => {
    if (name === 'limit') return limitsOn(round);
    const { of, stands, at }: Kind = signs[name];
    if (at !== undefined) {
      const times = bordersOn(round, ...at);
      return times === 0 ? [] : [{ name, times }];
    }
    const those = moments.filter(({ kind }) => of.includes(kind));
    const metres = those.find((one) => one.metres !== undefined)?.metres;
    if (metres !== undefined) return [{ name, metres: Math.round(metres) }];
    const places = those.flatMap((one) => one.places);
    const times = (stands === undefined ? places : places.filter(stands)).length;
    return times === 0 ? [] : [{ name, times }];
  });
}

/**
 * How often they drove into a built-up area or onto a road for motor vehicles, or
 * out of it. A motorway has signs of its own where it begins, so a drive that goes
 * onto one has not met the sign that the built-up area ends.
 */
function bordersOn(
  { ways, roads }: Round,
  of: keyof Pick<Road, 'town' | 'motorRoad'>,
  does: 'begins' | 'ends',
): number {
  return ways.reduce((sum, { steps, starts }) => {
    const parts: { is: boolean | undefined; metres: number }[] = [];
    steps.forEach((step, i) => {
      const road = roads.roadOf(step);
      const is = ['motorway', 'motorwayLink'].includes(road.kind) ? undefined : road[of];
      const metres = (starts[i + 1] ?? 0) - (starts[i] ?? 0);
      const last = parts.at(-1);
      if (last !== undefined && last.is === is) last.metres += metres;
      else parts.push({ is, metres });
    });
    // A short piece on the other side is a corner of the map, and no sign.
    const long = parts.filter(({ metres }) => metres >= least);
    return (
      sum +
      long.filter(({ is }, i) => {
        const before = long[i - 1];
        const [from, to] = does === 'begins' ? [false, true] : [true, false];
        return before?.is === from && is === to;
      }).length
    );
  }, 0);
}

/** How far they drove at each limit, the lowest first. */
function limitsOn({ ways, roads }: Round): readonly SignOnWay[] {
  const far = new Map<number, number>();
  for (const { steps, starts } of ways) {
    steps.forEach((step, i) => {
      const { limit } = roads.roadOf(step);
      const metres = (starts[i + 1] ?? 0) - (starts[i] ?? 0);
      if (limit !== undefined) far.set(limit, (far.get(limit) ?? 0) + metres);
    });
  }
  return [...far]
    .sort(([a], [b]) => a - b)
    .flatMap(([limit, metres]) =>
      metres < least ? [] : [{ name: 'limit', limit, metres: Math.round(metres) }],
    );
}
/** What holds for less than this is only a corner of the map, in metres. */
const least = 100;
