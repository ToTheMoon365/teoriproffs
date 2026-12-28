// The learner's car on a road. It keeps to its lane by itself. The learner has
// a pedal for the gas and one for the brake, and rolls on when neither is
// held. An arrow shows where the car is going, and then it comes over to the
// lane there, unless somebody is beside it.
import { clamp } from '../geometry.ts';
import { rolls } from '../rolling.ts';
import { learner, type Turn } from '../scene.ts';

import {
  comeOver,
  driverIn,
  goOn,
  isInWay,
  noseOf,
  tailOf,
  type Change,
  type RoadDriver,
} from './driver.ts';
import type { Bars, Before } from './passing.ts';
import {
  baseSpeed,
  laneAt,
  wholeAt,
  type Lane,
  type LaneId,
  type Road,
  type SideRoad,
} from './road.ts';
import { quarter, turningOff, type TurnsOff } from './turning-off.ts';

export type Side = Exclude<Turn, 'straight'>;

/** Where the learner looks between their tap and the arrow: to which side, for how long yet and in all, in seconds, and whether the two mirrors are enough there. */
export interface Looks {
  readonly side: Side;
  readonly left: number;
  readonly lasts: number;
  readonly inMirrors: boolean;
}

/**
 * On a road with one lane in each direction nobody can be beside the car on its
 * way back to the right but the one that it has just driven past, so the look
 * in the two mirrors is enough there, and takes so long, in seconds (D-228).
 */
const lookInMirrors = 1.3;

/** For how long the arrow shows before the car begins to come over, in seconds. */
const showsFor = 1.2;
/** So far over the car can still turn back. */
const turnsBack = 0.35;
/** An arrow with no lane on its side so far ahead, in metres, or with a whole line for so far, goes off by itself after so many seconds. */
const looksAhead = 700;
const staysWhole = 60;
const goesOff = 4;
/** A car whose arrow has shown for less than this when it comes to a corner, in seconds, drives on past it, unless it is slower than so, in m/s. Nobody has seen the arrow by then. */
const atCorner = { shown: 0.9, slow: 3 };

/**
 * Where no mirror of the car reaches: beside it, from so far to the side to so
 * far, and from the driver's shoulder to so far behind the car, in metres.
 */
const blindSpot = { from: 2, to: 5.2, behind: 4 };

/** The brake that the teacher has, in m/s². */
const teachersBrake = 7;
/**
 * A pedal on a phone is held or not, so where the car knows what lies ahead it
 * presses the brake as a foot would: so softly while there is time, in m/s²,
 * and as hard as it takes when there is not. In the same way it gives only as
 * much gas as fits on its way out past somebody.
 */
const softly = 3.2;
/** How fast a foot moves that presses just as much as it takes: on to the brake, and in every other way, in m/s³. */
const foot = { brakes: 14, moves: 5 };

/** Why the teacher held the car: because of somebody who could not have braked in time, or because nobody may drive past there. */
export type Held = { readonly who: RoadDriver; readonly why?: undefined } | Bars;

/** What came of it when the car was about to come over: it began to, or the teacher held it. */
export type Outcome =
  { readonly kind: 'over'; readonly change: Change } | ({ readonly kind: 'held' } & Held);

/** What there is to know of those in a lane when the car is about to come over: who would be close to it then, and who could not brake in time. */
export interface Round {
  readonly isClose: (lane: Lane) => RoadDriver | undefined;
  readonly endangers: (lane: Lane) => RoadDriver | undefined;
  /** Why nobody may drive past somebody there now, if it is so. */
  readonly bars: (lane: Lane) => Bars | undefined;
  /** Who comes towards the car in a lane, and whether it is enough to let them drive by first. */
  readonly meets: (lane: Lane) => { readonly who: RoadDriver; readonly waits: boolean } | undefined;
}

export class RoadCar {
  readonly driver: RoadDriver;
  /** The two pedals. The learner's foot is on one of them, or on none. */
  gas = false;
  brake = false;
  /**
   * The pull that somebody in the learner's place wants, in m/s². Their foot
   * presses a pedal just as far as that takes, so that the car glides. A thumb
   * on a phone holds the pedal, or does not.
   */
  wants: number | undefined;
  /** Whether the teacher brakes. */
  braked = false;
  /** The hardest that the learner's brake takes now, in m/s², so that nobody close behind runs into the car. */
  mostBrake = Infinity;
  /** How hard one has to brake for what lies ahead, in m/s², when the car knows it. */
  needsBrake: number | undefined;
  /** How fast the car can go on its way out past somebody and still be out before it comes up to them, in m/s. */
  fastestOut = Infinity;
  /** Whether somebody stands on the brake although there is time. A thumb cannot do that, but the driver in the list can. */
  slams = false;
  /** Where the car was when the learner tapped the arrow that shows now, or that showed last. */
  tappedAt: number | undefined;
  /** Where the learner wants to go while they look round before the arrow comes on (D-225). */
  looks: Looks | undefined;
  /** How fast the car itself may go, and how fast the gas makes it although less is allowed, in m/s. */
  private readonly most: number;
  private readonly gasTo: number;
  /** For how long they look round before each arrow, and before the one with which the car comes back to the right, in seconds. */
  readonly looksFor: number;
  readonly looksBack: number;
  /** Who is beside the car where the arrow points, so that it cannot come over yet. */
  waitsFor: RoadDriver | undefined;
  /** The corner at which the arrow means that the car turns off to a side road, in the drives in which it can. */
  readonly corner: TurnsOff | undefined;
  private readonly road: Road;
  /** From where on the car comes over, in metres along the road. It is anywhere but in a film. */
  private readonly comesFrom: number;
  /** For how long the arrow has shown, in seconds, and whether somebody has been beside the car since then. */
  private shown = 0;
  private waited = false;
  /** For how long the brake has been held, in seconds. */
  private pressed = 0;
  /** The pull of the foot of who drives in the learner's place, in m/s². */
  private presses = 0;

  constructor(
    road: Road,
    start: { lane: LaneId; s: number; speed: number; turns?: SideRoad | undefined } & Partial<
      Record<'comesFrom' | 'looksFor' | 'most' | 'gasTo', number | undefined>
    >,
  ) {
    const { lane, s, speed, turns, comesFrom = 0, looksFor = 0 } = start;
    const { most = Infinity, gasTo = 0 } = start;
    this.road = road;
    this.most = most;
    this.gasTo = gasTo;
    this.looksFor = looksFor;
    this.looksBack = road.kind === 'countryRoad' ? Math.min(looksFor, lookInMirrors) : looksFor;
    this.comesFrom = comesFrom;
    this.driver = driverIn({ line: road.line, back: road.line }, laneAt(road, lane, s)!, {
      id: learner,
      kind: 'car',
      form: most === Infinity ? undefined : 'aTractor',
      s,
      speed,
    });
    this.corner = turns && turningOff(road.line, turns, this.driver.size);
  }

  /** The highest speed that is allowed where the car is, in km/h. The signs of the road hold no more on a side road. */
  get allowed(): number {
    const { lane, s, turnsOff } = this.driver;
    const [, off = Infinity] = turnsOff?.across ?? [];
    return s > off ? baseSpeed : this.road.limit(lane.id, s);
  }

  /** The highest speed there for the car itself, in m/s. */
  get limit(): number {
    return Math.min(this.most, this.allowed / 3.6);
  }

  /** How fast the gas makes the car, in m/s: as fast as one may, and faster where one has to keep to the limit oneself. */
  get fastest(): number {
    return Math.max(this.limit, this.gasTo);
  }

  /** Where the arrow shows that the car goes, or will show it when the learner has looked round. */
  get heads(): Turn {
    return this.looks?.side ?? this.driver.signal;
  }

  /** What is left before the car can come over, and what it takes before it can go back. */
  get before(): Before {
    const { looks, looksFor, looksBack, driver, shown } = this;
    const isOn = driver.signal !== 'straight';
    const out = isOn ? Math.max(0, showsFor - shown) : (looks?.left ?? looksFor) + showsFor;
    return { out, back: looksBack + showsFor };
  }

  /**
   * The learner taps an arrow. They look round first, and then it comes on. Who
   * sees the car from `outside` sees all that is round it, so there it comes on
   * at once. The same arrow once more turns it off. A car that has only just
   * begun to come over goes back.
   */
  tap(side: Side, others: readonly RoadDriver[], outside = false): void {
    const { driver } = this;
    // The arrow shows until the car is round the corner (3 kap. 65 §).
    if (this.isInCorner) return;
    const { change } = driver;
    const back = change !== undefined && change.part < turnsBack ? change.from : undefined;
    const goesBack = back !== undefined && this.beside(back, others) === undefined;
    if (goesBack) comeOver(driver, back);
    const off = this.heads === side || goesBack;
    const looks = !outside && !off && change === undefined && this.looksFor > 0;
    this.looks = looks ? this.lookTo(side) : undefined;
    driver.signal = off || looks ? 'straight' : side;
    this.shown = 0;
    this.waited = false;
    this.tappedAt = driver.s;
  }

  /** The look round that comes before the arrow to a side. */
  private lookTo(side: Side): Looks {
    const { driver, looksFor, looksBack } = this;
    const comesBack = side === 'right' && driver.lane.id === 'left';
    const lasts = comesBack ? looksBack : looksFor;
    return { side, left: lasts, lasts, inMirrors: lasts < looksFor };
  }

  /** Whether the car is in its corner, from where one cannot drive on along the road any more. */
  get isInCorner(): boolean {
    const { s, turnsOff } = this.driver;
    return turnsOff !== undefined && s > turnsOff.from;
  }

  /** The teacher turns the arrow off, so that the car drives on past the corner. */
  drivesOn(): void {
    this.looks = undefined;
    this.driver.signal = 'straight';
  }

  /** The lane that the arrow points at, where the car is now. */
  aims(): Lane | undefined {
    const { signal, lane, s, change } = this.driver;
    if (signal === 'straight' || change !== undefined || s < this.comesFrom) return undefined;
    if (signal === this.corner?.side) return undefined;
    const passage = lane.beside[signal];
    if (passage === undefined || s < passage.from || s > passage.until) return undefined;
    if (wholeAt(passage, s) !== undefined) return undefined;
    return laneAt(this.road, passage.to, s);
  }

  /** The teacher turns the wheel: back to the lane to the right, or out of the way of somebody. */
  steersTo(lane: Lane): void {
    const { driver } = this;
    if (driver.lane === lane) return;
    this.looks = undefined;
    comeOver(driver, lane);
    driver.signal = 'right';
  }

  /** Who is beside the car in another lane, so that there is no room to come over. */
  beside(lane: Lane, others: readonly RoadDriver[]): RoadDriver | undefined {
    const { driver } = this;
    return others.find(
      (other) =>
        isInWay(other, lane) &&
        tailOf(other) < noseOf(driver) + 1.5 &&
        noseOf(other) > tailOf(driver) - 1.5,
    );
  }

  /** Who is in the blind spot on the side that the arrow points to: beside the car, but behind the driver's shoulder and too near for a mirror. */
  unseen(others: readonly RoadDriver[]): RoadDriver | undefined {
    const { driver, heads } = this;
    if (heads === 'straight') return undefined;
    const side = heads === 'left' ? 1 : -1;
    return others.find((other) => {
      const [aside, nose] = [(other.d - driver.d) * side, noseOf(other)];
      const isNext = aside > blindSpot.from && aside < blindSpot.to && other.lane.towards !== true;
      return isNext && nose < driver.s && nose > tailOf(driver) - blindSpot.behind;
    });
  }

  /** Whether the car stands in a lay-by and the learner looks round before they drive out of it: until then it stays there. */
  private get looksOut(): boolean {
    const { lane, change, speed } = this.driver;
    return lane.id === 'aside' && change === undefined && speed < 0.5 && this.heads === 'left';
  }

  /** The pull of the learner's foot, or of the teacher's. */
  private foot(seconds: number): number {
    const { speed } = this.driver;
    this.pressed = this.brake ? this.pressed + seconds : 0;
    if (this.braked) return -teachersBrake;
    // The engine gives less pull the faster the car goes.
    const most = Math.min(2.4, 46 / Math.max(speed, 1));
    if (this.wants !== undefined) {
      const wants = clamp(this.wants, -Math.min(7.2, this.mostBrake), most);
      const by = wants - this.presses;
      this.presses += clamp(by, -foot.brakes * seconds, foot.moves * seconds);
      return this.presses;
    }
    if (this.brake) return -this.takes();
    if (!this.gas || this.looksOut) return rolls(speed);
    // At the limit the learner holds the speed.
    const room = Math.min(this.fastest, this.fastestOut) - speed;
    return room < -0.3 ? rolls(speed) : most * clamp(room / 1.2, 0, 1);
  }

  /** How hard the learner's brake takes now, in m/s². The longer it is held, the harder it does, up to what is enough. */
  private takes(): number {
    const { needsBrake, slams, mostBrake, pressed } = this;
    const enough =
      needsBrake === undefined || slams ? Infinity : Math.max(softly, needsBrake * 1.15);
    return Math.min(clamp(2 + 4.5 * pressed, 2, 7.2), enough, mostBrake);
  }

  /** Lets time pass, in seconds, and comes over to where the arrow points when there is a lane and nobody is beside. */
  step(seconds: number, others: readonly RoadDriver[], round: Round): Outcome | undefined {
    const { driver } = this;
    const came = driver.change;
    this.waitsFor = undefined;
    this.lookOn(seconds);
    let outcome: Outcome | undefined;
    // Nobody comes over while the teacher brakes.
    if (came === undefined && driver.signal !== 'straight' && !this.braked) {
      this.shown += seconds;
      const lane = this.aims();
      if (this.shown >= showsFor && lane !== undefined) {
        outcome = this.goOver(lane, others, round);
      } else if (this.shown >= showsFor && this.isTooLate(driver.signal)) {
        driver.signal = 'straight';
        outcome = { kind: 'held', why: 'line' };
      } else if (this.shown > goesOff && !this.comes(driver.signal)) driver.signal = 'straight';
    }
    this.headsForCorner();
    goOn(driver, this.foot(seconds), seconds);
    // The arrow goes off when the car has come over, as when one turns the wheel back.
    if (came !== undefined && driver.change === undefined) driver.signal = 'straight';
    return outcome;
  }

  /** Whoever shows the arrow at the corner turns there. Until then one can still drive on along the road. */
  private headsForCorner(): void {
    const { corner, driver, road, shown } = this;
    if (corner === undefined) return;
    if (driver.s > corner.from) {
      if (driver.turnsOff === undefined || driver.s < corner.from + quarter) return;
      driver.signal = 'straight';
      return;
    }
    const { s, speed } = driver;
    const isSeen = shown >= atCorner.shown || speed < atCorner.slow;
    const turns = driver.signal === corner.side && (isSeen || corner.from - s > speed / 30);
    driver.turnsOff = turns ? corner : undefined;
    driver.way = turns ? corner.way : road.line;
  }

  /** Looks round, and shows the arrow when that is done. */
  private lookOn(seconds: number): void {
    if (this.looks === undefined) return;
    const { side, left } = this.looks;
    const goesOn = left - seconds > 1e-9;
    this.looks = goesOn ? { ...this.looks, left: left - seconds } : undefined;
    if (!goesOn) this.driver.signal = side;
  }

  private goOver(
    lane: Lane,
    others: readonly RoadDriver[],
    { isClose, endangers, bars, meets }: Round,
  ): Outcome | undefined {
    const { driver } = this;
    const barred = bars(lane);
    if (barred !== undefined) {
      driver.signal = 'straight';
      return { kind: 'held', ...barred };
    }
    const met = meets(lane);
    // Whoever has waited for somebody beside waits until they have some distance too.
    this.waitsFor =
      this.beside(lane, others) ??
      (this.waited ? isClose(lane) : undefined) ??
      (met?.waits === true ? met.who : undefined);
    if (this.waitsFor !== undefined) {
      this.waited = true;
      return undefined;
    }
    const who = endangers(lane) ?? met?.who;
    if (who !== undefined) {
      driver.signal = 'straight';
      return { kind: 'held', who };
    }
    comeOver(driver, lane);
    return { kind: 'over', change: driver.change! };
  }

  /** Whether the line on a side has become whole since the learner tapped the arrow. */
  private isTooLate(side: Side): boolean {
    const { driver, tappedAt = Infinity } = this;
    const passage = driver.lane.beside[side];
    const whole = passage && wholeAt(passage, driver.s);
    return whole !== undefined && tappedAt < whole[0];
  }

  /** Whether a lane comes on a side soon. */
  private comes(side: Side): boolean {
    const { lane, s } = this.driver;
    if (side === this.corner?.side) return s < this.corner.from || this.isInCorner;
    const passage = lane.beside[side];
    if (passage === undefined || s > passage.until || passage.from - s >= looksAhead) return false;
    const whole = wholeAt(passage, s);
    return whole === undefined || whole[1] - s < staysWhole;
  }
}
