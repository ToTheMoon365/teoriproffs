// Someone who drives on a road, and how anybody keeps a distance and comes from
// one lane to another. It draws nothing.
import { clamp, gliding, mix, smooth } from '../geometry.ts';
import type { Moment } from '../playback.ts';
import type { Colour, RoadUserKind, Turn } from '../scene.ts';
import { sizes, type Figure, type Size } from '../traffic.ts';
import type { Track } from '../way.ts';

import type { Line } from './line.ts';
import type { Lane } from './road.ts';
import { corner, nearTheMiddle, stillNear, type TurnsOff } from './turning-off.ts';

/** How fast one gets away and how hard one likes to brake, in m/s², and how far behind others one stays, in seconds. */
export interface Habit {
  readonly pull: number;
  readonly brake: number;
  readonly behind: number;
}

const habits: Readonly<Record<RoadUserKind, Habit>> = {
  car: { pull: 1.4, brake: 2, behind: 1.2 },
  taxi: { pull: 1.4, brake: 2, behind: 1.2 },
  bus: { pull: 0.7, brake: 1.6, behind: 1.6 },
  truck: { pull: 0.5, brake: 1.6, behind: 1.6 },
  bike: { pull: 0.5, brake: 1.5, behind: 1 },
  walker: { pull: 1.6, brake: 2, behind: 1 },
};

/**
 * What somebody is who has the habits of its kind, but looks like something of its own: a tractor is a heavy
 * one, and an A-tractor is a car that was rebuilt to one, which may go no faster than 30 (4 kap. 20 § TF).
 */
export type Form = 'tractor' | 'aTractor';
const forms: Readonly<Record<Form, Size>> = {
  tractor: { front: 2, rear: 1.95, half: 1.2, axles: [1.35, -1.1] },
  aTractor: sizes.car,
};

/** On the way from one lane to another. */
export interface Change {
  readonly from: Lane;
  readonly to: Lane;
  /** How far to the left of the middle of the lane that it leaves it was when it began, in metres. */
  readonly off: number;
  /** How far it has come, from 0 to 1. */
  part: number;
}

export interface RoadDriver extends Figure {
  readonly size: Size;
  readonly colour: Colour | undefined;
  readonly form: Form | undefined;
  readonly habit: Habit;
  /** The side road by which it leaves this one, when it does, and the way that it follows. The learner can still drive on. */
  turnsOff: TurnsOff | undefined;
  way: Track;
  /** How far it has come to the middle of the road, where one keeps before a left turn, from 0 to 1. */
  toMiddle: number;
  /** The lane that it drives in, or that it is on its way to. */
  lane: Lane;
  change: Change | undefined;
  /** Where it is: along the line of the road, and to the left of it, in metres. */
  s: number;
  d: number;
  /** How much it goes to the left for each metre along the line. */
  slant: number;
  /** In m/s, how much that changes in m/s², and the speed that it wants. */
  speed: number;
  pull: number;
  wants: number;
  signal: Turn;
  /** True when it is so far away that nobody sees it any more. */
  gone: boolean;
}

/** What somebody on a road is when a drive begins. */
export interface Begins {
  readonly id: string;
  readonly kind: RoadUserKind;
  readonly colour?: Colour | undefined;
  readonly s: number;
  readonly speed: number;
  /** The speed that it wants, when it has another one from the start. */
  readonly wants?: number | undefined;
  /** How far behind others it stays, in seconds, and how fast it gets away, in m/s², when that is not what most do. */
  readonly keeps?: number | undefined;
  readonly pulls?: number | undefined;
  readonly form?: Form | undefined;
  readonly turnsOff?: TurnsOff | undefined;
}

/** How long it takes to come near the middle of the road before a left turn, in seconds, and for how many metres at least. */
const comesNear = { seconds: 3, metres: 15 };

/** How much somebody takes up. */
export const sizeOf = (kind: RoadUserKind, form?: Form): Size =>
  form === undefined ? sizes[kind] : forms[form];

/** Someone in the middle of a lane. */
export function driverIn(
  { line, back }: { line: Line; back: Track },
  lane: Lane,
  { id, kind, colour, s, speed, wants = speed, keeps, pulls, form, turnsOff }: Begins,
): RoadDriver {
  const towards = lane.towards === true;
  const { behind: seconds, pull, brake } = habits[kind];
  const size = sizeOf(kind, form);
  // Whoever waits for a left turn from the start is near the middle of the road already.
  const waits = turnsOff?.side === 'left' && s > turnsOff.from - comesNear.metres;
  const toMiddle = waits ? 1 : 0;
  return {
    id,
    kind,
    colour,
    form,
    size,
    habit: { pull: pulls ?? pull, brake, behind: keeps ?? seconds },
    turnsOff,
    way: turnsOff?.way ?? (towards ? back : line),
    toMiddle,
    lane,
    change: undefined,
    s,
    d: lane.middle(s) + toMiddle * nearTheMiddle(size.half),
    slant: slopeOf(lane, s),
    speed,
    pull: 0,
    wants,
    signal: 'straight',
    gone: false,
    get at() {
      return towards ? line.length - this.s : this.s;
    },
  };
}

/** How much the middle of a lane goes to the left for each metre. */
const slopeOf = ({ middle }: Lane, s: number): number => middle(s + 0.5) - middle(s - 0.5);

/** The place of someone in the form in which the drawing asks for it. For whoever comes towards the learner the left is on the other side. */
export function momentOf({ at, d, slant, speed, pull, signal, gone, lane }: RoadDriver): Moment {
  return { at, aside: lane.towards === true ? -d : d, slant, speed, pull, signal, gone };
}

/** Where the front and the back of somebody who drives the learner's way are, in metres along the line. */
export const noseOf = ({ s, size, turnsOff }: RoadDriver): number =>
  turnsOff === undefined || s <= turnsOff.from ? s + size.front : turnsOff.nose(s);
export const tailOf = ({ s, size, turnsOff }: RoadDriver): number =>
  turnsOff === undefined || s <= turnsOff.from ? s - size.rear : turnsOff.tail(s);

/** How fast the tail of somebody goes along the road, in m/s. Round a corner it is slower than they are. */
export const tailSpeedOf = ({ s, speed, turnsOff }: RoadDriver): number =>
  turnsOff === undefined || s <= turnsOff.from
    ? speed
    : speed * (turnsOff.tail(s + 0.5) - turnsOff.tail(s - 0.5));

/** How far it is from the nose of one to the tail of another ahead of it, in metres. */
export const gapTo = (one: RoadDriver, ahead: RoadDriver): number => tailOf(ahead) - noseOf(one);

/** Whether somebody has turned off to a side road, so that nobody has it ahead any more. */
export const hasLeft = ({ turnsOff, s }: RoadDriver): boolean =>
  turnsOff !== undefined && s > turnsOff.out;

/** Whether somebody who turns left is in the lane of those who come towards. */
export const isAcross = ({ turnsOff, s }: Pick<RoadDriver, 'turnsOff' | 's'>): boolean => {
  const [into, off] = turnsOff?.across ?? [Infinity, 0];
  return s > into && s < off;
};

/** Whether two lanes are the same one, for those who drive in the middle of it and at its edge. */
export const isSameLane = (one: Lane, other: Lane): boolean =>
  one === other || (isRight(one) && isRight(other) && one.id !== other.id);
const isRight = ({ id }: Lane): boolean => id === 'edge' || id === 'right';

/** Whether somebody is where one drives who keeps to the middle of a lane, or is coming there. */
export function isInWay(driver: RoadDriver, lane: Lane, half = sizes.car.half): boolean {
  if (isAcross(driver) && (lane.id === 'left' || lane.id === 'towards')) return true;
  if (hasLeft(driver)) return false;
  if (isSameLane(driver.lane, lane)) return true;
  const { size, d, s, slant } = driver;
  // Whoever drives aslant takes up more of the road.
  const wide = size.half + Math.abs(slant) * size.front;
  return Math.abs(d - lane.middle(s)) < wide + half + 0.3;
}

/**
 * How hard one has to brake to come no nearer than two metres to somebody
 * ahead, in m/s². Whoever is ahead and brakes may do so until they stand.
 */
export function needToBrake(speed: number, gap: number, theirs: number, theirPull = 0): number {
  const room = gap - 2;
  const faster = Math.max(0, speed - theirs);
  const now = faster ** 2 / (2 * Math.max(room, 0.4));
  // To lift the foot is not to brake.
  if (theirPull > -2) return now;
  const stops = theirs ** 2 / (-2 * theirPull);
  return Math.max(now, speed ** 2 / (2 * Math.max(room + stops, 0.4)));
}

/** The pull of somebody whom nothing hinders, towards the speed that it wants. */
export function freely({ pull }: Habit, speed: number, wants: number): number {
  if (speed >= wants) return Math.max(-1.2, (wants - speed) * 0.5);
  return pull * (1 - (speed / wants) ** 4);
}

/**
 * The pull of somebody behind another: the intelligent driver model of Treiber,
 * Hennecke and Helbing. Whoever is much nearer than they like, because somebody
 * has just come in before them, brakes no harder than it takes, and lets the
 * distance come back softly.
 */
export function behind(
  { pull, brake, behind: seconds }: Habit,
  { speed, wants }: { speed: number; wants: number },
  gap: number,
  theirs: number,
  theirPull = 0,
): number {
  const room = 2 + speed * seconds + (speed * (speed - theirs)) / (2 * Math.sqrt(pull * brake));
  const model =
    pull * (1 - (speed / Math.max(wants, 1)) ** 4 - (Math.max(room, 0) / Math.max(gap, 0.1)) ** 2);
  const needs = needToBrake(speed, gap, theirs, theirPull);
  return Math.max(model, -(needs * 1.25 + (gap < 5 ? 2 : 0.9)));
}

/** So far before it turns off somebody shows it, and is in the middle of its way there, in metres. */
const turns = { shows: 105, middle: 25 };

/** The pull of somebody who is about to turn off, or does it: slow enough for the corner, and no harder than it takes. */
export function toTurnOff({ turnsOff, s, speed }: RoadDriver): number {
  if (turnsOff === undefined) return Infinity;
  const left = turnsOff.from - s;
  if (left <= 0) return (corner.speed - speed) * 1.2;
  const needs = (speed ** 2 - corner.speed ** 2) / (2 * Math.max(left, 0.4));
  // It begins to slow down when that takes as much as one likes to brake.
  return needs > 1.7 ? -needs * 1.05 : Infinity;
}

/** The turn signal of somebody who turns off. */
export const signalToTurnOff = ({ turnsOff, s }: RoadDriver): Turn =>
  turnsOff !== undefined && s > turnsOff.from - turns.shows && s < turnsOff.out + 6
    ? turnsOff.side
    : 'straight';

/** Lets time pass for someone who pulls so much, in seconds. */
export function goOn(driver: RoadDriver, pull: number, seconds: number): void {
  const before = driver.speed;
  driver.speed = Math.max(0, before + clamp(pull, -8, 4) * seconds);
  const metres = ((before + driver.speed) / 2) * seconds;
  driver.s += driver.lane.towards === true ? -metres : metres;
  // The body leans with the pull, which follows the pedal a little late.
  driver.pull += ((driver.speed - before) / seconds - driver.pull) * Math.min(1, seconds * 9);
  aside(driver, seconds);
}

/** How long it takes to come over to the lane beside, in seconds. Whoever drives slowly needs the same metres. */
export const takesToComeOver = (speed: number): number => Math.max(3.6, 28 / Math.max(speed, 0.2));

/** Moves someone aside who is on the way to another lane, and keeps everyone else in the middle of theirs. */
function aside(driver: RoadDriver, seconds: number): void {
  const { change, lane, s, speed, turnsOff } = driver;
  if (change === undefined) {
    const { d: before, toMiddle } = driver;
    driver.d = lane.middle(s);
    driver.slant = slopeOf(lane, s);
    // Whoever turns off comes to the middle of its way first, and stays there.
    if (turnsOff !== undefined) {
      driver.d *= 1 - smooth(turnsOff.from - turns.middle, turnsOff.from, s);
    }
    const goesLeft = turnsOff?.side === 'left' && s > turnsOff.from - turns.shows;
    if (!goesLeft && toMiddle === 0) return;
    const step = Math.min(seconds / comesNear.seconds, (speed * seconds) / comesNear.metres);
    driver.toMiddle = clamp(toMiddle + (goesLeft ? step : -step), 0, 1);
    const near =
      gliding(driver.toMiddle) * stillNear(turnsOff === undefined ? 0 : s - turnsOff.from);
    driver.d += near * nearTheMiddle(driver.size.half);
    const metres = speed * seconds;
    if (metres > 1e-3) driver.slant = (driver.d - before) / metres;
    return;
  }
  change.part = Math.min(1, change.part + seconds / takesToComeOver(speed));
  driver.d = placeIn(change, s, change.part);
  // So much of the way over goes by for each metre along the line.
  const each = 1 / (takesToComeOver(speed) * Math.max(speed, 0.5));
  driver.slant =
    placeIn(change, s + 0.5, change.part + each / 2) -
    placeIn(change, s - 0.5, change.part - each / 2);
  if (change.part === 1) driver.change = undefined;
}

/** How far to the left somebody is who has come so much of the way over. */
const placeIn = ({ from, to, off }: Change, s: number, part: number): number =>
  mix(from.middle(s) + off, to.middle(s), gliding(part));

/** Begins to come over to another lane, or back to the one that it was leaving. */
export function comeOver(driver: RoadDriver, to: Lane): void {
  const { lane, s, d } = driver;
  driver.change = { from: lane, to, off: d - lane.middle(s), part: 0 };
  driver.lane = to;
}

/** How far to the left somebody will be so many metres ahead when it goes on as now, in metres. */
export function asideAhead(driver: RoadDriver, metres: number): number {
  const { change, lane, s, speed, turnsOff, toMiddle, size } = driver;
  const there = s + metres;
  if (change === undefined) {
    const goesLeft = turnsOff?.side === 'left';
    const near = mix(toMiddle, goesLeft ? 1 : 0, smooth(0, comesNear.metres * 2, metres));
    const round = stillNear(goesLeft ? there - turnsOff.from : 0);
    return lane.middle(there) + gliding(near) * round * nearTheMiddle(size.half);
  }
  const each = 1 / (takesToComeOver(speed) * Math.max(speed, 0.5));
  return placeIn(change, there, Math.min(1, change.part + metres * each));
}
