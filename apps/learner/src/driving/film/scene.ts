// What the film of a round is made of (EP-024): the streets near it with their
// signs and crossings, the houses, the trees and the green land around them,
// the way that the car took, and what there is to look at on it. The phone
// works it out from its own map, and the web view of the film gets only this,
// as plain numbers. All places are in metres east and north of the middle of
// the drive.
import {
  landNear,
  pointOn,
  stoppingDistance,
  turnBetween,
  type House,
  type Notice,
  type Place,
  type Road,
  type Roads,
  type Spot,
  type Way,
} from '@teoriproffs/simulator/route';

import { metOf } from '../route/lessons';
import type { Round } from '../route/round';
import { met, type Met } from '../route/signs';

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
  readonly kind: 'walkers' | 'giveWay' | 'stop' | 'ring' | 'limit';
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  /** How wide the road is there, in metres, and whether it is for both ways. */
  readonly wide: number;
  readonly twoWays: boolean;
  /** The number on the sign of a limit, in km/h. */
  readonly limit?: number;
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
  readonly way: number;
  /** Where the car was when it counts, and the place that it is about ends there too. */
  readonly along: number;
  readonly speed: number;
}
/** What there is to look at on the way, which the film comes down to. */
export type FilmStop =
  | (StopAt & {
      readonly kind: 'couldNotStop';
      /** Where the crossroads begins and ends on the way. */
      readonly from: number;
      readonly to: number;
      /** How far the car goes before it stands, in metres, from its own speed and from one that is right there. */
      readonly needs: number;
      readonly calm: { readonly speed: number; readonly needs: number };
      /** The road from the right, from far away to the crossroads, and the one that they go on to. */
      readonly right: Line;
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

export interface FilmScene {
  readonly streets: readonly FilmStreet[];
  readonly marks: readonly FilmMark[];
  readonly houses: readonly FilmHouse[];
  readonly trees: Line;
  readonly patches: readonly FilmPatch[];
  readonly ways: readonly FilmWay[];
  readonly met: readonly FilmMet[];
  readonly stops: readonly FilmStop[];
}

/** How far from the way the film has houses and trees, and how far off the streets go on, in metres. */
const near = { land: 170, streets: 420 };
/** How many things the film comes down to, as many as the page shows. */
const mostStops = 3;
/** How fast one comes to a crossroads where somebody may come from the right, in km/h, so that the car can stop before it. It is advice. */
export const calmSpeed = 20;
/** How far the road from the right goes back from the crossroads, in metres. */
const rightRoad = 42;
/** A second before the foot brakes, and how much slower the car gets in a second then, as in `stoppingDistance`. */
const brakes = { after: 1, by: 2 * 0.6 * 9.81 };

export function filmSceneOf(round: Round): FilmScene {
  const { roads, ways, places, notices } = round;
  const spots = ways.flatMap((way) => everyFew(roads, way, 40));
  const isNear = (spot: Spot) =>
    spots.some(({ x, y }) => Math.hypot(x - spot.x, y - spot.y) < near.streets);
  const land =
    round.land === undefined
      ? { houses: [], trees: [], patches: [] }
      : landNear(round.land, roads, spots, near.land);
  return {
    streets: streetsOf(roads, isNear),
    marks: marksOf(roads, isNear),
    houses: land.houses.map(({ use, roof, storeys, corners }) => ({
      use,
      roof,
      storeys: storeys ?? { home: 1, flats: 3, other: 2, shed: 1 }[use],
      line: lineOf(corners),
    })),
    trees: lineOf(land.trees),
    patches: land.patches.map(({ kind, corners }) => ({ kind, line: lineOf(corners) })),
    ways: ways.map((way) => wayIn(roads, way)),
    met: places.flatMap((place) => {
      const kind = metOf(place);
      return kind === undefined ? [] : [metIn(kind, place)];
    }),
    stops: notices.slice(0, mostStops).map((notice) => stopOf(roads, ways, notice)),
  };
}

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

function streetsOf(roads: Roads, isNear: (spot: Spot) => boolean): readonly FilmStreet[] {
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
    if (road === undefined || !line.some(isNear)) return [];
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
function marksOf(roads: Roads, isNear: (spot: Spot) => boolean): readonly FilmMark[] {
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
  return marks;
}

/** A way with every corner of its roads, and how far to the right of the middle the car drives there. */
function wayIn(roads: Roads, way: Way): FilmWay {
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

function stopOf(roads: Roads, ways: readonly Way[], notice: Notice): FilmStop {
  const { way, along } = notice;
  switch (notice.kind) {
    case 'couldNotStop': {
      const { place, speed, needs } = notice;
      const on = ways[way];
      return {
        kind: 'couldNotStop',
        way,
        along,
        speed,
        needs,
        from: place.from,
        to: place.to,
        calm: { speed: calmSpeed, needs: Math.round(stoppingDistance(calmSpeed)) },
        ...(on === undefined ? { right: [], on: [] } : besideOf(roads, on, place)),
      };
    }
    case 'fast': {
      // The fastest moment is the one that counts, and the sheet says the same speed.
      const { limit, speed } = notice;
      const top = topOf(ways[way], notice);
      const calm = Math.round(stoppingDistance(limit));
      return {
        kind: 'fast',
        way,
        along: top,
        speed,
        limit,
        needs: Math.round(stoppingDistance(speed)),
        calm: { speed: limit, needs: calm },
        still: speedAfter(speed, calm + 1),
      };
    }
    case 'rolled':
      return { kind: 'rolled', way, along, speed: notice.speed, line: notice.place.from };
    case 'braked':
      return {
        kind: 'braked',
        way,
        along,
        speed: notice.from,
        to: notice.to,
        until: notice.until,
        three: Math.round((notice.from / 3.6) * 3),
      };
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
export function speedAfter(kmh: number, metres: number): number {
  const speed = kmh / 3.6;
  const braked = metres - speed * brakes.after;
  return braked <= 0
    ? kmh
    : Math.round(Math.sqrt(Math.max(0, speed ** 2 - brakes.by * braked)) * 3.6);
}

/** The road from the right at a crossroads, from far away to its middle, and the road that whoever comes there goes on to. */
function besideOf(
  roads: Roads,
  way: Way,
  { from, to }: Place,
): { readonly right: Line; readonly on: Line } {
  const [before, there] = [pointOn(roads, way, from - 20), pointOn(roads, way, from - 2)];
  const inwards = Math.atan2(there.y - before.y, there.x - before.x);
  for (let i = 0; i < way.steps.length; i += 1) {
    const at = way.starts[i + 1] ?? 0;
    if (at < from - 1 || at > to + 1) continue;
    const point = roads.steps[way.steps[i] ?? -1]?.to;
    if (point === undefined) continue;
    const arms = roads.arms(point).filter(({ road }) => {
      const other = roads.roads[road];
      return other !== undefined && !isYard(other);
    });
    const turnOf = (bearing: number) => turnBetween(inwards, bearing);
    const right = arms.find(
      (arm) => arm.in && turnOf(arm.bearing) < -0.4 && turnOf(arm.bearing) > -2.7,
    );
    if (right === undefined) continue;
    const left = arms.find(
      (arm) => arm.out && turnOf(arm.bearing) > 0.6 && turnOf(arm.bearing) < 2.5,
    );
    const back = Array.from({ length: 9 }, (_, k) => pointOn(roads, way, at - k * 4));
    return {
      right: lineOf(lineFrom(roads, point, right.to).reverse()),
      // Straight over when a road goes on there, or else to the left, towards who drives.
      on: lineOf(left === undefined ? back : lineFrom(roads, point, left.to)),
    };
  }
  return { right: [], on: [] };
}

/** A road from one of its points on, as far as the film needs it. */
function lineFrom(roads: Roads, point: number, next: number): Spot[] {
  const line = [roads.spot(point)];
  let [from, to, left] = [point, next, rightRoad];
  for (let i = 0; i < 20 && left > 0; i += 1) {
    const [here, there] = [roads.spot(from), roads.spot(to)];
    const long = Math.hypot(there.x - here.x, there.y - here.y);
    const part = Math.min(1, left / Math.max(long, 0.1));
    line.push({ x: here.x + (there.x - here.x) * part, y: here.y + (there.y - here.y) * part });
    left -= long;
    const bearing = Math.atan2(there.y - here.y, there.x - here.x);
    const on = roads
      .arms(to)
      .filter((arm) => arm.to !== from && Math.abs(turnBetween(bearing, arm.bearing)) < 1)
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
