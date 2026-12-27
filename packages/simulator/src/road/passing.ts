// What it takes to drive past somebody on a country road, where one has to use
// the lane of those who come towards (3 kap. 36 §): for how long one is there,
// and how far away the next one who comes is by then.
import { clamp } from '../geometry.ts';

import { noseOf, tailOf, type RoadDriver } from './driver.ts';

/** The most that the learner's car pulls away at a speed, in m/s². */
const mostPull = (speed: number): number => Math.min(2.4, 46 / Math.max(speed, 1));

/** How far ahead of somebody the car is before it goes back to the right, in seconds and at least in metres, and how long it then takes until it has left the other lane. */
const back = { seconds: 0.95, least: 7, takes: 2.3 };
/** One who drives past nobody is in the other lane for so long at least, in seconds. */
const least = 5;
/** Nobody works out a longer time than this, in seconds. */
const longest = 40;
const step = 0.1;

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
 */
export function takesToPass(
  car: Pick<RoadDriver, 's' | 'speed' | 'size'>,
  who: RoadDriver | undefined,
  limit: number,
): Takes {
  let { s, speed } = car;
  const { size } = car;
  let seconds = 0;
  const isPast = (): boolean => {
    if (who === undefined) return seconds >= least;
    const nose = noseOf(who) + who.speed * seconds;
    return s - size.rear > nose + Math.max(back.least, who.speed * back.seconds);
  };
  while (!isPast() && seconds < longest) {
    const pull = mostPull(speed) * clamp((limit - speed) / 1.2, 0, 1);
    speed += pull * step;
    s += speed * step;
    seconds += step;
  }
  return {
    seconds: seconds + back.takes,
    metres: s + speed * back.takes - car.s,
    speed,
  };
}

/** How it goes to drive past now, with somebody who comes towards. */
export interface Meets {
  readonly who: RoadDriver;
  /** How long it is until the two are beside each other when nobody changes the speed, in seconds. */
  readonly beside: number;
  /** How much time is left between them when the car has gone back to the right, in seconds. Below zero it does not work. */
  readonly spare: number;
}

/** What is left before somebody who comes towards, when the car drives past now. */
export function meets(car: RoadDriver, who: RoadDriver, takes: Takes): Meets {
  const gap = noseOfTowards(who) - noseOf(car);
  const left = gap - takes.metres - who.speed * takes.seconds;
  return {
    who,
    beside: gap / Math.max(car.speed + who.speed, 1),
    spare: left / Math.max(takes.speed + who.speed, 1),
  };
}

/** Where the front of somebody is who comes towards, in metres along the road, and where its back is. */
export const noseOfTowards = ({ s, size }: RoadDriver): number => s - size.front;
const tailOfTowards = ({ s, size }: RoadDriver): number => s + size.rear;

/** Whether somebody who comes towards has driven past the car. */
export const hasPassed = (who: RoadDriver, car: RoadDriver): boolean =>
  tailOfTowards(who) < tailOf(car);
