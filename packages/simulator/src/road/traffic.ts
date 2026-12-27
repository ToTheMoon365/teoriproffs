// The others on a road while the learner drives: each keeps a distance to those
// ahead, makes room for whoever shows that they want into the lane (3 kap.
// 43 §), and comes over from a slip road when there is room.
import { clamp } from '../geometry.ts';

import type { Outcome, RoadCar } from './car.ts';
import {
  behind,
  comeOver,
  freely,
  gapTo,
  goOn,
  isInWay,
  needToBrake,
  noseOf,
  tailOf,
  type RoadDriver,
} from './driver.ts';
import { laneAt, type Lane, type Road } from './road.ts';

/** How much somebody eases off for one who wants into the lane before them, in m/s². */
const makesRoom = 1;
/** How hard somebody would have to brake for the learner's car before the teacher holds it in its lane, in m/s². */
const danger = 4.4;
/** How hard the others can brake for the learner's car without an accident, in m/s². */
const hardest = 6;
/**
 * Less than so many seconds to somebody in the lane that one comes into is too
 * close. Whoever is behind has not chosen it, so they need more.
 */
const tooClose = { ahead: 0.5, behind: 0.9 };
/** So many seconds before somebody the learner should come over at least, and the others do. */
const leaves = { learner: 1.2, others: 0.95 };
/** Whoever is so far behind the learner or ahead is out of sight, in metres. */
const sight = { behind: 170, ahead: 620 };
/** So far before the end of their lane those on a slip road want to have stopped, in metres. */
const beforeTheEnd = 14;

export class RoadTraffic {
  readonly others: readonly RoadDriver[];
  /** How hard each one has to brake for the learner's car now, in m/s². */
  readonly brakesForYou = new Map<RoadDriver, number>();
  private readonly road: Road;
  private readonly car: RoadCar;
  /** Those who drive the learner's way, and the learner. */
  private readonly along: readonly RoadDriver[];
  /** Who stays beside the learner, how far behind, in metres, and until when, in seconds. */
  private readonly shadow: Shadow | undefined;
  private time = 0;

  constructor(road: Road, car: RoadCar, others: readonly RoadDriver[], shadow?: Shadow) {
    this.road = road;
    this.car = car;
    this.others = others;
    this.along = [car.driver, ...others.filter(({ lane }) => lane.towards !== true)];
    this.shadow = shadow;
  }

  /** The nearest one ahead of somebody who keeps to a lane, or the nearest behind. */
  nearest(lane: Lane, from: RoadDriver, way: 'ahead' | 'behind'): RoadDriver | undefined {
    let nearest: RoadDriver | undefined;
    let least = Infinity;
    for (const other of this.along) {
      if (other === from) continue;
      const far = way === 'ahead' ? other.s - from.s : from.s - other.s;
      if (far <= 0 || far >= least || !isInWay(other, lane, from.size.half)) continue;
      least = far;
      nearest = other;
    }
    return nearest;
  }

  /** Lets time pass for everyone, in seconds. Gives what came of the learner's arrow. */
  step(seconds: number): Outcome | undefined {
    const { others, car } = this;
    this.time += seconds;
    this.brakesForYou.clear();
    const pulls = others.map((other) => (other.lane.towards === true ? 0 : this.pullOf(other)));
    car.mostBrake = this.mostBrake();
    const outcome = car.step(seconds, others, {
      isClose: (lane) => this.isClose(lane)?.who,
      endangers: (lane) => this.endangers(lane),
    });
    others.forEach((other, index) => {
      goOn(other, pulls[index]!, seconds);
      if (other.lane.id === 'on') this.joins(other);
      else if (other.change === undefined) other.signal = 'straight';
      other.gone = this.isOutOfSight(other);
    });
    return outcome;
  }

  /** Whether nobody sees somebody any more, or not yet. The road has two ends, and there everybody is out of it. */
  private isOutOfSight({ s }: RoadDriver): boolean {
    const far = s - this.car.driver.s;
    return far < -sight.behind || far > sight.ahead || s < 3 || s > this.road.line.length - 3;
  }

  private pullOf(other: RoadDriver): number {
    const { habit, speed, lane, change } = other;
    const { driver } = this.car;
    let pull = this.staysBeside(other) ?? freely(habit, speed, other.wants);
    for (const each of change === undefined ? [lane] : [lane, change.from]) {
      const ahead = this.nearest(each, other, 'ahead');
      if (ahead === undefined) continue;
      const gap = gapTo(other, ahead);
      if (ahead === driver) {
        this.brakesForYou.set(other, needToBrake(speed, gap, driver.speed, driver.pull));
      }
      pull = Math.min(pull, behind(habit, other, gap, ahead.speed, ahead.pull));
    }
    if (lane.id === 'on' && change === undefined) {
      // Nobody brakes for the end of the lane before they have to.
      const needs = speed ** 2 / (2 * Math.max(lane.to - beforeTheEnd - noseOf(other), 0.4));
      if (needs > 1.6) pull = Math.min(pull, -1.15 * needs);
    }
    return Math.min(pull, this.letsIn(other));
  }

  /** The pull of somebody who stays beside the learner for a while, or undefined for everyone else. */
  private staysBeside(other: RoadDriver): number | undefined {
    const { shadow, car, time } = this;
    if (shadow?.who !== other || time > shadow.until) return undefined;
    const place = car.driver.s - shadow.behind;
    return clamp((car.driver.speed + (place - other.s) * 0.6 - other.speed) * 1.4, -3, 2.4);
  }

  /** Who sees that the learner wants into the lane before them eases off a little (3 kap. 43 §, second paragraph). */
  private letsIn(other: RoadDriver): number {
    const { car } = this;
    if (other.lane !== car.aims()) return Infinity;
    const gap = tailOf(car.driver) - noseOf(other);
    if (gap < 0 || gap > other.speed * 2.2) return Infinity;
    return Math.max(behind(other.habit, other, gap, car.driver.speed), -makesRoom);
  }

  /** Whoever is on a slip road comes over to the motorway when there is room. */
  private joins(other: RoadDriver): void {
    const passage = other.lane.beside.left;
    if (other.change !== undefined || passage === undefined) return;
    if (other.s > passage.from - 60) other.signal = 'left';
    if (other.s < passage.from + 12) return;
    const to = laneAt(this.road, passage.to, other.s)!;
    if (this.hasRoom(other, to, 0)) comeOver(other, to);
  }

  /** Whether somebody can come over to a lane so many seconds from now and hinder nobody there. The learner looks round first. */
  hasRoom(
    driver: RoadDriver,
    lane: Lane,
    later = driver === this.car.driver ? 1.3 + this.car.looksFor : 1.3,
  ): boolean {
    const after = this.nearest(lane, driver, 'behind');
    if (after !== undefined) {
      const gap = gapTo(after, driver) + (driver.speed - after.speed) * later;
      const least = driver === this.car.driver ? leaves.learner : leaves.others;
      if (gap < Math.max(4, after.speed * least)) return false;
      if (needToBrake(after.speed, gap, driver.speed) > 0.6) return false;
    }
    const before = this.nearest(lane, driver, 'ahead');
    if (before === undefined) return true;
    const gap = gapTo(driver, before) + (before.speed - driver.speed) * later;
    return (
      gap > Math.max(4, driver.speed * 0.75) && needToBrake(driver.speed, gap, before.speed) < 0.9
    );
  }

  /**
   * Whom the learner's car would be too close to when it has come over to a
   * lane, and how close, in seconds, and whether it is behind the car.
   */
  isClose(lane: Lane): { who: RoadDriver; seconds: number; behind: boolean } | undefined {
    const { driver } = this.car;
    const after = this.nearest(lane, driver, 'behind');
    const before = this.nearest(lane, driver, 'ahead');
    // It takes a moment until the car is in the lane.
    const later = 1.4;
    const all = [
      ...(after === undefined
        ? []
        : [
            {
              who: after,
              behind: true,
              seconds:
                (gapTo(after, driver) + (driver.speed - after.speed) * later) /
                Math.max(after.speed, 1),
            },
          ]),
      ...(before === undefined
        ? []
        : [
            {
              who: before,
              behind: false,
              seconds:
                (gapTo(driver, before) + (before.speed - driver.speed) * later) /
                Math.max(driver.speed, 1),
            },
          ]),
    ];
    return all
      .filter(({ seconds, behind }) => seconds < tooClose[behind ? 'behind' : 'ahead'])
      .sort((one, other) => one.seconds - other.seconds)[0];
  }

  /**
   * How hard the learner can brake so that whoever is close behind can still
   * stop, in m/s². No drive shows two who touch (SYS-185). When somebody is
   * close ahead, the learner brakes as hard as it takes.
   */
  private mostBrake(): number {
    const { driver } = this.car;
    const { lane, change, speed } = driver;
    const ahead = this.nearest(lane, driver, 'ahead');
    if (
      ahead !== undefined &&
      needToBrake(speed, gapTo(driver, ahead), ahead.speed, ahead.pull) > 3
    ) {
      return Infinity;
    }
    let most = Infinity;
    for (const each of change === undefined ? [lane] : [lane, change.from]) {
      const after = this.nearest(each, driver, 'behind');
      if (after === undefined) continue;
      // The learner has to roll at least so far that they stop behind the car.
      const rolls = after.speed ** 2 / (2 * hardest) - (gapTo(after, driver) - 1);
      if (rolls > 0) most = Math.min(most, speed ** 2 / (2 * rolls));
    }
    return most;
  }

  /** Who could not brake in time if the learner came over to a lane now, or for whom the learner could not. */
  private endangers(lane: Lane): RoadDriver | undefined {
    const { driver } = this.car;
    const after = this.nearest(lane, driver, 'behind');
    if (after !== undefined) {
      const gap = tailOf(driver) - noseOf(after);
      if (needToBrake(after.speed, gap, driver.speed, driver.pull) > danger) return after;
    }
    const before = this.nearest(lane, driver, 'ahead');
    if (before === undefined) return undefined;
    const gap = tailOf(before) - noseOf(driver);
    return needToBrake(driver.speed, gap, before.speed) > danger ? before : undefined;
  }
}

/** Somebody who stays beside the learner for a while, where the mirrors do not show them. */
export interface Shadow {
  readonly who: RoadDriver;
  /** How far behind the learner's middle its middle stays, in metres. */
  readonly behind: number;
  /** Until when, in seconds from the start. */
  readonly until: number;
}
