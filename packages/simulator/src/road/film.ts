// The film of an introduction on a road: somebody drives by the rules in the
// learner's place, and each step begins where it happens in that drive. It is
// a whole drive with its traffic and its teacher, so a test can see that the
// teacher has nothing to say of it (SWR-APP-468).
import { mix } from '../geometry.ts';
import { stepsOf, type Introduction, type IntroductionStep } from '../introductions.ts';
import type { Track } from '../way.ts';

import { RoadDrive } from './drive.ts';
import { noseOf, tailOf, type RoadDriver } from './driver.ts';
import type { MotorwayEvent } from './events.ts';

/** What is driven in an introduction: which traffic comes, and from where on the car comes over. */
interface Script {
  readonly event: MotorwayEvent;
  readonly seed: number;
  /** The car shows its arrow before this place and comes over from here on, so that there is time to look, in metres along the road. */
  readonly comesFrom: number;
  /** For how long it goes on in the new lane, in seconds. */
  readonly after: number;
}

const scripts: Readonly<Record<Introduction, Script>> = {
  // The cars come in a row, and the car is beside the gap in it from the start.
  joinMotorway: { event: 'onInRow', seed: 30, comesFrom: 696, after: 2.6 },
};

/** The part of the time before the arrow in which one only looks, and of the time with the arrow before one looks over the shoulder. */
const parts = { looks: 0.45, shows: 0.46 };
/** The last step begins so long before the car comes over, in seconds, so that one sees all of it. */
const sees = 1;
/** Nobody drives longer in a film than this, in seconds. */
const longest = 60;
/** How far apart the places are at which the way of the car is written down, in seconds. */
const each = 0.1;

/** A step of a film, from when until when in its drive, in seconds. */
export interface FilmStep {
  readonly id: IntroductionStep;
  readonly from: number;
  readonly to: number;
}

export class RoadFilm {
  /** The whole drive, from its start to its end. */
  readonly drive: RoadDrive;
  readonly steps: readonly FilmStep[];
  /** The way that the car takes, by the metres along the road. */
  readonly course: Track;
  /** Between whom the car comes in. */
  private readonly between: { readonly ahead: number; readonly behind: number };

  constructor(introduction: Introduction) {
    const { event, seed, comesFrom, after } = scripts[introduction];
    const drive = new RoadDrive(event, { seed, help: 0, comesFrom });
    drive.letDrive({});
    const [you] = drive.movers;
    /** When the arrow came on, and when the car began to come over and had done it. */
    const at = { shows: 0, comes: 0, over: 0 };
    while (drive.ended === undefined && drive.seconds < longest) {
      drive.step(1 / 60);
      const { seconds } = drive;
      if (at.shows === 0 && you!.signal !== 'straight') at.shows = seconds;
      if (at.comes === 0 && you!.change !== undefined) at.comes = seconds;
      if (at.comes > 0 && at.over === 0 && you!.change === undefined) at.over = seconds;
    }
    this.drive = drive;
    this.between = betweenWhom(drive.movers);
    const starts: Readonly<Record<IntroductionStep, number>> = {
      look: 0,
      speed: at.shows * parts.looks,
      signal: at.shows,
      shoulder: mix(at.shows, at.comes - sees, parts.shows),
      gap: at.comes - sees,
    };
    const end = Math.min(at.over + after, drive.seconds);
    this.steps = stepsOf(introduction).map((id, index, all) => {
      const next = all[index + 1];
      return { id, from: starts[id], to: next === undefined ? end : starts[next] };
    });
    this.course = courseOf(drive);
  }

  /** How long the film is, in seconds of its drive. */
  get seconds(): number {
    return this.steps.at(-1)!.to;
  }

  /** The gap that the car comes into, from the nose of who is behind it to the tail of who is ahead, so many seconds into the drive. */
  gapAt(seconds: number): { readonly from: number; readonly to: number } {
    const { drive, between } = this;
    const { moments } = drive.shotAt(seconds);
    const { ahead, behind } = between;
    return {
      from: moments[behind]!.at + drive.movers[behind]!.size.front,
      to: moments[ahead]!.at - drive.movers[ahead]!.size.rear,
    };
  }
}

/** Who drives ahead of the learner's car in its lane at the end, and who behind, by their places among all. */
function betweenWhom(movers: readonly RoadDriver[]): { ahead: number; behind: number } {
  const [you, ...others] = movers;
  const inLane = others.filter(({ lane }) => lane === you!.lane);
  const ahead = inLane.filter((one) => tailOf(one) > noseOf(you!)).sort((a, b) => a.s - b.s)[0];
  const behind = inLane.filter((one) => noseOf(one) < tailOf(you!)).sort((a, b) => b.s - a.s)[0];
  if (ahead === undefined || behind === undefined) throw new Error('The film needs a gap.');
  return { ahead: movers.indexOf(ahead), behind: movers.indexOf(behind) };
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
