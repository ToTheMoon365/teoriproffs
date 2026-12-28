// A turn to the right in a town, driven again with the looks of the learner
// (EP-024): the car goes on by itself, and it lets a cyclist go first only when
// the learner's eyes were there. A phone in the car knows where the learner
// looked, but not who was there. So the cyclist is one that the app puts where
// the learner did not look.
import { crossingOf, type Crossing } from './crossing.ts';
import { clamp, mix, type Point } from './geometry.ts';
import { chainOf, shows, type Look, type LookTarget } from './looks.ts';
import type { Moment } from './playback.ts';
import { learner, type Place, type Turn } from './scene.ts';
import { poseOf, sizes, type Figure, type Pose } from './traffic.ts';
import { Way } from './way.ts';

/** Where it is: a crossing in a town, where one cycles over the road to the right. */
export const replayPlace: Place = {
  signs: {},
  turned: 0,
  walks: ['south', 'east', 'north', 'west'],
  cycles: ['east'],
};
/** The ID of the cyclist. */
export const cyclist = 'cyclist';

/** How fast the car drives there, how fast it turns, and how fast it drives away, in m/s. */
const speeds = { comes: 7, turns: 3.7, leaves: 7.5 } as const;
/** How it gets away and brakes, in m/s², and how fast a foot moves, in m/s³. */
const calm = { pull: 1.5, brake: 1.9, foot: 5 } as const;
/** How fast the cyclist rides along the road, and round the corner and over it, in m/s: an electric bike comes up from behind. */
const rides = { along: 6.7, over: 4 } as const;
/** Where the turn begins, and where the car shows it at the latest, in metres before it. */
const turn = { begins: 9.8, shows: 15 } as const;
/** How far before the turn the drive begins, in metres. */
const starts = 58;
/** When the car comes to the turn the cyclist is so far behind it, in metres: beside it, where no mirror reaches. */
const behind = 6.6;
/** How long somebody whom the eyes have found is known to be there, in seconds. */
const known = 20;
/** So near each other the picture stops, in metres. */
const near = 0.75;
/** How far to the side of the road one rides, how far from the middle of its corner, and how far before the crossing the way of the cyclist begins, in metres. */
const [beside, round, far] = [4.9, 5, 140];
/** The steps in which it is worked out, in seconds. */
const step = 1 / 60;

/** The way of the cyclist: beside the road, round the corner to where one cycles over the other road, over it, and on. */
function wayOfCyclist({ passage, half }: Crossing): Way {
  const out = (passage.from + passage.to) / 2;
  // The middle of the corner, round which the pavement goes, and the same corner on the other side of the road.
  const middle = half + 6.5;
  const corner = [178, 160, 142, 124, 108].map((degrees): Point => {
    const angle = (degrees * Math.PI) / 180;
    return [middle + round * Math.cos(angle), -middle + round * Math.sin(angle)];
  });
  const other = corner.map(([x, y]): Point => [x, -y]).reverse();
  return new Way(
    [
      [beside, -far],
      [beside, -middle - 1],
      ...corner,
      [out - 0.5, -half - 0.9],
      [out, -half + 0.4],
      [out, half - 0.4],
      [out - 0.5, half + 0.9],
      ...other,
      [beside, middle + 1],
      [beside, far],
    ],
    0.25,
    30,
  );
}

/** What the scene shows at a moment. */
export interface ReplayShot {
  readonly seconds: number;
  /** The learner's car first, and then the cyclist, when the app has put one there. */
  readonly moments: readonly Moment[];
  readonly look: LookTarget;
  /** Whether the eyes have found the cyclist. */
  readonly found: boolean;
}

/** How it ended: the cyclist went first and the car turned, or the two came too near each other. */
export type ReplayEnd = 'turned' | 'stopped';

interface RightTurnOptions {
  /** Whether the app has put a cyclist there. */
  readonly there: boolean;
  /** How far before the turn the drive begins, in metres. */
  readonly before?: number;
  /** In a drive that was blind the car goes on as it did, because nobody was there then. */
  readonly blind?: boolean;
  /** Whether the driver shows the turn with a word (`signal`), and not by themselves when they have looked. */
  readonly asks?: boolean;
}

export class RightTurn {
  readonly place = replayPlace;
  readonly movers: readonly Figure[];
  /** All the looks so far, the last of which goes on. */
  readonly looks: { at: LookTarget; from: number; until: number }[] = [];
  /** When the turn signal came on, and when the car began to turn, in seconds. */
  signals: number | undefined;
  moves: number | undefined;
  /** Since when the eyes have found the cyclist, and when they last did, in seconds. */
  private found: number | undefined;
  private time = 0;
  ended: ReplayEnd | undefined;
  private readonly you: { at: number; speed: number; pull: number };
  private readonly bike: { at: number; speed: number; pull: number };
  /** Where the turn begins, where the car lets somebody pass who cycles over the road, and where it has gone past that, in metres along its way. */
  private readonly begins: number;
  private readonly stops: number;
  private readonly past: number;
  /** Where the cyclist rides out on the road, and is over it. */
  private readonly out: number;
  private readonly over: number;
  private readonly there: boolean;
  private readonly blind: boolean;
  private readonly asks: boolean;

  constructor({ there, before = starts, blind = false, asks = false }: RightTurnOptions) {
    const crossing = crossingOf(replayPlace);
    const own = crossing.way('south', 'east');
    const bikes = wayOfCyclist(crossing);
    const { front, rear } = sizes.car;
    const { from, to } = crossing.passage;
    this.there = there;
    this.blind = blind;
    this.asks = asks;
    this.begins = own.near(crossing.lane, -turn.begins).at;
    this.stops = own.near(from - 0.7, -crossing.lane).at - front;
    this.past = own.near(to, -crossing.lane).at + rear;
    this.out = bikes.near((from + to) / 2, -crossing.half).at;
    this.over = bikes.near((from + to) / 2, crossing.half).at;
    this.you = { at: this.begins - before, speed: speeds.comes, pull: 0 };
    this.bike = { at: 0, speed: rides.along, pull: 0 };
    // The cyclist comes to the corner as the car does, wherever the two begin.
    const alone = { ...this.you };
    let seconds = 0;
    for (; alone.at < this.begins; seconds += step) {
      this.drive(alone, { speed: this.paceAt(alone.at) }, step);
    }
    this.bike.at = far - turn.begins - behind - rides.along * seconds;
    this.movers = [
      { id: learner, kind: 'car', way: own, size: sizes.car, at: this.you.at },
      ...(there
        ? [{ id: cyclist, kind: 'bike', way: bikes, size: sizes.bike, at: this.bike.at } as const]
        : []),
    ];
  }

  get seconds(): number {
    return this.time;
  }

  /** Whether the learner knows that the cyclist is there. */
  get knows(): boolean {
    return this.found !== undefined && this.time - this.found < known;
  }

  /** How far the learner has come in the chain, or how it was when the car began to turn. */
  get chain(): ReturnType<typeof chainOf> {
    const moves = this.moves ?? Infinity;
    return chainOf(
      { side: 'right', moves: Math.min(moves, this.time + 1e-6), signals: this.signals },
      this.looks,
    );
  }

  /** How far the car is from where the turn begins, in metres. */
  get before(): number {
    return this.begins - this.you.at;
  }

  /** How far the car has come past the place where one cycles over the road, in metres. */
  get beyond(): number {
    return this.you.at - this.past;
  }

  /** Puts the turn signal on, once. */
  signal(): void {
    this.signals ??= this.time;
  }

  shot(): ReplayShot {
    const signal: Turn =
      this.signals !== undefined && this.you.at < this.past ? 'right' : 'straight';
    const moment = (one: { at: number; speed: number; pull: number }, turns: Turn): Moment => ({
      ...one,
      signal: turns,
      gone: false,
    });
    return {
      seconds: this.time,
      moments: [moment(this.you, signal), ...(this.there ? [moment(this.bike, 'straight')] : [])],
      look: this.looks.at(-1)?.at ?? 'ahead',
      found: this.knows,
    };
  }

  /** Lets time pass, while the eyes are on something. */
  advance(seconds: number, look: LookTarget): void {
    for (let left = seconds; left > 1e-9 && this.ended === undefined; left -= step) {
      this.next(Math.min(step, left), look);
    }
  }

  private next(seconds: number, look: LookTarget): void {
    this.time += seconds;
    const { time, looks, you, bike } = this;
    const last = looks.at(-1);
    if (last?.at === look) last.until = time;
    else looks.push({ at: look, from: time, until: time });

    const [car, rider] = this.poses();
    if (rider !== undefined && !this.blind && shows(look, car, [rider.x, rider.y]))
      this.found = time;

    const looked = (['mirror', 'sideRight', 'blindRight'] as const).every((one) =>
      looks.some(({ at, until, from }) => at === one && until - from > 0.2),
    );
    // The arrow comes when one has looked at everything, or at the last moment.
    if (!this.asks && (this.before < turn.shows || (looked && look === 'ahead'))) this.signal();
    if (this.before < 0) this.moves ??= time;

    this.drive(you, this.wanted(), seconds);
    if (this.there) {
      const slow = bike.at > this.out - 10 && bike.at < this.over + 3;
      this.drive(bike, { speed: slow ? rides.over : rides.along }, seconds);
    }
    if (rider !== undefined && this.gapTo(car, rider) < near) this.ended = 'stopped';
    else if (you.at > this.past + 15) this.ended = 'turned';
  }

  private poses(): readonly [Pose, Pose?] {
    const [you, bike] = this.movers;
    return bike === undefined
      ? [poseOf(you!, this.you.at)]
      : [poseOf(you!, this.you.at), poseOf(bike, this.bike.at)];
  }

  /** How fast the car wants to drive now, and where it has to stand still. */
  private wanted(): { readonly speed: number; readonly stops?: number } {
    const { you, stops, bike, over } = this;
    const speed = this.paceAt(you.at);
    const waits = this.there && this.knows && bike.at < over + 0.6 && you.at < stops + 0.3;
    return waits ? { speed, stops } : { speed };
  }

  /** How fast the car drives at a place on its way when nobody is there. It slows down softly, so that it has the speed of the turn where that begins. */
  private paceAt(at: number): number {
    if (at > this.past - 1) return speeds.leaves;
    const left = Math.max(this.begins - 2 - at, 0);
    return Math.min(speeds.comes, Math.sqrt(speeds.turns ** 2 + 2 * 1.05 * left));
  }

  private drive(
    one: { at: number; speed: number; pull: number },
    { speed, stops }: { readonly speed: number; readonly stops?: number },
    seconds: number,
  ): void {
    const gap = stops === undefined ? Infinity : Math.max(stops - one.at, 0.001);
    const most = Math.min(speed, Math.sqrt(2 * calm.brake * 0.72 * gap));
    const pull = clamp((most - one.speed) * 3.2, -calm.brake * 1.5, calm.pull);
    one.pull += clamp(pull - one.pull, -calm.foot * 2 * seconds, calm.foot * seconds);
    one.speed = Math.max(0, one.speed + one.pull * seconds);
    if (gap < 0.02 && one.speed < 0.05) one.speed = 0;
    one.at += one.speed * seconds;
  }

  /** How far it is from the side of the car to the cyclist, in metres. */
  private gapTo(car: Pose, rider: Pose): number {
    const { front, rear, half } = sizes.car;
    const [cos, sin] = [Math.cos(car.angle), Math.sin(car.angle)];
    return [-0.8, -0.3, 0.3, 0.8].reduce((least, along) => {
      const east = rider.x + Math.cos(rider.angle) * along - car.x;
      const north = rider.y + Math.sin(rider.angle) * along - car.y;
      const [ahead, left] = [east * cos + north * sin, north * cos - east * sin];
      const out = Math.hypot(
        Math.max(ahead - front, -rear - ahead, 0),
        Math.max(Math.abs(left) - half, 0),
      );
      return Math.min(least, out);
    }, Infinity);
  }
}

/** A drive that has been worked out from its start to its end, so that one can go to any moment of it. */
export class Replay {
  readonly turn: RightTurn;
  readonly shots: readonly ReplayShot[];
  readonly looks: readonly Look[];

  /** `looks` are where the eyes were, in their order. Between two of them they are on the road ahead. */
  constructor(looks: readonly Look[], options: RightTurnOptions) {
    const drive = new RightTurn(options);
    const shots = [drive.shot()];
    for (let count = 1; count < 60 * 40 && drive.ended === undefined; count += 1) {
      const now = count * step;
      const look = looks.find(({ from, until }) => now >= from && now < until);
      drive.advance(step, look?.at ?? 'ahead');
      if (count % 2 === 0) shots.push(drive.shot());
    }
    this.turn = drive;
    this.shots = shots;
    this.looks = looks;
  }

  get seconds(): number {
    return (this.shots.length - 1) / 30;
  }

  /** Where everyone was so many seconds into it. */
  at(seconds: number): ReplayShot {
    const { shots } = this;
    const at = clamp(seconds * 30, 0, shots.length - 1);
    const index = Math.min(Math.floor(at), Math.max(shots.length - 2, 0));
    const [from, to] = [shots[index]!, shots[index + 1] ?? shots[index]!];
    const part = at - index;
    return {
      ...from,
      seconds,
      moments: from.moments.map((one, who) => {
        const next = to.moments[who]!;
        return {
          ...one,
          at: mix(one.at, next.at, part),
          speed: mix(one.speed, next.speed, part),
          pull: mix(one.pull, next.pull, part),
        };
      }),
    };
  }
}
