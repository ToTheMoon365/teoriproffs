// The roads of an area in a file that a phone can hold. The phone gets the map
// and keeps the route, so that nobody else learns where a learner drove.
import type { LandPack } from './land.ts';

/** The kinds of road, the greatest first. A link leads on to or off its road. */
export const roadKinds = [
  'motorway',
  'motorwayLink',
  'trunk',
  'trunkLink',
  'primary',
  'primaryLink',
  'secondary',
  'secondaryLink',
  'tertiary',
  'tertiaryLink',
  'street',
  'residential',
  'walkingSpeed',
  'service',
  'aisle',
] as const;
export type RoadKind = (typeof roadKinds)[number];

/** What stands at a point of a road. `with` and `against` say for which way along the road. */
export const marks = [
  'signals',
  'giveWayWith',
  'giveWayAgainst',
  'giveWay',
  'stopWith',
  'stopAgainst',
  'stop',
  'walkers',
  'walkersWithSignals',
  'rail',
  'hump',
  /** A road that people walk over, and the map does not say how it is marked. */
  'walkersMaybe',
  /** A roundabout so small that the map draws it as a point. */
  'smallRing',
  'busStopWith',
  'busStopAgainst',
  'busStop',
  'signalsWith',
  'signalsAgainst',
  /** A cycle way that crosses the road. */
  'cyclists',
] as const;
export type Mark = (typeof marks)[number];

/**
 * What a road is, as bits of one number. `town` is a road with houses along it, and `twoLanes` has two lanes or more for
 * each way. `oneLane` has one for each way because the map says so. Many a road has neither, and then nobody knows.
 */
export const roadFlags = {
  ...{ oneWay: 1, ring: 2, mainRoad: 4, town: 8, twoLanes: 16, motorRoad: 32, oneLane: 64 },
} as const;

/** What stands beside a road, and not on it. */
export const besides = ['camera'] as const;
export type Beside = (typeof besides)[number];

/** The file. Its lists are whole numbers with a space between them, so that it stays small. */
export interface RoadPack {
  /** Which area it is, and from which day its map is. */
  readonly area: string;
  readonly day: string;
  /** Who made the map. The app shows it where it shows the map. */
  readonly credit: string;
  /** Where the area ends: south, west, north and east, in degrees. */
  readonly bounds?: readonly [number, number, number, number];
  /** The names of the streets. The first is no name. */
  readonly names: readonly string[];
  /** Each point as steps north and east from the point before, in millionths of a degree. */
  readonly points: string;
  /** Point and mark, one pair after another. */
  readonly marks: string;
  /** Each road: its kind, flags, limit, name and number of points, and then each point as a step from the one before. */
  readonly roads: string;
  /** The middle of each car park, as steps like those of the points. */
  readonly parks: string;
  /** What stands beside the roads: its kind, and then its place as a step like those of the points. */
  readonly beside?: string;
  /**
   * The lanes of the roads that have more than one for a way: the road as a step from the one before, and then for each
   * way along it, first as it is written, how many there are and how they lie (Lanes). A way without them has four zeros.
   */
  readonly lanes?: string;
  /** Whether Trafikverket's register says where the built-up areas are. Otherwise the houses and the limits tell about where. */
  readonly knowsTowns?: boolean;
  /** The houses, the trees and the green land around the roads, for the film of a drive. */
  readonly land?: LandPack;
}

/** The numbers of a list. */
export function numbersIn(list: string): readonly number[] {
  return list === '' ? [] : list.split(' ').map(Number);
}

/** A step of a road in the way that one drives it, from a point to the next. */
export interface Step {
  readonly from: number;
  readonly to: number;
  readonly road: number;
  /** Whether it runs as the road is written, which the marks need. */
  readonly with: boolean;
  readonly length: number;
  /** In radians against the clock from the east. */
  readonly bearing: number;
}

/** The lanes of a road for one way along it. */
export interface Lanes {
  /** How many there are. */
  readonly count: number;
  /** How many of them only lead on to the road, off it or into a turn, at the right and at the left. */
  readonly right: number;
  readonly left: number;
  /** How many halves of a lane lie to the right of the line of the map. */
  readonly halves: number;
}

export interface Road {
  readonly kind: RoadKind;
  readonly oneWay: boolean;
  readonly ring: boolean;
  readonly mainRoad: boolean;
  readonly town: boolean;
  /** A road for motor vehicles (motortrafikled). */
  readonly motorRoad: boolean;
  readonly twoLanes: boolean;
  readonly oneLane: boolean;
  /** In km/h, or nothing where the map does not say. */
  readonly limit: number | undefined;
  readonly name: string;
  /** Its lanes as it is written and against that, where the map says that there is more than one. */
  readonly lanes: readonly [as: Lanes | undefined, against: Lanes | undefined];
}

/** One road out of a point, whichever way one may drive on it. */
export interface Arm {
  readonly to: number;
  readonly road: number;
  /** Whether one may drive out on it, and come in on it. */
  readonly out: boolean;
  readonly in: boolean;
  readonly bearing: number;
}

/** A place on the ground, in metres east and north of the first point of the area. */
export interface Spot {
  readonly x: number;
  readonly y: number;
}

/** A place on the earth, in degrees. */
interface Place {
  readonly north: number;
  readonly east: number;
}

/** The sides of a square in which one looks for the roads near a place, in metres. */
const square = 64;

/** The roads of an area, ready to search. All lengths are in metres. */
export class Roads {
  readonly area: string;
  readonly credit: string;
  readonly knowsTowns: boolean;
  readonly x: Float64Array;
  readonly y: Float64Array;
  readonly roads: readonly Road[];
  readonly steps: readonly Step[];
  readonly parks: readonly Spot[];
  readonly beside: readonly (Spot & { readonly kind: Beside })[];
  private readonly origin: readonly [north: number, east: number];
  private readonly metres: readonly [north: number, east: number];
  private readonly out: (number[] | undefined)[] = [];
  private readonly marked = new Map<number, Mark[]>();
  private readonly squares = new Map<number, number[]>();

  /**
   * The roads of an area, or only those near some places of it. A phone reads
   * the roads near a drive, and not those of a whole town.
   */
  constructor(pack: RoadPack, places?: readonly Place[]) {
    const within = places === undefined ? undefined : squaresOf(places);
    this.area = pack.area;
    this.credit = pack.credit;
    this.knowsTowns = pack.knowsTowns === true;
    const points = numbersIn(pack.points);
    const count = points.length / 2;
    const north = new Int32Array(count);
    const east = new Int32Array(count);
    for (let i = 0; i < count; i += 1) {
      north[i] = (north[i - 1] ?? 0) + points[2 * i]!;
      east[i] = (east[i - 1] ?? 0) + points[2 * i + 1]!;
    }
    // A degree east is shorter further north, so the middle of the places is the truest.
    const middle = places?.[places.length >> 1];
    this.origin =
      middle === undefined
        ? [(north[0] ?? 0) / 1e6, (east[0] ?? 0) / 1e6]
        : [middle.north, middle.east];
    this.metres = metresPerDegree(this.origin[0]);
    this.x = new Float64Array(count);
    this.y = new Float64Array(count);
    for (let i = 0; i < count; i += 1) {
      this.x[i] = (east[i]! / 1e6 - this.origin[1]) * this.metres[1];
      this.y[i] = (north[i]! / 1e6 - this.origin[0]) * this.metres[0];
    }
    const passes = (from: number, to: number) => {
      // A long piece may run through a square without a point in it.
      const [dn, de] = [north[to]! - north[from]!, east[to]! - east[from]!];
      const parts = Math.ceil(Math.max(Math.abs(dn), Math.abs(de)) / (areaSquare / 2));
      for (let i = 1; i <= parts; i += 1) {
        const part = i / parts;
        if (within!.has(areaKey(north[from]! + dn * part, east[from]! + de * part))) return true;
      }
      return false;
    };
    const lines = numbersIn(pack.roads);
    const lanes = lanesIn(numbersIn(pack.lanes ?? ''));
    const roads: Road[] = [];
    const steps: Step[] = [];
    const used = within === undefined ? undefined : new Uint8Array(count);
    for (let i = 0, each = 0; i < lines.length; each += 1) {
      const [kind, flags, limit, name, length] = [
        lines[i]!,
        lines[i + 1]!,
        lines[i + 2]!,
        lines[i + 3]!,
        lines[i + 4]!,
      ];
      i += 5;
      if (within !== undefined) {
        let point = lines[i]!;
        let passed = within.has(areaKey(north[point]!, east[point]!));
        for (let k = 1; k < length && !passed; k += 1) {
          const next = point + lines[i + k]!;
          passed = passes(point, next);
          point = next;
        }
        if (!passed) {
          i += length;
          continue;
        }
      }
      const road = roads.length;
      roads.push({
        kind: roadKinds[kind]!,
        oneWay: (flags & roadFlags.oneWay) > 0,
        ring: (flags & roadFlags.ring) > 0,
        mainRoad: (flags & roadFlags.mainRoad) > 0,
        town: (flags & roadFlags.town) > 0,
        motorRoad: (flags & roadFlags.motorRoad) > 0,
        twoLanes: (flags & roadFlags.twoLanes) > 0,
        oneLane: (flags & roadFlags.oneLane) > 0,
        limit: limit === 0 ? undefined : limit,
        name: pack.names[name] ?? '',
        lanes: lanes.get(each) ?? noLanes,
      });
      let point = lines[i]!;
      if (used !== undefined) used[point] = 1;
      for (let k = 1; k < length; k += 1) {
        const next = point + lines[i + k]!;
        if (used !== undefined) used[next] = 1;
        this.addStep(steps, point, next, road, true);
        if ((flags & roadFlags.oneWay) === 0) this.addStep(steps, next, point, road, false);
        point = next;
      }
      i += length;
    }
    this.roads = roads;
    this.steps = steps;
    const stands = numbersIn(pack.marks);
    for (let i = 0; i < stands.length; i += 2) {
      const point = stands[i]!;
      if (used?.[point] === 0) continue;
      const at = this.marked.get(point) ?? [];
      at.push(marks[stands[i + 1]!]!);
      this.marked.set(point, at);
    }
    this.parks = this.placesIn(numbersIn(pack.parks), within);
    const all = numbersIn(pack.beside ?? '');
    const kinds = all.filter((_, i) => i % 3 === 0);
    const where = this.placesIn(
      all.filter((_, i) => i % 3 !== 0),
      undefined,
    );
    this.beside = where.map((spot, i) => ({ ...spot, kind: besides[kinds[i]!]! }));
  }

  /** Places that are written as steps from the one before. */
  private placesIn(list: readonly number[], within: ReadonlySet<number> | undefined): Spot[] {
    const places: Spot[] = [];
    let [north, east] = [0, 0];
    for (let i = 0; i < list.length; i += 2) {
      north += list[i]!;
      east += list[i + 1]!;
      if (within?.has(areaKey(north, east)) === false) continue;
      places.push(this.placeOf(north / 1e6, east / 1e6));
    }
    return places;
  }

  /** Where a place on the earth is, in metres from the first point of the area. */
  placeOf(north: number, east: number): Spot {
    return {
      x: (east - this.origin[1]) * this.metres[1],
      y: (north - this.origin[0]) * this.metres[0],
    };
  }

  /** The steps that leave a point, in the way that one may drive. */
  from(point: number): readonly number[] {
    return this.out[point] ?? [];
  }

  /** The steps that lead to a point. */
  to(point: number): readonly number[] {
    return this.into[point] ?? [];
  }

  marksAt(point: number): readonly Mark[] {
    return this.marked.get(point) ?? [];
  }

  /** A step by its number, which the way and the other calls give. */
  step(step: number): Step {
    return this.steps[step]!;
  }

  roadOf(step: number): Road {
    return this.roads[this.steps[step]!.road]!;
  }

  /** The lanes for whoever drives a step, where the map says that there is more than one. */
  lanesOf(step: number): Lanes | undefined {
    return this.roadOf(step).lanes[this.steps[step]!.with ? 0 : 1];
  }

  /** How many lanes there are for whoever drives a step, or nothing where the map does not say. */
  laneCount(step: number): number | undefined {
    return this.lanesOf(step)?.count ?? (this.roadOf(step).oneLane ? 1 : undefined);
  }

  /** The points around the whole roundabout that a step is in, in the way that one drives, or nothing where the map does not lead around it. */
  around(step: number): readonly number[] | undefined {
    const points: number[] = [];
    let next: number | undefined = step;
    while (next !== undefined && this.step(next).from !== points[0]) {
      const { from, to } = this.step(next);
      // The map leads into another roundabout.
      if (points.includes(from)) return undefined;
      points.push(from);
      next = this.from(to).find((one) => this.roadOf(one).ring);
    }
    return next === undefined ? undefined : points;
  }

  /** Where on the earth a place of the area is, in degrees. */
  earthOf({ x, y }: Spot): Place {
    return {
      north: this.origin[0] + y / this.metres[0],
      east: this.origin[1] + x / this.metres[1],
    };
  }

  /** Where a point is, in metres from the first point of the area. */
  spot(point: number): Spot {
    return { x: this.x[point]!, y: this.y[point]! };
  }

  /** The steps that come within a distance of a place, with where on them it is the nearest. */
  near(x: number, y: number, within: number): { step: number; along: number; away: number }[] {
    const found = new Map<number, { step: number; along: number; away: number }>();
    const reach = Math.ceil(within / square);
    const [column, row] = [Math.floor(x / square), Math.floor(y / square)];
    for (let i = column - reach; i <= column + reach; i += 1) {
      for (let k = row - reach; k <= row + reach; k += 1) {
        for (const step of this.squares.get(squareKey(i, k)) ?? []) {
          if (found.has(step)) continue;
          const at = this.nearest(step, x, y);
          if (at.away <= within) found.set(step, { step, ...at });
        }
      }
    }
    return [...found.values()];
  }

  /** Every road out of a point, the learner's own included. */
  arms(point: number): readonly Arm[] {
    const arms = new Map<number, Arm>();
    for (const step of this.out[point] ?? []) {
      const { to, road, bearing } = this.steps[step]!;
      arms.set(to, { to, road, out: true, in: arms.get(to)?.in ?? false, bearing });
    }
    for (const step of this.into[point] ?? []) {
      const { from, road, bearing } = this.steps[step]!;
      const back = bearing > 0 ? bearing - Math.PI : bearing + Math.PI;
      arms.set(from, { to: from, road, out: arms.has(from), in: true, bearing: back });
    }
    return [...arms.values()];
  }

  /** Where on a step a place is the nearest, and how far away it is. */
  nearest(step: number, x: number, y: number): { along: number; away: number } {
    const { from, to, length } = this.steps[step]!;
    const [ax, ay] = [this.x[from]!, this.y[from]!];
    const [dx, dy] = [this.x[to]! - ax, this.y[to]! - ay];
    const part =
      length === 0
        ? 0
        : Math.min(Math.max(((x - ax) * dx + (y - ay) * dy) / (length * length), 0), 1);
    return { along: part * length, away: Math.hypot(x - ax - part * dx, y - ay - part * dy) };
  }

  private readonly into: (number[] | undefined)[] = [];

  private addStep(steps: Step[], from: number, to: number, road: number, along: boolean): void {
    const [dx, dy] = [this.x[to]! - this.x[from]!, this.y[to]! - this.y[from]!];
    const step = steps.length;
    const length = Math.hypot(dx, dy);
    steps.push({ from, to, road, with: along, length, bearing: Math.atan2(dy, dx) });
    (this.out[from] ??= []).push(step);
    (this.into[to] ??= []).push(step);
    // Every square that the step runs through gets it.
    const parts = Math.max(1, Math.ceil(length / (square / 2)));
    let last: number | undefined;
    for (let i = 0; i <= parts; i += 1) {
      const key = squareKey(
        Math.floor((this.x[from]! + (dx * i) / parts) / square),
        Math.floor((this.y[from]! + (dy * i) / parts) / square),
      );
      if (key === last) continue;
      last = key;
      const there = this.squares.get(key);
      if (there === undefined) this.squares.set(key, [step]);
      else if (there.at(-1) !== step) there.push(step);
    }
  }
}

const noLanes: Road['lanes'] = [undefined, undefined];

/** The lanes by the number of their road in the file. */
function lanesIn(list: readonly number[]): ReadonlyMap<number, Road['lanes']> {
  const all = new Map<number, Road['lanes']>();
  let road = 0;
  for (let i = 0; i < list.length; i += 9) {
    road += list[i]!;
    const at = (k: number): Lanes | undefined => {
      const [count, right, left, halves] = [list[k]!, list[k + 1]!, list[k + 2]!, list[k + 3]!];
      return count === 0 ? undefined : { count, right, left, halves };
    };
    all.set(road, [at(i + 1), at(i + 5)]);
  }
  return all;
}

/** The sides of a square of an area, in millionths of a degree: some 330 metres north, and half of that east. */
const areaSquare = 3000;

function areaKey(north: number, east: number): number {
  return Math.floor(north / areaSquare) * 0x20000 + Math.floor(east / areaSquare);
}

/** The squares of an area that some places are in, with those around them. */
function squaresOf(places: readonly Place[]): ReadonlySet<number> {
  const squares = new Set<number>();
  for (const { north, east } of places) {
    for (let up = -1; up <= 1; up += 1) {
      for (let right = -2; right <= 2; right += 1) {
        squares.add(areaKey(north * 1e6 + up * areaSquare, east * 1e6 + right * areaSquare));
      }
    }
  }
  return squares;
}

/** One number for a square, for areas up to a few hundred kilometres. */
function squareKey(column: number, row: number): number {
  return (column + 0x8000) * 0x10000 + (row + 0x8000);
}

/** How long a degree north and a degree east are at a latitude, in metres (WGS 84). */
function metresPerDegree(latitude: number): readonly [north: number, east: number] {
  const angle = (latitude * Math.PI) / 180;
  return [
    111_132.92 - 559.82 * Math.cos(2 * angle) + 1.175 * Math.cos(4 * angle),
    111_412.84 * Math.cos(angle) - 93.5 * Math.cos(3 * angle),
  ];
}

/** The smallest angle from one bearing to another, positive to the left. */
export function turnBetween(from: number, to: number): number {
  let turn = to - from;
  while (turn > Math.PI) turn -= 2 * Math.PI;
  while (turn < -Math.PI) turn += 2 * Math.PI;
  return turn;
}
