// A drive written down from its start to its end, so that the picture can
// show any moment of it, however many pictures the phone draws.
import { mix } from './geometry.ts';
import type { Duty, RightOfWay, Waiting } from './right-of-way.ts';
import type { Turn } from './scene.ts';
import {
  Traffic,
  meetingOf,
  poseOf,
  touch,
  type Aside,
  type Mover,
  type Pose,
} from './traffic.ts';

/** Where someone is at one moment. */
export interface Moment extends Aside {
  /** How far along the way, in metres. */
  readonly at: number;
  /** In m/s, and how much it changes, in m/s². */
  readonly speed: number;
  readonly pull: number;
  /** The turn signal, where straight is none. */
  readonly signal: Turn;
  /** True when it has driven out of the scene. */
  readonly gone: boolean;
}

/** A drive that is written down. */
export interface Playback {
  /** How long it is, in seconds. */
  readonly seconds: number;
  /** Everyone in the order of the scene, as they are at the end. */
  readonly movers: readonly Mover[];
  /** Whether two touched. In a mistake that plays, it ends before they do. */
  readonly touched: boolean;
  /** Where everyone is, 30 times a second. */
  readonly frames: readonly (readonly Moment[])[];
}

/** The steps in which the traffic is worked out, in seconds. Every second step is written down. */
const step = 1 / 60;
const perSecond = 30;

/** How near two come to each other in the playback of a mistake, as a margin round each of them, in metres. */
const nearMargin = 0.42;

/** When a drive that is written down ends. */
interface End {
  /** The most that it takes, in seconds. */
  readonly most: number;
  /** Whether everyone has got where they should. */
  readonly done: (movers: readonly Mover[]) => boolean;
  /** Whether two have come too near each other. */
  readonly touches: (movers: readonly Mover[]) => boolean;
}

/** The turn signal of someone who has come `at` metres. */
const signalAt = ({ shows, size }: Waiting, at: number): Turn =>
  at + size.front > shows.from && at < shows.to ? shows.turn : 'straight';

/** Runs the traffic to its end, and writes down where everyone is. */
function record(
  task: RightOfWay,
  waits: (mover: Mover, traffic: Traffic) => boolean,
  end: End,
): Playback {
  const traffic = new Traffic<Mover>(
    task.waiting.map((mover) => ({ ...mover })),
    { waits },
  );
  const now = (): Moment[] =>
    traffic.movers.map(({ at, speed, pull, gone }, index) => ({
      at,
      speed,
      pull,
      gone,
      signal: signalAt(task.waiting[index]!, at),
    }));
  const frames = [now()];
  let touched = false;
  const { movers } = traffic;
  for (let count = 1; count < end.most / step && !touched && !end.done(movers); count += 1) {
    traffic.step(step);
    touched = end.touches(movers);
    if (count % 2 === 0 || touched) frames.push(now());
  }
  return { seconds: (frames.length - 1) / perSecond, movers, touched, frames };
}

/** Whether any two of those who are still in the scene touch. */
function anyTouch(movers: readonly Mover[]): boolean {
  const here = movers.filter(({ gone }) => !gone);
  return here.some((one, index) => here.slice(index + 1).some((other) => touch(one, other)));
}

/** Plays an order: each one drives when those before it have left its way. */
export function playOrder(task: RightOfWay, order: readonly string[]): Playback {
  const before = new Map(
    task.waiting.map((mover) => {
      // Who is in a ring drives on, and only those at their lines wait for others.
      const earlier = mover.speed > 0 ? [] : order.slice(0, order.indexOf(mover.id));
      const meetings = task.waiting
        .filter(({ id }) => earlier.includes(id))
        .flatMap((other) => {
          const meeting = meetingOf(mover, other);
          return meeting === undefined ? [] : [{ id: other.id, clear: meeting.otherTo - 0.6 }];
        });
      return [mover.id, meetings];
    }),
  );
  const through = new Map(task.waiting.map((mover) => [mover.id, mover.through]));
  // The first ones get away one after the other, as people do. Who is in a ring already drives on at once.
  const starts = new Map(
    task.waiting.map(({ id, speed }) => [id, 0.4 + (speed > 0 ? 0 : order.indexOf(id) * 0.55)]),
  );
  return record(
    task,
    ({ id }, { movers, time }) => {
      if (time < starts.get(id)!) return true;
      return (before.get(id) ?? []).some(({ id: other, clear }) =>
        movers.some((mover) => mover.id === other && mover.at - mover.size.rear < clear),
      );
    },
    {
      most: 16,
      done: (movers) => movers.every(({ id, gone, at }) => gone || at > through.get(id)!),
      touches: anyTouch,
    },
  );
}

/**
 * How much later the one that has to wait sets off, in seconds, in the plays of
 * a mistake: first at the same time. Below zero the other one sets off later.
 */
const shifts = Array.from({ length: 49 }, (_, index) => (index - 24) / 10).sort(
  (a, b) => Math.abs(a) - Math.abs(b),
);
/** A longer shift than this looks odd, so it is only for two who do not meet otherwise, such as a slow truck and a car. */
const usualShift = 1.6;

/** The two of a mistake as they are in a drive. */
function pairOf({ who, to }: Duty, movers: readonly Mover[]): [Mover, Mover] {
  return [who, to].map((id) => movers.find((mover) => mover.id === id)!) as [Mover, Mover];
}

/** The two of a mistake set off, and the playback ends when they come too near each other. */
function playPair(task: RightOfWay, duty: Duty, later: number): Playback {
  const starts = new Map([
    [duty.who, 0.5 + Math.max(0, later)],
    [duty.to, 0.5 + Math.max(0, -later)],
  ]);
  return record(task, ({ id }, { time }) => time < (starts.get(id) ?? Infinity), {
    most: 6,
    done: () => false,
    touches: (movers) => touch(...pairOf(duty, movers), nearMargin),
  });
}

/** Whether the two of a mistake come near each other, so that its playback shows why it is one. */
export function showsWhy(task: RightOfWay, mistake: Duty): boolean {
  return shifts.some((later) => playPair(task, mistake, later).touched);
}

/**
 * Plays a mistake: the one that has to wait and the one that drives first set
 * off, and the playback ends just before they touch. It is undefined when they
 * never come near each other.
 */
export function playMistake(task: RightOfWay, mistake: Duty): Playback | undefined {
  let best: { readonly play: Playback; readonly off: number } | undefined;
  for (const later of shifts) {
    // The longer the shift, the odder it looks, so a longer one is no better.
    const long = Math.abs(later);
    if (best !== undefined && (long > usualShift || long * 0.15 >= best.off)) break;
    const play = playPair(task, mistake, later);
    if (!play.touched) continue;
    const [one, other] = pairOf(mistake, play.movers).map((mover) => poseOf(mover, mover.at)) as [
      Pose,
      Pose,
    ];
    // It shows best when the one drives into the middle of the other's side.
    const along =
      (one.x - other.x) * Math.cos(other.angle) + (one.y - other.y) * Math.sin(other.angle);
    const off = Math.abs(along - 0.4) + long * 0.15;
    if (best === undefined || off < best.off) best = { play, off };
  }
  return best?.play;
}

/** Everyone at the line, or in the ring, before anyone has driven. */
export function momentsAtTheLine(task: RightOfWay): Moment[] {
  return task.waiting.map((mover) => ({
    at: mover.at,
    speed: 0,
    pull: 0,
    signal: signalAt(mover, mover.at),
    gone: false,
  }));
}

/** Where everyone is so many seconds into a playback, also between two moments that are written down. */
export function momentsAt({ frames }: Playback, seconds: number): Moment[] {
  const place = Math.min(Math.max(seconds, 0) * perSecond, frames.length - 1);
  const index = Math.min(Math.floor(place), Math.max(frames.length - 2, 0));
  const from = frames[index]!;
  const to = frames[index + 1] ?? from;
  return from.map((moment, who) => {
    const next = to[who]!;
    const part = place - index;
    return {
      at: mix(moment.at, next.at, part),
      speed: mix(moment.speed, next.speed, part),
      pull: mix(moment.pull, next.pull, part),
      signal: moment.signal,
      gone: moment.gone,
    };
  });
}
