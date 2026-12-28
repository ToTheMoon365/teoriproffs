// Somebody who drives in the learner's place: by the rules, or with a mistake.
// The app plays what the learner chose from the list with it (SYS-182), and
// the tests drive every situation with it.
import type { OwnCar } from './own-car.ts';
import type { RingTraffic } from './ring-traffic.ts';
import { crossesOn } from './roundabout.ts';
import type { Road } from './scene.ts';
import { stopsForWalkers } from './walkers.ts';

/** What somebody does in another way than the rules say. */
export interface Manner {
  /** Brakes for the line and gets away as softly as the others do, as in a film. */
  readonly glides?: boolean;
  /** Drives in without a look at who comes. */
  readonly blind?: boolean;
  /** Drives on before those who walk over the road. */
  readonly hurries?: boolean;
  /** Stands still in the ring without a reason, for so many seconds. */
  readonly stops?: number;
  /** Waits at the line for so many seconds although there is room. */
  readonly dreams?: number;
  /** Stops so many metres over the line. */
  readonly over?: number;
  /** Forgets the turn signal for so many turns round the ring. */
  readonly forgets?: number;
  /** Shows the turn signal only so many metres before the road out. */
  readonly signals?: number;
  /** Drives out by another road than the teacher asks for. */
  readonly takes?: Road;
}

/** How far before the line or the road out one shows the turn signal, in metres. */
const signalsIn = 19;
const signalsOut = 12;
/** Before those who walk one brakes as softly as this, in m/s², and stops so far before where one has to, in metres. */
const softly = 1.7;
const spare = 0.4;
/** For how long one looks before one drives in, in seconds. */
const looks = 0.35;
/** One looks who comes at every third step, which is as often as anybody can. */
const everySteps = 3;

export class StandIn {
  private readonly car: OwnCar;
  private readonly traffic: RingTraffic;
  private readonly manner: Manner;
  private readonly to: Road;
  private count = 0;
  private waits = false;
  private free = 0;
  private stood = 0;
  private dreamt = 0;
  private passed = 0;

  constructor(car: OwnCar, traffic: RingTraffic, to: Road, manner: Manner) {
    this.car = car;
    this.traffic = traffic;
    this.manner = manner;
    this.to = manner.takes ?? to;
  }

  /** It has passed the road out that it wanted. */
  missed(): void {
    this.passed += 1;
  }

  /** Looks, and moves the hand and the foot. Gives whether it taps the arrow to the right. */
  act(seconds: number): boolean {
    this.car.glides = this.manner.glides === true;
    this.car.pressed = this.presses(seconds);
    return this.signals();
  }

  private signals(): boolean {
    const { car, to, manner } = this;
    if (car.signal === 'right' || this.passed < (manner.forgets ?? 0)) return false;
    if (car.where === 'in') {
      return to === car.exits[0] && car.toLine() < (manner.signals ?? signalsIn);
    }
    if (car.where !== 'ring') return false;
    const { road, metres } = car.next();
    return road === to && metres < (manner.signals ?? signalsOut);
  }

  private presses(seconds: number): boolean {
    const { car, traffic, manner } = this;
    const { driver, where } = car;
    const { speed } = driver;
    // The foot lets go in good time to stop before those who walk over the road.
    if (manner.hurries !== true && manner.blind !== true) {
      const crosses = crossesOn(driver.route);
      const [stop] = stopsForWalkers({ mover: driver, crosses }, traffic.walkers);
      if (stop !== undefined && stop.gap < (speed * speed) / (2 * softly) + spare) return false;
    }
    if (manner.stops !== undefined && where === 'ring' && this.stood < manner.stops) {
      if (speed < 0.1) this.stood += seconds;
      return false;
    }
    if (manner.blind === true || where !== 'in') return true;
    const left = car.toLine() + (manner.over ?? 0);
    if (left < -0.1) return true;
    if (this.count % everySteps === 0) this.waits = traffic.inTheWay(driver) !== undefined;
    this.count += 1;
    this.free = this.waits ? 0 : this.free + seconds;
    // The foot lets go in time to stop at the line.
    if (left > (speed * speed) / 8.4 + 1.5) return true;
    if (manner.dreams !== undefined && this.dreamt < manner.dreams) {
      if (speed < 0.1 && !this.waits) this.dreamt += seconds;
      return false;
    }
    return !this.waits && (speed > 1.2 || this.free > looks);
  }
}
