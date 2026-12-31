// How far to the side of the line of the map the car drove, second by second
// (EP-024). The places of a phone wander some metres to and fro. The gyroscope
// knows every small move of the car to the side, but not where the car was from
// the start. The two are woven into one path, forwards and then backwards over
// the drive, so that each second knows of what came after it (a Kalman filter
// and the smoother of Bryson and Frazier).
import type { Moment, Run } from './match.ts';
import { turnBetween, type Roads } from './pack.ts';
import type { Turning } from './turning.ts';

/** Where the car was beside the line of its road at a moment. */
export interface Beside {
  readonly at: number;
  /** In metres from the start of the way. */
  readonly along: number;
  readonly speed: number;
  /** How far to the left of the line, in metres. */
  readonly left: number;
}

const metres = {
  /** The corners of the map are cut over so many metres before and after. */
  soft: 12,
  /** The bearing of the road is that between two places so far before and after. */
  bearing: 6,
  /** The place on the line that is the nearest one is looked for so far before and after. */
  near: 25,
  /** The line goes on so far before and after the piece that it is drawn for. */
  beyond: 60,
} as const;

/** The line of a piece of the way, metre by metre, bent softly through the corners of the map. */
export class Line {
  private readonly from: number;
  private readonly x: Float64Array;
  private readonly y: Float64Array;

  constructor(roads: Roads, way: Run, from: number, to: number) {
    const corners = cornersOf(roads, way, from - metres.beyond, to + metres.beyond);
    this.from = corners[0]!.along;
    this.x = softened(bent(corners, 'x'));
    this.y = softened(bent(corners, 'y'));
  }

  /** Which way the road goes there, in radians against the clock from the east. */
  bearing(along: number): number {
    const last = this.x.length - 1;
    const here = Math.round(along - this.from);
    const before = Math.min(Math.max(here - metres.bearing, 0), last - 1);
    const after = Math.max(Math.min(here + metres.bearing, last), before + 1);
    return Math.atan2(this.y[after]! - this.y[before]!, this.x[after]! - this.x[before]!);
  }

  /** Where a place of the phone lies beside the line. */
  beside({ at, along, speed, heard }: Moment): Beside | undefined {
    if (heard === undefined) return undefined;
    const about = Math.round(along - this.from);
    let [best, least] = [-1, Infinity];
    const last = Math.min(about + metres.near, this.x.length - 1);
    for (let i = Math.max(about - metres.near, 0); i <= last; i += 1) {
      const apart = (this.x[i]! - heard.x) ** 2 + (this.y[i]! - heard.y) ** 2;
      if (apart < least) [best, least] = [i, apart];
    }
    if (best < 0) return undefined;
    const bearing = this.bearing(best + this.from);
    const left =
      (heard.y - this.y[best]!) * Math.cos(bearing) - (heard.x - this.x[best]!) * Math.sin(bearing);
    return { at, along: best + this.from, speed, left };
  }
}

export interface Corner {
  readonly along: number;
  readonly x: number;
  readonly y: number;
}

function cornersOf(roads: Roads, way: Run, from: number, to: number): readonly Corner[] {
  const corners: Corner[] = [];
  const add = (point: number, along: number) => {
    const isNew = corners.length === 0 || along - corners.at(-1)!.along >= 0.5;
    if (isNew) corners.push({ along, ...roads.spot(point) });
  };
  way.steps.forEach((step, i) => {
    if (way.starts[i + 1]! < from || way.starts[i]! > to) return;
    if (corners.length === 0) add(roads.step(step).from, way.starts[i]!);
    add(roads.step(step).to, way.starts[i + 1]!);
  });
  return corners;
}

/** One side of the line for every metre, as a soft curve through its corners. */
export function bent(corners: readonly Corner[], of: 'x' | 'y'): Float64Array {
  const slopes = corners.map((corner, i) => {
    const [before, after] = [corners[i - 1] ?? corner, corners[i + 1] ?? corner];
    const [back, ahead] = [corner.along - before.along, after.along - corner.along];
    const [came, goes] = [
      back === 0 ? 0 : (corner[of] - before[of]) / back,
      ahead === 0 ? 0 : (after[of] - corner[of]) / ahead,
    ];
    if (back === 0 || ahead === 0) return came + goes;
    return (came * ahead + goes * back) / (back + ahead);
  });
  const start = corners[0]!.along;
  const line = new Float64Array(Math.floor(corners.at(-1)!.along - start) + 1);
  let i = 0;
  for (let metre = 0; metre < line.length; metre += 1) {
    while (i < corners.length - 2 && corners[i + 1]!.along <= start + metre) i += 1;
    const [here, next] = [corners[i]!, corners[i + 1] ?? corners[i]!];
    const long = Math.max(next.along - here.along, 0.5);
    const part = Math.min((start + metre - here.along) / long, 1);
    const [square, cube] = [part ** 2, part ** 3];
    line[metre] =
      (2 * cube - 3 * square + 1) * here[of] +
      (cube - 2 * square + part) * long * slopes[i]! +
      (3 * square - 2 * cube) * next[of] +
      (cube - square) * long * (slopes[i + 1] ?? 0);
  }
  return line;
}

/** The mean of the metres around each one, twice, so that no corner is left. */
function softened(line: Float64Array): Float64Array {
  let soft = line;
  for (let time = 0; time < 2; time += 1) {
    const sums = new Float64Array(soft.length + 1);
    soft.forEach((value, i) => {
      sums[i + 1] = sums[i]! + value;
    });
    soft = soft.map((_, i) => {
      const reach = Math.min(metres.soft, i, soft.length - 1 - i);
      return (sums[i + reach + 1]! - sums[i - reach]!) / (2 * reach + 1);
    });
  }
  return soft;
}

/** How far the car went between two seconds. */
interface Move {
  readonly lasted: number;
  /** Along the road, and to the left of it by what the gyroscope felt, in metres. */
  readonly far: number;
  readonly left: number;
}

const seconds = {
  /** A longer gap between two places than this ends a path. */
  gap: 3,
  /** The turning is held against the road so often. */
  each: 0.2,
} as const;

/** The places in the parts where one knows how the car moved from each one to the next, with those moves. */
function partsOf(
  line: Line,
  places: readonly Beside[],
  turning: Turning,
): readonly { readonly places: readonly Beside[]; readonly moves: readonly Move[] }[] {
  const parts: { places: Beside[]; moves: Move[] }[] = [];
  // How the car lies against the road: how far it has turned, less how far the road has.
  let [last, road] = [0, 0];
  for (const there of places) {
    const part = parts.at(-1);
    const here = part?.places.at(-1);
    const lasted = here === undefined ? Infinity : there.at - here.at;
    let left: number | undefined = lasted > seconds.gap ? undefined : 0;
    const times = left === undefined ? 0 : Math.max(Math.round(lasted / seconds.each), 1);
    for (let k = 0; k < times && left !== undefined; k += 1) {
      const share = (k + 0.5) / times;
      const turned = turning(here!.at + share * lasted);
      const bearing = line.bearing(here!.along + share * (there.along - here!.along));
      road += turnBetween(last, bearing);
      last = bearing;
      const speed = here!.speed + share * (there.speed - here!.speed);
      left = turned === undefined ? undefined : left + (turned - road) * speed * (lasted / times);
    }
    if (left === undefined) {
      parts.push({ places: [there], moves: [] });
      last = line.bearing(there.along);
      road = turning(there.at) ?? 0;
    } else {
      part!.places.push(there);
      part!.moves.push({ lasted, far: ((here!.speed + there.speed) / 2) * lasted, left });
    }
  }
  return parts;
}

/** How good the places of a phone are: how wrong each one is by itself, and how much the error of all of them walks in a second, in metres. */
const phones = [
  { place: 0.12, walks: 0.1 },
  { place: 0.25, walks: 0.22 },
  { place: 0.4, walks: 0.45 },
  { place: 0.9, walks: 0.8 },
] as const;
type Phone = (typeof phones)[number];

const unsure = {
  /** How far off the car and the phone may be at the start, in metres, and the heading, in radians. */
  start: 5,
  phone: 3,
  heading: 0.1,
  /** A place so far from the line has gone astray, in metres, for no road is so wide. */
  astray: 16,
  /** How much of the phone's error is left after a second, */
  stays: 0.985,
  /** and how much the car goes to the side, in metres, and turns, in radians, in a second without that anybody felt it. */
  side: 0.05,
  turn: 0.0012,
} as const;

/** Where the car was at a second, and how far to the left of that the phone said that it was. */
export interface Woven extends Beside {
  readonly off: number;
}

/** The paths of the car from its places and how it turned, as the kind of phone that fits them the best would have them. */
export function pathsOf(
  line: Line,
  places: readonly Beside[],
  turning: Turning,
): readonly (readonly Woven[])[] {
  return partsOf(line, places, turning).map((part) => {
    const each = phones.map((phone) => forwards(part.places, part.moves, phone));
    const { all } = each.reduce((best, one) => (one.fits > best.fits ? one : best));
    const lefts = backwards(all);
    return part.places.map((place, i) => ({
      ...place,
      left: lefts[i]!,
      off: place.left - lefts[i]!,
    }));
  });
}

/** What is known at a second from all before it: the car beside the line, its heading and the error of the phone, and how unsure each is with the others. */
interface Second {
  readonly known: readonly [car: number, heading: number, phone: number];
  readonly unsure: readonly [
    cc: number,
    ch: number,
    cp: number,
    hh: number,
    hp: number,
    pp: number,
  ];
  /** What the place of this second changed: how much each took of it, and how far off it was by how unsure. */
  readonly took: readonly [car: number, heading: number, phone: number];
  readonly off: number;
  /** How far the car had gone since the second before, and how much was left of the phone's error. */
  readonly far: number;
  readonly stays: number;
}

/** Whether a place says nothing of the car, as under a bridge or between high houses. */
const isAstray = ({ left }: Beside): boolean => Math.abs(left) > unsure.astray;

function forwards(
  places: readonly Beside[],
  moves: readonly Move[],
  phone: Phone,
): { readonly all: readonly Second[]; readonly fits: number } {
  const all: Second[] = [];
  let fits = 0;
  let [car, heading, error] = [isAstray(places[0]!) ? 0 : places[0]!.left, 0, 0];
  let [cc, ch, cp] = [unsure.start ** 2, 0, 0];
  let [hh, hp, pp] = [unsure.heading ** 2, 0, unsure.phone ** 2];
  places.forEach((place, i) => {
    const { far, left: moved, lasted } = moves[i - 1] ?? { far: 0, left: 0, lasted: 0 };
    const stays = unsure.stays ** lasted;
    const turns = unsure.turn ** 2 * lasted;
    car += moved + far * heading;
    error *= stays;
    cc += 2 * far * ch + far ** 2 * hh + unsure.side ** 2 * lasted + (far ** 2 * turns) / 3;
    ch += far * hh + (far * turns) / 2;
    cp = stays * (cp + far * hp);
    hh += turns;
    hp *= stays;
    pp = stays ** 2 * pp + phone.walks ** 2 * lasted;

    // What the place of this second says, and it counts less the further off it is.
    const off = place.left - car - error;
    const spread = cc + 2 * cp + pp + phone.place ** 2;
    const isLost = isAstray(place);
    if (i > 5 && !isLost) {
      fits -= Math.log(spread) / 2 + 3 * Math.log(1 + off ** 2 / (5 * spread));
    }
    const near = Math.min(1, (3 * Math.sqrt(spread)) / Math.max(Math.abs(off), 1e-9));
    const counts = isLost ? 0 : near / spread;
    const took = [(cc + cp) * counts, (ch + hp) * counts, (cp + pp) * counts] as const;
    const told = [cc + cp, ch + hp, cp + pp] as const;
    car += took[0] * off;
    heading += took[1] * off;
    error += took[2] * off;
    [cc, ch, cp] = [cc - took[0] * told[0], ch - took[0] * told[1], cp - took[0] * told[2]];
    [hh, hp, pp] = [hh - took[1] * told[1], hp - took[1] * told[2], pp - took[2] * told[2]];
    all.push({
      known: [car, heading, error],
      unsure: [cc, ch, cp, hh, hp, pp],
      took,
      off: off * counts,
      far,
      stays,
    });
  });
  return { all, fits };
}

/** How far to the left of the line the car was each second, now that all that came after is known too. */
function backwards(all: readonly Second[]): readonly number[] {
  const lefts = new Array<number>(all.length);
  // What the seconds after this one say of the car, the heading and the phone.
  let [car, heading, phone] = [0, 0, 0];
  for (let i = all.length - 1; i >= 0; i -= 1) {
    const {
      known,
      unsure: [cc, ch, cp],
      took,
      off,
      far,
      stays,
    } = all[i]!;
    lefts[i] = known[0] + cc * car + ch * heading + cp * phone;
    const told = off - (took[0] * car + took[1] * heading + took[2] * phone);
    [car, phone] = [car + told, (phone + told) * stays];
    heading += far * car;
  }
  return lefts;
}
