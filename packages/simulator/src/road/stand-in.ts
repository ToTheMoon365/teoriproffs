// Somebody who drives in the learner's place on a road: by the rules, or with a
// mistake. The app plays what the learner chose from the list with it
// (SYS-182), and the tests drive every situation with it. How one drives on a
// motorway and on a country road is in files of their own.
import { rolls } from '../rolling.ts';

import type { RoadCar, Side } from './car.ts';
import { gapTo, needToBrake, type RoadDriver } from './driver.ts';
import type { Before } from './passing.ts';
import { laneAt, type Road } from './road.ts';
import type { Around } from './teacher.ts';
import type { RoadTraffic } from './traffic.ts';

/** What somebody does in another way than the rules say. */
export interface RoadManner {
  /** Presses the pedals just as far as it takes, so that the car glides, as in a film. */
  readonly glides?: boolean;
  /**
   * Looks round for so long before it shows an arrow, in seconds: in both mirrors and where they do not
   * reach, as in a film. Before it comes back to its lane it can take another time.
   */
  readonly looks?: number;
  readonly looksBack?: number;
  /** Brakes as softly as this before a bend, a sign or a railway, in m/s², so that it begins early, as in a film. */
  readonly eases?: number;
  /** Stays at least so many seconds behind who is ahead, and does not speed up before who has driven past is that far ahead, as in a film. */
  readonly follows?: number;
  /** Comes over as soon as there is a lane, without a look at who comes. */
  readonly blind?: boolean;
  /** Never drives faster than so many km/h. */
  readonly most?: number;
  /** Never shows that it wants to come over. */
  readonly keepsLane?: boolean;
  /** Stays in the left lane when it has driven past. */
  readonly staysLeft?: boolean;
  /** Drives up close behind who is ahead before it comes over to drive past. */
  readonly closeFirst?: boolean;
  /** Brakes on the motorway itself, before the lane of the exit. */
  readonly brakesEarly?: boolean;
  /**
   * Shows the arrow for the lane on to the motorway, or for that of the exit, only so far from where one
   * can come over, and before a corner only so far from it, in metres. Beside a slip road it makes room
   * for who comes there so much farther on.
   */
  readonly late?: number;
  /** Stops in the road for a left turn, or for those behind it, although a queue is there. */
  readonly stops?: boolean;
  /** Holds the speed in the exit, and does not see who stands there. */
  readonly fastOut?: boolean;
  /** Drives past the lorry before the exit. */
  readonly passesFirst?: boolean;
  /** Makes no room for who comes on the slip road. */
  readonly blocks?: boolean;
  /** Brakes hard for who comes, on the slip road or from behind, or for who is ahead. */
  readonly brakesHard?: boolean;
  /** Holds the speed whatever comes: somebody ahead, a bend, a sign, a red light or a deer. */
  readonly holds?: boolean;
  /** Slows down only when it is there: in the bend, or after the sign. */
  readonly slowsThere?: boolean;
  /** Drives faster already so many metres before the sign from which one may. */
  readonly fasterFrom?: number;
  /** Goes on before it is over: while the barriers rise, at a red light when no train is seen, when the queue has only begun to move, or before the next deer. */
  readonly goesEarly?: boolean;
  /** Drives after the queue over the rails, although there is no room behind them. */
  readonly noRoom?: boolean;
}

/** One looks round and moves the foot at every third step, of which there are 60 in a second. That is as often as anybody can. */
const everySteps = 3;
const perSecond = 60;
/** Whoever looks round for longer than this keeps the distance meanwhile, and gets away only when the arrow shows, in seconds. */
const shortLook = 2.5;

export abstract class RoadStandIn {
  protected readonly road: Road;
  protected readonly car: RoadCar;
  protected readonly traffic: RoadTraffic;
  protected readonly about: readonly RoadDriver[];
  private readonly manner: RoadManner;
  private count = 0;
  /** The side to which it is about to come over, and at which step it began to look round for that. */
  private turnsTo: { readonly side: Side; readonly from: number } | undefined;

  constructor({ road, car, traffic, about }: Around, manner: RoadManner) {
    this.road = road;
    this.car = car;
    this.traffic = traffic;
    this.about = about;
    this.manner = manner;
  }

  /** What it does now in another way than the rules say. */
  protected get does(): RoadManner {
    return this.manner;
  }

  /** The speed that it wants now, in m/s. */
  protected abstract wants(): number;
  /** Whether it eases off for somebody ahead. */
  protected abstract minds(ahead: RoadDriver): boolean;
  /** Whether one who brakes hard does it now. */
  protected abstract brakesNow(): boolean;
  /** The arrow that it taps, if any. */
  protected abstract arrow(): Side | undefined;
  /** The hardest pull that it needs for something else than somebody ahead, in m/s², below zero. */
  protected abstract needs(): number;
  /** How far one stays from who is ahead, in seconds. */
  protected abstract get follows(): number;

  /** Looks, and moves the hand and the foot. Gives the arrow that it taps, if any. */
  act(): Side | undefined {
    this.count += 1;
    if (this.count % everySteps !== 1) return undefined;
    this.pedals();
    const { driver } = this.car;
    if (this.car.heads !== 'straight' || driver.change !== undefined) return undefined;
    return this.hasLooked(this.does.keepsLane === true ? undefined : this.arrow());
  }

  /** The arrow that it wants to show, once it has looked round. */
  private hasLooked(side: Side | undefined): Side | undefined {
    const looks = this.looksTo(side);
    if (side !== this.turnsTo?.side) {
      this.turnsTo = side === undefined ? undefined : { side, from: this.count };
    }
    const { turnsTo } = this;
    if (turnsTo === undefined || this.count - turnsTo.from < looks * perSecond) return undefined;
    this.turnsTo = undefined;
    return side;
  }

  /** For how long it looks round before it goes to a side, in seconds. From the left lane it comes back. */
  private looksTo(side: Side | undefined): number {
    const { looks = 0, looksBack = looks } = this.manner;
    return side === 'right' && this.car.driver.lane.id === 'left' ? looksBack : looks;
  }

  /** Whether it goes to the left lane next: it shows that, or has looked round for it and is about to. */
  protected get goesLeft(): boolean {
    const { car, manner, turnsTo } = this;
    return car.heads === 'left' || (turnsTo?.side === 'left' && (manner.looks ?? 0) < shortLook);
  }

  /** How long it takes to look round before the arrow to a side, in seconds: as this one does, or as the learner does. */
  protected looksBefore(side: Side): number {
    const { car, manner } = this;
    const { looks, looksBack = looks } = manner;
    return side === 'left' ? (looks ?? car.looksFor) : (looksBack ?? car.looksBack);
  }

  /** What is left before the car can come over, and what it takes before it can go back, with its own look round. */
  protected get before(): Before {
    const { car, manner } = this;
    const { looks = 0, looksBack = looks } = manner;
    const { out, back } = car.before;
    const left = car.heads === 'straight' ? this.leftToLook : 0;
    return { out: out + left, back: back + looksBack };
  }

  /** For how long it still looks round before it goes to the left, in seconds. */
  protected get leftToLook(): number {
    const { count, manner, turnsTo } = this;
    const looked = turnsTo === undefined ? 0 : (count - turnsTo.from) / perSecond;
    return Math.max(0, (manner.looks ?? 0) - looked);
  }

  private pedals(): void {
    const { car, does } = this;
    const { driver } = car;
    const { speed, change, lane } = driver;
    const most = does.most === undefined ? car.fastest : does.most / 3.6;
    let pull = Math.min(this.towards(Math.min(most, this.wants())), this.needs());
    for (const each of change === undefined ? [lane] : [lane, change.from]) {
      const ahead = this.traffic.nearest(each, driver, 'ahead');
      if (ahead === undefined || !this.minds(ahead)) continue;
      pull = Math.min(pull, this.after(ahead));
    }
    car.slams = does.brakesHard === true && this.brakesNow();
    if (car.slams) pull = -7;
    const roll = rolls(speed);
    if (does.glides === true) car.wants = pull;
    // The brake takes harder the longer one holds it, so the foot lets go when it brakes enough.
    const enough = does.glides !== true && driver.pull < pull - 0.3;
    car.brake = !enough && pull < roll - 0.4;
    car.gas = pull > roll * 0.45;
  }

  /** The pull that takes the car softly to a speed. */
  protected towards(speed: number): number {
    return Math.max(-3, Math.min(2.4, (speed - this.car.driver.speed) * 0.9));
  }

  /** The pull that keeps a distance to somebody ahead. When it is too short, it comes back softly. */
  protected after(ahead: RoadDriver): number {
    const { driver } = this.car;
    const gap = gapTo(driver, ahead);
    const wanted = 3 + driver.speed * (this.does.closeFirst === true ? 0.75 : this.follows);
    const speed =
      gap > wanted
        ? Math.sqrt(ahead.speed ** 2 + 2 * 1.5 * (gap - wanted))
        : ahead.speed - Math.min(1.6, (wanted - gap) * 0.12);
    const needs = needToBrake(driver.speed, gap, ahead.speed);
    if (needs > 2) return -needs * 1.25;
    // It is enough to lift the foot while there is time.
    const roll = rolls(driver.speed);
    const eases = Math.max(this.towards(speed), needs > 0.5 ? -3 : roll);
    // Who glides has the foot off the gas until there is some distance again.
    if (this.does.glides !== true) return eases;
    return Math.min(eases, gap < wanted * 0.6 ? roll : 1.1);
  }

  /** Whether there is room in a lane when the car comes over, which is a little later, or so many seconds later. */
  protected fits(id: 'left' | 'right', later?: number): boolean {
    const { driver } = this.car;
    return this.traffic.hasRoom(driver, laneAt(this.road, id, driver.s)!, later);
  }
}
