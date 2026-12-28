// What it takes to turn left over the lane of those who come towards. Somebody
// turns only when nobody comes there who would have to brake, from ahead or
// from behind (3 kap. 24 and 26 §§).
import { noseOf, tailOf, type RoadDriver } from './driver.ts';
import { noseOfTowards, tailOfTowards } from './passing.ts';
import { corner, type TurnsOff } from './turning-off.ts';

/** How fast the car pulls away, and how softly one slows down before the corner, in m/s². */
const pulls = { away: 2.4, back: 1.7 };
/** So far before a corner, in metres, the gas gives no more than this speed, in m/s, so that the car can take it. */
const beforeCorner = { metres: 26, speed: 5.6 };
/** How fast one can be at most when a corner begins, in m/s. Whoever is faster drives on past it. */
export const fastestAtCorner = 7;
/** Where a car that turns is in the other lane, from where its corner begins, in metres along the road: from its own nose to the outer side of its way. */
const crossing = { near: 3.5, far: corner.radius + 1.4 };
/** How far it is from the nose of somebody to where a car that turns there crosses their lane, in metres. */
export const roomBefore = (who: RoadDriver, { from }: TurnsOff): number =>
  who.lane.towards === true
    ? noseOfTowards(who) - from - crossing.far
    : from + crossing.near - noseOf(who);
/** Whoever comes towards and leaves the crossing so long before the car is there is out of its way, in seconds, and so much longer for each second until then. */
const gone = { least: 0.7, each: 0.15 };
const step = 0.1;
/** Nobody works out a longer time than this, in seconds. */
const longest = 20;

/** The speed with which one can be at a place before a corner, or in it, in m/s. */
export const speedBeforeCorner = ({ from }: TurnsOff, s: number, pull = pulls.back): number =>
  s >= from ? corner.speed : Math.sqrt(corner.speed ** 2 + 2 * pull * (from - s));

/** The highest speed that the gas gives before a corner and in it, in m/s. */
export function mostGas({ from, across }: TurnsOff, s: number): number {
  if (s < from) return from - s < beforeCorner.metres ? beforeCorner.speed : Infinity;
  return s < (across?.[1] ?? from) ? corner.speed : Infinity;
}

/** How long it takes until the car comes into the other lane and until it has left it, when nothing holds it from now on, in seconds. */
export function takesToTurn(
  { s: at, speed: now }: Pick<RoadDriver, 's' | 'speed'>,
  turn: TurnsOff,
): { readonly into: number; readonly off: number } {
  const [from, until] = turn.across ?? [at, at];
  let [s, speed, seconds] = [at, now, 0];
  let into: number | undefined = s > from ? 0 : undefined;
  while (s < until && seconds < longest) {
    const gas = mostGas(turn, s);
    if (speed < gas) speed = Math.min(gas, speed + pulls.away * step);
    speed = Math.min(speed, speedBeforeCorner(turn, s));
    s += speed * step;
    seconds += step;
    // To the metre, so that the time changes evenly and what the teacher says does not flicker.
    if (s > from) into ??= seconds - (s - from) / speed;
    if (s > until) seconds -= (s - until) / speed;
  }
  return { into: into ?? seconds, off: seconds };
}

/** Somebody who comes over the way of the car, and how much time is left before them when the car has turned, in seconds. Below zero it is not out of their way by then. */
export interface Comes {
  readonly who: RoadDriver;
  readonly spare: number;
}

/** The one for whom there is least time when the learner's car turns left now: somebody who comes towards, or who drives past from behind. */
export function comesInTurn(
  car: RoadDriver,
  turn: TurnsOff,
  others: readonly RoadDriver[],
): Comes | undefined {
  const { into, off } = takesToTurn(car, turn);
  const by = into - gone.least - gone.each * into;
  let least: Comes | undefined;
  for (const who of others) {
    const { lane, change, gone: isGone } = who;
    const towards = lane.towards === true;
    if (isGone || !(towards || lane.id === 'left' || change?.from.id === 'left')) continue;
    // Nobody turns before somebody who drives past from behind is past the car itself.
    const speed = Math.max(who.speed, 1);
    const leaves = towards
      ? tailOfTowards(who) - turn.from - crossing.near
      : noseOf(car) - tailOf(who);
    if (leaves < 0 || (towards && leaves / speed < by)) continue;
    const spare = roomBefore(who, turn) / speed - off;
    if (least === undefined || spare < least.spare) least = { who, spare };
  }
  return least;
}

/**
 * How hard somebody has to brake who comes to where the learner's car crosses
 * their way: just so much that it is out of it by then, or until they stand, in
 * m/s². `room` is how far it is, in metres, and `off` how long the car is there.
 */
export function brakesForTurn(speed: number, room: number, off: number): number {
  const metres = Math.max(room, 0.5);
  if (speed * off <= metres) return 0;
  const slower = (2 * (speed * off - metres)) / off ** 2;
  return slower * off > speed ? speed ** 2 / (2 * metres) : slower;
}
