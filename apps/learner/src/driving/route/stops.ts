// Where the drive met something, as the film on the map goes past it (EP-024):
// each place once, also where a crossroads has lights, a zebra crossing and a
// turn at the same time. The sign that tells most stands there.
import { pointOn, type Notice, type Place, type RoadSign } from '@teoriproffs/simulator/route';

import { isIn, type GroupId } from './groups';
import { metsOf, momentOf, pictureOfNotice, pictureOfPlace, type MomentKind } from './lessons';
import { isRing } from './map/stand';
import { degreesIn } from './map/trackOf';
import type { TrackStop } from './map/track';
import type { Round } from './round';
import { pictureOfSign, type Picture } from './signs';

export interface Stop extends TrackStop {
  /** When the car was there, in seconds of the drive. */
  readonly second: number;
  /** What is there, that which tells most first. */
  readonly kinds: readonly [MomentKind, ...MomentKind[]];
  /** The place of each of them, and what there is to practise. */
  readonly places: readonly { readonly kind: MomentKind; readonly place: Place }[];
  readonly notice: Notice | undefined;
  readonly name: string;
  /** The sign that stands for it some way before it, where the road has one. */
  readonly ahead?: RoadSign | undefined;
}

/** What tells most about a place comes first, with how much the film cares for it. What has none it only drives past. */
const telling: readonly (readonly [MomentKind, number])[] = [
  ['ringTwo', 9],
  ['ring', 9],
  ['ringSmall', 9],
  ['stop', 8],
  ['rail', 8],
  ['joins', 8],
  ['leaves', 8],
  ['motorwayEnds', 8],
  ['giveWay', 7],
  ['signals', 5],
  ['rightHand', 6],
  ['tRight', 6],
  ['left', 6],
  ['right', 6],
  ['changesLane', 5],
  ['motorway', 4],
  ['walkers', 2],
  ['cyclists', 2],
  ['mainRoad', 0],
  ['hump', 0],
  ['camera', 0],
  ['busStop', 0],
  ['park', 0],
  ['speed', 9],
  ['braking', 9],
];
const rankOf = (kind: MomentKind) => telling.findIndex(([one]) => one === kind);
const careFor = (kind: MomentKind) => telling[rankOf(kind)]?.[1] ?? 0;
/** The film goes calmly past so many places at most, and drives past the others. */
const mostCalm = 24;
/** Places so near each other are one, in metres. */
const together = 22;
/** What a road is, which no place on it becomes one with. */
const roads: ReadonlySet<Place['kind']> = new Set(['fastRoad', 'motorwayEnds', 'mainRoad']);
/** The sign that a long road begins with, and how far before it on the map that may stand, in metres. The sign of a motorway stands where its slip road begins. A drive that begins on such a road goes past no such sign. */
const beginsWith: Partial<Record<MomentKind, { readonly code: string; readonly before: number }>> =
  {
    mainRoad: { code: 'b4', before: 160 },
    motorway: { code: 'e1', before: 900 },
  };

/** Who has to wait has a sign before the crossroads, and not in it. The map says where the middles of the two roads meet, so many metres on. */
const waits: ReadonlySet<MomentKind> = new Set(['giveWay', 'stop']);
const beforeCrossroads = 8;

/** One place while the others beside it come to it. */
interface Found {
  readonly way: number;
  readonly along: number;
  /** When the car was there, where that is not the time of the place itself. */
  readonly second?: number | undefined;
  until: number;
  readonly place: Place;
  readonly places: { kind: MomentKind; place: Place }[];
  readonly ahead?: RoadSign | undefined;
  notice?: Notice;
}

/**
 * Whether a sign tells of the end of this motorway, there or some way before it.
 * A road can have both. On the map the end then has one sign, the first that the
 * driver meets, because the same sign twice looks like two ends.
 */
export const tellsOfEnd = ({ kind, way, from }: Place, sign: RoadSign): boolean =>
  kind === 'motorwayEnds' &&
  sign.code === 'e2' &&
  sign.way === way &&
  Math.abs(sign.along + (sign.ahead ?? 0) - from) < 1;

export function stopsOf(round: Round): readonly Stop[] {
  const found: Found[] = [];
  const met = round.places
    .flatMap((place) => metsOf(place).map((kind) => ({ kind, place })))
    .sort(({ place: one }, { place: other }) =>
      one.way === other.way ? one.from - other.from : one.way - other.way,
    );
  for (const { kind, place } of met) {
    const { way, from, to } = place;
    const last = found.filter(({ place: one }) => !roads.has(one.kind)).at(-1);
    const long = beginsWith[kind];
    if (long !== undefined) {
      const sign = round.signs.find(
        ({ code, way: its, along }) =>
          code === long.code && its === way && along > from - long.before && along < to,
      );
      if (sign === undefined) continue;
      found.push({
        way,
        along: sign.along,
        second: sign.at,
        until: to,
        place,
        places: [{ kind, place }],
      });
    } else if (kind === 'motorwayEnds') {
      const ahead = round.signs.find((sign) => sign.ahead !== undefined && tellsOfEnd(place, sign));
      found.push({
        ...{ way, along: ahead?.along ?? from, second: ahead?.at, until: to },
        ...{ place, places: [{ kind, place }], ahead },
      });
    } else if (last?.way === way && from - last.until < together) {
      last.places.push({ kind, place });
      last.until = Math.max(last.until, to);
    } else {
      found.push({ way, along: (from + to) / 2, until: to, place, places: [{ kind, place }] });
    }
  }
  const alone: Omit<Stop, 'id' | 'calm' | 'tells'>[] = [];
  const at = degreesIn(round.roads);
  for (const notice of round.notices) {
    const where = 'place' in notice ? notice.place : undefined;
    const there = found.find(({ places }) => places.some(({ place }) => place === where));
    if (where !== undefined && there !== undefined) {
      there.notice ??= notice;
      continue;
    }
    const kind = momentOf(notice);
    alone.push({
      ...{ kinds: [kind], places: [], notice, name: notice.name, practise: true },
      ...{ picture: pictureOfNotice(notice), rank: 0, second: secondAt(round, notice) },
      ...{ way: notice.way, along: notice.along, at: at(spotAt(round, notice)) },
    });
  }
  const all = [
    ...found.flatMap(({ way, along: middle, second, place, places, notice, ahead }) => {
      const first = notice === undefined ? [] : [momentOf(notice)];
      const kinds = [...new Set(places.map(({ kind }) => kind))].sort(
        (one, other) => rankOf(one) - rankOf(other),
      );
      const [most, ...others] = [...new Set([...first, ...kinds])];
      if (most === undefined) return [];
      const told = places.find(({ kind }) => kind === most)?.place ?? place;
      const along = waits.has(most) ? Math.max(told.from - beforeCrossroads, 0) : middle;
      const picture = pictureOf(most, notice, told, ahead);
      const driven = along === middle && second === undefined ? undefined : round.ways[way];
      const onWay = driven === undefined ? told : pointOn(round.roads, driven, along);
      // The sign of a roundabout stands on its island.
      const spot = told.kind === 'ring' && isRing({ picture }) ? told.middle : onWay;
      return [
        {
          ...{ kinds: [most, ...others] as const, places, notice, name: told.name, ahead },
          ...{ picture, rank: rankOf(most) },
          ...{ practise: notice !== undefined, way, along, second: second ?? told.at },
          at: at(spot),
        },
      ];
    }),
    ...alone,
  ].sort((one, other) => one.second - other.second);
  return calmed(all.map((stop, id) => ({ ...stop, id, calm: false, tells: false })));
}

/** The places of one main kind, each with its sign for that. */
export function stopsIn(stops: readonly Stop[], group: GroupId): readonly Stop[] {
  return calmed(
    stops.flatMap((stop) => {
      const kinds = stop.kinds.filter((kind) => isIn(group, kind));
      const [first, ...others] = kinds;
      if (first === undefined) return [];
      const isAbout = stop.notice !== undefined && momentOf(stop.notice) === first;
      const notice = isAbout ? stop.notice : undefined;
      const place = stop.places.find(({ kind }) => kind === first)?.place;
      return [
        {
          ...stop,
          ...{ kinds: [first, ...others] as const, notice, practise: isAbout },
          ...{ picture: pictureOf(first, notice, place, stop.ahead), rank: rankOf(first) },
        },
      ];
    }),
    true,
  );
}

/** The sign of a moment that is no notice of its own is its picture. */
function pictureOf(
  kind: MomentKind,
  notice: Notice | undefined,
  place: Place | undefined,
  ahead: RoadSign | undefined,
): Picture {
  if (notice !== undefined) return pictureOfNotice(notice);
  if (ahead !== undefined) return pictureOfSign(ahead.code, ahead.ahead);
  if (kind === 'speed') return 'limit-50';
  return kind === 'braking' || place === undefined ? kind : pictureOfPlace(kind, place);
}

/** Which of them the film goes calmly past: what there is to practise, and then what tells most. */
function calmed(stops: readonly Stop[], all = false): readonly Stop[] {
  const cares = ({ kinds: [kind], practise }: Stop) => (practise ? 20 : careFor(kind));
  const chosen = new Set(
    stops
      .filter((stop) => all || cares(stop) > 0)
      .sort((one, other) => cares(other) - cares(one))
      .slice(0, mostCalm)
      .map(({ id }) => id),
  );
  return stops.map((stop) => ({
    ...stop,
    calm: chosen.has(stop.id),
    tells: all || cares(stop) > 0,
  }));
}

/** When a notice begins: whoever was too fast was that for a while. */
function secondAt(round: Round, { way, along, at }: Notice): number {
  return round.ways[way]?.moments.find((moment) => moment.along >= along)?.at ?? at;
}

function spotAt({ ways, roads }: Round, { way, along, x, y }: Notice) {
  const driven = ways[way];
  return driven === undefined ? { x, y } : pointOn(roads, driven, along);
}
