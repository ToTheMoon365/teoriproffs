// Those who walk where two roads meet. They keep to the pavements, look to both
// sides before they step out where one walks over a road, and never do it in
// front of somebody who can no longer stop. Whoever drives there lets them pass
// (trafikförordningen 3 kap. 61 §).
import { mix, smooth, type Point } from './geometry.ts';
import { outwards, type Road } from './scene.ts';
import type { Ahead, Mover } from './traffic.ts';
import { Way, curve } from './way.ts';

/** What somebody who walks looks like. */
export const walkerLooks = ['woman', 'man', 'child'] as const;
export type WalkerLooks = (typeof walkerLooks)[number];

/** Where one walks over a road, in metres from the middle of the place and of the road. */
export interface WalkedRoad {
  readonly out: number;
  /** Half the width of the road, with the island between its two ways, and half that island. */
  readonly half: number;
  readonly island: number;
}

/** Where somebody who drives passes such a place: on the way in, 1, or on the way out, -1. */
export interface Crosses {
  readonly road: Road;
  readonly side: 1 | -1;
  /** Where its nose stops before those who walk, and where its tail is out of their way, in metres along its own way. */
  readonly stops: number;
  readonly clear: number;
}

/** A place on a pavement or on a road: how far out from the middle, and how far to the right of who drives in there, in metres. */
export type Spot = readonly [road: Road, out: number, aside: number];

/** Somebody who walks, and where they go. */
export interface WalkerPlan {
  readonly id: string;
  readonly looks: WalkerLooks;
  readonly goes: readonly Spot[];
  /** The road that they walk over, and from which of its sides: 1 is to the right of who drives in there. */
  readonly over?: { readonly road: Road; readonly from: 1 | -1 };
  /** When they step out on that road, in seconds from the start and below zero before it, or how far they have come on their way at the start, in metres. */
  readonly steps?: number;
  readonly at?: number;
  /**
   * In a drive of the learner: they stand so far before the kerb, in metres, until the learner's car has
   * so many metres left to where it stops for them on its way in or out.
   */
  readonly comes?: { readonly way: 'in' | 'out'; readonly from: number; readonly when: number };
  /** How fast they walk, in m/s, and how far to the left of the way, in metres, when they go beside somebody. */
  readonly pace?: number;
  readonly beside?: number;
}

/** Where somebody who walks has come. */
export interface Walked {
  /** How far along the way, in metres, and how fast, in m/s. */
  readonly at: number;
  readonly speed: number;
}

/** Somebody who walks, as the picture needs them. */
export interface WalkerNow extends Walked {
  readonly x: number;
  readonly y: number;
  /** Which way they go, and how far the head is turned to the left from there, in radians. */
  readonly angle: number;
  readonly head: number;
}

/** How fast one walks, in m/s, and how quickly one gets there, in m/s². */
const usual = 1.35;
const quick = 2.4;
/** One looks before one steps out, and slows down for it: from so far before the kerb, in metres, down to a share of the pace. */
const looks = { from: -3.4, turns: -2.1, until: -0.6, far: 1.05, slows: 0.55 };
/**
 * So near the kerb it is clear that somebody is about to step out, and so near the far edge of an island
 * whoever comes on the other side of it sees them come. There they stand when a car comes too fast, in metres.
 */
const about = 1.5;
const comes = 3.4;
const waitsAt = 0.45;
/** So far past the way of a car they are out of its way, in metres. */
const past = 1;
/** They do not step out when somebody would have to brake harder than this for them, in m/s². */
const hard = 3;

/** The way of somebody who walks: straight along the pavements, and round the corner from one road to the next. */
function wayOf(goes: readonly Spot[], on: (...spot: Spot) => Point): Way {
  const points = goes.flatMap((spot, index): Point[] => {
    const before = goes[index - 1];
    const here = on(...spot);
    if (before === undefined || before[0] === spot[0]) return [here];
    const [from, to] = [outwards[before[0]], outwards[spot[0]]];
    const inwards: Point = [-Math.cos(from), -Math.sin(from)];
    return curve(on(...before), inwards, here, [Math.cos(to), Math.sin(to)], 16).slice(1);
  });
  return new Way(points);
}

/** Somebody who walks through the place. */
export class Walker {
  readonly id: string;
  readonly looks: WalkerLooks;
  readonly over: WalkerPlan['over'];
  readonly comes: WalkerPlan['comes'];
  at: number;
  speed: number;
  /** Whether they still stand and wait for the learner's car to come. */
  private stands: boolean;
  private readonly way: Way;
  private readonly pace: number;
  private readonly beside: number;
  /** Where the kerb is from which they step out, in metres along the way. */
  private readonly kerb: number;
  private readonly road: WalkedRoad;

  constructor(
    { id, looks: like, goes, over, steps, at = 0, comes, pace = usual, beside = 0 }: WalkerPlan,
    { on, walked }: { readonly on: (...spot: Spot) => Point; readonly walked: WalkedRoad },
  ) {
    this.id = id;
    this.looks = like;
    this.over = over;
    this.comes = comes;
    this.pace = pace;
    this.beside = beside;
    this.way = wayOf(goes, on);
    this.road = walked;
    this.kerb =
      over === undefined
        ? Infinity
        : this.way.near(...on(over.road, walked.out, over.from * walked.half)).at;
    this.at = at;
    if (steps !== undefined) {
      this.at = this.kerb;
      const back = Math.sign(steps) / 60;
      for (let left = Math.abs(steps); left > 0; left -= 1 / 60) {
        this.at -= this.wants(this.at) * back;
      }
    }
    this.stands = comes !== undefined;
    if (comes !== undefined) this.at = this.kerb - comes.from;
    this.speed = this.stands ? 0 : this.wants(this.at);
  }

  /** The learner's car has so many metres left to where it stops for them. When it is near enough they go on. */
  sees(metres: number): void {
    if (this.comes !== undefined && metres < this.comes.when) this.stands = false;
  }

  /** Whether they have not walked out of the way of somebody who drives there yet, and no longer wait for the learner's car. */
  isOnTheWayOver(crosses: Crosses): boolean {
    return !this.stands && this.over?.road === crosses.road && this.out() < this.endsFor(crosses);
  }

  /** Whether they are on the road where somebody drives, and not on the pavement or the island beside it. */
  isOnRoadOf(crosses: Crosses): boolean {
    const { half, island } = this.road;
    const first = crosses.side === this.over?.from;
    const edge = first || island === 0 ? 0 : half + island;
    return this.isInWayOf(crosses) && this.out() > edge - waitsAt / 2;
  }

  /** So far past the kerb they are out of the way of somebody who drives there, in metres. */
  private endsFor({ side }: Crosses): number {
    const { half, island } = this.road;
    return side === this.over?.from ? half - island + past : 2 * half + past / 3;
  }

  /** How far past the kerb somebody is, in metres. Below zero they are still on the pavement. */
  private out(at = this.at): number {
    return at - this.kerb;
  }

  /** How fast they want to go where they are: slower while they look. */
  private wants(at: number): number {
    const out = this.out(at);
    const looking = smooth(looks.from, looks.turns, out) * (1 - smooth(-0.4, 0.8, out));
    return this.pace * mix(1, looks.slows, looking);
  }

  /** Whether they are on the way of somebody who drives there, or about to step out on it. */
  isInWayOf(crosses: Crosses): boolean {
    const { over } = this;
    if (over?.road !== crosses.road || this.stands) return false;
    const { half, island } = this.road;
    const out = this.out();
    // An island cuts the road in two, and then each of its ways is walked over by itself.
    const begins = crosses.side === over.from || island === 0 ? -about : half + island - comes;
    return out > begins && out < this.endsFor(crosses);
  }

  /**
   * Whether somebody comes who can no longer stop, or stands where they want to walk: on the whole
   * road, or on the way that lies before them where an island cuts it in two.
   */
  private mustWait(drivers: readonly Drives[], first: boolean): boolean {
    return drivers.some(({ mover, crosses }) =>
      crosses.some((one) => {
        if (one.road !== this.over?.road || mover.gone) return false;
        if (this.road.island > 0 && (one.side === this.over.from) !== first) return false;
        if (mover.at - mover.size.rear > one.clear) return false;
        const room = one.stops - mover.at - mover.size.front;
        return room < 0.2 ? mover.speed > 0.3 || room < -0.8 : mover.speed ** 2 > 2 * hard * room;
      }),
    );
  }

  step(seconds: number, drivers: readonly Drives[]): void {
    const out = this.out();
    const { half, island } = this.road;
    // They can stand before the kerb, and on an island before its other edge.
    const edge = [0, ...(island > 0 ? [half + island] : [])].find(
      (one) => out > one - about && out < one - waitsAt / 2,
    );
    const stops = edge !== undefined && this.mustWait(drivers, edge === 0);
    const goes = this.stands ? 0 : this.wants(this.at);
    const most = stops ? Math.max(0, edge - out - waitsAt) * 1.6 : goes;
    const change = quick * seconds;
    this.speed = Math.max(this.speed - 2 * change, Math.min(this.speed + change, most));
    this.at += this.speed * seconds;
  }

  /** Where the picture has them, so far along their way. */
  seen({ at, speed }: Walked = this): WalkerNow {
    const { x, y, angle } = this.way.at(at);
    const { beside } = this;
    return {
      at,
      speed,
      angle,
      x: x - Math.sin(angle) * beside,
      y: y + Math.cos(angle) * beside,
      head: this.headAt(this.out(at)),
    };
  }

  /** Where they look: first to the left, then to the right, and on the road at those who wait for them. */
  private headAt(out: number): number {
    const { from, turns, until, far } = looks;
    const { half } = this.road;
    const left = smooth(from, from + 0.5, out) * (1 - smooth(turns - 0.2, turns + 0.5, out));
    const right = smooth(turns - 0.2, turns + 0.5, out) * (1 - smooth(until, until + 0.7, out));
    const thanks = smooth(0.3, 1.1, out) * (1 - smooth(half - 0.8, half + 0.2, out));
    return far * (left - right) + 0.62 * thanks;
  }
}

/** Somebody who drives, and where they pass those who walk. */
export interface Drives {
  readonly mover: Mover;
  readonly crosses: readonly Crosses[];
}

/** Where somebody was between two moments that are written down. */
export const walkedBetween = (from: Walked, to: Walked, part: number): Walked => ({
  at: mix(from.at, to.at, part),
  speed: mix(from.speed, to.speed, part),
});

/** What somebody who drives has to stop for: those who walk over the road ahead, or are about to. */
export function stopsForWalkers(
  { mover, crosses }: Drives,
  walkers: readonly Walker[],
): readonly Ahead[] {
  return crosses.flatMap((one): Ahead[] => {
    const gap = one.stops - mover.at - mover.size.front;
    if (gap < -0.3 || gap > 45 || !walkers.some((walker) => walker.isInWayOf(one))) return [];
    return [{ gap: Math.max(gap, 0.02), speed: 0 }];
  });
}
