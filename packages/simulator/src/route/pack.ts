// The roads of an area in a file that a phone can hold. The phone gets the map
// and keeps the route, so that nobody else learns where a learner drove.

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
] as const;
export type Mark = (typeof marks)[number];

/** What a road is, as bits of one number. */
export const roadFlags = { oneWay: 1, ring: 2, mainRoad: 4 } as const;

/** The file. Its lists are whole numbers with a space between them, so that it stays small. */
export interface RoadPack {
  /** Which area it is, and from which day its map is. */
  readonly area: string;
  readonly day: string;
  /** Who made the map. The app shows it where it shows the map. */
  readonly credit: string;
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

export interface Road {
  readonly kind: RoadKind;
  readonly oneWay: boolean;
  readonly ring: boolean;
  readonly mainRoad: boolean;
  /** In km/h, or nothing where the map does not say. */
  readonly limit: number | undefined;
  readonly name: string;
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

/** The sides of a square in which one looks for the roads near a place, in metres. */
const square = 64;

/** The roads of an area, ready to search. All lengths are in metres. */
export class Roads {
  readonly area: string;
  readonly credit: string;
  readonly x: Float64Array;
  readonly y: Float64Array;
  readonly roads: readonly Road[];
  readonly steps: readonly Step[];
  readonly parks: readonly Spot[];
  private readonly origin: readonly [north: number, east: number];
  private readonly metres: readonly [north: number, east: number];
  private readonly out: (number[] | undefined)[] = [];
  private readonly marked = new Map<number, Mark[]>();
  private readonly squares = new Map<number, number[]>();

  constructor(pack: RoadPack) {
    this.area = pack.area;
    this.credit = pack.credit;
    const points = numbersIn(pack.points);
    const count = points.length / 2;
    const north = new Float64Array(count);
    const east = new Float64Array(count);
    let [n, e] = [0, 0];
    for (let i = 0; i < count; i += 1) {
      n += points[2 * i]!;
      e += points[2 * i + 1]!;
      north[i] = n / 1e6;
      east[i] = e / 1e6;
    }
    this.origin = [north[0] ?? 0, east[0] ?? 0];
    this.metres = metresPerDegree(this.origin[0]);
    this.x = new Float64Array(count);
    this.y = new Float64Array(count);
    for (let i = 0; i < count; i += 1) {
      const at = this.placeOf(north[i]!, east[i]!);
      this.x[i] = at.x;
      this.y[i] = at.y;
    }
    const stands = numbersIn(pack.marks);
    for (let i = 0; i < stands.length; i += 2) {
      const at = this.marked.get(stands[i]!) ?? [];
      at.push(marks[stands[i + 1]!]!);
      this.marked.set(stands[i]!, at);
    }
    const lines = numbersIn(pack.roads);
    const roads: Road[] = [];
    const steps: Step[] = [];
    for (let i = 0; i < lines.length;) {
      const [kind, flags, limit, name, length] = lines.slice(i, i + 5) as [
        number,
        number,
        number,
        number,
        number,
      ];
      i += 5;
      const road = roads.length;
      roads.push({
        kind: roadKinds[kind]!,
        oneWay: (flags & roadFlags.oneWay) > 0,
        ring: (flags & roadFlags.ring) > 0,
        mainRoad: (flags & roadFlags.mainRoad) > 0,
        limit: limit === 0 ? undefined : limit,
        name: pack.names[name] ?? '',
      });
      let point = lines[i]!;
      for (let k = 1; k < length; k += 1) {
        const next = point + lines[i + k]!;
        this.addStep(steps, point, next, road, true);
        if ((flags & roadFlags.oneWay) === 0) this.addStep(steps, next, point, road, false);
        point = next;
      }
      i += length;
    }
    this.roads = roads;
    this.steps = steps;
    const parks: Spot[] = [];
    [n, e] = [0, 0];
    const middles = numbersIn(pack.parks);
    for (let i = 0; i < middles.length; i += 2) {
      n += middles[i]!;
      e += middles[i + 1]!;
      parks.push(this.placeOf(n / 1e6, e / 1e6));
    }
    this.parks = parks;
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
  private nearest(step: number, x: number, y: number): { along: number; away: number } {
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
