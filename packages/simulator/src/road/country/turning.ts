// The left turn off a country road, where the learner crosses the lane of those
// who come towards and slows down before those behind. They turn only when it
// hinders nobody who comes towards (3 kap. 24 §), and only when it is neither a
// danger nor an unnecessary hindrance to those behind (3 kap. 26 §). To drive
// on and to turn at another place is what one does then. No provision says so.
import type { Help } from '../../teacher.ts';

import { CountryTeacher } from './teacher.ts';
import { noseOf, type RoadDriver } from '../driver.ts';
import type { LeftTurn } from '../events.ts';
import { fastestAtCorner, type Comes } from '../left-turn.ts';
import { noseOfTowards } from '../passing.ts';
import type { RoadJudged, RoadRemark } from '../remarks.ts';
import type { RoadLine } from '../sayings.ts';
import type { Around, Braking } from '../teacher.ts';
import type { TurnsOff } from '../turning-off.ts';

/** An arrow that comes on nearer the corner than this is late, in metres. No provision has a number: it is "in good time" (3 kap. 65 §). */
const late = 60;
/** One slows down for the corner from so far before it on, in metres. */
const slowsFrom = 190;
/** How much time there is before somebody who comes, in seconds, when it is free to turn, and when the teacher brakes. */
const spares = { free: 1.8, danger: 0.7 };
/** How hard the car would have to brake for the corner before it is too fast to turn there, when the learner does not brake and when they do, in m/s². */
const tooFast = { rolling: 4.6, braking: 6.2 };
/** Somebody is calm enough for the corner at this speed, in m/s. */
const calm = 6.2;
/** Whoever is faster than so when somebody comes drives on rather than to stop, in m/s. */
const stopsBelow = 9;
/** Somebody waits at the middle of the road until it has been free for so long, in seconds, before they stand there without a reason. */
const seesIt = 2.5;
/** With a queue behind one is slow below so much of the limit. It is a tip after so many seconds, and a fault when one has stood for so many. */
const queue = { slow: 0.5, tip: 0.6, stands: 1 };
/** So long the drive goes on after the turn, in seconds, and so far past the side road when one drives on, in metres. */
const goesOn = { after: 2.2, past: 82 };

export class TurningTeacher extends CountryTeacher {
  private readonly turn: TurnsOff;
  /** Who comes nearest in time over the way of the car when it turns now. */
  private comes: Comes | undefined;
  /** For how long, in seconds: it has been free to turn, one has been slow before a queue, and one has stood before it. */
  private readonly lasting = { free: 0, slow: 0, stood: 0 };
  /** What the turn was, from when the car began it, and when it was over or the car had driven past the corner. */
  private turned: RoadRemark | undefined;
  private overAt: number | undefined;
  private pastAt: number | undefined;

  constructor(around: Around, event: LeftTurn, help: Help) {
    super(around, event, help);
    this.turn = around.car.corner!;
  }

  /** How far it is to where the car begins to turn, in metres. */
  private get left(): number {
    return this.turn.from - this.car.driver.s;
  }

  /** Whether the car is not in the lane of those who come towards yet, so that it can still let them go first. */
  private get isBefore(): boolean {
    return this.car.driver.s < this.turn.across![0];
  }

  /** Whether somebody comes who would have to brake if the car turned now. */
  private get waits(): boolean {
    return this.comes !== undefined && this.comes.spare < spares.free;
  }

  // ------------------------------------------------------------------ what it sees

  protected looks(seconds: number): void {
    const { car, turn, left, lasting } = this;
    const { driver } = car;
    this.comes = this.isBefore && left < slowsFrom ? this.traffic.comesInTurn() : undefined;
    lasting.free = this.waits ? 0 : lasting.free + seconds;
    if (car.isInCorner) {
      this.turned ??= this.begins();
      if (this.overAt === undefined && driver.s > turn.across![1]) this.isRound();
    } else if (left > 0) {
      this.mindsTheSpeed();
      if (this.event === 'leftQueue') this.mindsTheQueue(seconds);
    } else if (this.pastAt === undefined && left < -4) this.isPast();
  }

  /** The car begins to turn, and one sees whom it has let by. */
  private begins(): RoadRemark {
    const { car, turn, about, event } = this;
    const { tappedAt = turn.from } = car;
    this.showed(turn.from - tappedAt < late);
    const [first] = about;
    if (first === undefined) return { subject: 'turn', why: 'free' };
    const nose = noseOf(car.driver);
    const isBy = first.lane.towards === true ? noseOfTowards(first) < nose : noseOf(first) > nose;
    if (!isBy) return { subject: 'turn', why: 'free' };
    if (event === 'leftHidden') return { subject: 'turn', why: 'looked' };
    return { subject: 'turn', why: event === 'leftPassed' ? 'letPast' : 'waited' };
  }

  private isRound(): void {
    this.overAt = this.time;
    if (!this.seen.has('turn') && !this.seen.has('flow')) this.praises('goodTurn');
  }

  /** The car has driven on past the side road. */
  private isPast(): void {
    this.pastAt = this.time;
    if (this.event !== 'leftQueue') {
      if (!this.seen.has('speed')) this.note({ subject: 'turn', why: 'missed' }, 'help');
    } else if (!this.seen.has('turn') && !this.seen.has('flow')) this.praises('goodFlow');
  }

  /** Whoever comes too fast to the corner cannot turn there. To brake hard for it is worse than to drive on. */
  private mindsTheSpeed(): void {
    const { car, left, waits } = this;
    const { speed, turnsOff } = car.driver;
    if (turnsOff === undefined || car.braked) return;
    const most = tooFast[car.brake ? 'braking' : 'rolling'];
    const goal = waits && speed > stopsBelow ? 0 : fastestAtCorner;
    if (speed <= goal || (speed ** 2 - goal ** 2) / (2 * Math.max(left, 0.4)) <= most) return;
    car.drivesOn();
    this.note({ subject: 'speed', why: 'corner' }, 'miss');
    this.says({ says: 'tooFastToTurn', tone: 'stop', about: 'signal' });
  }

  /** Whoever slows down and stops before a queue, with no gap ahead, hinders everyone in it (3 kap. 26 §). */
  private mindsTheQueue(seconds: number): void {
    const { car, lasting, traffic } = this;
    const { driver, limit } = car;
    const { speed } = driver;
    lasting.slow = speed < limit * queue.slow ? lasting.slow + seconds : 0;
    lasting.stood = speed < 0.6 ? lasting.stood + seconds : 0;
    if (lasting.slow > queue.tip && this.note({ subject: 'turn', why: 'queue' }, 'help')) {
      this.says({ says: 'stopsQueue', tone: 'warn', about: 'signal' });
    }
    if (lasting.stood > queue.stands && this.note({ subject: 'turn', why: 'queue' }, 'miss')) {
      this.says({ says: 'stopsQueue', tone: 'stop', about: 'signal' });
      const behind = traffic.nearest(driver.lane, driver, 'behind');
      if (behind !== undefined) this.honks(behind);
    }
  }

  /** Somebody has to brake for the car on its way over their lane. */
  protected override hinders(who: RoadDriver, much: boolean): void {
    if (who.lane.towards !== true && who.lane.id !== 'left') {
      super.hinders(who, much);
      return;
    }
    if (!this.note({ subject: 'turn', why: 'tight' }, much ? 'miss' : 'help', who)) return;
    this.says({ says: much ? 'hadToBrake' : 'hadToSlow', tone: much ? 'stop' : 'warn' }, who);
    if (much) this.honks(who);
  }

  /** The teacher brakes before the middle of the road when somebody comes. The car can go on when they are past. */
  protected override mustBrake(hardest: number): Braking | undefined {
    const { car, comes, turn } = this;
    const { driver } = car;
    const { s, speed, turnsOff } = driver;
    if (turnsOff === undefined || !this.isBefore) return undefined;
    if (comes === undefined || comes.spare > spares.danger) return undefined;
    const room = turn.from + 0.9 - s;
    const goes = car.gas && room < 1.6;
    if (!goes && speed ** 2 / (2 * Math.max(room, 0.3)) <= hardest) return undefined;
    const { who } = comes;
    const why = who.lane.towards === true ? 'braked' : 'behind';
    this.note({ subject: 'turn', why }, 'miss', who);
    this.says({ says: 'stop', tone: 'stop' }, who);
    const isFree = (): boolean => !car.gas || !this.waits || driver.turnsOff === undefined;
    return { who, until: () => driver.speed < 0.05 && isFree() };
  }

  /** One slows down for the corner, and stands at the middle of the road for as long as somebody comes. */
  protected override hasReason(): boolean {
    const { car, left, lasting, event } = this;
    const { speed } = car.driver;
    if (this.overAt !== undefined) return true;
    if (car.isInCorner && !this.isBefore) return speed > 1.5;
    if (left < 0 && !car.isInCorner) return this.since(this.pastAt) < 6;
    if (left > slowsFrom) return false;
    return speed > 2.5 || lasting.free < seesIt || event === 'leftQueue';
  }

  protected isDone(): boolean {
    const { car, overAt, turn, time } = this;
    if (overAt !== undefined) return this.isLongAgo(overAt, goesOn.after);
    return (!car.isInCorner && car.driver.s > turn.from + goesOn.past) || time > 75;
  }

  // ------------------------------------------------------------------ what it says

  /** Past the crossing, or round the corner, there is only the road to follow. */
  protected override get goal(): RoadLine {
    const isOver = this.overAt !== undefined || this.pastAt !== undefined;
    return isOver ? { says: 'followRoad', tone: 'task' } : super.goal;
  }

  protected override urges(): RoadLine | undefined {
    return this.lasting.slow > queue.tip && this.left > 0
      ? { says: 'stopsQueue', tone: 'warn', about: 'signal' }
      : undefined;
  }

  protected hint(): RoadLine | undefined {
    const { car, help, event, left, lasting, comes } = this;
    if (left < 0) return undefined;
    if (event === 'leftQueue') return this.withQueue();
    const isEarly = event === 'leftClose' ? 25 : 0;
    if (car.heads !== 'left') {
      return left < ([85, 125, 160] as const)[help] + isEarly + this.looksOn
        ? { says: 'signalLeft', tone: 'tip', about: 'signal' }
        : undefined;
    }
    const { speed } = car.driver;
    if (this.waits && left < ([18, 45, 80] as const)[help]) return this.waitsFor(comes!.who);
    const needs = (speed ** 2 - calm ** 2) / (2 * Math.max(left, 0.4));
    if (needs > ([2.8, 2.1, 1.5] as const)[help] && this.hears('slowForTurn')) {
      return { says: 'slowForTurn', tone: 'tip', about: 'brake' };
    }
    return speed < 2 && lasting.free > ([3, 1.6, 0.4] as const)[help]
      ? { says: 'freeToTurn', tone: 'tip', about: 'pedal' }
      : undefined;
  }

  /** With a queue behind and no gap ahead one drives on. */
  private withQueue(): RoadLine | undefined {
    const { car, help, left } = this;
    const wantsTo = car.heads === 'left' || car.driver.speed < car.limit * 0.8;
    const says = help === 2 || (help === 1 && wantsTo);
    return says && left < ([0, 150, 185] as const)[help]
      ? { says: 'driveOnWithQueue', tone: 'tip', about: 'signal' }
      : undefined;
  }

  private waitsFor(who: RoadDriver): RoadLine {
    const [, hidden] = this.event === 'leftHidden' ? this.about : [];
    if (who === hidden) return { says: 'lookBehindLorry', tone: 'tip', about: 'brake' };
    const says = who.lane.towards === true ? 'waitForMeeting' : 'waitForPasser';
    return { says, tone: 'tip', about: 'brake', who: who.id };
  }

  // ------------------------------------------------------------------ the end

  protected saw(): RoadJudged[] {
    const { turned, about, event } = this;
    if (turned === undefined) {
      return event === 'leftQueue' ? [this.good({ subject: 'turn', why: 'droveOn' })] : [];
    }
    const isAbout = turned.why === 'waited' || turned.why === 'letPast';
    return [
      this.good(turned, isAbout ? about[0] : undefined),
      this.good({ subject: 'signals', why: 'inTime' }),
      this.good({ subject: 'flow', why: 'soft' }),
    ];
  }
}
