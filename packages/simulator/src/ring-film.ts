// The film of the introduction to roundabouts: somebody drives through one by
// the rules in the learner's place, straight on, waits for who is in it, and
// lets those pass who walk over the road out. As on a road it is a whole drive with its traffic and its teacher
// (road/film.ts, SWR-APP-468).
import { Drive } from './drive.ts';
import { stepsOf } from './introductions.ts';
import { stepsAt, type FilmStep } from './road/film.ts';
import type { Spot, WalkerPlan } from './walkers.ts';

/** Some come before there is room, so that one sees the car wait and does not have to wait long with it. */
const task = { place: { turned: 0 }, to: 'north', traffic: 'busy' } as const;
const seed = 21;
/** It begins so far before the line, in metres, so that there is time to say what one does there. */
const before = 46;
/** So far before the line the eyes go to who comes, in metres, and so long the car goes on after those who walk have passed, in seconds. */
const looks = 13;
const after = 2.6;
/** So far before the road out is walked over the step begins in which one lets them pass, in metres. */
const nears = 2.8;
/** The step in which it drives in begins so long before it does, in seconds. */
const sees = 0.9;

/** On the pavement of the road out, over the road and back on its other side. */
const over: readonly Spot[] = [
  ['north', 62, -6.5],
  ['north', 44, -6.5],
  ['north', 29, -7.7],
  ['north', 20.4, -7.7],
  ['north', 20.4, 7.7],
  ['north', 29, 7.7],
  ['north', 44, 6.5],
  ['north', 62, 6.5],
];
/** Somebody walks over the road out, from the right, just as the learner's car comes out of the ring. */
const walkers: readonly WalkerPlan[] = [
  { id: 'woman', looks: 'woman', goes: over, over: { road: 'north', from: -1 }, steps: 16 },
  {
    id: 'child',
    looks: 'child',
    goes: over,
    over: { road: 'north', from: -1 },
    steps: 16.3,
    beside: 0.6,
  },
];

export class RingFilm {
  /** The whole drive, from its start to its end. */
  readonly drive: Drive;
  readonly steps: readonly FilmStep[];

  constructor() {
    const drive = new Drive(task, { seed, help: 0, before, walkers });
    drive.letDrive({ glides: true });
    const [you] = drive.movers;
    const at = { near: 0, goes: 0, shows: 0, nears: 0, passed: 0 };
    while (drive.ended === undefined) {
      const { signal } = drive;
      drive.step(1 / 60);
      const { seconds, toLine } = drive;
      if (at.near === 0 && toLine < looks) at.near = seconds;
      // It stands for the last time just before it drives in, and then before those who walk.
      if (you!.speed < 0.3) at[toLine > 0 ? 'goes' : 'passed'] = seconds;
      if (signal !== 'right' && drive.signal === 'right') at.shows = seconds;
      if (at.nears === 0 && at.shows > 0 && drive.toWalkers < nears) at.nears = seconds;
    }
    this.drive = drive;
    this.steps = stepsAt(stepsOf('driveInRing'), [
      0,
      at.near,
      at.goes - sees,
      at.shows,
      at.nears,
      Math.min(at.passed + after, drive.seconds),
    ]);
  }

  /** When its last step ends, in seconds of its drive. */
  get seconds(): number {
    return this.steps.at(-1)!.to;
  }
}
