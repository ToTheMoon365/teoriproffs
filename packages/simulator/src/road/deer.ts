// Deer at the edge of the forest. One runs over the road some way ahead of the
// learner, and another one follows it, as they often do. The second one only
// runs when the car can still stop: no drive shows an animal that is hit.
import { clamp } from '../geometry.ts';

import { needToBrake } from './driver.ts';

/** Where an animal is, along the road and to the left of its line, which way it looks and how fast it runs. */
export interface AnimalNow {
  readonly s: number;
  readonly d: number;
  /** 1 when it looks to the left of the road, and -1 to the right. */
  readonly looks: 1 | -1;
  /** In m/s. */
  readonly speed: number;
}

/** What comes in a drive. */
export interface DeerCome {
  /** Where they come over the road, in metres along it, and from which side. */
  readonly at: number;
  readonly from: 1 | -1;
  /** How far away the learner is when the first one runs, in metres, and how long after it the second one does, in seconds. */
  readonly begins: number;
  readonly next: number;
}

/** How fast a deer runs over a road, in m/s, how quickly it gets there, in m/s², and how far beside the middle of the road each of them stands at first, in metres. */
const runs = { speed: 8.6, pull: 11, first: 12, second: 9.5 };
/** The two edges between which an animal is in somebody's way, and how much room there is beside it, in metres. */
const inWay = { right: -4.2, left: 7.8, aside: 0.8 };
/**
 * How hard the learner can have to brake for an animal that runs, and the
 * others, in m/s², and how near a car is when none runs any more, in metres.
 */
const canStop = { learner: 4.6, others: 3, least: 7 };

/** Somebody on the way to where they come over the road: how far away it is, in metres, and how fast it goes, in m/s. */
export interface Comes {
  readonly room: number;
  readonly speed: number;
}

interface Animal {
  readonly s: number;
  d: number;
  speed: number;
  /** When it began to run, in seconds. */
  runs: number | undefined;
}

/** So far behind the place a car is out of their way, in metres. */
const beyond = 6;

export class Deer {
  readonly at: number;
  private readonly plan: DeerCome;
  private readonly animals: readonly [Animal, Animal];
  private time = 0;

  constructor(plan: DeerCome) {
    this.plan = plan;
    this.at = plan.at;
    const stands = (s: number, d: number): Animal => ({ s, d, speed: 0, runs: undefined });
    // To the left of the road there is a lane more to run over.
    const out = plan.from === 1 ? 3.6 : 0;
    this.animals = [
      stands(plan.at, plan.from * (runs.first + out)),
      stands(plan.at + 2.4, plan.from * (runs.second + out)),
    ];
  }

  /** When the first one began to run, in seconds from the start, and the second one. */
  get began(): number | undefined {
    return this.animals[0].runs;
  }

  get followed(): number | undefined {
    return this.animals[1].runs;
  }

  /** Whether the second one would have run by now, if the car had been able to stop for it. */
  get isDue(): boolean {
    const [{ runs: first }] = this.animals;
    return first !== undefined && this.time >= first + this.plan.next;
  }

  /** Lets time pass, in seconds. None of them runs before a car that could not stop. */
  step(seconds: number, learner: Comes, others: readonly Comes[]): void {
    this.time += seconds;
    const [first, second] = this.animals;
    const canRun =
      stops(learner, canStop.learner) && others.every((one) => stops(one, canStop.others));
    const isNear = learner.room <= this.plan.begins;
    if (first.runs === undefined && isNear && canRun) first.runs = this.time;
    if (second.runs === undefined && this.isDue && canRun) second.runs = this.time;
    for (const animal of this.animals) this.run(animal, seconds);
  }

  private run(animal: Animal, seconds: number): void {
    if (animal.runs === undefined) return;
    animal.speed = Math.min(runs.speed, animal.speed + runs.pull * seconds);
    animal.d -= this.plan.from * animal.speed * seconds;
  }

  /** Those that are on the road now, or on their way there, by their places along it. */
  private get running(): number[] {
    const { from } = this.plan;
    return this.animals
      .filter(({ runs: since, d }) => {
        if (since === undefined) return false;
        return from === 1 ? d > inWay.right : d < inWay.left;
      })
      .map(({ s }) => s);
  }

  /** Where one has to stop for an animal on the road, in metres along it, and where those do who come towards. */
  get stops(): number | undefined {
    const { running } = this;
    return running.length === 0 ? undefined : Math.min(...running) - inWay.aside;
  }
  get stopsTowards(): number | undefined {
    const { running } = this;
    return running.length === 0 ? undefined : Math.max(...running) + inWay.aside;
  }

  /** Those that one can see: standing at the edge of the forest, or running. */
  get now(): readonly AnimalNow[] {
    const looks = this.plan.from === 1 ? -1 : 1;
    return this.animals
      .filter(({ d }) => Math.abs(d) < 60)
      .map(({ s, d, speed }) => ({ s, d: clamp(d, -60, 60), looks, speed }));
  }
}

/** Whether somebody can stop before the place, or is past it. */
const stops = ({ room, speed }: Comes, pull: number): boolean =>
  room < -beyond || (room > canStop.least && needToBrake(speed, room - inWay.aside, 0) < pull);
