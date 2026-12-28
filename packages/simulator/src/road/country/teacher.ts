// What the teacher looks for on every stretch of a country road: how the
// learner uses the lane of those who come towards, and whether it brakes
// harder than it has to. Each kind of place there has a teacher of its own,
// which knows what one has to do there.
import type { Help } from '../../teacher.ts';

import type { Held } from '../car.ts';
import {
  gapTo,
  isInWay,
  needToBrake,
  noseOf,
  tailOf,
  takesToComeOver,
  type RoadDriver,
} from '../driver.ts';
import type { CountryEvent } from '../events.ts';
import { leavesAt, noseOfTowards, takesToGoBack, type Bars } from '../passing.ts';
import type { RoadJudged, RoadRemark, RoadSubject } from '../remarks.ts';
import { laneAt, wholeAt } from '../road.ts';
import type { RoadLine, RoadSaying } from '../sayings.ts';
import { RoadTeacher, type Around, type Braking, type Near } from '../teacher.ts';

/** How long one may stay in the left lane when the right one is free, before it is a tip and before it is a fault, in seconds. */
const stays = { long: 4, tooLong: 8 };
/**
 * The teacher takes the car back to the right so many seconds, and metres,
 * before it meets somebody there, and tells the learner to go back when so many
 * seconds are left after that.
 */
const back = { seconds: 2.6, metres: 10, brakes: 6, says: 6 };
/** How hard one brakes before it is hard, in m/s², for how long, in seconds, and from which speed on, in m/s. */
const hard = { pull: 4.2, long: 0.4, from: 4 };
/** What the teacher says when it holds the car because nobody may drive past somebody there. */
const heldFor: Readonly<Record<Bars['why'], RoadSaying>> = {
  line: 'heldForLine',
  behind: 'heldForPasser',
  turns: 'heldForTurn',
};
/** Everything that can be seen on a country road, in the order of the list at the end. */
const subjects: readonly RoadSubject[] = [
  'passing',
  'turn',
  'rails',
  'animal',
  'walker',
  'aside',
  'speed',
  'lane',
  'distance',
  'signals',
  'flow',
];

export abstract class CountryTeacher extends RoadTeacher {
  protected readonly event: CountryEvent;
  /** For how long, in seconds: in the left lane without a reason, and braking hard. */
  private readonly long = { left: 0, hard: 0 };

  constructor(around: Around, event: CountryEvent, help: Help) {
    super(around, event, help);
    this.event = event;
  }

  // ------------------------------------------------ what each place has of its own

  /** Looks at what this place is about. */
  protected abstract looks(seconds: number): void;
  /** What the learner did there, also when it went well. */
  protected abstract saw(): RoadJudged[];
  /** What the teacher has to brake for there, as for the lights of a railway. */
  protected mustBrakeHere?(hardest: number): Braking | undefined;
  /** Whether one brakes hard there with a reason. */
  protected mayBrakeHard(): boolean {
    return false;
  }
  /** Whether one is in the left lane there with a reason, although the right one is free. */
  protected mayStayLeft(): boolean {
    return false;
  }

  // ------------------------------------------------------------------ what it sees

  /** Whoever brakes softly lets go of the brake now and then. */
  protected override get slowsDown(): boolean {
    return this.car.brake || this.car.driver.pull < -1.1;
  }

  /**
   * Whether the learner has to hear what to slow down for. Whoever slows down does not, but what was said once
   * stands there until the car is slow enough, and does not come and go with the brake.
   */
  protected hears(says: RoadSaying): boolean {
    return !this.slowsDown || this.line.says === says;
  }

  protected sees(seconds: number): void {
    this.whoBrakes();
    this.distance(seconds);
    this.staysLeft(seconds);
    this.brakesHard(seconds);
    this.looks(seconds);
    this.takesBack();
    this.pace(seconds);
  }

  /** Behind somebody slow one keeps the distance too. */
  protected override get near(): Near {
    return { much: 1.5, very: 0.9, from: 4.5 };
  }

  protected override mindsPace(): { slow: boolean; hard: boolean } {
    return { slow: true, hard: false };
  }

  /** Those who come towards the learner brake for a car in their lane (3 kap. 36 §). */
  protected override hinders(who: RoadDriver, much: boolean): void {
    if (who.lane.towards !== true) {
      super.hinders(who, much);
      return;
    }
    if (!this.note({ subject: 'passing', why: 'tight' }, much ? 'miss' : 'help', who)) return;
    this.says({ says: 'tightMeeting', tone: much ? 'stop' : 'warn' }, who);
    if (much) this.honks(who);
  }

  /** Whoever brakes hard for something that one saw in time is hard on those behind (3 kap. 16 §). */
  protected override brakesForNothing(): boolean {
    return !this.mayBrakeHard() && !this.isAfterTheBrake && this.car.driver.pull < -3.5;
  }

  /** What comes of the teacher's own brake is not what the learner does. */
  private get isAfterTheBrake(): boolean {
    return this.car.braked || this.since(this.brakedAt) < 4;
  }

  /** Whoever has waited, or has been behind somebody slow, needs a while to come up to the speed again. */
  protected override speedsUp(): boolean {
    return this.car.driver.pull > 0.4;
  }

  protected override get standing(): RoadRemark {
    return { subject: 'flow', why: 'stoodFree' };
  }

  protected override slowed(grade: 'help' | 'miss', who?: RoadDriver): boolean {
    return grade === 'miss'
      ? this.note({ subject: 'flow', why: 'hard' }, 'miss', who)
      : super.slowed(grade, who);
  }

  private brakesHard(seconds: number): void {
    const { car, long } = this;
    const { pull, speed } = car.driver;
    const isHard =
      car.brake &&
      pull < -hard.pull &&
      speed > hard.from &&
      !this.mayBrakeHard() &&
      !this.isAfterTheBrake;
    long.hard = isHard ? long.hard + seconds : 0;
    if (long.hard < hard.long || !this.note({ subject: 'flow', why: 'hard' }, 'help')) return;
    this.says({ says: 'brakesHard', tone: 'warn', about: 'brake' });
  }

  /** The teacher held the car, because nobody may drive past there or because somebody comes towards. */
  protected override holds(held: Held): void {
    const { who, why } = held;
    if (why !== undefined) {
      this.note({ subject: 'passing', why }, 'miss', who);
      this.says({ says: heldFor[why], tone: 'stop', about: 'signal' }, who);
      return;
    }
    if (who.lane.towards !== true) {
      super.holds(held);
      return;
    }
    this.note({ subject: 'passing', why: 'held' }, 'miss', who);
    this.says({ says: 'heldForMeeting', tone: 'stop', about: 'signal' }, who);
  }

  /** For how long it has been time to go back from the left lane to the right one (3 kap. 37 §). */
  protected get leftFor(): number {
    return this.long.left;
  }

  /** Whether the right lane is free when the learner has looked round, also while the car drives past somebody there. */
  private isSoonFreeRight(): boolean {
    const { car, traffic, road } = this;
    const { driver, looksFor } = car;
    const who = car.beside(laneAt(road, 'right', driver.s)!, traffic.others);
    if (who === undefined) return this.isFreeRight();
    return tailOf(driver) + (driver.speed - who.speed) * looksFor > noseOf(who) + 1.5;
  }

  private staysLeft(seconds: number): void {
    const { car, long } = this;
    const { lane } = car.driver;
    if (lane.id !== 'left' || this.changes || this.mayStayLeft()) long.left = 0;
    else if (this.isSoonFreeRight() && car.heads !== 'right') long.left += seconds;
    const since = long.left - car.looksFor;
    if (since > stays.long) this.note({ subject: 'lane', why: 'stayed' }, 'help');
    if (since > stays.tooLong) this.note({ subject: 'lane', why: 'stayed' }, 'miss');
  }

  // -------------------------------------------------------------- how it keeps safe

  /** Before the car meets somebody in the left lane, the teacher takes it back to the right when there is room. */
  private takesBack(): void {
    const { car, traffic, road } = this;
    const { driver } = car;
    if (driver.lane.id !== 'left' || this.braking !== undefined) return;
    const who = traffic.nextTowards();
    if (who === undefined) return;
    const gap = noseOfTowards(who) - noseOf(driver);
    if (gap > (driver.speed + who.speed) * back.seconds + back.metres) return;
    const right = laneAt(road, 'right', driver.s)!;
    if (car.beside(right, traffic.others) !== undefined) return;
    const ahead = traffic.nearest(right, driver, 'ahead');
    const after = traffic.nearest(right, driver, 'behind');
    const needs = Math.max(
      ahead === undefined ? 0 : needToBrake(driver.speed, gapTo(driver, ahead), ahead.speed),
      after === undefined ? 0 : needToBrake(after.speed, gapTo(after, driver), driver.speed),
    );
    if (needs > back.brakes) return;
    car.steersTo(right);
    this.note({ subject: 'passing', why: 'saved' }, 'miss', who);
    this.says({ says: 'tookYouBack', tone: 'stop' }, who);
  }

  protected mustBrake(hardest: number): Braking | undefined {
    return this.mustBrakeHere?.(hardest) ?? this.meets();
  }

  /** When there is no room to the right, both brake until they stand. That ends the drive. */
  private meets(): Braking | undefined {
    const { car, traffic, road } = this;
    const { driver } = car;
    const left = laneAt(road, 'left', driver.s)!;
    const who = isInWay(driver, left) ? traffic.nextTowards() : undefined;
    if (who === undefined) return undefined;
    const gap = noseOfTowards(who) - noseOf(driver);
    const { change, speed } = driver;
    if (change?.to.id === 'right') {
      // It is on its way out of theirs.
      const out = Math.max(0, leavesAt - change.part) * takesToComeOver(speed);
      if (gap - (speed + who.speed) * out > 6) return undefined;
    }
    const both = speed ** 2 / 14 + speed * 0.1 + who.speed ** 2 / 11 + 8;
    if (gap > both || gap < -driver.size.front) return undefined;
    this.note({ subject: 'passing', why: 'saved' }, 'miss', who);
    this.says({ says: 'stop', tone: 'stop' }, who);
    return { who, until: 'end' };
  }

  // ------------------------------------------------------------------ what it says

  /** Nobody drives over a whole line (3 kap. 11 §), and the teacher says why the car stays. */
  override signalled(): void {
    super.signalled();
    const { heads, driver } = this.car;
    const { lane, s, change } = driver;
    if (heads === 'straight' || change !== undefined) return;
    const passage = lane.beside[heads];
    if (passage === undefined || wholeAt(passage, s) === undefined) return;
    this.note({ subject: 'passing', why: 'line' }, 'help');
    this.says({ says: 'wholeLine', tone: 'tip', about: 'signal' });
  }

  protected override urges(): RoadLine | undefined {
    const isTime = this.isTimeToGoBack();
    return this.leftFor > (isTime ? 0 : ([3, 1.5, 0.3] as const)[this.help])
      ? { says: 'backRight', tone: isTime ? 'warn' : 'tip', about: 'signal' }
      : undefined;
  }

  /** Whether who comes towards is so near that the learner has to go back now, however little help they get. */
  private isTimeToGoBack(): boolean {
    const { car, traffic } = this;
    const { driver } = car;
    const who = traffic.nextTowards();
    if (who === undefined) return false;
    const meet = (noseOfTowards(who) - noseOf(driver)) / Math.max(driver.speed + who.speed, 1);
    return meet < takesToGoBack(driver.speed, car.before) + back.says;
  }

  // ------------------------------------------------------------------ the end

  judge(): RoadJudged[] {
    const own = this.saw();
    const others = subjects.filter((subject) => own.every((one) => one.subject !== subject));
    return [...own, ...others.flatMap((subject) => this.ifSeen(subject))];
  }
}
