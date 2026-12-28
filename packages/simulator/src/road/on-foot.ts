// Somebody who walks along the country road, where there is no pavement: on the
// shoulder, and to the left in their own way, so that they see who comes (7 kap.
// 1 § TF). That is on the learner's side of the road, and towards the learner.
import { onShoulder } from './country-road.ts';
import type { RoadDriver } from './driver.ts';

/** Where somebody on foot is, along the road and to the left of its line in metres, and how fast they walk, in m/s. */
export interface OnFootNow {
  readonly s: number;
  readonly d: number;
  readonly speed: number;
}

/** Who comes in a drive: from where along the road, in metres, and how fast, in m/s. */
export interface OnFootComes {
  readonly from: number;
  readonly speed: number;
}

/** How much room somebody takes up to each side, in metres. */
const half = 0.28;

export class OnFoot {
  /** Where they are along the road, in metres. */
  s: number;
  readonly speed: number;

  constructor({ from, speed }: OnFootComes) {
    this.s = from;
    this.speed = speed;
  }

  /** Lets time pass, in seconds. They come towards the learner. */
  step(seconds: number): void {
    this.s -= this.speed * seconds;
  }

  /** How much room there is between them and the side of a car, in metres. */
  roomTo({ d, size }: Pick<RoadDriver, 'd' | 'size'>): number {
    return d - size.half - (onShoulder + half);
  }

  get now(): OnFootNow {
    const { s, speed } = this;
    return { s, d: onShoulder, speed };
  }
}
