// What it takes to drive past somebody on a country road, where one has to use
// the lane of those who come towards (3 kap. 36 §): for how long one is there,
// and how far away the next one who comes is by then.
import { clamp } from '../geometry.ts';

import { noseOf, tailOf, takesToComeOver, type RoadDriver } from './driver.ts';

/** The most that the learner's car pulls away at a speed, in m/s². */
const mostPull = (speed: number): number => Math.min(2.4, 46 / Math.max(speed, 1));

/** How far ahead of somebody the car is before one wants back to the right, in seconds and at least in metres. */
const back = { seconds: 0.95, least: 7 };
/** So much of the way over it takes until the car has left the lane that it comes from. */
export const leavesAt = 0.62;
/** One who drives past nobody is in the other lane for so long at least, in seconds. */
const least = 5;
/** Nobody works out a longer time than this, in seconds. */
const longest = 40;
const step = 0.1;

/**
 * How long it is before the car begins to come over, in seconds: somebody looks
 * round first (D-225), and then the arrow shows for a while. `out` is what is
 * left of it before the car goes out, and `back` what it takes before it goes
 * back to the right.
 */
export interface Before {
  readonly out: number;
  readonly back: number;
}

/** How long it takes until the car has left the lane of those who come towards, from when the learner wants back to the right, in seconds. */
export const takesToGoBack = (speed: number, before: Before): number =>
  before.back + leavesAt * takesToComeOver(speed);

/** What it takes until the car has left the lane of those who come towards. */
export interface Takes {
  readonly seconds: number;
  /** How far the car comes by then, in metres. */
  readonly metres: number;
  /** How fast it goes then, in m/s. */
  readonly speed: number;
}

/**
 * How long the car is in the other lane when it drives past somebody with the
 * gas held, from now. `limit` is the highest speed that is allowed, in m/s.
 * Until the car goes out it follows whoever is ahead, and the others come
 * nearer.
 */
export function takesToPass(
  car: Pick<RoadDriver, 's' | 'speed' | 'size'>,
  who: RoadDriver | undefined,
  limit: number,
  before: Before,
): Takes {
  let { s, speed } = car;
  const { size } = car;
  let seconds = 0;
  const isPast = (): boolean => {
    if (who === undefined) return seconds >= before.out + least;
    const nose = noseOf(who) + who.speed * seconds;
    return s - size.rear > nose + Math.max(back.least, who.speed * back.seconds);
  };
  while (!isPast() && seconds < longest) {
    const pull = seconds < before.out ? 0 : mostPull(speed) * clamp((limit - speed) / 1.2, 0, 1);
    speed += pull * step;
    s += speed * step;
    seconds += step;
  }
  const goesBack = takesToGoBack(speed, before);
  return { seconds: seconds + goesBack, metres: s + speed * goesBack - car.s, speed };
}

/**
 * Why nobody may drive past somebody now, besides for those who come towards:
 * one would not be back before the line is whole, somebody behind has begun to
 * drive past already, or who is ahead turns left (3 kap. 11 and 32 §§).
 */
export type Bars =
  | { readonly why: 'line'; readonly who?: undefined }
  | { readonly why: 'behind' | 'turns'; readonly who: RoadDriver };

/** How it goes to drive past now, with somebody who comes towards. */
export interface Meets {
  readonly who: RoadDriver;
  /** How long it is until the two are beside each other when nobody changes the speed, in seconds. */
  readonly beside: number;
  /** How much time is left between them when the car has gone back to the right, in seconds. Below zero it does not work. */
  readonly spare: number;
}

/** How long it is until the car and somebody who comes towards are beside each other when nobody changes the speed, in seconds. */
export const besideIn = (car: RoadDriver, who: RoadDriver): number =>
  (noseOfTowards(who) - noseOf(car)) / Math.max(car.speed + who.speed, 1);

/** What is left before somebody who comes towards, when the car drives past now. */
export function meets(car: RoadDriver, who: RoadDriver, takes: Takes): Meets {
  const gap = noseOfTowards(who) - noseOf(car);
  const left = gap - takes.metres - who.speed * takes.seconds;
  return {
    who,
    beside: besideIn(car, who),
    spare: left / Math.max(takes.speed + who.speed, 1),
  };
}

/** Where the front of somebody is who comes towards, in metres along the road, and where its back is. */
export const noseOfTowards = ({ s, size }: RoadDriver): number => s - size.front;
export const tailOfTowards = ({ s, size }: RoadDriver): number => s + size.rear;

/** Whether somebody who comes towards has driven past the car. */
export const hasPassed = (who: RoadDriver, car: RoadDriver): boolean =>
  tailOfTowards(who) < tailOf(car);
