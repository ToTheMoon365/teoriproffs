// Somebody who turns left off a country road in the learner's place: a look in
// the mirror, the arrow in good time, softly down to the speed of the corner,
// near the middle of the road, and round it when nobody comes (3 kap. 24, 26
// and 65 §§). With a queue behind and no gap ahead they drive on.
import type { Side } from '../car.ts';
import { noseOf, type RoadDriver } from '../driver.ts';
import type { LeftTurn } from '../events.ts';
import { speedBeforeCorner } from '../left-turn.ts';
import { noseOfTowards } from '../passing.ts';
import { RoadStandIn, type RoadManner } from '../stand-in.ts';
import type { Around } from '../teacher.ts';
import { corner } from '../turning-off.ts';

/** The foot presses just as far as it takes, so that the car glides for whoever watches. */
const byTheRules: RoadManner = { glides: true };
/** The arrow comes on so far before the corner, in metres, and earlier when somebody is close behind. */
const shows = { first: 140, early: 165 };
/** How softly one slows down for the corner, in m/s², and more softly with somebody close behind. */
const brakes = { soft: 1.7, softest: 1.4 };
/** Whoever brakes hard does it when the corner takes so much, in m/s², until they are so slow, in m/s. */
const slams = { needs: 4.2, until: 8 };
/** So much time has to be left before somebody who comes, in seconds, and somewhat less for whoever turns already. */
const freeWith = { waits: 2, goes: 1.4 };
/** One stops so far before the corner begins, and speeds up no more so far before it, in metres. */
const beforeCorner = { stops: 0.4, holds: 45 };
/** The speed on the side road after the turn, in m/s. */
const afterwards = 11;

export class TurningStandIn extends RoadStandIn {
  protected readonly follows = 2.9;
  private readonly event: LeftTurn;
  /** Whether the teacher had to brake or to say something, or it has made its mistake. From then on it drives by the rules. */
  private taught = false;
  /** For how long it has stood with a queue behind it, in steps. */
  private stood = 0;
  /** Whether it has shown the arrow, and the teacher has turned it off because the car was too fast. */
  private shown = false;
  private refused = false;

  constructor(around: Around, event: LeftTurn, manner: RoadManner) {
    super(around, { ...manner, ...byTheRules });
    this.event = event;
  }

  override act(): Side | undefined {
    const { car } = this;
    const { driver, corner: turn, heads } = car;
    if (car.braked) this.taught = true;
    if (this.does.stops === true && driver.speed < 0.1) this.stood += 1;
    if (this.stood > 200) this.taught = true;
    this.refused ||= this.shown && heads === 'straight';
    this.shown = heads === 'left' && !car.isInCorner;
    const side = super.act();
    // Whoever has understood that they stop a queue turns the arrow off and drives on.
    const drivesOn = !this.turns && heads === 'left' && !car.isInCorner && driver.s < turn!.from;
    return drivesOn ? 'left' : side;
  }

  protected override get does(): RoadManner {
    return this.taught ? byTheRules : super.does;
  }

  /** Whether it turns here at all. With a queue behind and no gap ahead it does not (3 kap. 26 §). */
  private get turns(): boolean {
    if (this.refused) return false;
    return this.event !== 'leftQueue' || this.does.stops === true || this.does.blind === true;
  }

  // --------------------------------------------------------------------- the foot

  protected minds(): boolean {
    return true;
  }

  protected wants(): number {
    const { car, does, event } = this;
    const { driver, limit, corner: turn } = car;
    const { s, speed, turnsOff } = driver;
    if (turnsOff !== undefined && s > turnsOff.from) {
      return s < turnsOff.across![1] ? corner.speed : afterwards;
    }
    if (!this.turns || does.holds === true || does.brakesHard === true || s > turn!.from) {
      return limit;
    }
    const pull = event === 'leftClose' ? brakes.softest : brakes.soft;
    const rolls = turn!.from - s < beforeCorner.holds ? Math.max(speed, corner.speed + 0.6) : limit;
    return Math.min(limit, rolls, speedBeforeCorner(turn!, s + 1, pull));
  }

  /** What it stops for: whoever comes, before it is in their lane (3 kap. 24 §). */
  protected needs(): number {
    const { car } = this;
    const { speed, s, turnsOff } = car.driver;
    if (turnsOff === undefined || s > turnsOff.from + 0.5) return Infinity;
    if (this.does.holds === true || this.isFree()) return Infinity;
    const room = turnsOff.from - beforeCorner.stops - s;
    const needs = speed ** 2 / (2 * Math.max(room, 0.3));
    if (room < 2.5 || speed < 1) return -Math.max(needs * 1.1, 1);
    return needs > 1.3 ? -needs * 1.08 : Infinity;
  }

  /** Whether nobody comes who would have to brake when it turns now. */
  private isFree(): boolean {
    const { traffic, does, about, car } = this;
    if (does.blind === true) return true;
    // Whoever only sees the lorry goes as soon as that one is past.
    if (does.goesEarly === true) return this.isPast(about[0]);
    const comes = traffic.comesInTurn();
    if (comes === undefined) return true;
    return comes.spare > (car.driver.speed > 1 ? freeWith.goes : freeWith.waits);
  }

  /** Whether somebody who comes towards has driven past the front of the car. */
  private isPast(who: RoadDriver | undefined): boolean {
    return who === undefined || noseOfTowards(who) + 4 < noseOf(this.car.driver);
  }

  /** Whoever brakes hard does it once. */
  protected brakesNow(): boolean {
    const { driver, corner: turn } = this.car;
    const { speed, s } = driver;
    const needs = (speed ** 2 - corner.speed ** 2) / (2 * Math.max(turn!.from - s, 0.5));
    if (speed < slams.until && s < turn!.from) this.taught = true;
    return needs > slams.needs && s < turn!.from;
  }

  // --------------------------------------------------------------------- the hand

  protected arrow(): Side | undefined {
    const { car, does, event } = this;
    const { driver, corner: turn } = car;
    const left = turn!.from - driver.s;
    if (!this.turns || left < 0) return undefined;
    const from = does.late ?? shows[event === 'leftClose' ? 'early' : 'first'];
    return left < from + driver.speed * this.looksBefore('left') ? 'left' : undefined;
  }
}
