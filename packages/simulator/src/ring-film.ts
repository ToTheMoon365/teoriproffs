// The film of the introduction to roundabouts: somebody drives through one by
// the rules in the learner's place, straight on, and waits for who is in it.
// As on a road it is a whole drive with its traffic and its teacher
// (road/film.ts, SWR-APP-468).
import { Drive } from './drive.ts';
import { mix } from './geometry.ts';
import { stepsOf } from './introductions.ts';
import { stepsAt, type FilmStep } from './road/film.ts';

/** Two come before there is room, so that one sees the car wait and does not have to wait long with it. */
const task = { place: { turned: 0 }, to: 'north', traffic: 'busy' } as const;
const seed = 2;
/** So far before the line the eyes go to who comes, in metres, and so long the car goes on after it has left the ring, in seconds. */
const looks = 13;
const after = 0.9;
/** The step in which it drives in begins so long before it does, in seconds, and lasts for so much of the way to the arrow. */
const sees = 0.5;
const drivesIn = 0.45;

export class RingFilm {
  /** The whole drive, from its start to its end. */
  readonly drive: Drive;
  readonly steps: readonly FilmStep[];

  constructor() {
    const drive = new Drive(task, { seed, help: 0 });
    drive.letDrive({ glides: true });
    const [you] = drive.movers;
    const at = { near: 0, goes: 0, shows: 0, leaves: 0 };
    while (drive.ended === undefined) {
      const { signal } = drive;
      drive.step(1 / 60);
      const { seconds, toLine } = drive;
      if (at.near === 0 && toLine < looks) at.near = seconds;
      // It stands for the last time just before it drives in.
      if (toLine > 0 && you!.speed < 0.3) at.goes = seconds;
      if (signal !== 'right' && drive.signal === 'right') at.shows = seconds;
      if (signal === 'right' && drive.signal !== 'right') at.leaves = seconds;
    }
    this.drive = drive;
    this.steps = stepsAt(stepsOf('driveInRing'), [
      0,
      at.near,
      at.goes - sees,
      mix(at.goes, at.shows, drivesIn),
      at.shows,
      Math.min(at.leaves + after, drive.seconds),
    ]);
  }

  /** When its last step ends, in seconds of its drive. */
  get seconds(): number {
    return this.steps.at(-1)!.to;
  }
}
