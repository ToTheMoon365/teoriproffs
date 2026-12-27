// The films of the introductions to crossings: everyone comes driving to the
// crossing by the rules, the learner's car too, so that one sees how one gets
// there: slow in time, look, wait and drive (SWR-APP-477). Others walk there,
// and who drives lets them pass. When the learner gives an order everyone
// stands at the line already (playback.ts).
import { crossingOf, type Crossing } from './crossing.ts';
import { scripts, type Happens, type Own, type Script } from './crossing-scripts.ts';
import { clamp, gliding } from './geometry.ts';
import { stepsOf, type CrossingIntroduction } from './introductions.ts';
import { momentsAt, perSecond, type Moment } from './playback.ts';
import { RightOfWay, type Duty } from './right-of-way.ts';
import { stepsAt, type FilmStep } from './road/film.ts';
import {
  learner,
  learnersRoad,
  roads,
  turnOf,
  type Colour,
  type Place,
  type Road,
  type RoadUser,
  type Signs,
} from './scene.ts';
import {
  meetingOf,
  speedsAlong,
  Traffic,
  type Ahead,
  type Meeting,
  type Mover,
  type Temper,
} from './traffic.ts';
import {
  stopsForWalkers,
  walkedBetween,
  Walker,
  type Crosses,
  type Walked,
  type WalkerNow,
} from './walkers.ts';
import type { Track } from './way.ts';

/** The steps in which it is worked out, in seconds. Every second one is written down, as many as in a playback. */
const step = 1 / 60;
/** No film is longer than this, in seconds, and it ends so many metres after the line. */
const longest = 40;
const goesOn = 56;
/** Who drives no faster than this stands, and slower than that nobody sees them drive, in m/s. */
const standing = 0.05;
const almost = 0.25;
/** How the learner's car brakes and gets away: softly. */
const calm: Temper = { pull: 1.7, brake: 2, bend: 2.4 };
/** How fast a foot presses the brake, and how fast it moves otherwise, in m/s³: softly, so that nothing in the picture shakes. */
const foot = { brakes: 10, moves: 4 };
/** How fast one gets away, for whoever works out whether there is time, in m/s². */
const getsAway = 1.4;
/** One begins to mind one's line so far before it, in metres. */
const minds = 34;
/**
 * Whoever waited comes to where two ways meet so long after the other one has left it, or has left
 * it so long before the other one comes, in seconds. The learner takes the time to see that it is free.
 */
const room = { after: 0.5, learner: 2.2, before: 2.5 };
/**
 * Between how many metres before the line a car comes over in its lane. It is back so many metres past the
 * line: slowly, so that it does not sway in the bend. Before a turn to the right it begins with that sooner,
 * and stays clear of the kerb round the corner.
 */
const comesOver = { from: 30, to: 14, left: [0, 10], right: [-8, 8] } as const;
/** How far to the right in the lane somebody cycles, in metres. */
const atTheEdge = -0.95;
/** The others show where they turn so far before their lines, and until they have come so far, in metres. */
const showsAt = 26;
const turned = 11;

/** Someone in the film, on the way to the crossing. */
interface Driver extends Mover {
  readonly user: RoadUser;
  readonly colour: Colour | undefined;
  /** Where it waits for others, in metres along its way. */
  readonly line: number;
  /** Where it passes those who walk over a road. */
  readonly crosses: readonly Crosses[];
}
/** Somebody whom one lets drive first, and where their ways meet. */
export interface First {
  readonly other: Driver;
  readonly meets: Meeting;
}

/** Everyone who comes to a crossing in a film, from the start to the end. The learner is the first of them. */
export class CrossingDrive {
  readonly movers: readonly Driver[];
  /** Everyone who walks there. */
  readonly walkers: readonly Walker[];
  readonly signs: Signs;
  /** Who lets whom drive first, by the signs and the rules. */
  readonly duties: readonly Duty[];
  readonly ended = 'out';
  /** Where everyone is, 30 times a second. */
  readonly frames: Moment[][] = [];
  private readonly walked: Walked[][] = [];
  private readonly own: Own;
  private readonly firsts: ReadonlyMap<Driver, readonly First[]>;
  /** For how long the learner's car has stood, in seconds. */
  private stood = 0;

  constructor({ signs, walks, own, others, walkers }: Omit<Script, 'times'>) {
    const you: RoadUser = { id: learner, kind: 'car', from: learnersRoad, to: own.to };
    const place = placeOf({ signs, walks });
    const crossing = crossingOf(place);
    const { duties, waiting } = new RightOfWay({ place, roadUsers: [you, ...others] });
    this.walkers = walkers.map((plan) => new Walker(plan, crossing));
    this.signs = signs;
    this.duties = duties;
    this.own = own;
    this.movers = waiting.map(({ id, kind, user, way, size, line }, index): Driver => {
      const comer = others[index - 1];
      const { before, speed } = comer ?? own;
      const slow = { from: line - own.slow.from, to: line, most: own.slow.speed };
      return {
        id,
        kind,
        user,
        colour: comer?.colour,
        way,
        size,
        line,
        crosses: crossesOf(crossing, user, way),
        allowed: speedsAlong(way, kind, speed, comer === undefined ? slow : undefined),
        ...(comer === undefined && { temper: calm }),
        at: line - before - size.front,
        speed,
        pull: 0,
        gone: false,
      };
    });
    const { movers } = this;
    this.firsts = new Map(
      movers.map((one) => [
        one,
        duties
          .filter(({ who }) => who === one.id)
          .map(({ to }) => {
            const other = movers.find(({ id }) => id === to)!;
            return { other, meets: meetingOf(one, other, one.line)! };
          }),
      ]),
    );
    this.drive();
  }

  /** How long it is, in seconds. */
  get seconds(): number {
    return (this.frames.length - 1) / perSecond;
  }

  /** Whom the learner lets drive first. */
  get first(): readonly First[] {
    return this.firsts.get(this.movers[0]!)!;
  }

  /** Where the learner's car stands when it waits, in metres along its way: at its line, or before those who walk over the road. */
  get waitsAt(): number {
    const [you] = this.movers;
    const [index] = this.frames.flatMap(([own], at) => (own!.speed < almost ? [at] : []));
    const nose = index === undefined ? 0 : this.frames[index]![0]!.at + you!.size.front;
    const places = [you!.line, ...you!.crosses.map(({ stops }) => stops)];
    return places.reduce((best, one) =>
      Math.abs(one - nose) < Math.abs(best - nose) ? one : best,
    );
  }

  /** The way of the learner's car, with where it keeps in its lane. */
  get course(): Track {
    const { way } = this.movers[0]!;
    return {
      length: way.length,
      at: (metres) => {
        const place = way.at(metres);
        const { aside } = this.keepsAt(0, metres);
        const { x, y, angle } = place;
        return { ...place, x: x - Math.sin(angle) * aside, y: y + Math.cos(angle) * aside };
      },
    };
  }

  /** Everyone gives way in time, so nobody uses the horn. */
  horns(): string[] {
    return [];
  }

  /** Where everyone was so many seconds into it. */
  shotAt(seconds: number): {
    readonly moments: readonly Moment[];
    readonly walkers: readonly WalkerNow[];
  } {
    const { walked } = this;
    const at = clamp(seconds * perSecond, 0, walked.length - 1);
    const index = Math.min(Math.floor(at), Math.max(walked.length - 2, 0));
    const [from, to] = [walked[index]!, walked[index + 1] ?? walked[index]!];
    return {
      moments: momentsAt(this, seconds).map((moment, who) => ({
        ...moment,
        ...this.keepsAt(who, moment.at),
      })),
      walkers: this.walkers.map((walker, who) =>
        walker.seen(walkedBetween(from[who]!, to[who]!, at - index)),
      ),
    };
  }

  /** How far to the left of the middle of its lane somebody keeps, and how much farther for each metre. */
  private keepsAt(index: number, at: number): { readonly aside: number; readonly slant: number } {
    const { line, kind } = this.movers[index]!;
    if (kind === 'bike') return { aside: atTheEdge, slant: 0 };
    const { keeps } = this.own;
    if (index > 0 || keeps === undefined) return { aside: 0, slant: 0 };
    const asideAt = (metres: number): number => {
      const over = gliding((metres - line + comesOver.from) / (comesOver.from - comesOver.to));
      const [leaves, back] = comesOver[keeps > 0 ? 'left' : 'right'];
      return keeps * over * (1 - gliding((metres - line - leaves) / (back - leaves)));
    };
    return { aside: asideAt(at), slant: asideAt(at + 0.5) - asideAt(at - 0.5) };
  }

  private drive(): void {
    const { movers, walkers } = this;
    const [you] = movers;
    const drivers = movers.map((mover) => ({ mover, crosses: mover.crosses }));
    const feet = new Map<Driver, number>();
    const traffic = new Traffic<Driver>(movers, {
      heeds: (driver) => [
        ...this.lineOf(driver),
        ...stopsForWalkers({ mover: driver, crosses: driver.crosses }, walkers),
      ],
      foot: (driver, wanted) => {
        const last = feet.get(driver) ?? 0;
        const brakes = wanted < Math.min(last, 0);
        const pull =
          last +
          clamp(wanted - last, -(brakes ? foot.brakes : foot.moves) * step, foot.moves * step);
        feet.set(driver, driver.speed > 0 ? pull : Math.max(pull, 0));
        return pull;
      },
    });
    this.write();
    for (let count = 1; count * step < longest && you!.at < you!.line + goesOn; count += 1) {
      for (const walker of walkers) walker.step(step, drivers);
      traffic.step(step);
      if (you!.speed < standing) this.stood += step;
      if (count % 2 === 0) this.write();
    }
  }

  private write(): void {
    this.walked.push(this.walkers.map(({ at, speed }) => ({ at, speed })));
    this.frames.push(
      this.movers.map(({ id, at, speed, pull, gone, user, line, size }) => {
        const shows = line - (id === learner ? (this.own.shows ?? 0) : showsAt);
        const turns = at + size.front > shows && at < line + turned;
        return { at, speed, pull, gone, signal: turns ? turnOf(user) : 'straight' };
      }),
    );
  }

  /** The line of somebody who has to wait there. */
  private lineOf(driver: Driver): Ahead[] {
    const { at, size, line, id } = driver;
    const gap = line - at - size.front;
    if (gap < -0.3 || gap > minds) return [];
    const stays = id === learner && this.stood < (this.own.stays ?? 0);
    if (!stays && this.firsts.get(driver)!.every((first) => isFree(driver, first))) return [];
    return [{ gap: Math.max(gap, 0.02), speed: 0 }];
  }
}

/** The crossing of a film, in which one walks over every road or over none. */
const placeOf = ({ signs, walks }: Pick<Script, 'signs' | 'walks'>): Place => ({
  signs,
  turned: 0,
  ...(walks && { walks: roads }),
});

/** Where somebody passes those who walk: on the road that they come on, and on the one that they leave by. */
function crossesOf(
  { walks, stopsAt, zebra, lane, on }: Crossing,
  { from, to }: RoadUser,
  way: Mover['way'],
): Crosses[] {
  const place = (road: Road, side: 1 | -1, stops: number, clear: number): Crosses[] =>
    walks.includes(road)
      ? [
          {
            road,
            side,
            stops: way.near(...on(road, stops, side * lane)).at,
            clear: way.near(...on(road, clear, side * lane)).at,
          },
        ]
      : [];
  return [
    ...place(from, 1, stopsAt.in, zebra.from - 0.2),
    ...place(to, -1, stopsAt.out, zebra.to + 0.2),
  ];
}

/** How long somebody needs for so many metres from now on, in seconds, when it gets away at once. */
function timeFor({ speed }: Driver, metres: number): number {
  if (metres <= 0) return 0;
  return (Math.sqrt(speed * speed + 2 * getsAway * metres) - speed) / getsAway;
}

/** Whether somebody may drive on, because the other one has left the place where their ways meet by then, or comes there long after. */
function isFree(driver: Driver, { other, meets }: First): boolean {
  const pace = Math.max(other.speed, 1);
  const left = meets.otherTo + other.size.rear - other.at;
  if (other.gone || left <= 0) return true;
  const reaches = timeFor(driver, meets.from - driver.size.front - driver.at);
  const after = driver.id === learner ? room.learner : room.after;
  if (left / pace + after < reaches) return true;
  const metres = meets.otherFrom - other.size.front - other.at;
  // Whoever stands there may drive on at any time.
  const comes = Math.min(metres / pace, timeFor(other, metres));
  return comes > timeFor(driver, meets.to + driver.size.rear - driver.at) + room.before;
}

/** When everything happens to the learner's car in a drive. */
function happensIn({ movers, frames }: CrossingDrive): Happens {
  const { line, size } = movers[0]!;
  const past = (metres: number): number => {
    const index = frames.findIndex(([you]) => you!.at + size.front - line >= metres);
    return (index < 0 ? frames.length - 1 : index) / perSecond;
  };
  const still = frames.flatMap(([you], index) => (you!.speed < almost ? [index] : []));
  const [stands = 0, goes = 0] = [still[0], still.at(-1)].map((index) =>
    index === undefined ? past(0) : index / perSecond,
  );
  return { before: (metres) => past(-metres), past, stands, goes };
}

export class CrossingFilm {
  readonly introduction: CrossingIntroduction;
  /** The whole drive, from its start to its end. */
  readonly drive: CrossingDrive;
  readonly steps: readonly FilmStep[];
  /** When the learner's car drives on from its line, in seconds, or 0 when it never waits there. */
  readonly goes: number;

  constructor(introduction: CrossingIntroduction) {
    const { times, ...script } = scripts[introduction];
    const drive = new CrossingDrive(script);
    const when = happensIn(drive);
    this.introduction = introduction;
    this.drive = drive;
    this.goes = when.goes > when.stands ? when.goes : 0;
    this.steps = stepsAt(stepsOf(introduction), [0, ...times(when)]);
  }

  /** When its last step ends, in seconds of its drive. */
  get seconds(): number {
    return this.steps.at(-1)!.to;
  }
}

/** The crossing in which a film is. */
export const placeInFilm = (introduction: CrossingIntroduction): Place =>
  placeOf(scripts[introduction]);
