// How everyone in a scene drives. It draws nothing, so the content build and
// the tests can run it.
import { clamp, type Point } from './geometry.ts';
import type { RoadUser, RoadUserKind } from './scene.ts';
import type { Passing, Place, Track, Way } from './way.ts';

/** What a road user takes up on the ground, in metres from its middle, and where its axles are. */
export interface Size {
  readonly front: number;
  readonly rear: number;
  /** Half its width. */
  readonly half: number;
  readonly axles: readonly [front: number, rear: number];
}

const car: Size = { front: 2.19, rear: 2.23, half: 0.95, axles: [1.33, -1.35] };
export const sizes: Readonly<Record<RoadUserKind, Size>> = {
  car,
  taxi: car,
  bus: { front: 5.95, rear: 5.95, half: 1.3, axles: [3.15, -2.75] },
  truck: { front: 4.32, rear: 4.32, half: 1.3, axles: [2.95, -2.35] },
  bike: { front: 0.95, rear: 0.95, half: 0.36, axles: [0.54, -0.54] },
  walker: { front: 0.25, rear: 0.25, half: 0.28, axles: [0.1, -0.1] },
};

/** How fast one gets away, how hard it brakes and what it takes in a bend, all in m/s². */
export interface Temper {
  readonly pull: number;
  readonly brake: number;
  readonly bend: number;
}

const calm: Temper = { pull: 1.7, brake: 2.4, bend: 2.9 };
const tempers: Readonly<Record<RoadUserKind, Temper>> = {
  car: calm,
  taxi: calm,
  bus: { pull: 1, brake: 1.7, bend: 1.7 },
  truck: { pull: 0.9, brake: 1.7, bend: 1.7 },
  bike: { pull: 0.9, brake: 1.8, bend: 2.2 },
  walker: { pull: 1.6, brake: 2, bend: 2 },
};
export const temperOf = ({ kind, temper }: Pick<Mover, 'kind' | 'temper'>): Temper =>
  temper ?? tempers[kind];

/** Someone on their way through the scene. */
export interface Mover extends Pick<RoadUser, 'id' | 'kind'> {
  /** The way that it drives, which another one takes the place of when the learner shows the turn signal. */
  way: Way;
  readonly size: Size;
  /** The highest speed at each point of the way, in m/s. */
  allowed: readonly number[];
  /** How it drives, when it is not as others of its kind do. */
  readonly temper?: Temper;
  /** How far along the way its middle is, in metres. */
  at: number;
  /** Its speed in m/s, and how much it changes, in m/s². */
  speed: number;
  pull: number;
  /** True when it has driven out of the scene. */
  gone: boolean;
}

/** Someone as the drawing needs them: what they are, and what they follow. */
export interface Figure extends Pick<RoadUser, 'id' | 'kind'> {
  readonly way: Track;
  readonly size: Size;
  /** How far along the way its middle is from the start, in metres. */
  readonly at: number;
}

/** Where a road user stands: its middle, the angle of its body and that of its front wheels, in radians. */
export interface Pose {
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  readonly steer: number;
}

/** How far to the left of its way someone is, in metres, and how much it goes to the left for each metre. */
export interface Aside {
  readonly aside?: number;
  readonly slant?: number;
}

/** Where someone stands who has come `at` metres on its way, with both axles on the line or beside it. */
export function poseOf(
  { way, size }: Pick<Figure, 'way' | 'size'>,
  at: number,
  { aside = 0, slant = 0 }: Aside = {},
): Pose {
  const [front, rear] = size.axles;
  const axle = (ahead: number): Place => {
    const place = way.at(at + ahead);
    const off = aside + slant * ahead;
    if (off === 0) return place;
    const { x, y, angle } = place;
    return { ...place, x: x - Math.sin(angle) * off, y: y + Math.cos(angle) * off };
  };
  const first = axle(front);
  const last = axle(rear);
  const angle = Math.atan2(first.y - last.y, first.x - last.x);
  const part = -rear / (front - rear);
  return {
    x: last.x + (first.x - last.x) * part,
    y: last.y + (first.y - last.y) * part,
    angle,
    steer: Math.atan2(Math.sin(first.angle - angle), Math.cos(first.angle - angle)),
  };
}

/**
 * Where everyone stood when somebody last asked. All ask of all in every step,
 * and who waits stands in one place for many of them.
 */
const lastPoses = new WeakMap<
  Mover,
  { readonly at: number; readonly way: Way; readonly pose: Pose }
>();

/** Where someone stands now: the same answer for as long as it stands there. */
export function poseNow(mover: Mover): Pose {
  const { at, way } = mover;
  const last = lastPoses.get(mover);
  if (last?.at === at && last.way === way) return last.pose;
  const pose = poseOf(mover, at);
  lastPoses.set(mover, { at, way, pose });
  return pose;
}

/** The four corners of the ground that someone covers in a pose, with a margin round it. */
function cornersIn({ x, y, angle }: Pose, { front, rear, half }: Size, margin: number): Point[] {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const [ahead, behind, aside] = [front + margin, rear + margin, half + margin];
  const corners: Point[] = [
    [ahead, aside],
    [ahead, -aside],
    [-behind, -aside],
    [-behind, aside],
  ];
  return corners.map(([on, off]) => [x + on * cos - off * sin, y + on * sin + off * cos]);
}

/** The four corners of the ground that someone covers now, with a margin round it. */
export const cornersOf = (mover: Mover, margin = 0): Point[] =>
  cornersIn(poseNow(mover), mover.size, margin);

/** The four corners of the ground that someone covers when it has come `at` metres. */
export const cornersAt = (mover: Mover, at: number, margin = 0): Point[] =>
  cornersIn(poseOf(mover, at), mover.size, margin);

/** Whether two shapes with four corners touch: no side of either has all of the other outside it. */
export function overlap(one: readonly Point[], other: readonly Point[]): boolean {
  const spread = (shape: readonly Point[], nx: number, ny: number): [number, number] => {
    const along = shape.map(([x, y]) => x * nx + y * ny);
    return [Math.min(...along), Math.max(...along)];
  };
  return [one, other].every((shape) =>
    shape.every(([x, y], index) => {
      const [nextX, nextY] = shape[(index + 1) % shape.length]!;
      const [least, most] = spread(one, nextY - y, x - nextX);
      const [otherLeast, otherMost] = spread(other, nextY - y, x - nextX);
      return most >= otherLeast && otherMost >= least;
    }),
  );
}

/** Whether two road users touch, or come nearer to each other than twice the margin. */
export function touch(one: Mover, other: Mover, margin = 0): boolean {
  const a = poseNow(one);
  const b = poseNow(other);
  const reach = one.size.front + other.size.front + 2 * margin + 1;
  if (Math.hypot(a.x - b.x, a.y - b.y) > reach) return false;
  return overlap(cornersOf(one, margin), cornersOf(other, margin));
}

/** The stretch of someone's way that another way crosses or joins, in metres along each of the two. */
export interface Meeting {
  readonly from: number;
  readonly to: number;
  readonly otherFrom: number;
  readonly otherTo: number;
}

/**
 * The first stretch of someone's way that the way of another crosses or joins,
 * in so many metres `ahead` of where it is, or of a line on its way.
 */
export function meetingOf(
  one: Mover,
  other: Mover,
  line = one.at,
  ahead = 18,
): Meeting | undefined {
  const room = one.size.half + other.size.half + 0.25;
  let from: number | undefined;
  let [to, otherFrom, otherTo] = [0, Infinity, -Infinity];
  for (let at = line; at < one.way.length && (from !== undefined || at < line + ahead); at += 0.5) {
    const { x, y } = one.way.at(at);
    const { at: there, off } = other.way.near(x, y);
    if (off < room && there > 0.3 && there < other.way.length - 0.3) {
      from ??= at;
      if (at - from > 9) break;
      to = at;
      otherFrom = Math.min(otherFrom, there);
      otherTo = Math.max(otherTo, there);
    } else if (from !== undefined && at - to > 3) break;
  }
  return from === undefined ? undefined : { from, to, otherFrom, otherTo };
}

/** Something that a driver keeps room to: how far it is from its nose to there, and how fast that moves away, in m/s. */
export interface Ahead {
  readonly gap: number;
  readonly speed: number;
}

/** What those in a scene do besides keeping to their ways and to the pace of those ahead of them. */
export interface Habits<Who extends Mover> {
  /** Who stands still for now, such as those whose turn has not come. */
  readonly waits?: (mover: Who, traffic: Traffic<Who>) => boolean;
  /** What else somebody keeps room to, such as a line where it yields. */
  readonly heeds?: (mover: Who, traffic: Traffic<Who>) => readonly Ahead[];
  /** The pull of somebody with a foot of its own, from the one that a driver of its kind has. */
  readonly foot?: (mover: Who, pull: number) => number;
}

/** Someone in a scene, and where they stand now. */
interface Standing<Who extends Mover> {
  readonly mover: Who;
  readonly pose: Pose;
}

/** Everyone in a scene, driving. A driver keeps to its way, slows down for bends and follows those ahead of it. */
export class Traffic<Who extends Mover = Mover> {
  readonly movers: readonly Who[];
  /** Seconds since the start. */
  time = 0;
  private readonly habits: Habits<Who>;
  /** Where the tail of someone who stands in a place lies on the ways of the others. */
  private readonly tails = new WeakMap<Pose, Map<Way, Passing>>();

  constructor(movers: readonly Who[], habits: Habits<Who>) {
    this.movers = movers;
    this.habits = habits;
  }

  /** Moves everyone on by a short time, in seconds. */
  step(time: number): void {
    this.time += time;
    const { waits } = this.habits;
    const here = this.movers
      .filter(({ gone }) => !gone)
      .map((mover) => ({ mover, pose: poseNow(mover) }));
    const driving = here.filter(({ mover }) => waits?.(mover, this) !== true);
    const pulls = driving.map((one) => this.pullOf(one, here, time));
    driving.forEach(({ mover }, index) => {
      const before = mover.speed;
      mover.speed = Math.max(0, before + pulls[index]! * time);
      mover.at += ((before + mover.speed) / 2) * time;
      // The body leans with the pull, which follows the pedal a little late.
      mover.pull += ((mover.speed - before) / time - mover.pull) * Math.min(1, time * 9);
      mover.gone = mover.at > mover.way.length - mover.size.front;
    });
  }

  /** How much someone pulls away or brakes: towards the speed that the way allows, and behind what is ahead. */
  private pullOf(one: Standing<Who>, here: readonly Standing<Who>[], time: number): number {
    const { mover } = one;
    const { way, size, allowed, speed, at } = mover;
    const { pull: most, brake } = temperOf(mover);
    const nose = Math.round((at + size.axles[0]) / way.step);
    const wanted = Math.max(0.3, allowed[clamp(nose, 0, allowed.length - 1)]!);
    let pull =
      speed > wanted
        ? Math.max(-brake, (wanted - speed) * 2.2)
        : most * (1 - (speed / wanted) ** 4);
    for (const { gap, speed: theirs } of this.aheadOf(one, here)) {
      // The model of a driver who follows another (IDM): room enough to brake for who is ahead.
      const room = 0.35 + speed * 0.25 + (speed * (speed - theirs)) / (2 * Math.sqrt(most * brake));
      const follow =
        most *
        (1 - (speed / Math.max(wanted, 1)) ** 4 - (Math.max(room, 0) / Math.max(gap, 0.02)) ** 2);
      pull = Math.min(pull, follow);
      if (gap < 0.08 && theirs < 0.1) pull = Math.min(pull, -speed / time);
    }
    return clamp(this.habits.foot?.(mover, pull) ?? pull, -7.5, most);
  }

  /** What someone keeps room to: those ahead of it on its way, and what else it heeds. */
  private aheadOf({ mover, pose: me }: Standing<Who>, here: readonly Standing<Who>[]): Ahead[] {
    const { way, size, at } = mover;
    const ahead = [...(this.habits.heeds?.(mover, this) ?? [])];
    for (const { mover: other, pose } of here) {
      const [east, north] = [pose.x - me.x, pose.y - me.y];
      if (other === mover || east * east + north * north > 1600) continue;
      const tail = this.tailOn(way, pose, other.size.rear);
      if (tail.at < at || tail.off >= (size.half + other.size.half) * 0.92) continue;
      // Who drives another way than this one is not ahead of it.
      if (Math.cos(way.at(tail.at).angle - pose.angle) < 0.35) continue;
      ahead.push({ gap: tail.at - at - size.front - 1.6, speed: other.speed });
    }
    return ahead;
  }

  /** Where the tail of someone in a pose passes a way. It looks again only when that one has moved. */
  private tailOn(way: Way, pose: Pose, rear: number): Passing {
    let tails = this.tails.get(pose);
    if (tails === undefined) {
      tails = new Map();
      this.tails.set(pose, tails);
    }
    let tail = tails.get(way);
    if (tail === undefined) {
      tail = way.near(pose.x - Math.cos(pose.angle) * rear, pose.y - Math.sin(pose.angle) * rear);
      tails.set(way, tail);
    }
    return tail;
  }
}

/** A stretch of a way on which one drives no faster than a speed, in metres along it and in m/s. */
export interface SlowStretch {
  readonly from: number;
  readonly to: number;
  readonly most: number;
}

/** The highest speed at each point of a way: that of who drives there, and what the bends and the slow stretch ahead allow. */
export function speedsAlong(
  way: Way,
  kind: RoadUserKind,
  top: number,
  slow?: SlowStretch,
): readonly number[] {
  const { brake, bend } = tempers[kind];
  const speeds = way.bends.map((now, index) => {
    const at = index * way.step;
    const most = slow !== undefined && at >= slow.from && at < slow.to ? slow.most : top;
    return Math.min(top, most, Math.sqrt(bend / Math.max(Math.abs(now), 1e-4)));
  });
  for (let index = speeds.length - 2; index >= 0; index -= 1) {
    const next = speeds[index + 1]!;
    speeds[index] = Math.min(speeds[index]!, Math.sqrt(next * next + 2 * brake * 0.62 * way.step));
  }
  return speeds;
}
