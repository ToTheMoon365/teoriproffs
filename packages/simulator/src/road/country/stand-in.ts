// Somebody who drives in the learner's place on a country road.
import { rolls } from '../../rolling.ts';

import type { Side } from '../car.ts';
import { countryLimits, sharpBend, village } from '../country-road.ts';
import type { Deer } from '../deer.ts';
import { gapTo, hasLeft, needToBrake, noseOf, tailOf, type RoadDriver } from '../driver.ts';
import type { CountryEvent } from '../events.ts';
import type { LevelCrossing } from '../level-crossing.ts';
import { RoadStandIn, type RoadManner } from '../stand-in.ts';
import type { Around } from '../teacher.ts';

/** The foot presses just as far as it takes, so that the car glides for whoever watches. */
const byTheRules: RoadManner = { glides: true };
/** The speed in the sharp bend, at the sign of the village, over rails without lights, where there are deer, and after them, in m/s. */
const calm = { bend: 13.6, village: 13.3, rails: 10.8, deer: 5.6, afterDeer: 13.6 };
/** One stops so far before the line at a railway, in metres. */
const beforeTheLine = 1;
/** Whoever brakes softly, as in a film, has the speed of a bend and of a village so many metres before it. */
const inGoodTime = 20;
/** So much time has to be left before somebody who comes towards, in seconds, and who is that near drives by first. */
const freeWith = 4;
const tooNear = 4;
/** And they have driven by for so long when the arrow comes on, in seconds. */
const hasGoneBy = 0.6;
/** So long it takes from the arrow until the car comes over, in seconds. */
const comesOver = 1.3;
/** The look in the mirror takes a while, so it can begin when somebody is still so far beside the car, in metres. */
const seesAll = -1.5;
/** Whoever sees no train at a red light drives on after so many seconds. */
const thinksItIsFree = 2.5;
/** The barriers are so far down when whoever does not wait for them drives on: they have only begun to rise, or are nearly up. */
const rising = { first: 0.97, last: 0.35 };
/** Whoever stays in the other lane does it for so many seconds more than it takes, until the teacher has said it. */
const staysOut = 8.8;
/** The drives in which one comes past somebody slow. */
const passing: readonly CountryEvent[] = [
  'tractor',
  'cyclist',
  'slowCar',
  'shortGap',
  'wholeLine',
  'passedFirst',
];

export class CountryStandIn extends RoadStandIn {
  private readonly event: CountryEvent;
  private readonly crossing: LevelCrossing | undefined;
  private readonly deer: Deer | undefined;
  /** Whether the teacher had to brake or to hold it, or it has made its mistake. From then on it drives by the rules. */
  private taught = false;
  /** From where on it could have gone back to the right, in metres along the road. */
  private couldGoBack: number | undefined;
  /** The lowest speed that it has had since somebody began to drive past it, in m/s. */
  private held = Infinity;
  /** For how long it has stood, in seconds. */
  private stood = 0;

  constructor(around: Around, event: CountryEvent, manner: RoadManner) {
    super(around, { ...manner, ...byTheRules });
    this.event = event;
    this.crossing = around.crossing;
    this.deer = around.deer;
  }

  override act(): Side | undefined {
    if (this.car.braked) this.taught = true;
    if (this.car.driver.speed < 0.1) this.stood += 1 / 60;
    return super.act();
  }

  protected override get does(): RoadManner {
    return this.taught ? byTheRules : super.does;
  }

  // --------------------------------------------------------------------- the foot

  /** With somebody close behind one needs a longer distance ahead. */
  protected get follows(): number {
    return Math.max(this.event === 'closeBehind' ? 3.9 : 2.9, this.does.follows ?? 0);
  }

  /** Somebody slow ahead is there soon: one lifts the foot in time, and is as slow as they are when one is near enough. */
  protected override after(ahead: RoadDriver): number {
    const { driver } = this.car;
    const { speed } = driver;
    const gap = gapTo(driver, ahead);
    const isClose = this.does.closeFirst === true;
    const seconds = isClose ? 0.75 : this.follows;
    const left = gap - 3 - Math.min(speed, ahead.speed + 3) * seconds;
    const comes =
      left > 0
        ? Math.max(
            Math.sqrt(ahead.speed ** 2 + 4 * left),
            ahead.speed + Math.min(isClose && this.passes ? 5 : 2.5, left * 0.45),
          )
        : ahead.speed - Math.min(1.6, left * -0.12);
    const needs = needToBrake(speed, gap, ahead.speed);
    if (needs > 2) return -needs * 1.25;
    // It is enough to lift the foot while there is time.
    return Math.max(this.towards(comes), needs > 0.5 || left < 8 ? -3 : rolls(speed));
  }

  /** Whoever is on the way past somebody does not stay behind them any more. */
  protected minds(ahead: RoadDriver): boolean {
    if (this.does.holds === true) return false;
    return !this.passes || ahead !== this.about[0] || !this.isOnItsWay;
  }

  private get passes(): boolean {
    // Nobody drives past somebody who turns left, but whoever does not think of it wants to.
    return passing.includes(this.event) || (this.event === 'turnsLeft' && this.does.blind === true);
  }

  /** Whether the car is about to come over to the left, or has. */
  private get isOnItsWay(): boolean {
    const { lane } = this.car.driver;
    return lane.id === 'left' || this.goesLeft;
  }

  /** On its way out it drives only so fast that it is out before it comes up to who is ahead. */
  private toGetPast(): number {
    const { traffic, car } = this;
    return this.isOnItsWay ? traffic.fastestOut(this.before, 3) : car.limit;
  }

  /** The speed that one can have now to have another one at a place, with a soft brake, in m/s. */
  private softly(speed: number, at: number, pull = 1.5): number {
    return Math.sqrt(speed ** 2 + 2 * pull * Math.max(0, at - this.car.driver.s));
  }

  protected wants(): number {
    const { event, does, car } = this;
    const { limit, driver } = car;
    const { s } = driver;
    const { eases } = does;
    const before = eases === undefined ? 0 : inGoodTime;
    if (does.holds === true) return limit;
    switch (event) {
      case 'bend':
        if (s > sharpBend.to - 25) return limit;
        if (does.slowsThere === true) {
          return s < sharpBend.from + 8 ? this.softly(16.6, sharpBend.from, 1.2) : 12;
        }
        return this.softly(calm.bend, sharpBend.from + 4 - before, eases);
      case 'village':
        if (does.slowsThere === true || does.brakesHard === true) return limit;
        return this.softly(calm.village, village.from - 6 - before, eases ?? 1.6);
      case 'outOfVillage':
        // The gas gives more than one may there, so whoever waits for the sign holds the speed.
        return s > village.to - (does.fasterFrom ?? 0) ? countryLimits.road / 3.6 : limit;
      case 'openRails':
        return this.overOpenRails();
      case 'deer':
        return this.whereDeerAre();
      case 'overtaken':
        return this.whileTheyPass();
      case 'tractor':
      case 'cyclist':
      case 'slowCar':
      case 'shortGap':
      case 'wholeLine':
      case 'passedFirst':
        return this.toGetPast();
      default:
        return limit;
    }
  }

  /** So slowly that one can stop, until one sees that no train comes. */
  private overOpenRails(): number {
    const { car, does } = this;
    const { line } = this.crossing!;
    const { size } = car.driver;
    if (noseOf(car.driver) > line - 2) return car.limit;
    return does.slowsThere === true
      ? this.softly(6.7, line - 4 - size.front, 2.6)
      : this.softly(calm.rails, line - 27 - size.front, does.eases);
  }

  /** Whoever is driven past does not speed up until they are past (3 kap. 38 §). */
  private whileTheyPass(): number {
    const { car, does, traffic } = this;
    const { driver, limit } = car;
    const { passer } = traffic;
    // Nobody speeds up before the bend is over.
    if (driver.s < sharpBend.to - 25) return calm.bend;
    if (passer === undefined) return limit;
    const ahead = tailOf(passer.who) - noseOf(driver);
    if (ahead > Math.max(3, driver.speed * (does.follows ?? 0))) return limit;
    if (!passer.hasBegun && ahead < 3) return limit;
    this.held = Math.min(this.held, driver.speed);
    return does.goesEarly === true ? limit : this.held;
  }

  private whereDeerAre(): number {
    const { car, does } = this;
    const { began, followed, stops, at } = this.deer!;
    if (began === undefined) return car.limit;
    // There can be more of them farther on, so a film goes on slowly.
    const goesOn = does.eases === undefined ? car.limit : calm.afterDeer;
    if (noseOf(car.driver) > at) return goesOn;
    if (stops !== undefined) return calm.deer;
    return followed !== undefined || does.goesEarly === true ? goesOn : calm.deer;
  }

  /** What one stops for at a railway, or brakes for when a deer runs. */
  protected needs(): number {
    const { deer, crossing, car } = this;
    const { speed } = car.driver;
    if (deer?.began !== undefined && this.wants() < speed - 1.5) return -4;
    if (crossing === undefined || !this.hasToStop(crossing)) return Infinity;
    const room = crossing.line - beforeTheLine - noseOf(car.driver);
    // Whoever is over the line already drives on, unless the teacher holds the car.
    if (room < -beforeTheLine - 2) return Infinity;
    const needs = speed ** 2 / (2 * Math.max(room, 0.3));
    if (room < 2.5 || speed < 1) return -Math.max(needs * 1.1, 1);
    return needs > 2.1 || (speed < 9 && needs > 1) ? -needs * 1.08 : Infinity;
  }

  private hasToStop(crossing: LevelCrossing): boolean {
    const { does, car, traffic, about } = this;
    const { driver } = car;
    if (crossing.isClosed) {
      if (does.holds === true || does.slowsThere === true) return false;
      return !(does.goesEarly === true && this.thinksItIsFree(crossing));
    }
    if (crossing.hasRoomFor(driver, traffic.nearest(driver.lane, driver, 'ahead'))) return false;
    const moves = does.goesEarly === true && about.some(({ speed }) => speed > 0.5);
    return does.noRoom !== true && !moves;
  }

  /** Whoever does not wait for the lights drives on when the barriers rise, or when they have stood and see no train. */
  private thinksItIsFree({ comesIn, now, railway }: LevelCrossing): boolean {
    if (!railway.barriers) return this.stood > thinksItIsFree;
    const { first, last } = rising;
    return comesIn === undefined && now.down < (this.event === 'barriersRise' ? last : first);
  }

  /** Whoever brakes hard does it once. */
  protected brakesNow(): boolean {
    const { car, event, about } = this;
    const { speed, s } = car.driver;
    if (event === 'village') {
      const needs = (speed ** 2 - calm.village ** 2) / (2 * Math.max(village.from - s, 0.5));
      return needs > 5 && speed > calm.village + 0.4;
    }
    if (event === 'overtaken') {
      if (this.traffic.passer?.hasBegun !== true) return false;
      if (speed < 9) this.taught = true;
      return true;
    }
    const turns = about.find(({ turnsOff }) => turnsOff !== undefined);
    if (turns === undefined || turns.pull > -1.2) return false;
    if (speed < 8) this.taught = true;
    return true;
  }

  // --------------------------------------------------------------------- the hand

  protected arrow(): Side | undefined {
    const { car, does, traffic } = this;
    const { driver } = car;
    const [slow] = this.about;
    if (!this.passes || slow === undefined) return undefined;
    const past = tailOf(driver) - noseOf(slow);
    if (driver.lane.id === 'left') {
      // Whoever looks first does it while the car drives past.
      const looks = this.looksBefore('right');
      const then = past + Math.max(0, driver.speed - slow.speed) * looks;
      if (then <= Math.max(7, slow.speed * 1.05)) return undefined;
      // Whoever takes the time to look sees all of them in the mirror.
      if (does.looksBack !== undefined && past < seesAll) return undefined;
      if (!this.fits('right', comesOver + looks)) return undefined;
      this.couldGoBack ??= driver.s;
      const stays =
        does.staysLeft === true && driver.s - this.couldGoBack < driver.speed * (staysOut + looks);
      return stays ? undefined : 'right';
    }
    if (hasLeft(slow) || past > 0) return undefined;
    const gap = gapTo(driver, slow);
    // Whoever has driven by before it has looked round is in nobody's way.
    const met = traffic.meetsNow(this.before, this.leftToLook - hasGoneBy);
    if (does.blind === true) {
      // Who is that near drives by first, and then comes the next one.
      if (gap > 60 || (met !== undefined && met.beside < tooNear)) return undefined;
      this.taught = true;
      return 'left';
    }
    const close = does.closeFirst === true;
    // Whoever comes nearer fast has to have time to come over first.
    const least = (close ? 2 : 4) + Math.max(0, driver.speed - slow.speed) * 2.6;
    if (gap > (close ? slow.speed + 3 : driver.speed * 3.4 + 4) || gap < least) return undefined;
    // Not where the line is whole, or when somebody behind has begun already.
    if (traffic.barsNow(this.before) !== undefined || !traffic.isClearLeft()) return undefined;
    return met === undefined || met.spare > freeWith ? 'left' : undefined;
  }
}
