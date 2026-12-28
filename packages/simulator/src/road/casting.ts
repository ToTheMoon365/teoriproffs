// Those whom the learner meets in a drive on a road. A seed gives the same
// traffic each time, and another seed another one, so that a drive is never the
// same twice and every one of them can be tested.
import { random } from '../random.ts';
import { colours, type RoadUserKind } from '../scene.ts';

import type { DeerCome } from './deer.ts';
import { driverIn, sizeOf, type Form, type RoadDriver } from './driver.ts';
import { startIn, type RoadEvent, type Start } from './events.ts';
import type { TrainComes } from './level-crossing.ts';
import type { OnFootComes } from './on-foot.ts';
import type { Passes } from './passer.ts';
import { laneAt, type LaneId, type Railway, type Road, type SideRoad } from './road.ts';
import type { Shadow } from './traffic.ts';
import { turningOff } from './turning-off.ts';

/** Everyone in a drive but the learner, and what else comes. */
export interface Cast {
  readonly others: readonly RoadDriver[];
  readonly shadow?: Shadow;
  /** Who drives past the learner on a country road. */
  readonly passer?: Passes;
  /** Those whom the drive is about, such as the lorry to drive past, from the nearest. */
  readonly about: readonly RoadDriver[];
  /** The railway that the learner drives over, and its train when one comes. */
  readonly rails?: { readonly railway: Railway; readonly train?: TrainComes };
  readonly deer?: DeerCome;
  /** Who walks along the road. */
  readonly onFoot?: OnFootComes;
}

export type Between = readonly [least: number, most: number];

/** Someone to put on the road: how far ahead of the learner's car, below zero behind it, and how fast, in km/h. */
export interface Comer {
  readonly lane: LaneId;
  readonly ahead: number;
  readonly kmh: number;
  /** The speed that it wants, when it has another one from the start. */
  readonly wants?: number;
  /** How far behind others it stays, in seconds, and how fast it gets away, in m/s², when that is not what most do. */
  readonly keeps?: number;
  readonly pulls?: number;
  /** Whether it drives faster than the road allows, from the start. */
  readonly hurries?: boolean;
  readonly kind?: RoadUserKind;
  readonly form?: Form;
  /** The side road by which it leaves this one. */
  readonly turnsOff?: SideRoad;
}

export class Casting {
  readonly others: RoadDriver[] = [];
  readonly start: Start;
  private readonly road: Road;
  private readonly seed: number;
  private readonly chance: () => number;
  /** For how long everyone has driven already where the drive of a learner begins, in seconds. */
  readonly before: number;

  constructor(road: Road, event: RoadEvent, seed: number, before: number) {
    this.road = road;
    this.seed = seed;
    this.before = before;
    this.chance = random(seed * 7919);
    this.start = startIn(event);
  }

  between([least, most]: Between): number {
    return least + this.chance() * (most - least);
  }

  add({
    lane,
    ahead,
    kmh,
    wants,
    hurries = false,
    kind = 'car',
    form,
    ...more
  }: Comer): RoadDriver {
    const { road, others, seed, before } = this;
    const there = this.start.s + ahead;
    const colour = kind === 'car' ? colours[(others.length + seed) % colours.length] : undefined;
    const towards = laneAt(road, lane, there)!.towards === true;
    const s = there + (towards ? 1 : -1) * (kmh / 3.6) * before;
    // In a film that begins early somebody may still be on the way to where the road begins.
    const own = laneAt(road, lane, Math.max(s, 0))!;
    // Where a bend or a village slows everybody down, one is that slow from the start.
    const pace = towards ? road.pace?.towards : road.pace?.along;
    const { turnsOff, keeps, pulls } = more;
    const driver = driverIn({ line: road.line, back: road.line.back() }, own, {
      id: `${colour ?? form ?? kind}-${String(others.length)}`,
      kind,
      colour,
      s,
      speed: Math.min(kmh / 3.6, hurries ? Infinity : (pace?.(s) ?? Infinity)),
      wants: (wants ?? kmh) / 3.6,
      keeps,
      pulls,
      form,
      turnsOff: turnsOff && turningOff(road.line, turnsOff, sizeOf(kind, form)),
    });
    others.push(driver);
    return driver;
  }
}
