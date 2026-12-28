// Somebody who drives in the learner's place where it is about others who are
// there with them: past somebody who walks along the road, and aside for a
// queue. They glide as whoever drives by the rules, and make one mistake at
// most: when the teacher has said it, they know.
import type { Side } from '../car.ts';
import { layBy } from '../country-road.ts';
import { noseOf, tailOf, takesToComeOver } from '../driver.ts';
import type { OnFoot } from '../on-foot.ts';
import { leavesAt } from '../passing.ts';
import { RoadStandIn, type RoadManner } from '../stand-in.ts';
import type { Around } from '../teacher.ts';

/** The foot presses just as far as it takes, so that the car glides for whoever watches. */
const byTheRules: RoadManner = { glides: true };

abstract class TaughtStandIn extends RoadStandIn {
  protected readonly follows = 2.9;
  /** Whether the teacher had to brake or to say something, or it has made its mistake. */
  protected taught = false;

  constructor(around: Around, manner: RoadManner) {
    super(around, { ...manner, ...byTheRules });
  }

  override act(): Side | undefined {
    if (this.car.braked) this.taught = true;
    return super.act();
  }

  protected override get does(): RoadManner {
    return this.taught ? byTheRules : super.does;
  }

  protected minds(): boolean {
    return true;
  }

  /** The highest speed from which a soft brake brings the car to another one within so many metres, in m/s. */
  protected softly(speed: number, metres: number, pull = 1.5): number {
    return Math.min(this.car.limit, Math.sqrt(speed ** 2 + 2 * pull * Math.max(0, metres)));
  }
}

/** The speed beside somebody who walks: in the other lane, and without that room, in m/s. */
const beside = { out: 11.5, near: 8.3 };
/** So much time has to be left before somebody who comes towards, in seconds, and they have driven by for so long when the arrow comes on. */
const freeWith = 4;
const hasGoneBy = 0.6;
/** One is out so far before somebody who walks, in metres, and goes out so much earlier than that takes. By then one has slowed down for it, so far before them. */
const goesOut = { early: 22, before: 12, slow: 84 };
/** They are so far behind the car when it comes back, in metres. */
const behindThem = 6;
/** Whoever brakes hard for them does it so near them, in metres, until the car is so slow, in m/s. */
const slams = { near: 62, until: 7 };

export class WalkerStandIn extends TaughtStandIn {
  private readonly onFoot: OnFoot;

  constructor(around: Around, manner: RoadManner) {
    super(around, manner);
    this.onFoot = around.onFoot!;
  }

  private get left(): number {
    return this.onFoot.s - noseOf(this.car.driver);
  }

  protected needs(): number {
    return Infinity;
  }

  protected wants(): number {
    const { car, does, left, onFoot } = this;
    const { driver, limit } = car;
    if (does.holds === true || does.brakesHard === true) return limit;
    if (onFoot.s < tailOf(driver)) return limit;
    // Whoever slows down first has time to go out. When there is none, one drives past slowly.
    const goes = driver.lane.id === 'left' || this.goesLeft || this.hasTime;
    return goes ? this.softly(beside.out, left - goesOut.slow) : this.softly(beside.near, left - 8);
  }

  /** How far before them the car has to begin so that it is out in time, in metres. */
  private get takesOut(): number {
    const { speed } = this.car.driver;
    const out = this.before.out + leavesAt * takesToComeOver(speed);
    return out * (speed + this.onFoot.speed) + goesOut.before;
  }

  private get hasTime(): boolean {
    return this.left > this.takesOut;
  }

  /** Whoever brakes hard does it once. */
  protected brakesNow(): boolean {
    const { left } = this;
    const { speed } = this.car.driver;
    if (left > slams.near || left < 0) return false;
    if (speed < slams.until) this.taught = true;
    return true;
  }

  protected arrow(): Side | undefined {
    const { car, does, left, onFoot, traffic } = this;
    const { driver } = car;
    const { speed } = driver;
    if (driver.lane.id === 'left') {
      const past = tailOf(driver) - onFoot.s;
      const looks = this.looksBefore('right');
      const isPast = past + (speed + onFoot.speed) * looks > behindThem;
      return isPast && this.fits('right') ? 'right' : undefined;
    }
    if (does.holds === true || does.brakesHard === true || !this.hasTime) return undefined;
    if (left > this.takesOut + goesOut.early) return undefined;
    const met = traffic.meetsNow(this.before, this.leftToLook - hasGoneBy);
    return met === undefined || met.spare > freeWith ? 'left' : undefined;
  }
}

/** The arrow to the lay-by shows from so far before it on, and the car stands so far before its end, in metres. */
const toLayBy = { shows: 62, stands: 11 };
/** Whoever stops on the road does it so far before the lay-by, in metres, and stands there for so many steps. */
const onTheRoad = { before: 26, steps: 170 };

export class AsideStandIn extends TaughtStandIn {
  private stood = 0;

  override act(): Side | undefined {
    if (this.does.stops === true && this.car.driver.speed < 0.1) this.stood += 1;
    if (this.stood > onTheRoad.steps) this.taught = true;
    return super.act();
  }

  private get isAside(): boolean {
    return this.car.driver.lane.id === 'aside';
  }

  /** Where the car has to stand now, in metres along the road, or undefined when it can drive on. */
  private get stands(): number | undefined {
    if (this.does.stops === true) return layBy.from - onTheRoad.before;
    const waits = this.isAside && (this.waits || this.car.driver.signal !== 'left');
    return waits ? layBy.stops - toLayBy.stands : undefined;
  }

  /** Whether some of those behind have not driven past yet. */
  private get waits(): boolean {
    const { driver } = this.car;
    return this.about.some((one) => tailOf(one) < noseOf(driver) + 3);
  }

  protected wants(): number {
    const { stands, car } = this;
    return stands === undefined ? car.limit : this.softly(0, stands - noseOf(car.driver), 1.1);
  }

  /** It stands still until it can drive on. */
  protected needs(): number {
    const { stands, car } = this;
    if (stands === undefined) return Infinity;
    return stands - noseOf(car.driver) < 1.5 ? -1.4 : Infinity;
  }

  protected brakesNow(): boolean {
    return false;
  }

  protected arrow(): Side | undefined {
    const { car, does, isAside } = this;
    const { s } = car.driver;
    if (isAside) return this.waits || !this.fits('right') ? undefined : 'left';
    const isNear = s > layBy.from - toLayBy.shows && s < layBy.into;
    return isNear && does.stops !== true ? 'right' : undefined;
  }
}
