// The signs that a drive met (EP-024), each kind once with how often, in the
// order of the groups of signs. The engine knows those that stand by themselves.
// A sign of a place stands at each such place, when the map is sure of the place:
// a hump, for one, may lie there without its sign. The sign of a roundabout has
// that of giving way with it (TSFS 2019:74, 5 kap. 8 §).
import type { Place } from '@teoriproffs/simulator/route';

import { momentsOf, type MomentKind } from './lessons';
import type { Round } from './round';
import { isSignCode, pictureOfSign, type Picture, type SignCode } from './signs';

/** The map is not sure of every place where one walks over the road. */
const isSure = (place: Place) => place.kind === 'walkers' && place.sure;

const rings = ['ring', 'ringTwo', 'ringSmall'] as const;
/** The signs of places, by their codes: the moments of a drive that have one, and at which of their places it stands when not at all of them. */
const ofPlaces: readonly {
  readonly code: SignCode;
  readonly of: readonly MomentKind[];
  readonly stands?: (place: Place) => boolean;
}[] = [
  { code: 'a39', of: ['rail'] },
  { code: 'b1', of: ['giveWay', ...rings] },
  { code: 'b2', of: ['stop'] },
  { code: 'b3', of: ['walkers'], stands: isSure },
  { code: 'd3', of: rings },
  { code: 'e22', of: ['busStop'] },
  { code: 'e24', of: ['camera'] },
  { code: 'f7', of: ['leaves'] },
];

/** A sign, with how often they met it or how far they drove by it, in metres. The register knows where a limit and a main road hold, and not how many signs say it. */
export interface SignOnWay {
  /** Its code in vägmärkesförordningen, such as b1. */
  readonly code: SignCode;
  readonly limit?: number;
  readonly times?: number;
  readonly metres?: number;
}

/** What stands for a sign that the package on the phone does not have. */
export const pictureOn = ({ code, limit }: SignOnWay): Picture =>
  pictureOfSign(limit === undefined ? code : `${code}-${String(limit)}`);

/** What tells it from the others of the drive. */
export const keyOf = ({ code, limit }: SignOnWay): string =>
  limit === undefined ? code : `${code}-${String(limit)}`;

export function signsOn(round: Round): readonly SignOnWay[] {
  const moments = momentsOf(round);
  const times = new Map<SignCode, number>();
  const met = (code: SignCode, often = 1) => {
    if (often > 0) times.set(code, (times.get(code) ?? 0) + often);
  };
  for (const { code, of, stands = () => true } of ofPlaces) {
    const places = moments.filter(({ kind }) => of.includes(kind)).flatMap((one) => one.places);
    met(code, places.filter(stands).length);
  }
  for (const { code } of round.signs) {
    const [kind = code] = code.split('-');
    if (isSignCode(kind) && kind !== 'b4' && kind !== 'c31') met(kind);
  }
  const main = moments.find(({ kind }) => kind === 'mainRoad')?.metres;
  const all: readonly SignOnWay[] = [
    ...[...times].map(([code, often]) => ({ code, times: often })),
    ...(main === undefined ? [] : [{ code: 'b4', metres: Math.round(main) } as const]),
    ...limitsOn(round),
  ];
  return [...all].sort((one, other) => inOrder(one.code, other.code));
}

/** The group of a sign and then its number in it. */
function inOrder(one: string, other: string): number {
  const numberOf = (code: string) => Number(code.slice(1));
  return one.startsWith(other.charAt(0))
    ? numberOf(one) - numberOf(other)
    : one.localeCompare(other);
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
      metres < least ? [] : [{ code: 'c31' as const, limit, metres: Math.round(metres) }],
    );
}
/** What holds for less than this is only a corner of the map, in metres. */
const least = 100;
