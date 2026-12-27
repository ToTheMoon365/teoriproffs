// The films of the introductions to crossings: everyone comes driving to the
// crossing by the rules, the learner's car too, so that one sees how one gets
// there: slow in time, look, wait and drive (SWR-APP-477). When the learner
// gives an order everyone stands at the line already (playback.ts).
import { clamp, gliding } from './geometry.ts';
import { stepsOf, type CrossingIntroduction } from './introductions.ts';
import { momentsAt, perSecond, type Moment } from './playback.ts';
import { RightOfWay, type Duty } from './right-of-way.ts';
import { stepsAt, type FilmStep } from './road/film.ts';
import {
  learner,
  learnersRoad,
  turnOf,
  type Colour,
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
import type { Track } from './way.ts';

/** Somebody who comes to the crossing. */
interface Comer extends RoadUser {
  readonly colour?: Colour;
  /** How far its nose is from its line when the film begins, in metres, and how fast it drives, in m/s. */
  readonly before: number;
  readonly speed: number;
}

/** The learner's own way through the crossing, in metres before the line and in m/s. */
interface Own {
  readonly to: Road;
  readonly before: number;
  readonly speed: number;
  /** From how far before its line it drives slowly, and how fast then. */
  readonly slow: { readonly from: number; readonly speed: number };
  /** How far to the left it keeps in its lane before it turns, in metres. */
  readonly keeps?: number;
  /** How far before the line it shows where it turns. */
  readonly shows?: number;
  /** For how long it stands at its line at least, to look both ways, in seconds. */
  readonly stays?: number;
}

interface Script {
  readonly signs: Signs;
  readonly own: Own;
  readonly others: readonly Comer[];
  /** When each step but the first begins, and when the last one ends, in seconds of the drive. */
  readonly times: (when: Happens) => readonly number[];
}

/** When everything happens to the learner's car, in seconds. */
interface Happens {
  /** When its nose is so many metres before its line. */
  readonly before: (metres: number) => number;
  /** When it has come to its line and stands there, and when it drives on. Who has nobody to wait for never stands. */
  readonly stands: number;
  readonly goes: number;
  /** When its nose is so many metres past its line. */
  readonly past: (metres: number) => number;
}

const mainRoad = {
  along: { south: 'B4', north: 'B4', east: 'B1', west: 'B1' },
  cross: { south: 'B1', north: 'B1', east: 'B4', west: 'B4' },
  stop: { south: 'B2', north: 'B2', east: 'B4', west: 'B4' },
} as const satisfies Record<string, Signs>;

/**
 * Everyone drives as fast as one does in a street, and the film shows it at that
 * pace (SWR-APP-469). So each step has as much to drive as it takes to hear
 * its words: a way to the crossing that is long enough, and traffic for as long
 * as the learner's car stands there.
 */
const scripts: Readonly<Record<CrossingIntroduction, Script>> = {
  // One comes from the right and drives first. The one from the left has the learner to its right, and waits.
  yieldToRight: {
    signs: {},
    own: { to: 'north', before: 60, speed: 8.6, slow: { from: 17, speed: 4.6 }, stays: 3 },
    others: [
      { id: 'taxi', kind: 'taxi', from: 'east', to: 'west', before: 128, speed: 8.2 },
      { id: 'red', kind: 'car', colour: 'red', from: 'west', to: 'east', before: 130, speed: 8 },
    ],
    times: ({ before, past, stands, goes }) => [
      before(31),
      before(8),
      stands + 2.2,
      goes - 0.3,
      past(20),
    ],
  },
  // Three on the main road drive first, from both sides.
  giveWay: {
    signs: mainRoad.cross,
    own: { to: 'north', before: 62, speed: 9, slow: { from: 15, speed: 4.6 }, stays: 11.1 },
    others: [
      { id: 'truck', kind: 'truck', from: 'west', to: 'east', before: 106, speed: 10.5 },
      {
        id: 'white',
        kind: 'car',
        colour: 'white',
        from: 'west',
        to: 'east',
        before: 172,
        speed: 11.5,
      },
      {
        id: 'silver',
        kind: 'car',
        colour: 'silver',
        from: 'east',
        to: 'west',
        before: 200,
        speed: 11.5,
      },
    ],
    times: ({ before, past, stands, goes }) => [
      before(27.5),
      before(4),
      stands + 3,
      goes - 0.3,
      past(20),
    ],
  },
  // It stands still at the line, also before anybody comes, and drives on when both sides are free.
  stopAtLine: {
    signs: mainRoad.stop,
    own: { to: 'north', before: 62, speed: 9, slow: { from: 15, speed: 4.6 }, stays: 7.6 },
    others: [
      {
        id: 'white',
        kind: 'car',
        colour: 'white',
        from: 'west',
        to: 'east',
        before: 133,
        speed: 11.5,
      },
      { id: 'taxi', kind: 'taxi', from: 'east', to: 'west', before: 163, speed: 11.5 },
    ],
    times: ({ before, past, stands, goes }) => [before(27.5), stands + 0.4, goes - 0.3, past(20)],
  },
  // The learner drives first, and sees that the others slow down and wait.
  onMainRoad: {
    signs: mainRoad.along,
    own: { to: 'north', before: 96, speed: 10.5, slow: { from: 30, speed: 9 } },
    others: [
      { id: 'taxi', kind: 'taxi', from: 'east', to: 'west', before: 62, speed: 8 },
      { id: 'green', kind: 'car', colour: 'green', from: 'west', to: 'east', before: 74, speed: 8 },
    ],
    times: ({ before, past }) => [before(59), before(20), past(16), past(54)],
  },
  // Two come towards the learner, and there is no room between them.
  turnLeft: {
    signs: {},
    own: {
      to: 'west',
      before: 96,
      speed: 7.6,
      slow: { from: 17, speed: 4.6 },
      keeps: 0.34,
      shows: 30,
    },
    others: [
      { id: 'truck', kind: 'truck', from: 'north', to: 'south', before: 122, speed: 8.4 },
      {
        id: 'red',
        kind: 'car',
        colour: 'red',
        from: 'north',
        to: 'south',
        before: 148,
        speed: 8.4,
      },
      { id: 'taxi', kind: 'taxi', from: 'north', to: 'south', before: 176, speed: 8.4 },
    ],
    times: ({ before, past, stands, goes }) => [
      before(30),
      before(7),
      stands + 2.4,
      goes - 0.3,
      past(20),
    ],
  },
  // Somebody cycles ahead, straight on. The learner stays behind, and turns when the bike has gone by.
  turnRight: {
    signs: {},
    own: {
      to: 'east',
      before: 96,
      speed: 7.6,
      slow: { from: 18, speed: 3.6 },
      keeps: -0.35,
      shows: 30,
    },
    others: [{ id: 'bike', kind: 'bike', from: 'south', to: 'north', before: 56, speed: 4.6 }],
    times: ({ before, past }) => [before(30), before(6), past(24)],
  },
};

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
/** Between how many metres before the line a car comes over in its lane, and how many after it it is back. */
const comesOver = { from: 30, to: 14, back: 4 };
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
}
/** Somebody whom one lets drive first, and where their ways meet. */
export interface First {
  readonly other: Driver;
  readonly meets: Meeting;
}

/** Everyone who comes to a crossing in a film, from the start to the end. The learner is the first of them. */
export class CrossingDrive {
  readonly movers: readonly Driver[];
  readonly signs: Signs;
  /** Who lets whom drive first, by the signs and the rules. */
  readonly duties: readonly Duty[];
  readonly ended = 'out';
  /** Where everyone is, 30 times a second. */
  readonly frames: Moment[][] = [];
  private readonly own: Own;
  private readonly firsts: ReadonlyMap<Driver, readonly First[]>;
  /** For how long the learner's car has stood, in seconds. */
  private stood = 0;

  constructor({ signs, own, others }: Omit<Script, 'times'>) {
    const you: RoadUser = { id: learner, kind: 'car', from: learnersRoad, to: own.to };
    const place = { signs, turned: 0 };
    const { duties, waiting } = new RightOfWay({ place, roadUsers: [you, ...others] });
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
  shotAt(seconds: number): { readonly moments: readonly Moment[] } {
    return {
      moments: momentsAt(this, seconds).map((moment, index) => ({
        ...moment,
        ...this.keepsAt(index, moment.at),
      })),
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
      return keeps * over * (1 - gliding((metres - line) / comesOver.back));
    };
    return { aside: asideAt(at), slant: asideAt(at + 0.5) - asideAt(at - 0.5) };
  }

  private drive(): void {
    const { movers } = this;
    const [you] = movers;
    const feet = new Map<Driver, number>();
    const traffic = new Traffic<Driver>(movers, {
      heeds: (driver) => this.lineOf(driver),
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
      traffic.step(step);
      if (you!.speed < standing) this.stood += step;
      if (count % 2 === 0) this.write();
    }
  }

  private write(): void {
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

/** The signs of the crossing in which a film is. */
export const signsInFilm = (introduction: CrossingIntroduction): Signs =>
  scripts[introduction].signs;
