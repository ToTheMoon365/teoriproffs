// The others on a road while the learner drives: each keeps a distance to those
// ahead, makes room for whoever shows that they want into the lane (3 kap.
// 43 §), and comes over from a slip road when there is room. On a country road
// they also come towards the learner, slow down for a bend and a village, stop
// where one has to, and turn off to the side roads.
import { clamp } from '../geometry.ts';

import type { Outcome, RoadCar } from './car.ts';
import {
  behind,
  comeOver,
  freely,
  gapTo,
  goOn,
  hasLeft,
  isAcross,
  isInWay,
  needToBrake,
  noseOf,
  signalToTurnOff,
  tailOf,
  tailSpeedOf,
  takesToComeOver,
  toTurnOff,
  type RoadDriver,
} from './driver.ts';
import {
  brakesForTurn,
  comesInTurn,
  mostGas,
  roomBefore,
  takesToTurn,
  type Comes,
} from './left-turn.ts';
import { Passer, type Passes } from './passer.ts';
import {
  besideIn,
  hasPassed,
  meets,
  noseOfTowards,
  takesToPass,
  type Bars,
  type Before,
  type Meets,
} from './passing.ts';
import { laneAt, wholeAt, type Lane, type Road } from './road.ts';
import { corner } from './turning-off.ts';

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
/** Nobody stops at a line who would have to brake harder than so for it, in m/s². They are over it before it matters. */
const stopsFor = 3.6;
/** Whoever turns left waits when somebody comes towards them who is there within so many seconds. */
const turnsBefore = 5.2;
/** How hard the learner's car can brake when it has to, in m/s², how much room there is then between it and who comes towards, in metres, and from how many seconds before they meet that one looks after it. */
const headOn = { pull: 6.5, room: 7, sees: 5 };
/** Less than so many seconds are too few between the learner who drives past somebody and who comes towards, and one whom the learner meets as soon as this is only waited for. */
const spares = { least: 1, soon: 2.6 };
/** Whoever comes from behind in the left lane and is so near drives past already, in metres. */
const passesFrom = 150;
/** So far before a whole line the car has to be back in its lane, in metres. */
const beforeTheLine = 12;
/** So much faster than the road allows somebody drives who is in a hurry. */
const hurry = 1.24;
/** While they come out from behind the learner they may have to brake so hard, in m/s², and are at least so far behind, in metres. */
const comesOut = { needs: 1.6, gap: 4 };
/** Whoever has just driven past somebody is so many seconds ahead before one comes out behind them. */
const after = 2;
/** Whom one drives past is so much slower than one may drive, in m/s, and so near, in metres. */
const slow = { by: 2, near: 90 };
/** So much of the way over it takes until the car is beside whom it drives past, and so much room a learner leaves before them until then, in metres. */
const beside = { part: 0.6, room: 9 };

/** So far ahead one looks for a stretch where one has to be slower, and so far it is between two places where one looks, in metres. */
const looksFor = { ahead: 180, each: 4 };

/** The learner's brake stops the car before the middle of the road when somebody comes within less than so much time after the turn, in seconds. */
const waitsWith = 1.8;
/**
 * So far from where the learner's car crosses their lane somebody wants to stop,
 * in metres, and from which pull on they press the brake for it, in m/s².
 * Whoever is slower than so, in m/s, and that near, in metres, stands there.
 */
const forTurn = { room: 1.5, brakes: 0.4, slow: 3, near: 12 };

/** Where those who drive have to stop now, in metres along the road, by which way they come: at a railway that is closed, or for an animal. */
export interface Stops {
  readonly along: readonly number[];
  readonly towards: readonly number[];
  /** Where the learner has to be slower, or to stop, and how slow, in m/s. */
  readonly learner: readonly { readonly at: number; readonly speed: number }[];
}
/** Where that is now, with who is ahead of the learner. */
export type StopsNow = (ahead: RoadDriver | undefined) => Stops;
const nowhere: Stops = { along: [], towards: [], learner: [] };

export class RoadTraffic {
  readonly others: readonly RoadDriver[];
  /** How hard each one has to brake for the learner's car now, in m/s². */
  readonly brakesForYou = new Map<RoadDriver, number>();
  private readonly road: Road;
  private readonly car: RoadCar;
  /** Those who drive the learner's way, and the learner. */
  private readonly along: readonly RoadDriver[];
  /** Those who come towards the learner on the same road, from the nearest. Nothing is between them and the learner. */
  private readonly towards: readonly RoadDriver[];
  /** Who stays beside the learner, how far behind, in metres, and until when, in seconds. */
  private readonly shadow: Shadow | undefined;
  /** Who drives past the learner on a country road. */
  readonly passer: Passer | undefined;
  private readonly stops: StopsNow;
  private time = 0;

  constructor(
    road: Road,
    car: RoadCar,
    others: readonly RoadDriver[],
    {
      shadow,
      passer,
      stops = () => nowhere,
    }: {
      shadow?: Shadow | undefined;
      passer?: Passes | undefined;
      stops?: StopsNow;
    } = {},
  ) {
    this.road = road;
    this.car = car;
    this.others = others;
    this.along = [car.driver, ...others.filter(({ lane }) => lane.towards !== true)];
    this.towards =
      road.kind === 'countryRoad'
        ? others.filter(({ lane }) => lane.towards === true).sort((one, other) => one.s - other.s)
        : [];
    this.shadow = shadow;
    this.passer = passer && new Passer(passer);
    this.stops = stops;
  }

  /** The nearest one ahead of somebody who keeps to a lane, or the nearest behind. */
  nearest(lane: Lane, from: RoadDriver, way: 'ahead' | 'behind'): RoadDriver | undefined {
    // Whoever has turned off has nobody of this road ahead or behind any more.
    if (hasLeft(from)) return undefined;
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
    const { driver } = car;
    const stops = this.stops(this.nearest(driver.lane, driver, 'ahead'));
    const pulls = others.map((other) =>
      other.lane.towards === true ? this.pullTowards(other, stops) : this.pullOf(other, stops),
    );
    car.mostBrake = this.mostBrake();
    car.needsBrake = car.brake ? this.needsBrake(stops.learner) : undefined;
    car.fastestOut = car.gas ? this.mostGas() : Infinity;
    const outcome = car.step(seconds, others, {
      isClose: (lane) => this.isClose(lane)?.who,
      endangers: (lane) => this.endangers(lane),
      bars: (lane) => (lane.id === 'left' ? this.barsNow() : undefined),
      meets: (lane) => this.meetsThere(lane),
    });
    others.forEach((other, index) => {
      goOn(other, pulls[index]!, seconds);
      if (other.lane.id === 'on') this.joins(other);
      else if (other === this.passer?.who) this.letPass(this.passer, seconds);
      else if (other.change === undefined) other.signal = signalToTurnOff(other);
      other.gone = this.isOutOfSight(other);
    });
    return outcome;
  }

  /** The highest speed that the learner's gas gives now, in m/s: before a corner and in it, or on the way out past somebody. */
  private mostGas(): number {
    const { corner, driver, heads } = this.car;
    if (corner !== undefined) {
      return driver.turnsOff === undefined ? Infinity : mostGas(corner, driver.s);
    }
    return heads === 'left' || driver.lane.id === 'left' ? this.fastestOut() : Infinity;
  }

  /** Whether nobody sees somebody any more, or not yet. The road has two ends, and there everybody is out of it. */
  private isOutOfSight({ s, way }: RoadDriver): boolean {
    const far = s - this.car.driver.s;
    return far < -sight.behind || far > sight.ahead || s < 3 || s > way.length - 3;
  }

  private pullOf(other: RoadDriver, stops: Stops): number {
    const { habit, speed, lane, change } = other;
    const { driver } = this.car;
    const pace = this.road.pace?.along(other.s) ?? Infinity;
    const wants = Math.min(other.wants, other === this.passer?.who ? pace * hurry : pace);
    let pull = this.staysBeside(other) ?? freely(habit, speed, wants);
    if (hasLeft(other)) return toTurnOff(other);
    for (const each of change === undefined ? [lane] : [lane, change.from]) {
      const ahead = this.nearest(each, other, 'ahead');
      if (ahead === undefined) continue;
      const gap = gapTo(other, ahead);
      if (ahead === driver && each.id === 'left' && isAcross(driver)) {
        pull = Math.min(pull, this.forWhoCrosses(other));
        continue;
      }
      const needs = needToBrake(speed, gap, ahead.speed, ahead.pull);
      if (ahead === driver) this.brakesForYou.set(other, needs);
      // Whoever drives past somebody is faster than they are before it is beside them.
      const hasTime = needs < comesOut.needs && gap > comesOut.gap;
      const isOut = each !== lane && (hasTime || !isInWay(other, each));
      if (isOut && other === this.passer?.who) continue;
      pull = Math.min(pull, behind(habit, other, gap, ahead.speed, ahead.pull));
    }
    if (lane.id === 'on' && change === undefined) {
      // Nobody brakes for the end of the lane before they have to.
      const needs = speed ** 2 / (2 * Math.max(lane.to - beforeTheEnd - noseOf(other), 0.4));
      if (needs > 1.6) pull = Math.min(pull, -1.15 * needs);
    }
    for (const stop of [...stops.along, ...this.waitsToTurn(other)]) {
      pull = Math.min(pull, stopsAt(other, stop - noseOf(other)));
    }
    // Whoever is in a hurry does not drive past the learner on the right.
    const isBehind =
      other === this.passer?.who && lane.id === 'right' && noseOf(other) < tailOf(driver);
    if (isBehind) pull = Math.min(pull, behind(habit, other, gapTo(other, driver), driver.speed));
    return Math.min(pull, this.letsIn(other), toTurnOff(other), this.givesUp(other));
  }

  /**
   * The pull of whoever drives past the learner when somebody comes towards
   * them: they let the learner go first, and stop when it is too late for that.
   */
  private givesUp(other: RoadDriver): number {
    const { passer, car } = this;
    if (other !== passer?.who || !passer.givesUp) return Infinity;
    const { speed } = other;
    const next = this.towards.find((one) => !hasPassed(one, other));
    const room = next === undefined ? Infinity : this.roomBefore(other, next);
    const stops = speed ** 2 / (2 * Math.max(room, 0.5));
    return stops > 3 ? -stops * 1.2 : clamp(car.driver.speed - 5 - speed, -4, 0);
  }

  /** How much room there is between two who drive towards each other when who comes towards has stopped, in metres. */
  private roomBefore(one: RoadDriver, comes: RoadDriver): number {
    const theirs = comes.speed ** 2 / (2 * headOn.pull);
    return noseOfTowards(comes) - noseOf(one) - theirs - headOn.room;
  }

  /** Where somebody stops who turns left while others come towards them (3 kap. 26 §). */
  private waitsToTurn({ turnsOff, s, size }: RoadDriver): readonly number[] {
    if (turnsOff?.side !== 'left' || s > turnsOff.from + 0.5) return [];
    const { from } = turnsOff;
    const comes = this.towards.some((one) => {
      const left = noseOfTowards(one) - from;
      return left > -6 && left < one.speed * turnsBefore + 8;
    });
    return comes ? [from + size.front] : [];
  }

  /**
   * The pull of somebody who comes towards the learner. On a motorway there is
   * a rail between them. On a country road they brake for whoever is in their
   * lane, so that nobody is hit (SYS-185).
   */
  private pullTowards(other: RoadDriver, stops: Stops): number {
    const { road, towards } = this;
    if (road.pace === undefined || other.gone) return 0;
    const { habit, speed, s } = other;
    const nose = noseOfTowards(other);
    let pull = freely(habit, speed, Math.min(other.wants, road.pace.towards(s)));
    const next = towards.filter((one) => one !== other && one.s < s).at(-1);
    if (next !== undefined) {
      const gap = nose - next.s - next.size.rear;
      pull = Math.min(pull, behind(habit, other, gap, next.speed, next.pull));
    }
    for (const stop of stops.towards) pull = Math.min(pull, stopsAt(other, nose - stop));
    const { driver } = this.car;
    for (const one of [driver, ...(this.passer === undefined ? [] : [this.passer.who])]) {
      const gap = nose - noseOf(one);
      if (gap < -one.size.front || !this.isInTheirWay(one)) continue;
      if (one === driver && isAcross(driver)) {
        pull = Math.min(pull, this.forWhoCrosses(other));
        continue;
      }
      if (gap > (speed + one.speed) * headOn.sees) continue;
      // Both can stop before they meet.
      const theirs = one.speed ** 2 / (2 * headOn.pull);
      const needs = speed ** 2 / (2 * Math.max(gap - theirs - headOn.room, 0.5));
      if (one === driver) this.brakesForYou.set(other, needs);
      pull = Math.min(pull, needs > 1.8 ? -needs * 1.2 : -0.9);
    }
    return pull;
  }

  /** The pull of somebody for the learner's car, which turns left over their lane: they brake just so much that it is out of their way when they come there. */
  private forWhoCrosses(other: RoadDriver): number {
    const { car } = this;
    const { s, speed, turnsOff } = car.driver;
    const turn = turnsOff!;
    const goes = car.gas || (car.wants ?? 0) > 0;
    // Whoever does not press the gas goes on as now, and whoever stands there may stay.
    const off = goes
      ? takesToTurn({ s, speed }, turn).off
      : (turn.across![1] - s) / Math.max(speed, 0.2);
    const room = roomBefore(other, turn);
    const needs = brakesForTurn(other.speed, room - forTurn.room, off);
    this.brakesForYou.set(other, needs);
    // Whoever has nearly stopped waits there until the car is gone.
    const { slow, near } = forTurn;
    if (other.speed < slow && room < near) return behind(other.habit, other, room, 0);
    return needs > forTurn.brakes ? -needs * 1.15 : Infinity;
  }

  /** Who comes towards, or from behind in the other lane, when the learner's car turns left now, and how much time there is. It is undefined when nobody comes. */
  comesInTurn(): Comes | undefined {
    const { corner, driver } = this.car;
    return corner && comesInTurn(driver, corner, this.others);
  }

  /** Whether somebody is where those drive who come towards. */
  private isInTheirWay(who: RoadDriver): boolean {
    const left = this.road.kind === 'countryRoad' ? laneAt(this.road, 'left', who.s) : undefined;
    return left !== undefined && isInWay(who, left);
  }

  /**
   * The next one who comes towards the learner.
   *
   * @param soon Those who drive by within so many seconds do not count.
   */
  nextTowards(soon = 0): RoadDriver | undefined {
    const { driver } = this.car;
    return this.towards.find(
      (one) => !hasPassed(one, driver) && (soon <= 0 || besideIn(driver, one) > soon),
    );
  }

  /** Whom the learner drives past when it comes over to the left: the next one ahead, when that one is slow. */
  toPass(): RoadDriver | undefined {
    const { driver, limit } = this.car;
    const own = laneAt(this.road, 'right', driver.s);
    const ahead = own === undefined ? undefined : this.nearest(own, driver, 'ahead');
    if (ahead === undefined || hasLeft(ahead) || gapTo(driver, ahead) > slow.near) return undefined;
    return ahead.speed < limit - slow.by ? ahead : undefined;
  }

  /**
   * How fast the learner's car can go on its way out past somebody slow and
   * still be out before it comes up to them, in m/s. A pedal on a phone is held
   * or not, and whoever shows the arrow holds the gas too.
   */
  fastestOut({ out } = this.car.before, room = beside.room): number {
    const { driver, limit } = this.car;
    const { change, lane, speed } = driver;
    const ahead = this.road.kind === 'countryRoad' ? this.toPass() : undefined;
    if (ahead === undefined) return limit;
    const comes = takesToComeOver(speed);
    const left =
      lane.id === 'right'
        ? out + beside.part * comes
        : Math.max(0, beside.part - (change?.part ?? 1)) * comes;
    const gap = gapTo(driver, ahead);
    if (left === 0 || gap < -1) return limit;
    return Math.min(limit, ahead.speed + Math.max(0, gap - room) / left);
  }

  /**
   * How it goes to drive past now, with the next one who comes towards. It is undefined when nobody comes.
   *
   * @param soon Those who drive by within so many seconds are gone before the car comes over, and do not count.
   */
  meetsNow(before: Before = this.car.before, soon = 0): Meets | undefined {
    const { driver, limit } = this.car;
    const next = this.nextTowards(soon);
    return next === undefined
      ? undefined
      : meets(driver, next, takesToPass(driver, this.toPass(), limit, before));
  }

  /** Whether nobody who drives past the learner, or just has, is in the other lane near the car. */
  isClearLeft(): boolean {
    const { road, car } = this;
    const { driver } = car;
    const left = laneAt(road, 'left', driver.s);
    if (left === undefined || !this.hasRoom(driver, left)) return false;
    const ahead = this.nearest(left, driver, 'ahead');
    return ahead === undefined || gapTo(driver, ahead) > driver.speed * after;
  }

  /** Why the learner may not drive past somebody now, however free the other lane is. */
  barsNow(before: Before = this.car.before): Bars | undefined {
    const { road, car } = this;
    const { driver, limit } = car;
    const { lane, s, speed } = driver;
    const { left } = lane.beside;
    if (road.kind !== 'countryRoad' || lane.id !== 'right' || left === undefined) return undefined;
    const after = this.nearest(laneAt(road, 'left', s)!, driver, 'behind');
    if (after !== undefined && after.speed > speed && gapTo(after, driver) < passesFrom) {
      return { why: 'behind', who: after };
    }
    const slow = this.toPass();
    const { seconds, metres } = takesToPass(driver, slow, limit, before);
    if (slow?.turnsOff?.side === 'left' && slow.turnsOff.from - slow.s < slow.speed * seconds) {
      return { why: 'turns', who: slow };
    }
    const next = left.whole?.find(([from]) => from > s)?.[0] ?? Infinity;
    const isWhole = wholeAt(left, s) !== undefined;
    return isWhole || s + metres > next - beforeTheLine ? { why: 'line' } : undefined;
  }

  /** Lets somebody drive past the learner. */
  private letPass(passer: Passer, seconds: number): void {
    const { road, car } = this;
    const { driver, heads } = car;
    const { who } = passer;
    const next = this.towards.find((one) => !hasPassed(one, who));
    passer.step(seconds, {
      road,
      meetsIn:
        next === undefined
          ? Infinity
          : (noseOfTowards(next) - noseOf(who)) / Math.max(who.speed + next.speed, 1),
      mayBegin: heads !== 'left' && driver.lane.id === 'right',
      isAhead: tailOf(who) > noseOf(driver),
      hasRoom: (lane) => this.hasRoom(who, lane, 0),
    });
  }

  /** Who comes towards when the learner is about to come over to their lane, and whether it is enough to let them drive by first. */
  private meetsThere(lane: Lane): { who: RoadDriver; waits: boolean } | undefined {
    if (lane.id !== 'left' || this.towards.length === 0) return undefined;
    const met = this.meetsNow();
    if (met === undefined || met.spare >= spares.least) return undefined;
    return { who: met.who, waits: met.beside < spares.soon };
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

  /**
   * How hard the learner has to brake on a country road for what lies ahead, in
   * m/s²: for somebody, for a railway or a deer, and for a stretch where one has
   * to be slower.
   */
  private needsBrake(places: Stops['learner']): number | undefined {
    const { road, car } = this;
    const { pace } = road;
    if (pace === undefined) return undefined;
    const { driver } = car;
    const { speed, lane, s, turnsOff } = driver;
    const ahead = this.nearest(lane, driver, 'ahead');
    let needs =
      ahead === undefined
        ? 0
        : needToBrake(speed, gapTo(driver, ahead), tailSpeedOf(ahead), ahead.pull);
    for (const { at, speed: there } of places) {
      const room = Math.max(at - 0.6 - noseOf(driver), 0.4);
      needs = Math.max(needs, (speed ** 2 - there ** 2) / (2 * room));
    }
    if (turnsOff !== undefined && s < turnsOff.from) {
      // Before a corner one slows down for it, and stops when somebody comes.
      const there = (this.comesInTurn()?.spare ?? Infinity) < waitsWith ? 0 : corner.speed;
      needs = Math.max(needs, (speed ** 2 - there ** 2) / (2 * Math.max(turnsOff.from - s, 0.4)));
    }
    for (let far = looksFor.each; far < looksFor.ahead; far += looksFor.each) {
      const there = pace.there(s + far);
      needs = Math.max(needs, (speed ** 2 - there ** 2) / (2 * far));
    }
    return needs;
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

/** The pull of somebody who stops before a place so many metres ahead of their nose. Whoever is too near, or over it, drives on. */
function stopsAt(who: RoadDriver, metres: number): number {
  if (metres < -0.6) return Infinity;
  if (needToBrake(who.speed, metres + 2, 0) > stopsFor && who.speed > 1.5) return Infinity;
  return behind(who.habit, who, metres + 1.2, 0);
}

/** Somebody who stays beside the learner for a while, where the mirrors do not show them. */
export interface Shadow {
  readonly who: RoadDriver;
  /** How far behind the learner's middle its middle stays, in metres. */
  readonly behind: number;
  /** Until when, in seconds from the start. */
  readonly until: number;
}
