// Somebody who drives in the learner's place on a motorway.
import { rolls } from '../../rolling.ts';
import type { RoadCar, Side } from '../car.ts';
import { gapTo, noseOf, tailOf, type RoadDriver } from '../driver.ts';
import { asksIn, type Asks, type MotorwayEvent } from '../events.ts';
import { exit, exitLimit } from '../motorway.ts';
import { laneAt, type Lane } from '../road.ts';
import { RoadStandIn, type RoadManner } from '../stand-in.ts';
import type { Around } from '../teacher.ts';

/** Room between two who drive in a lane: who is behind it, where the middle of the car fits in, and how fast they drive. */
interface Gap {
  readonly after: RoadDriver | undefined;
  readonly from: number;
  readonly to: number;
  readonly speed: number;
}

/** So long it takes from the arrow until the car comes over, and so much earlier a long look round begins, in seconds. */
const comesOver = 1.3;
const looksSooner = 1.0;

export class MotorwayStandIn extends RoadStandIn {
  private readonly asks: Asks;
  /** The gap that it wants into. */
  private chosen: Gap | undefined;

  constructor(around: Around, event: MotorwayEvent, manner: RoadManner) {
    super(around, manner);
    this.asks = asksIn(event);
  }

  // --------------------------------------------------------------------- the foot

  protected get follows(): number {
    return this.does.follows ?? 2.5;
  }

  protected needs(): number {
    return Infinity;
  }

  /** Whoever is about to drive past holds the speed, and one who does not look too. */
  protected minds(ahead: RoadDriver): boolean {
    const { asks, car, does } = this;
    const { driver } = car;
    if (does.fastOut === true && driver.lane.id === 'off') return false;
    if (asks !== 'pass') return true;
    // On its way out it holds the speed too, while there is a distance left.
    const goesOut = driver.change?.from.id === 'right' && ahead.lane.id === 'right';
    if (goesOut && gapTo(driver, ahead) > driver.speed * 1.4) return false;
    if (driver.lane.id !== 'right') return true;
    if (this.goesLeft) return false;
    const from = does.closeFirst === true ? 1.5 : 2.9;
    return gapTo(driver, ahead) < driver.speed * from || !this.fits('left');
  }

  protected wants(): number {
    const { car, asks, does } = this;
    const { driver, limit } = car;
    if (driver.lane.id === 'on') return this.toFit(laneAt(this.road, 'right', driver.s)!);
    if (driver.lane.id === 'off') {
      if (does.fastOut === true) return limit;
      // So fast that it can come down to the lower speed with a soft brake.
      const left = Math.max(exitLimit.from - (does.glides === true ? 34 : 12) - driver.s, 0);
      return Math.min(limit, Math.sqrt((exitLimit.most / 3.6 - 0.4) ** 2 + 2 * 1.9 * left));
    }
    if (asks === 'off' && does.brakesEarly === true && driver.s > exit.opens - 150) return 18;
    if (asks === 'along' && does.blocks !== true && this.isBeside()) {
      const [who] = this.about;
      const room = tailOf(who!) - noseOf(driver) - who!.speed * (does.follows ?? 1.05);
      // To let somebody in, it is enough to lift the foot. Who glides only rolls, so that no brake light shines.
      const eases = does.glides === true ? -rolls(driver.speed) : 1.6;
      return Math.max(room > 0 ? who!.speed : who!.speed - 3.2, driver.speed - eases);
    }
    return limit;
  }

  /** Whether the one on the slip road comes beside the learner now. */
  private isBeside(): boolean {
    const { car, about, asks, does } = this;
    const [who] = about;
    if (asks !== 'along' || who?.lane.id !== 'on' || car.driver.lane.id !== 'right') return false;
    if (who.s < who.lane.beside.left!.from - 150 + (does.late ?? 0)) return false;
    return who.s > car.driver.s - 30 && who.s < car.driver.s + 70;
  }

  protected brakesNow(): boolean {
    const { asks, car, about } = this;
    const [who] = about;
    if (asks === 'along') return this.isBeside();
    return who !== undefined && who.s < car.driver.s && car.driver.speed > 9;
  }

  /** The gaps between those in a lane, by who is behind each one, with the places where the middle of the car fits in. */
  private gaps(lane: Lane): Gap[] {
    const { driver, limit }: RoadCar = this.car;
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
    // Who glides waits for the gap with nearly the speed that the others have.
    return there > gap.to ? gap.speed - (this.does.glides === true ? 0.9 : 2.6) : gap.speed;
  }

  // --------------------------------------------------------------------- the hand

  protected arrow(): Side | undefined {
    const { asks, car, does } = this;
    const { lane } = car.driver;
    switch (asks) {
      case 'on':
        return lane.id === 'on' ? this.arrowOn() : undefined;
      case 'off':
        return this.arrowOff();
      case 'pass':
        return this.arrowPass();
      case 'over':
        return lane.id === 'right' && (does.blind === true || this.fits('left', this.soon))
          ? 'left'
          : undefined;
      default:
        return undefined;
    }
  }

  /** After how long there has to be room, in seconds: in a film the look round begins while the last one still drives by. */
  private get soon(): number | undefined {
    return this.does.looks === undefined ? undefined : comesOver + looksSooner;
  }

  private arrowOn(): Side | undefined {
    const { car, does } = this;
    const { s, speed, lane } = car.driver;
    const passage = lane.beside.left!;
    const from = passage.from + (does.late ?? 0);
    if (s + speed * (1.1 + this.looksBefore('left')) < from) return undefined;
    if (does.blind === true || (does.most !== undefined && s > passage.from)) return 'left';
    return this.fits('right') ? 'left' : undefined;
  }

  private arrowOff(): Side | undefined {
    const { car, does, about } = this;
    const { s, speed, lane } = car.driver;
    const [lorry] = about;
    if (does.passesFirst === true && lorry !== undefined && lane.id !== 'off') {
      if (lane.id === 'right' && lorry.s > s)
        return gapTo(car.driver, lorry) < 75 ? 'left' : undefined;
      if (lane.id === 'left') return this.fits('right') ? 'right' : undefined;
    }
    if (lane.id !== 'right') return undefined;
    // Who looks round first begins so much earlier.
    const from = does.late === undefined ? exit.opens - 130 : exit.opens + does.late;
    return s + speed * this.looksBefore('right') > from ? 'right' : undefined;
  }

  private arrowPass(): Side | undefined {
    const { car, about, does } = this;
    const { driver } = car;
    const next = about.find((one) => one.s > driver.s);
    if (driver.lane.id === 'right') {
      if (next === undefined) return undefined;
      // Who looks round first comes nearer meanwhile, and shows the arrow where anybody else does.
      const nearer = (driver.speed - next.speed) * (does.looks ?? 0);
      const near = driver.speed * (does.closeFirst === true ? 0.95 : 3.1);
      return gapTo(driver, next) - nearer < near && this.fits('left') ? 'left' : undefined;
    }
    if (next !== undefined || does.staysLeft === true) return undefined;
    return this.fits('right') ? 'right' : undefined;
  }
}
