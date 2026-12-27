// Somebody who drives in the learner's place on a motorway: by the rules, or
// with a mistake. The app plays what the learner chose from the list with it
// (SYS-182), and the tests drive every situation with it.
import { rolls } from '../rolling.ts';

import type { RoadCar, Side } from './car.ts';
import { gapTo, needToBrake, noseOf, tailOf, type RoadDriver } from './driver.ts';
import { asksIn, type Asks, type MotorwayEvent } from './events.ts';
import { exit, exitLimit } from './motorway.ts';
import { laneAt, type Lane, type Road } from './road.ts';
import type { RoadTraffic } from './traffic.ts';

/** What somebody does in another way than the rules say. */
export interface RoadManner {
  /** Presses the pedals just as far as it takes, so that the car glides, as in a film. */
  readonly glides?: boolean;
  /** Looks round for so long before it shows an arrow, in seconds: in both mirrors and where they do not reach, as in a film. */
  readonly looks?: number;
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
  /** Goes over to the lane of the exit only so far from where it begins, in metres. */
  readonly late?: number;
  /** Holds the speed in the exit, and does not see who stands there. */
  readonly fastOut?: boolean;
  /** Drives past the lorry before the exit. */
  readonly passesFirst?: boolean;
  /** Makes no room for who comes on the slip road. */
  readonly blocks?: boolean;
  /** Brakes hard for who comes, on the slip road or from behind. */
  readonly brakesHard?: boolean;
}

/** Room between two who drive in a lane: who is behind it, where the middle of the car fits in, and how fast they drive. */
interface Gap {
  readonly after: RoadDriver | undefined;
  readonly from: number;
  readonly to: number;
  readonly speed: number;
}

/** How far one stays from who is ahead, in seconds. */
const follows = 2.5;
/** One looks round and moves the foot at every third step, of which there are 60 in a second. That is as often as anybody can. */
const everySteps = 3;
const perSecond = 60;

export class RoadStandIn {
  private readonly road: Road;
  private readonly car: RoadCar;
  private readonly traffic: RoadTraffic;
  private readonly asks: Asks;
  private readonly about: readonly RoadDriver[];
  private readonly manner: RoadManner;
  private count = 0;
  /** The side to which it is about to come over, and at which step it began to look round for that. */
  private turnsTo: { readonly side: Side; readonly from: number } | undefined;
  /** The gap that it wants into. */
  private chosen: Gap | undefined;

  constructor(
    {
      road,
      car,
      traffic,
      event,
      about,
    }: {
      road: Road;
      car: RoadCar;
      traffic: RoadTraffic;
      event: MotorwayEvent;
      about: readonly RoadDriver[];
    },
    manner: RoadManner,
  ) {
    this.road = road;
    this.car = car;
    this.traffic = traffic;
    this.asks = asksIn(event);
    this.about = about;
    this.manner = manner;
  }

  /** Looks, and moves the hand and the foot. Gives the arrow that it taps, if any. */
  act(): Side | undefined {
    this.count += 1;
    if (this.count % everySteps !== 1) return undefined;
    this.pedals();
    const { driver } = this.car;
    if (this.car.heads !== 'straight' || driver.change !== undefined) return undefined;
    return this.hasLooked(this.arrow());
  }

  /** The arrow that it wants to show, once it has looked round. */
  private hasLooked(side: Side | undefined): Side | undefined {
    const { looks = 0 } = this.manner;
    if (side !== this.turnsTo?.side) {
      this.turnsTo = side === undefined ? undefined : { side, from: this.count };
    }
    const { turnsTo } = this;
    if (turnsTo === undefined || this.count - turnsTo.from < looks * perSecond) return undefined;
    this.turnsTo = undefined;
    return side;
  }

  // --------------------------------------------------------------------- the foot

  private pedals(): void {
    const { car, manner } = this;
    const { driver } = car;
    const { speed, change, lane } = driver;
    const most = manner.most === undefined ? car.limit : manner.most / 3.6;
    let pull = this.towards(Math.min(most, this.wants()));
    for (const each of change === undefined ? [lane] : [lane, change.from]) {
      const ahead = this.traffic.nearest(each, driver, 'ahead');
      if (ahead === undefined || !this.minds(ahead)) continue;
      pull = Math.min(pull, this.follows(ahead));
    }
    if (manner.brakesHard === true && this.brakesNow()) pull = -7;
    const roll = rolls(speed);
    if (manner.glides === true) car.wants = pull;
    // The brake takes harder the longer one holds it, so the foot lets go when it brakes enough.
    const enough = manner.glides !== true && driver.pull < pull - 0.3;
    car.brake = !enough && pull < roll - 0.4;
    car.gas = pull > roll * 0.45;
  }

  /** Whether it eases off for somebody ahead. Whoever is about to drive past holds the speed, and one who does not look too. */
  private minds(ahead: RoadDriver): boolean {
    const { asks, car, manner } = this;
    const { driver } = car;
    if (manner.fastOut === true && driver.lane.id === 'off') return false;
    if (asks !== 'pass' || driver.lane.id !== 'right') return true;
    if (car.heads === 'left' || this.turnsTo?.side === 'left') return false;
    const from = manner.closeFirst === true ? 1.5 : 2.9;
    return gapTo(driver, ahead) < driver.speed * from || !this.fits('left');
  }

  /** The pull that takes the car softly to a speed. */
  private towards(speed: number): number {
    return Math.max(-3, Math.min(2.4, (speed - this.car.driver.speed) * 0.9));
  }

  /** The pull that keeps a distance to somebody ahead. When it is too short, it comes back softly. */
  private follows(ahead: RoadDriver): number {
    const { driver } = this.car;
    const gap = gapTo(driver, ahead);
    const wanted = 3 + driver.speed * (this.manner.closeFirst === true ? 0.75 : follows);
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
    if (this.manner.glides !== true) return eases;
    return Math.min(eases, gap < wanted * 0.6 ? roll : 1.1);
  }

  /** The speed that it wants now, in m/s. */
  private wants(): number {
    const { car, asks, manner } = this;
    const { driver } = car;
    const { limit } = car;
    if (driver.lane.id === 'on') return this.toFit(laneAt(this.road, 'right', driver.s)!);
    if (driver.lane.id === 'off') {
      if (manner.fastOut === true) return limit;
      // So fast that it can come down to the lower speed with a soft brake.
      const left = Math.max(exitLimit.from - 12 - driver.s, 0);
      return Math.min(limit, Math.sqrt((exitLimit.most / 3.6 - 0.4) ** 2 + 2 * 1.9 * left));
    }
    if (asks === 'off' && manner.brakesEarly === true && driver.s > exit.opens - 150) return 18;
    if (asks === 'along' && manner.blocks !== true && this.isBeside()) {
      const [who] = this.about;
      const room = tailOf(who!) - noseOf(driver) - who!.speed * 1.05;
      // To let somebody in, it is enough to lift the foot.
      return Math.max(room > 0 ? who!.speed : who!.speed - 3.2, driver.speed - 1.6);
    }
    return limit;
  }

  /** Whether the one on the slip road comes beside the learner now. */
  private isBeside(): boolean {
    const { car, about, asks } = this;
    const [who] = about;
    if (asks !== 'along' || who?.lane.id !== 'on' || car.driver.lane.id !== 'right') return false;
    if (who.s < who.lane.beside.left!.from - 150) return false;
    return who.s > car.driver.s - 30 && who.s < car.driver.s + 70;
  }

  /** Whether one who brakes hard for somebody does it now. */
  private brakesNow(): boolean {
    const { asks, car, about } = this;
    const [who] = about;
    if (asks === 'along') return this.isBeside();
    return who !== undefined && who.s < car.driver.s && car.driver.speed > 9;
  }

  /** The gaps between those in a lane, by who is behind each one, with the places where the middle of the car fits in. */
  private gaps(lane: Lane): Gap[] {
    const { driver, limit } = this.car;
    const { front, rear } = driver.size;
    const others = this.traffic.others
      .filter((other) => other.lane === lane)
      .sort((one, other) => one.s - other.s);
    return [undefined, ...others].flatMap((after, index) => {
      const before = others[index];
      const speed = Math.min(limit, before?.speed ?? limit);
      const from = after === undefined ? -Infinity : noseOf(after) + after.speed * 1.3 + rear;
      const to = before === undefined ? Infinity : tailOf(before) - speed * 0.85 - front;
      return to > from ? [{ after, from, to, speed }] : [];
    });
  }

  /** The speed that takes the car to a gap in the lane that it wants into. It chooses the gap early and keeps to it. */
  private toFit(lane: Lane): number {
    const { car } = this;
    const { s, speed, lane: slip } = car.driver;
    const { limit } = car;
    const gaps = this.gaps(lane);
    // Where the car will be among them when it can come over, with its speed by then.
    const time = Math.max(0, slip.beside.left!.from + 20 - s) / Math.max(speed, 15);
    const off = ({ from, to, speed: theirs }: Gap): number => {
      const there = s + time * (Math.min(limit, speed + 4) - theirs);
      return there < from ? from - there : there > to ? there - to : 0;
    };
    const kept = gaps.find(({ after }) => this.chosen !== undefined && after === this.chosen.after);
    const gap = kept ?? [...gaps].sort((one, other) => off(one) - off(other))[0];
    if (gap === undefined) return limit;
    this.chosen = gap;
    const there = s + time * (Math.min(limit, speed + 4) - gap.speed);
    if (there < gap.from) return Math.min(limit, gap.speed + 3);
    return there > gap.to ? gap.speed - 2.6 : gap.speed;
  }

  // --------------------------------------------------------------------- the hand

  private arrow(): Side | undefined {
    const { asks, car, manner } = this;
    const { lane } = car.driver;
    if (manner.keepsLane === true) return undefined;
    switch (asks) {
      case 'on':
        return lane.id === 'on' ? this.arrowOn() : undefined;
      case 'off':
        return this.arrowOff();
      case 'pass':
        return this.arrowPass();
      case 'over':
        return lane.id === 'right' && (manner.blind === true || this.fits('left'))
          ? 'left'
          : undefined;
      case 'along':
        return undefined;
    }
  }

  private arrowOn(): Side | undefined {
    const { car, manner } = this;
    const { s, speed, lane } = car.driver;
    const passage = lane.beside.left!;
    if (s + speed * (1.1 + car.looksFor) < passage.from) return undefined;
    if (manner.blind === true || (manner.most !== undefined && s > passage.from)) return 'left';
    return this.fits('right') ? 'left' : undefined;
  }

  private arrowOff(): Side | undefined {
    const { car, manner, about } = this;
    const { s, speed, lane } = car.driver;
    const [lorry] = about;
    if (manner.passesFirst === true && lorry !== undefined && lane.id !== 'off') {
      if (lane.id === 'right' && lorry.s > s)
        return gapTo(car.driver, lorry) < 75 ? 'left' : undefined;
      if (lane.id === 'left') return this.fits('right') ? 'right' : undefined;
    }
    if (lane.id !== 'right') return undefined;
    // Who looks round first begins so much earlier.
    const from = manner.late === undefined ? exit.opens - 130 : exit.opens + manner.late;
    return s + speed * (manner.looks ?? car.looksFor) > from ? 'right' : undefined;
  }

  private arrowPass(): Side | undefined {
    const { car, about, manner } = this;
    const { driver } = car;
    const next = about.find((one) => one.s > driver.s);
    if (driver.lane.id === 'right') {
      if (next === undefined) return undefined;
      const near = gapTo(driver, next) < driver.speed * (manner.closeFirst === true ? 0.95 : 3.1);
      return near && this.fits('left') ? 'left' : undefined;
    }
    if (next !== undefined || manner.staysLeft === true) return undefined;
    return this.fits('right') ? 'right' : undefined;
  }

  /** Whether there is room in a lane when the car comes over, which is a little later. */
  private fits(id: 'left' | 'right'): boolean {
    const { driver } = this.car;
    return this.traffic.hasRoom(driver, laneAt(this.road, id, driver.s)!);
  }
}
