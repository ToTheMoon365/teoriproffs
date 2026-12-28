// The films of the introductions to roundabouts: somebody drives through one by
// the rules in the learner's place. In the first one the car goes straight on and
// waits for who is in the ring. In the second one it goes to the left, so that
// there is time for every look, and waits for those who walk over the road in and
// over the road out. As on a road each is a whole drive with its traffic and
// its teacher (road/film.ts, SWR-APP-468).
import { Drive } from './drive.ts';
import { stepsOf, type RingIntroduction } from './introductions.ts';
import { overTheRoad } from './ring-walkers.ts';
import { stepsAt, type FilmStep } from './road/film.ts';
import { learnersRoad, type Road, type TrafficKind } from './scene.ts';
import type { WalkerPlan } from './walkers.ts';

const seed = 21;
/** So long the car goes on after those who walk over the road out have passed, in seconds. */
const after = 2.6;

/** What happens in each film, and when the next step begins. */
interface RingScript {
  readonly to: Road;
  readonly traffic: TrafficKind;
  /** It begins so far before the line, in metres, so that there is time to say what one does there. */
  readonly before: number;
  /** So far before the line the second step begins, in metres. */
  readonly near: number;
  /** The third one begins so long before the car drives on from where it stood, in seconds. */
  readonly sees: number;
  /** So far before the road out is walked over the last one begins, in metres. */
  readonly nears: number;
  readonly walkers: readonly WalkerPlan[];
}

/** Somebody walks over a road, from its side to the right of who drives in there or from the other one. On the way out that is from the left or from the right. */
const over = (road: Road, from: 1 | -1): Pick<WalkerPlan, 'goes' | 'over'> => ({
  goes: overTheRoad(road, from),
  over: { road, from },
});

const scripts: Readonly<Record<RingIntroduction, RingScript>> = {
  driveInRing: {
    to: 'north',
    // Some come before there is room, so that one sees the car wait and does not have to wait long with it.
    traffic: 'busy',
    before: 46,
    near: 13,
    sees: 0.9,
    nears: 2.8,
    walkers: [
      { id: 'woman', looks: 'woman', ...over('north', -1), steps: 16 },
      { id: 'child', looks: 'child', ...over('north', -1), steps: 16.3, beside: 0.6 },
    ],
  },
  letWalkInRing: {
    to: 'west',
    traffic: 'none',
    before: 70,
    near: 24,
    sees: 0.5,
    nears: 2,
    walkers: [
      { id: 'woman', looks: 'woman', ...over(learnersRoad, 1), steps: 5, pace: 1.1 },
      { id: 'child', looks: 'child', ...over(learnersRoad, 1), steps: 5.3, pace: 1.1, beside: 0.6 },
      { id: 'man', looks: 'man', ...over('west', 1), steps: 18, pace: 1.3 },
    ],
  },
};

export class RingFilm {
  /** The whole drive, from its start to its end. */
  readonly drive: Drive;
  readonly steps: readonly FilmStep[];

  constructor(introduction: RingIntroduction) {
    const { before, near, nears, sees, to, traffic, walkers } = scripts[introduction];
    const task = { place: { turned: 0 }, to, traffic } as const;
    const drive = new Drive(task, { seed, help: 0, before, walkers });
    drive.letDrive({ glides: true });
    const [you] = drive.movers;
    const at = { near: 0, goes: 0, shows: 0, nears: 0, passed: 0 };
    while (drive.ended === undefined) {
      const { signal } = drive;
      drive.step(1 / 60);
      const { seconds, toLine } = drive;
      if (at.near === 0 && toLine < near) at.near = seconds;
      // It stands for the last time just before it drives in, and then before those who walk over the road out.
      if (you!.speed < 0.3) at[toLine > 0 ? 'goes' : 'passed'] = seconds;
      if (signal !== 'right' && drive.signal === 'right') at.shows = seconds;
      if (at.nears === 0 && at.shows > 0 && drive.toWalkers < nears) at.nears = seconds;
    }
    this.drive = drive;
    this.steps = stepsAt(stepsOf(introduction), [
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
