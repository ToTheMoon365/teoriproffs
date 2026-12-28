// A railway across the road while somebody drives there: its red lights, its
// barriers and its train, from when the learner comes near until the way is
// free again (2 kap. 7 § TF).
import { clamp } from '../geometry.ts';

import { railsPlaces } from './country-road.ts';
import { tailOf, type RoadDriver } from './driver.ts';
import type { Railway } from './road.ts';

/** What one sees of a railway at one moment. */
export interface RailsNow {
  /** Which railway it is, by the middle of its rails in metres along the road. */
  readonly at: number;
  /** Whether it has red lights although it has no barriers. */
  readonly lights?: true;
  /** Whether its two red lights blink. */
  readonly red: boolean;
  /** How far down the barriers are, from 0 to 1. */
  readonly down: number;
  /** How far the front of the train has come past the middle of the road, below zero before it, in metres. It is undefined when no train comes. */
  readonly train: number | undefined;
}

/** How long a train is and how fast it goes, in metres and m/s. */
export const train = { long: 74, speed: 27 } as const;

/** Where there are no lights one can still stop at this speed so far before the line, in km/h and metres. */
export const looksAt = { before: 25, kmh: 45 } as const;

/** What happens after the lights turn red, in seconds. */
const times = { falls: 2.5, down: 8.5, rises: 1.2, up: 6.2, dark: 0.6 };
/** A train is seen so many seconds before it is at the road, and whoever has not driven over by then waits. */
const near = 9.5;
/** So much room there has to be between who is ahead and a car that has left the rails behind it, in metres. */
const between = 1;

/**
 * What comes in a drive: how far the learner is from the line when it begins, in
 * metres, and when the train is at the road after that, in seconds. Where the
 * lights blink already when the learner comes, it has gone on for some seconds.
 */
export interface TrainComes {
  readonly begins: number;
  readonly comes: number;
  readonly since?: number;
}

export class LevelCrossing {
  readonly railway: Railway;
  /** Where one stops who drives the learner's way, and who comes towards. */
  readonly line: number;
  readonly lineTowards: number;
  /** From where on the learner drives so slowly that they can stop, where they have to look for a train themselves. */
  readonly looksFrom: number;
  /** Whether red lights show there that one has to stop, with barriers or without. */
  readonly hasLights: boolean;
  private readonly plan: TrainComes | undefined;
  /** For how long it has gone on, in seconds, or undefined until it begins, and whether the learner is so near that it goes on. */
  private time: number | undefined;
  private goesOn = false;

  /** @param plan When no train comes in the drive, there is none. */
  constructor(railway: Railway, plan?: TrainComes) {
    this.railway = railway;
    this.line = railway.at - railsPlaces.line;
    this.lineTowards = railway.at + railsPlaces.line;
    this.looksFrom = this.line - looksAt.before;
    this.hasLights = railway.barriers || railway.lights === true;
    this.plan = plan;
    this.time = plan?.since;
  }

  /** When the last of the train has left the road, in seconds after it began. */
  private get gone(): number {
    return (this.plan?.comes ?? 0) + (train.long + 5) / train.speed;
  }

  /** Lets time pass, in seconds. `nose` is where the front of the learner's car is, in metres along the road. */
  step(seconds: number, nose: number): void {
    const { plan, line } = this;
    if (plan === undefined) return;
    if (!this.goesOn) {
      this.goesOn = line - nose <= plan.begins && nose < line;
      if (this.goesOn) this.time ??= 0;
      return;
    }
    this.time = (this.time ?? 0) + seconds;
  }

  /** Whether one has to stop at the line now: for the lights and the barriers, or for a train where there are none (2 kap. 7 §, second paragraph). */
  get isClosed(): boolean {
    const { time, plan } = this;
    if (time === undefined || plan === undefined) return false;
    if (this.hasLights) return this.now.red;
    return time > plan.comes - near && time < this.gone;
  }

  /** Whether a car can come so far over the rails that it is out of the way of a train, behind who is ahead of it. */
  hasRoomFor({ size }: RoadDriver, ahead: RoadDriver | undefined): boolean {
    if (ahead === undefined) return true;
    return tailOf(ahead) > this.railway.at + railsPlaces.safe + size.front + size.rear + between;
  }

  /** How many seconds it is until the train is at the road, or undefined when none is on its way. */
  get comesIn(): number | undefined {
    const { time, plan } = this;
    if (time === undefined || plan === undefined || time > plan.comes) return undefined;
    return plan.comes - time;
  }

  get now(): RailsNow {
    const { time, plan, railway, gone } = this;
    const { at, lights } = railway;
    const which = { at, ...(lights === true && { lights }) };
    if (time === undefined || plan === undefined) {
      return { ...which, red: false, down: 0, train: undefined };
    }
    const position = (time - plan.comes) * train.speed;
    const seen = position < train.long + 260 ? position : undefined;
    const rises = gone + times.rises;
    if (!railway.barriers) {
      return { ...which, red: lights === true && time < rises, down: 0, train: seen };
    }
    const falls = clamp((time - times.falls) / (times.down - times.falls), 0, 1);
    const up = clamp((time - rises) / (times.up - times.rises), 0, 1);
    return {
      ...which,
      red: time < rises + (times.up - times.rises) + times.dark,
      down: Math.min(falls, 1 - up),
      train: seen,
    };
  }
}
