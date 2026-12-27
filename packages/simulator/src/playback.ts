// A drive written down from its start to its end, so that the picture can
// show any moment of it, however many pictures the phone draws.
import { mix } from './geometry.ts';
import { meetingAt, type Duty, type RightOfWay, type Waiting } from './right-of-way.ts';
import type { RoadUserKind, Turn } from './scene.ts';
import {
  Traffic,
  poseOf,
  temperOf,
  touch,
  type Aside,
  type Meeting,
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

/** Where somebody is between two moments, one after the other, by how much of the time between them has passed. */
export const between = (from: Moment, to: Moment, part: number): Moment => ({
  ...(part < 1 ? from : to),
  at: mix(from.at, to.at, part),
  aside: mix(from.aside ?? 0, to.aside ?? 0, part),
  slant: mix(from.slant ?? 0, to.slant ?? 0, part),
  speed: mix(from.speed, to.speed, part),
  pull: mix(from.pull, to.pull, part),
});

/** A drive that is written down. */
export interface Playback {
  /** How long it is, in seconds. */
  readonly seconds: number;
  /** When the last one is well on its way through the place, in seconds. After that everyone only drives away. */
  readonly through: number;
  /** Everyone in the order of the scene, as they are at the end. */
  readonly movers: readonly Mover[];
  /** Whether two touched. In a mistake that plays, it ends before they do. */
  readonly touched: boolean;
  /** Where everyone is, 30 times a second. */
  readonly frames: readonly (readonly Moment[])[];
}

/** The steps in which the traffic is worked out, in seconds. Every second step is written down. */
const step = 1 / 60;
export const perSecond = 30;

/** How near two come to each other in the playback of a mistake, as a margin round each of them, in metres. */
const nearMargin = 0.42;

/**
 * How fast everyone gets away from the line, in m/s²: as people do in town who
 * have looked at each other and know whose turn it is.
 */
const pulls: Readonly<Record<RoadUserKind, number>> = {
  car: 2.6,
  taxi: 2.6,
  bus: 1.9,
  truck: 1.9,
  bike: 1.4,
  walker: 1.6,
};

/** When the first one sets off, and how long after it the next one does at least, in seconds, so that one sees who was first. */
const setsOff = { first: 0.3, next: 0.5 };
/** So long after the one before has left the place where their ways meet, the next one is there, in seconds. */
const later = 0.2;
/** How much room there is between two whose ways cross, as a margin round each of them, in metres. */
const passMargin = 0.35;
/** Whoever has its nose so far behind its line is well on its way through, in metres. */
const onItsWay = 9;

/** When a drive that is written down ends. */
interface End {
  /** The most that it takes, in seconds. */
  readonly most: number;
  /** Whether everyone is well on the way through, and whether everyone has got where they should. */
  readonly through?: (movers: readonly Mover[]) => boolean;
  readonly done: (movers: readonly Mover[]) => boolean;
  /** Whether two have come too near each other. */
  readonly touches: (movers: readonly Mover[]) => boolean;
}

/** The turn signal of someone who has come `at` metres. */
const signalAt = ({ shows, size }: Waiting, at: number): Turn =>
  at + size.front > shows.from && at < shows.to ? shows.turn : 'straight';

/** Since when each one drives, in seconds from the start. */
type Starts = ReadonlyMap<string, number>;

/** Those who have a start, at the line or in the ring, each of whom sets off then. */
function trafficOf(waiting: readonly Waiting[], starts: Starts): Traffic {
  return new Traffic<Mover>(
    waiting.map((mover) => ({
      ...mover,
      temper: { ...temperOf(mover), pull: pulls[mover.kind] },
    })),
    { waits: ({ id }, { time }) => time < (starts.get(id) ?? Infinity) },
  );
}

/** Runs the traffic to its end, and writes down where everyone is. */
function record(task: RightOfWay, starts: Starts, end: End): Playback {
  const traffic = trafficOf(task.waiting, starts);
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
  let through: number | undefined;
  const { movers } = traffic;
  for (let count = 1; count < end.most / step && !touched && !end.done(movers); count += 1) {
    traffic.step(step);
    touched = end.touches(movers);
    if (end.through?.(movers) === true) through ??= traffic.time;
    if (count % 2 === 0 || touched) frames.push(now());
  }
  const seconds = (frames.length - 1) / perSecond;
  return { seconds, through: Math.min(through ?? seconds, seconds), movers, touched, frames };
}

/** Whether any two of those who are still in the scene touch. */
function anyTouch(movers: readonly Mover[]): boolean {
  const here = movers.filter(({ gone }) => !gone);
  return here.some((one, index) => here.slice(index + 1).some((other) => touch(one, other)));
}

/** When somebody has come so many metres along its way, in seconds, when those with a start drive. */
function whenAt(waiting: readonly Waiting[], starts: Starts, id: string, metres: number): number {
  const traffic = trafficOf(
    waiting.filter((mover) => starts.has(mover.id)),
    starts,
  );
  const mover = traffic.movers.find((one) => one.id === id)!;
  while (mover.at < metres && !mover.gone && traffic.time < 20) traffic.step(step);
  return traffic.time;
}

/** Whether somebody comes near one of the others on the way through, when those with a start drive. */
function comesNear(
  waiting: readonly Waiting[],
  starts: Starts,
  id: string,
  others: readonly string[],
): boolean {
  const traffic = trafficOf(
    waiting.filter((mover) => starts.has(mover.id)),
    starts,
  );
  const mover = traffic.movers.find((one) => one.id === id)!;
  const { through } = waiting.find((one) => one.id === id)!;
  const met = traffic.movers.filter((one) => others.includes(one.id));
  while (mover.at < through && !mover.gone && traffic.time < 20) {
    traffic.step(step);
    if (met.some((other) => !other.gone && touch(mover, other, passMargin))) return true;
  }
  return false;
}

/** How far somebody has come on its way when its tail has left the place where the way of another meets it. */
function leavesAt(one: Waiting, other: Waiting, { to, otherFrom, otherTo }: Meeting): number {
  const [own, theirs] = [one.way.at(to).angle, other.way.at(otherTo).angle];
  // Behind somebody on the same road out one needs no more room than behind anybody.
  const joins = Math.cos(own - theirs) > 0.8;
  return (joins ? Math.min(otherTo, otherFrom + 2) : otherTo - 0.3) + other.size.rear;
}

/**
 * When each one sets off in an order. Whoever waits for another begins to roll
 * while that one is on its way out, so that it comes to the place where their
 * ways meet just after the other has left it, as people do.
 */
function startsOf({ waiting }: RightOfWay, order: readonly string[]): Starts {
  const starts = new Map<string, number>();
  let last: number | undefined;
  for (const id of order) {
    const mover = waiting.find((one) => one.id === id)!;
    // Who is in a ring already drives on at once.
    if (mover.speed > 0) {
      starts.set(id, setsOff.first);
      continue;
    }
    let at = last === undefined ? setsOff.first : last + setsOff.next;
    const met: string[] = [];
    for (const other of waiting.filter((one) => starts.has(one.id))) {
      const meeting = meetingAt(mover, other);
      if (meeting === undefined) continue;
      met.push(other.id);
      const left = whenAt(waiting, starts, other.id, leavesAt(mover, other, meeting));
      const takes = whenAt(waiting, new Map([[id, 0]]), id, meeting.from - mover.size.front);
      at = Math.max(at, left + later - takes);
    }
    starts.set(id, at);
    // A long vehicle takes more room in a bend than its way does.
    for (let tries = 0; tries < 12 && comesNear(waiting, starts, id, met); tries += 1) {
      at += 0.15;
      starts.set(id, at);
    }
    last = at;
  }
  return starts;
}

/** Plays an order: each one drives as soon as it hinders nobody before it. */
export function playOrder(task: RightOfWay, order: readonly string[]): Playback {
  const waiting = new Map(task.waiting.map((mover) => [mover.id, mover]));
  return record(task, startsOf(task, order), {
    most: 16,
    through: (movers) =>
      movers.every(({ id, gone, at, size }) => {
        const { line, through } = waiting.get(id)!;
        return gone || at > Math.min(through, line + onItsWay - size.front);
      }),
    done: (movers) => movers.every(({ id, gone, at }) => gone || at > waiting.get(id)!.through),
    touches: anyTouch,
  });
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
function playPair(task: RightOfWay, duty: Duty, shift: number): Playback {
  const starts = new Map([
    [duty.who, setsOff.first + Math.max(0, shift)],
    [duty.to, setsOff.first + Math.max(0, -shift)],
  ]);
  return record(task, starts, {
    most: 6,
    done: () => false,
    touches: (movers) => touch(...pairOf(duty, movers), nearMargin),
  });
}

/** Whether the two of a mistake come near each other, so that its playback shows why it is one. */
export function showsWhy(task: RightOfWay, mistake: Duty): boolean {
  return shifts.some((shift) => playPair(task, mistake, shift).touched);
}

/**
 * Plays a mistake: the one that has to wait and the one that drives first set
 * off, and the playback ends just before they touch. It is undefined when they
 * never come near each other.
 */
export function playMistake(task: RightOfWay, mistake: Duty): Playback | undefined {
  let best: { readonly play: Playback; readonly off: number } | undefined;
  for (const shift of shifts) {
    // The longer the shift, the odder it looks, so a longer one is no better.
    const long = Math.abs(shift);
    if (best !== undefined && (long > usualShift || long * 0.15 >= best.off)) break;
    const play = playPair(task, mistake, shift);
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
export function momentsAt({ frames }: Pick<Playback, 'frames'>, seconds: number): Moment[] {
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
