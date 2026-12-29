// What the film of a round is made of (EP-024): the streets near it with their
// signs and crossings, the houses, the trees and the green land around them,
// the way that the car took, and what there is to look at on it. The phone
// works it out from its own map, and the web view of the film gets only this,
// as plain numbers. All places are in metres east and north of the middle of
// the drive.
import {
  landNear,
  nearTo,
  pointOn,
  stoppingDistance,
  turnBetween,
  type House,
  type Land,
  type Notice,
  type Place,
  type Road,
  type Roads,
  type Spot,
  type Way,
} from '@teoriproffs/simulator/route';

import { limitPicture } from '../../simulator/signPictures';
import { metsOf, waitsAt } from '../route/lessons';
import type { Round } from '../route/round';
import { metPictures, type Met } from '../route/signs';

/** A line or a list of places: the metres east and north of one after the other. */
type Line = readonly number[];

export interface FilmStreet {
  /** How it stands on the map from high above: a small street, one between, a great one, or a yard. */
  readonly size: 'small' | 'middle' | 'great' | 'yard';
  /** How wide its asphalt is, in metres. */
  readonly wide: number;
  readonly twoWays: boolean;
  readonly ring: boolean;
  readonly town: boolean;
  readonly line: Line;
  /** Which corners of the line are crossroads, where no paint goes on. */
  readonly meets: readonly number[];
}
/** Something that lies across a road or stands beside it, for those who come at an angle, in radians against the clock from the east. */
export interface FilmMark {
  readonly kind: 'walkers' | 'giveWay' | 'stop' | 'ring';
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  /** How wide the road is there, in metres, and whether it is for both ways. */
  readonly wide: number;
  readonly twoWays: boolean;
}
export interface FilmHouse extends Pick<House, 'use' | 'roof'> {
  readonly storeys: number;
  readonly line: Line;
}
export interface FilmPatch {
  readonly kind: 'grass' | 'forest' | 'water' | 'pitch' | 'parking' | 'rock';
  readonly line: Line;
}
/** One of the ways of the drive, in the middle of its roads. The phone may have lost the car between two of them. */
export interface FilmWay {
  readonly line: Line;
  /** How far to the right of that line the car drives, at each of its corners, in metres. */
  readonly aside: readonly number[];
  /** Where the first corner is on the way, in metres from its start. */
  readonly from: number;
  /** Second, metres along the way and metres a second, one moment after the other. */
  readonly moments: Line;
}
/** A place that they met, and when. */
export interface FilmMet {
  readonly met: Met;
  readonly way: number;
  readonly along: number;
  readonly x: number;
  readonly y: number;
}
interface StopAt {
  /** The sign that stands there, as the text of its picture. A crossroads with the right-hand rule has none. */
  readonly sign?: string;
  /** The name of the street, or nothing when the map has none. */
  readonly name: string;
  readonly way: number;
  /** Where the car was when it counts, and the place that it is about ends there too. */
  readonly along: number;
  readonly speed: number;
}
/** What there is to look at on the way, which the film comes down to. */
export type FilmStop =
  | (StopAt & {
      readonly kind: 'couldNotStop';
      /** By which rule they give way there, and how far before it one sees who comes, in metres. */
      readonly waits: ReturnType<typeof waitsAt>;
      readonly sees: number;
      /** Where the crossroads begins and ends on the way. */
      readonly from: number;
      readonly to: number;
      /** How far the car goes before it stands, in metres, from its own speed and from one that is right there. */
      readonly needs: number;
      readonly calm: { readonly speed: number; readonly needs: number };
      /** The way of somebody who could come: from far away to the crossroads, and on from there. */
      readonly comes: Line;
      readonly on: Line;
    })
  | (StopAt & {
      readonly kind: 'fast';
      readonly limit: number;
      readonly needs: number;
      readonly calm: { readonly speed: number; readonly needs: number };
      /** How fast the car still is where it would have stood still from the limit and a little more, in km/h. */
      readonly still: number;
    })
  | (StopAt & { readonly kind: 'rolled'; readonly line: number })
  | (StopAt & {
      readonly kind: 'braked';
      readonly to: number;
      readonly until: number;
      /** How far the car goes in three seconds, in metres. */
      readonly three: number;
    });

/** What stands around the streets. */
export interface FilmLand {
  readonly houses: readonly FilmHouse[];
  readonly trees: Line;
  readonly patches: readonly FilmPatch[];
}
/** Where a film finds its land when it lies in the file of a whole area, which the web view reads. */
export interface LandOrder {
  /** The name of the area's files. */
  readonly area: string;
  /** Where the places of zero and of one degree north and east are, in metres. */
  readonly zero: Spot;
  readonly degree: Spot;
  /** The places of the drive, and how far from them the film has houses and trees, in metres. */
  readonly places: Line;
  readonly within: number;
}

export interface FilmScene {
  readonly streets: readonly FilmStreet[];
  readonly marks: readonly FilmMark[];
  readonly land: FilmLand | LandOrder;
  readonly ways: readonly FilmWay[];
  readonly met: readonly FilmMet[];
  readonly stops: readonly FilmStop[];
  /** Whether it is the film of the whole round, or of one place. */
  readonly whole: boolean;
}

/** How far from the way the film has houses and trees, and how far off the streets go on, in metres. */
const near = { land: 170, streets: 420 };
/** How many things the film comes down to, as many as the page shows. */
const mostStops = 3;
/** How fast one comes to a crossroads and to a roundabout, in km/h, so that the car can stop before it. It is advice. */
const calmSpeeds = { rightHand: 20, giveWay: 20, ring: 30 } as const;
/** How far before a crossroads one usually sees who comes, in metres, as the rules of the notices have it. */
const sees = { rightHand: 19, giveWay: 19, ring: 24 } as const;
/** How far the way of whoever could come goes back from the crossroads, in metres. */
const theirRoad = 42;
/** What is no sign that one passes, but a kind of place. */
const noSigns: readonly Met[] = [
  ...(['right', 'left', 'rightHand', 'tRight', 'cyclists', 'joins', 'leaves'] as const),
];
/** A second before the foot brakes, and how much slower the car gets in a second then, as in `stoppingDistance`. */
const brakes = { after: 1, by: 2 * 0.6 * 9.81 };

/** Whether the film can show a thing to look at. How one joins a fast road is not one place in a street. */
export const isFilmed = ({ kind }: Notice): boolean => kind !== 'joinedSlowly';

/** The film of a round, or of only one of the things to look at on it. */
export function filmSceneOf(round: Round, only?: Notice): FilmScene {
  const { roads, ways, places, notices } = round;
  const spots = ways.flatMap((way) => everyFew(roads, way, 40));
  const isNear = nearTo(spots, near.streets);
  return {
    streets: streetsOf(roads, isNear),
    marks: marksOf(roads, isNear),
    land: landFor(round, spots),
    ways: ways.map((way) => wayIn(roads, way)),
    met:
      only === undefined
        ? places.flatMap((place) =>
            metsOf(place)
              .filter((kind) => !noSigns.includes(kind))
              .map((kind) => metIn(kind, place)),
          )
        : [],
    stops: (only === undefined ? notices.filter(isFilmed).slice(0, mostStops) : [only]).flatMap(
      (notice) => stopOf(roads, ways, notice),
    ),
    whole: only === undefined,
  };
}

/** The land of a map that brings it, or where the web view finds that of a whole area. */
function landFor({ land, map, roads }: Round, spots: readonly Spot[]): FilmLand | LandOrder {
  if (land !== undefined) return filmLandOf(landNear(land, roads, spots, near.land));
  if (typeof map !== 'object') return noLand;
  return {
    area: map.area,
    zero: roads.placeOf(0, 0),
    degree: roads.placeOf(1, 1),
    places: lineOf(spots),
    within: near.land,
  };
}
export const noLand: FilmLand = { houses: [], trees: [], patches: [] };

/** What stands near a drive, as the film draws it. */
export const filmLandOf = ({ houses, trees, patches }: Land): FilmLand => ({
  houses: houses.map(({ use, roof, storeys, corners }) => ({
    use,
    roof,
    storeys: storeys ?? { home: 1, flats: 3, other: 2, shed: 1 }[use],
    line: lineOf(corners),
  })),
  trees: lineOf(trees),
  patches: patches.map(({ kind, corners }) => ({ kind, line: lineOf(corners) })),
});

const tenth = (metres: number) => Math.round(metres * 10) / 10;
const lineOf = (spots: readonly Spot[]): Line => spots.flatMap(({ x, y }) => [tenth(x), tenth(y)]);

function everyFew(roads: Roads, way: Way, metres: number): readonly Spot[] {
  const [first, last] = [way.moments[0]?.along ?? 0, way.moments.at(-1)?.along ?? 0];
  const count = Math.max(1, Math.ceil((last - first) / metres));
  return Array.from({ length: count + 1 }, (_, i) =>
    pointOn(roads, way, first + ((last - first) * i) / count),
  );
}

/** How wide the asphalt of a road usually is, which the map seldom says. */
function widthOf({ kind, oneWay, ring }: Road): number {
  if (ring) return 6.4;
  if (kind === 'service') return 4.2;
  if (kind === 'aisle') return 5.4;
  if (kind.endsWith('Link')) return 5;
  if (kind === 'residential' || kind === 'walkingSpeed') return oneWay ? 4.4 : 6;
  if (kind === 'street') return oneWay ? 4.4 : 6.4;
  return oneWay ? 7.2 : 7.8;
}

function sizeOf({ kind }: Road): FilmStreet['size'] {
  if (kind === 'service' || kind === 'aisle') return 'yard';
  if (/^(motorway|trunk|primary)/.test(kind)) return 'great';
  return ['residential', 'street', 'walkingSpeed'].includes(kind) ? 'small' : 'middle';
}

function isYard({ kind }: Road): boolean {
  return kind === 'service' || kind === 'aisle';
}

type IsNear = ReturnType<typeof nearTo>;
function streetsOf(roads: Roads, isNear: IsNear): readonly FilmStreet[] {
  const lines = new Map<number, number[]>();
  for (const { from, to, road, with: along } of roads.steps) {
    // A road for both ways has its steps twice.
    if (!along) continue;
    const line = lines.get(road);
    if (line === undefined) lines.set(road, [from, to]);
    else line.push(to);
  }
  return [...lines].flatMap(([id, points]) => {
    const road = roads.roads[id];
    const line = points.map((point) => roads.spot(point));
    if (road === undefined || !line.some((spot) => isNear(spot))) return [];
    return [
      {
        size: sizeOf(road),
        wide: widthOf(road),
        twoWays: !road.oneWay,
        ring: road.ring,
        town: road.town,
        line: lineOf(line),
        meets: points.flatMap((point, i) => (isCrossroads(roads, point) ? [i] : [])),
      },
    ];
  });
}

function isCrossroads(roads: Roads, point: number): boolean {
  return (
    roads.arms(point).filter(({ road }) => {
      const there = roads.roads[road];
      return there !== undefined && !isYard(there);
    }).length > 2
  );
}

/** The crossings, and the signs and the lines where somebody gives way or stops. */
function marksOf(roads: Roads, isNear: IsNear): readonly FilmMark[] {
  const marks: FilmMark[] = [];
  const seen = new Set<string>();
  for (const { to, road: id, with: along, bearing } of roads.steps) {
    const road = roads.roads[id];
    const spot = roads.spot(to);
    if (road === undefined || isYard(road) || !isNear(spot)) continue;
    const add = (kind: FilmMark['kind']) => {
      const key = `${kind} ${String(to)} ${kind === 'walkers' ? '' : String(Math.round(bearing * 4))}`;
      if (seen.has(key)) return;
      seen.add(key);
      marks.push({
        kind,
        x: tenth(spot.x),
        y: tenth(spot.y),
        angle: Math.round(bearing * 1000) / 1000,
        wide: widthOf(road),
        twoWays: !road.oneWay,
      });
    };
    const there = roads.marksAt(to);
    if (there.includes('walkers') || there.includes('walkersWithSignals')) add('walkers');
    if (there.includes(along ? 'giveWayWith' : 'giveWayAgainst')) add('giveWay');
    if (there.includes(along ? 'stopWith' : 'stopAgainst')) add('stop');
    if (!road.ring && roads.arms(to).some(({ road: other }) => roads.roads[other]?.ring === true))
      add('ring');
  }
  // The map may have the line before a roundabout as a sign of its own, and one line is enough.
  return marks.filter(
    (mark) =>
      mark.kind !== 'ring' ||
      !marks.some(
        ({ kind, x, y, angle }) =>
          kind === 'giveWay' &&
          Math.hypot(x - mark.x, y - mark.y) < 22 &&
          Math.abs(turnBetween(angle, mark.angle)) < 0.8,
      ),
  );
}

/** A way with every corner of its roads, and how far to the right of the middle the car drives there. */
export function wayIn(roads: Roads, way: Way): FilmWay {
  const [first, last] = [way.moments[0]?.along ?? 0, way.moments.at(-1)?.along ?? 0];
  const line: Spot[] = [];
  const aside: number[] = [];
  way.steps.forEach((step, i) => {
    const [begins, ends] = [way.starts[i] ?? 0, way.starts[i + 1] ?? 0];
    if (ends <= first || begins >= last) return;
    const road = roads.roadOf(step);
    const right = road.oneWay || road.kind === 'aisle' ? 0 : widthOf(road) / 4;
    line.push(pointOn(roads, way, Math.max(begins, first)));
    aside.push(right);
    if (ends >= last || i === way.steps.length - 1) {
      line.push(pointOn(roads, way, Math.min(ends, last)));
      aside.push(right);
    }
  });
  return {
    line: line.flatMap(({ x, y }) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]),
    aside,
    from: first,
    moments: way.moments.flatMap(({ at, along, speed }) => [
      Math.round(at * 100) / 100,
      tenth(along),
      Math.round(speed * 100) / 100,
    ]),
  };
}

function metIn(kind: Met, { way, from, x, y }: Place): FilmMet {
  return { met: kind, way, along: tenth(from), x: tenth(x), y: tenth(y) };
}

function stopOf(roads: Roads, ways: readonly Way[], notice: Notice): readonly FilmStop[] {
  const { way, along, name } = notice;
  const at = { way, along, name };
  switch (notice.kind) {
    case 'couldNotStop': {
      const { place, speed, needs } = notice;
      const waits = waitsAt(notice);
      const calm = calmSpeeds[waits];
      const on = ways[way];
      return [
        {
          kind: 'couldNotStop',
          ...at,
          // Time stands still where one sees whoever comes, and from there the right speed is enough.
          along: place.from - sees[waits],
          speed,
          needs,
          waits,
          sees: sees[waits],
          ...(waits !== 'rightHand' && { sign: metPictures[waits] }),
          from: place.from,
          to: place.to,
          calm: { speed: calm, needs: Math.round(stoppingDistance(calm)) },
          ...(on === undefined ? { comes: [], on: [] } : besideOf(roads, on, place, waits)),
        },
      ];
    }
    case 'fast': {
      // The fastest moment is the one that counts, and the sheet says the same speed.
      const { limit, speed } = notice;
      const top = topOf(ways[way], notice);
      const calm = Math.round(stoppingDistance(limit));
      return [
        {
          kind: 'fast',
          ...at,
          along: top,
          speed,
          limit,
          sign: limitPicture(limit),
          needs: Math.round(stoppingDistance(speed)),
          calm: { speed: limit, needs: calm },
          still: speedAfter(speed, calm + 1),
        },
      ];
    }
    case 'rolled':
      return [
        {
          kind: 'rolled',
          ...at,
          speed: notice.speed,
          line: notice.place.from,
          sign: metPictures.stop,
        },
      ];
    case 'braked':
      return [
        {
          kind: 'braked',
          ...at,
          speed: notice.from,
          to: notice.to,
          until: notice.until,
          three: Math.round((notice.from / 3.6) * 3),
        },
      ];
    case 'joinedSlowly':
      return [];
  }
}

/** Where the car was as fast as a notice says, in metres along its way: in the middle of those places. */
function topOf(way: Way | undefined, { along, until }: Notice): number {
  const there =
    way?.moments.filter((moment) => moment.along >= along && moment.along <= until) ?? [];
  const top = Math.max(...there.map(({ speed }) => speed));
  const fast = there.filter(({ speed }) => speed > top - 0.5);
  return fast[Math.floor(fast.length / 2)]?.along ?? along;
}

/** How fast a car still is so many metres after somebody comes out on the road, in km/h. */
function speedAfter(kmh: number, metres: number): number {
  const speed = kmh / 3.6;
  const braked = metres - speed * brakes.after;
  return braked <= 0
    ? kmh
    : Math.round(Math.sqrt(Math.max(0, speed ** 2 - brakes.by * braked)) * 3.6);
}

/**
 * The way of somebody who could come at a crossroads: from the right where the
 * right-hand rule holds, on the road that one crosses at a give-way sign, and
 * from the left around a roundabout.
 */
function besideOf(
  roads: Roads,
  way: Way,
  { from, to }: Place,
  waits: ReturnType<typeof waitsAt>,
): { readonly comes: Line; readonly on: Line } {
  const [before, there] = [pointOn(roads, way, from - 20), pointOn(roads, way, from - 2)];
  const inwards = Math.atan2(there.y - before.y, there.x - before.x);
  const turnOf = (bearing: number) => turnBetween(inwards, bearing);
  const isRing = (road: number) => roads.roads[road]?.ring === true;
  for (let i = 0; i < way.steps.length; i += 1) {
    const at = way.starts[i + 1] ?? 0;
    if (at < from - 1 || at > to + 1) continue;
    const point = roads.steps[way.steps[i] ?? -1]?.to;
    if (point === undefined) continue;
    const arms = roads.arms(point).filter(({ road }) => {
      const other = roads.roads[road];
      return other !== undefined && !isYard(other);
    });
    if (waits === 'ring') {
      const [comes, on] = [
        arms.find(({ road, in: leads, out }) => isRing(road) && leads && !out),
        arms.find(({ road, in: leads, out }) => isRing(road) && out && !leads),
      ];
      if (comes === undefined || on === undefined) continue;
      return {
        comes: lineOf(lineFrom(roads, point, comes.to, isRing).reverse()),
        on: lineOf(lineFrom(roads, point, on.to, isRing)),
      };
    }
    const right = arms.find(
      (arm) => arm.in && turnOf(arm.bearing) < -0.4 && turnOf(arm.bearing) > -2.7,
    );
    const left = arms.find(
      (arm) => arm.out && turnOf(arm.bearing) > 0.6 && turnOf(arm.bearing) < 2.5,
    );
    if (right === undefined) continue;
    const back = Array.from({ length: 9 }, (_, k) => pointOn(roads, way, at - k * 4));
    return {
      comes: lineOf(lineFrom(roads, point, right.to).reverse()),
      // Straight over when a road goes on there, or else to the left, towards who drives.
      on: lineOf(left === undefined ? back : lineFrom(roads, point, left.to)),
    };
  }
  return { comes: [], on: [] };
}

/** A road from one of its points on, as far as the film needs it, and only on roads of a kind when one says so. */
function lineFrom(
  roads: Roads,
  point: number,
  next: number,
  isOf: (road: number) => boolean = () => true,
): Spot[] {
  const line = [roads.spot(point)];
  let [from, to, left] = [point, next, theirRoad];
  for (let i = 0; i < 20 && left > 0; i += 1) {
    const [here, there] = [roads.spot(from), roads.spot(to)];
    const long = Math.hypot(there.x - here.x, there.y - here.y);
    const part = Math.min(1, left / Math.max(long, 0.1));
    line.push({ x: here.x + (there.x - here.x) * part, y: here.y + (there.y - here.y) * part });
    left -= long;
    const bearing = Math.atan2(there.y - here.y, there.x - here.x);
    const on = roads
      .arms(to)
      .filter(
        (arm) =>
          arm.to !== from && isOf(arm.road) && Math.abs(turnBetween(bearing, arm.bearing)) < 1,
      )
      .sort(
        (one, other) =>
          Math.abs(turnBetween(bearing, one.bearing)) -
          Math.abs(turnBetween(bearing, other.bearing)),
      )[0];
    if (on === undefined) break;
    [from, to] = [to, on.to];
  }
  return line;
}
