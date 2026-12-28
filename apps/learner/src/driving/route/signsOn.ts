// The signs that stand along the way of a drive (EP-024), in the order of the
// groups of signs. Only those that the map can be sure of are here: a hump, for
// one, may lie there without its sign.
import { momentsOf, type MomentKind } from './lessons';
import type { Round } from './round';
import type { Picture } from './signs';

interface Kind {
  /** Its code, as Vägmärken names it. */
  readonly code: string;
  readonly picture: Picture | undefined;
  /** The moments of a drive that have it. */
  readonly of: readonly MomentKind[];
}

const rings = ['ring', 'ringTwo', 'ringSmall'] as const;
const signs = {
  rail: { code: 'a39', picture: 'rail', of: ['rail'] },
  // The sign of a roundabout stands together with that of giving way (TSFS 2019:74, 5 kap. 8 §).
  giveWay: { code: 'b1', picture: 'giveWay', of: ['giveWay', ...rings] },
  stop: { code: 'b2', picture: 'stop', of: ['stop'] },
  walkers: { code: 'b3', picture: 'walkers', of: ['walkers'] },
  mainRoad: { code: 'b4', picture: 'mainRoad', of: ['mainRoad'] },
  limit: { code: 'c31', picture: undefined, of: [] },
  ring: { code: 'd3', picture: 'ring', of: rings },
  motorway: { code: 'e1', picture: 'motorway', of: ['motorway'] },
  busStop: { code: 'e22', picture: 'busStop', of: ['busStop'] },
  camera: { code: 'e24', picture: 'camera', of: ['camera'] },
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

export const pictureOn = ({ name, limit }: SignOnWay): Picture =>
  signs[name].picture ?? `limit-${String(limit)}`;

export function signsOn(round: Round): readonly SignOnWay[] {
  const moments = momentsOf(round);
  return names.flatMap((name): readonly SignOnWay[] => {
    if (name === 'limit') return limitsOn(round);
    const of: readonly MomentKind[] = signs[name].of;
    const those = moments.filter(({ kind }) => of.includes(kind));
    const metres = those.find((one) => one.metres !== undefined)?.metres;
    if (metres !== undefined) return [{ name, metres: Math.round(metres) }];
    // The map is not sure of every place where one walks over the road.
    const times = those
      .flatMap(({ places }) => places)
      .filter((place) => place.kind !== 'walkers' || place.sure).length;
    return times === 0 ? [] : [{ name, times }];
  });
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
/** A limit that holds for less than this on all of the drive is only a corner of the map, in metres. */
const least = 100;

/** The signs of several drives as one row. */
export function together(all: readonly (readonly SignOnWay[])[]): readonly SignOnWay[] {
  const sums = new Map<string, SignOnWay>();
  for (const sign of all.flat()) {
    const key = pictureOn(sign);
    const sum = sums.get(key);
    sums.set(key, {
      ...sign,
      ...(sign.times === undefined ? {} : { times: sign.times + (sum?.times ?? 0) }),
      ...(sign.metres === undefined ? {} : { metres: sign.metres + (sum?.metres ?? 0) }),
    });
  }
  return [...sums.values()].sort((a, b) => orderOf(a) - orderOf(b));
}

/** The groups of signs come one after the other, and in one of them the lowest limit first. */
const orderOf = ({ name, limit = 0 }: SignOnWay): number => 1000 * names.indexOf(name) + limit;
