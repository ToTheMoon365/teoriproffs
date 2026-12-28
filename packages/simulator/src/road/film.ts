// The film of an introduction on a road: somebody drives by the rules in the
// learner's place, and each step begins where it happens in that drive. It is
// a whole drive with its traffic and its teacher, so a test can see that the
// teacher has nothing to say of it (SWR-APP-468).
import { mix, smooth } from '../geometry.ts';
import {
  isAboutCountryRoad,
  stepsOf,
  type IntroductionStep,
  type RoadIntroduction,
} from '../introductions.ts';
import type { Moment } from '../playback.ts';
import { leftOf, type Track } from '../way.ts';

import { countryScripts } from './country/film.ts';
import { RoadDrive } from './drive.ts';
import { noseOf, tailOf } from './driver.ts';
import { startIn } from './events.ts';
import { motorwayScripts } from './motorway/film.ts';
import type { FilmRoom, Happens, Script } from './script.ts';

const scriptOf = (introduction: RoadIntroduction): Script =>
  isAboutCountryRoad(introduction) ? countryScripts[introduction] : motorwayScripts[introduction];

/** Nobody drives longer in a film than this, in seconds. */
const longest = 60;
/** How far apart the places are at which the way of the car is written down, in seconds. */
const each = 0.1;
/** So often one looks when something happens, in a second. */
const perSecond = 30;
/** A car that keeps to the right leaves the middle of its lane by so many metres, and takes so many seconds for it. */
const right = { by: 0.5, takes: 3 };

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
  const { event, begins, starts, before = 0 } = scriptOf(introduction);
  const { s, kmh } = startIn(event);
  return begins ?? starts?.s ?? s - (kmh / 3.6) * before;
}

export class RoadFilm {
  /** The whole drive, from its start to its end. */
  readonly drive: RoadDrive;
  readonly steps: readonly FilmStep[];
  /** What it shows on the road, in the order in which it comes. */
  readonly rooms: readonly FilmRoom[];
  /** The way that the car takes, by the metres that it has driven along the road, and on along a side road. */
  readonly course: Track;
  readonly introduction: RoadIntroduction;
  /** From when until when the car keeps to the right in its lane, in seconds. */
  private readonly right: readonly [from: number, until: number] | undefined;

  constructor(introduction: RoadIntroduction) {
    this.introduction = introduction;
    const { goesOn = 0, times, rooms, keepsRight, ...script } = scriptOf(introduction);
    const { event, seed, comesFrom, before, starts, deerAt } = script;
    const { looks, looksBack, eases, follows, late } = script;
    const drive = new RoadDrive(event, {
      seed,
      help: 0,
      ...(comesFrom !== undefined && { comesFrom }),
      ...(before !== undefined && { before }),
      ...(starts !== undefined && { starts }),
      ...(deerAt !== undefined && { deerAt }),
    });
    drive.letDrive({
      glides: true,
      ...(follows !== undefined && { follows }),
      ...(looks !== undefined && { looks }),
      ...(looksBack !== undefined && { looksBack }),
      ...(eases !== undefined && { eases }),
      ...(late !== undefined && { late }),
    });
    const when = drivenBy(drive, goesOn);
    this.drive = drive;
    this.steps = stepsAt(
      stepsOf(introduction),
      [when.at(beginsAt(introduction)), ...times(when)].map((time) =>
        Math.min(time, drive.seconds),
      ),
    );
    this.rooms = rooms(drive, when);
    this.right = keepsRight?.(when);
    this.course = courseOf(this);
  }

  /** Where the learner's car is at a time: as in its drive, and at the right of its lane where the film shows that. */
  youAt(seconds: number): Moment {
    const you = this.drive.shotAt(seconds).moments[0]!;
    if (this.right === undefined) return you;
    const [from, until] = this.right;
    const by = (at: number): number =>
      -right.by * (smooth(from, from + right.takes, at) - smooth(until, until + right.takes, at));
    const { aside = 0, slant = 0, speed } = you;
    const leans = (by(seconds + each) - by(seconds - each)) / (2 * each * Math.max(speed, 1));
    return { ...you, aside: aside + by(seconds), slant: slant + leans };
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
  const first: Happens['first'] = (holds, after = 0) => {
    for (let seconds = after; seconds < drive.seconds; seconds += 1 / perSecond) {
      if (holds(drive.shotAt(seconds))) return seconds;
    }
    return drive.seconds;
  };
  return { arrows, comes, over, theirs, beside, past, at, first };
}

/** The way that the learner's car took in a drive that is over, also off the road when it turned. After its end it goes on as it was. */
function courseOf(film: RoadFilm): Track {
  const { movers, seconds } = film.drive;
  const { way } = movers[0]!;
  const places = Array.from({ length: Math.ceil(seconds / each) + 1 }, (_, index) => {
    const { at, aside = 0 } = film.youAt(index * each);
    return { s: at, d: aside };
  });
  const asideAt = (s: number): number => {
    const next = places.findIndex((place) => place.s >= s);
    if (next === 0) return places[0]!.d;
    const [to, from] = [places[next] ?? places.at(-1)!, places.at(next - 1)!];
    return to.s > from.s ? mix(from.d, to.d, (s - from.s) / (to.s - from.s)) : to.d;
  };
  return { length: way.length, at: (s) => leftOf(way.at(s), asideAt(s)) };
}
