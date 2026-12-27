// The film of an introduction on a road: somebody drives by the rules in the
// learner's place, and each step begins where it happens in that drive. It is
// a whole drive with its traffic and its teacher, so a test can see that the
// teacher has nothing to say of it (SWR-APP-468).
import { mix } from '../geometry.ts';
import { stepsOf, type IntroductionStep, type RoadIntroduction } from '../introductions.ts';
import type { Track } from '../way.ts';

import { RoadDrive } from './drive.ts';
import { noseOf, tailOf, type RoadDriver } from './driver.ts';
import { startIn, type MotorwayEvent } from './events.ts';
import { exit, exitLimit } from './motorway.ts';
import { laneAt, type Along, type LaneId } from './road.ts';

/** When what a step is about happens in a drive, in its seconds. */
interface Happens {
  /** When each arrow came on, when each change of lanes began, and when it was over, in their order. */
  readonly arrows: readonly number[];
  readonly comes: readonly number[];
  readonly over: readonly number[];
  /** The same for whom the drive is about, who comes over once at most. */
  readonly theirs: { readonly comes: number; readonly over: number };
  /** When the car and whom the drive is about come beside each other, and when they no longer are. */
  readonly beside: number;
  readonly past: number;
  /** When the car comes to a place along the road, in metres. */
  readonly at: (s: number) => number;
}

/** A piece of a lane that a film shows: the gap that somebody comes into, the lane of the exit, or the distance to who is ahead. */
export interface FilmRoom {
  /** From when until when it is there, in seconds of the drive. */
  readonly from: number;
  readonly until: number;
  /** Where along the road it is at a time, in metres. */
  readonly at: (seconds: number) => { readonly from: number; readonly to: number };
  /** How far to the left of the right lane its middle is, by the metres along the road. */
  readonly aside: Along;
}

/** What is driven in an introduction. */
interface Script {
  /** Which traffic comes. */
  readonly event: MotorwayEvent;
  readonly seed: number;
  /** Where the car is when the film begins, in metres along the road, when that is not where the drive does. */
  readonly begins?: number;
  /** For how long somebody looks round before each arrow, in seconds. */
  readonly looks?: number;
  /** The car comes over from this place on and not before, so that the arrow shows in good time, in metres along the road. */
  readonly comesFrom?: number;
  /** For how long everyone drives on after the end of the drive, in seconds. */
  readonly goesOn?: number;
  /** When each step after the first one begins, and when the last one ends, in seconds of the drive. */
  readonly times: (when: Happens) => readonly number[];
  readonly rooms: (drive: RoadDrive, when: Happens) => readonly FilmRoom[];
}

/** The last step begins so long before the car comes over, in seconds, so that one sees all of it. */
const sees = 1;

const scripts: Readonly<Record<RoadIntroduction, Script>> = {
  // The cars come in a row, and the car is beside the gap in it from the start.
  joinMotorway: {
    event: 'onInRow',
    seed: 30,
    looks: 3,
    comesFrom: 696,
    times: ({ arrows, comes, over }) => {
      const [arrow] = arrows as [number];
      return [(arrow - 3) * 0.45, arrow - 3, arrow, comes[0]! - sees, over[0]! + 2.6];
    },
    rooms: (drive, { over }) => [roomFor(drive, 0, 'right', [0, over[0]! - 1])],
  },
  leaveMotorway: {
    event: 'off',
    seed: 1,
    looks: 3,
    times: ({ arrows, comes, over, at }) => {
      const [arrow] = arrows as [number];
      return [arrow - 3, arrow, comes[0]! - sees, over[0]! + 0.3, at(exitLimit.from) + 1.4];
    },
    rooms: (drive, { over }) => [
      {
        from: 0,
        until: over[0]!,
        at: () => ({ from: exit.opens, to: exit.leaves + 34 }),
        aside: laneAt(drive.road, 'off', exit.from)!.middle,
      },
    ],
  },
  passSlower: {
    event: 'pass',
    seed: 3,
    looks: 2.2,
    comesFrom: 830,
    // Back in the right lane somebody looks for the lorry in the mirror from when the car has nearly gone past it.
    times: ({ arrows, over, past }) => [
      arrows[0]! - 2.2,
      arrows[0]!,
      past - 1,
      arrows[1]!,
      over[1]! + 1.2,
    ],
    rooms: (drive, { past, over }) => [roomFor(drive, 0, 'right', [past, over[1]! - 1])],
  },
  changeLanes: {
    event: 'fastBehind',
    seed: 1,
    looks: 3,
    comesFrom: 1240,
    times: ({ arrows, over }) => {
      const [arrow] = arrows as [number];
      return [(arrow - 3) * 0.4, arrow - 3, arrow, over[0]! + 1.6];
    },
    rooms: (drive, { past, over }) => [roomFor(drive, 0, 'left', [past, over[0]! - 1])],
  },
  letIn: {
    event: 'letIn',
    seed: 1,
    begins: 370,
    goesOn: 8,
    times: ({ theirs }) => [
      theirs.comes - 3.6,
      theirs.comes - 0.6,
      theirs.over + 0.2,
      theirs.over + 6.2,
    ],
    rooms: (drive, { theirs }) => {
      const who = drive.movers.indexOf(drive.about[0]!);
      const ahead = (seconds: number): { from: number; to: number } => ({
        from: ends(drive, 0, seconds).nose,
        to: ends(drive, who, seconds).tail,
      });
      return [
        roomFor(drive, who, 'right', [theirs.comes - 3.6, theirs.over - 1]),
        { from: theirs.over, until: Infinity, at: ahead, aside: () => 0 },
      ];
    },
  },
};

/** Nobody drives longer in a film than this, in seconds. */
const longest = 60;
/** How far apart the places are at which the way of the car is written down, in seconds. */
const each = 0.1;
/** Where nobody is ahead of who comes in, or behind, the gap goes on for so many metres. */
const open = { ahead: 60, behind: 30 };

/** A step of a film, from when until when in its drive, in seconds. */
export interface FilmStep {
  readonly id: IntroductionStep;
  readonly from: number;
  readonly to: number;
}

/** The steps of a film, by the times at which each of them begins and the last one ends. */
export const stepsAt = (
  steps: readonly IntroductionStep[],
  times: readonly number[],
): readonly FilmStep[] =>
  steps.map((id, index) => ({ id, from: times[index]!, to: times[index + 1]! }));

/** Where the car is when a film begins, in metres along the road, so that the app can draw the lines of the road there first. */
export function beginsAt(introduction: RoadIntroduction): number {
  const { event, begins } = scripts[introduction];
  return begins ?? startIn(event).s;
}

export class RoadFilm {
  /** The whole drive, from its start to its end. */
  readonly drive: RoadDrive;
  readonly steps: readonly FilmStep[];
  /** What it shows on the road, in the order in which it comes. */
  readonly rooms: readonly FilmRoom[];
  /** The way that the car takes, by the metres along the road. */
  readonly course: Track;
  readonly introduction: RoadIntroduction;

  constructor(introduction: RoadIntroduction) {
    this.introduction = introduction;
    const { event, seed, looks, comesFrom, goesOn = 0, times, rooms } = scripts[introduction];
    const drive = new RoadDrive(event, {
      seed,
      help: 0,
      ...(comesFrom !== undefined && { comesFrom }),
    });
    drive.letDrive({ glides: true, ...(looks !== undefined && { looks }) });
    const when = drivenBy(drive, goesOn);
    this.drive = drive;
    this.steps = stepsAt(
      stepsOf(introduction),
      [when.at(beginsAt(introduction)), ...times(when)].map((time) =>
        Math.min(time, drive.seconds),
      ),
    );
    this.rooms = rooms(drive, when);
    this.course = courseOf(drive);
  }

  /** When its last step ends, in seconds of its drive. */
  get seconds(): number {
    return this.steps.at(-1)!.to;
  }
}

/** Drives to the end by the rules and so many seconds more, and gives when everything happened. */
function drivenBy(drive: RoadDrive, goesOn: number): Happens {
  const [you] = drive.movers;
  const [who] = drive.about;
  const [arrows, comes, over]: [number[], number[], number[]] = [[], [], []];
  const theirs = { comes: 0, over: 0 };
  const places: number[] = [];
  let [beside, past] = [0, 0];
  let ends = longest;
  while (drive.seconds < ends) {
    const { signal, change } = you!;
    const changes = who?.change;
    if (drive.ended === undefined) drive.step(1 / 60);
    else drive.goOn(1 / 60);
    const { seconds } = drive;
    if (drive.ended !== undefined && ends === longest) ends = seconds + goesOn - 1e-6;
    places.push(you!.s);
    if (you!.signal !== signal && you!.signal !== 'straight') arrows.push(seconds);
    if (you!.change !== undefined && change === undefined) comes.push(seconds);
    if (you!.change === undefined && change !== undefined) over.push(seconds);
    if (who === undefined) continue;
    if (who.change !== undefined && changes === undefined) theirs.comes = seconds;
    if (who.change === undefined && changes !== undefined) theirs.over = seconds;
    if (tailOf(who) >= noseOf(you!) || noseOf(who) <= tailOf(you!)) continue;
    if (beside === 0) beside = seconds;
    past = seconds;
  }
  const at = (s: number): number => {
    const step = places.findIndex((place) => place >= s);
    return step < 0 ? drive.seconds : step / 60;
  };
  return { arrows, comes, over, theirs, beside, past, at };
}

/** Where the nose and the tail of somebody are at a time, in metres along the road. */
function ends(drive: RoadDrive, who: number, seconds: number): { nose: number; tail: number } {
  const { front, rear } = drive.movers[who]!.size;
  const { at } = drive.shotAt(seconds).moments[who]!;
  return { nose: at + front, tail: at - rear };
}

/** The gap in a lane that somebody comes into: between those who are around it there when the drive is over. */
function roomFor(
  drive: RoadDrive,
  who: number,
  lane: LaneId,
  [from, until]: readonly [from: number, until: number],
): FilmRoom {
  const { movers, road } = drive;
  const own = movers[who]!;
  const others = movers.filter((one) => one !== own && one.lane.id === lane);
  const nearest = (ones: readonly RoadDriver[]): number | undefined => {
    const [one] = [...ones].sort((a, b) => Math.abs(a.s - own.s) - Math.abs(b.s - own.s));
    return one && movers.indexOf(one);
  };
  const ahead = nearest(others.filter((one) => tailOf(one) > noseOf(own)));
  const behind = nearest(others.filter((one) => noseOf(one) < tailOf(own)));
  return {
    from,
    until,
    at: (seconds) => {
      const { nose, tail } = ends(drive, who, seconds);
      const least = behind === undefined ? -Infinity : ends(drive, behind, seconds).nose;
      const most = ahead === undefined ? Infinity : ends(drive, ahead, seconds).tail;
      return { from: Math.max(least, tail - open.behind), to: Math.min(most, nose + open.ahead) };
    },
    aside: (s) => laneAt(road, lane, s)?.middle(s) ?? 0,
  };
}

/** The way that the learner's car took in a drive that is over. After its end it goes on as it was. */
function courseOf(drive: RoadDrive): Track {
  const { road, seconds } = drive;
  const places = Array.from({ length: Math.ceil(seconds / each) + 1 }, (_, index) => {
    const [own] = drive.shotAt(index * each).moments;
    return { s: own!.at, d: own!.aside ?? 0 };
  });
  const asideAt = (s: number): number => {
    const next = places.findIndex((place) => place.s >= s);
    if (next === 0) return places[0]!.d;
    const [to, from] = [places[next] ?? places.at(-1)!, places.at(next - 1)!];
    return to.s > from.s ? mix(from.d, to.d, (s - from.s) / (to.s - from.s)) : to.d;
  };
  return { length: road.line.length, at: (s) => road.line.at(s, asideAt(s)) };
}
