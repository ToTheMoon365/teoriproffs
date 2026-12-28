// The teacher in the seat beside the learner on a road (D-212). It sees the
// speed, the lane, the distance and the signals, and says it in time. It keeps
// the car in its lane when somebody could not brake in time, brakes when it has
// to, and remembers what it saw for the end. What it looks for besides on a
// motorway and on a country road is in files of their own.
import type { Help } from '../teacher.ts';

import type { Held, Outcome, RoadCar } from './car.ts';
import type { Deer } from './deer.ts';
import {
  gapTo,
  isInWay,
  isSameLane,
  needToBrake,
  tailSpeedOf,
  takesToComeOver,
  type RoadDriver,
} from './driver.ts';
import type { RoadEvent } from './events.ts';
import type { LevelCrossing } from './level-crossing.ts';
import type { OnFoot } from './on-foot.ts';
import type { RoadJudged, RoadRemark, RoadSubject } from './remarks.ts';
import { laneAt, type Lane, type Road } from './road.ts';
import { asksForOnRoad, mattersMore, type RoadLine, type RoadSaying } from './sayings.ts';
import type { RoadTraffic } from './traffic.ts';

/** Everything that somebody beside the learner, or in the learner's place, has to see. */
export interface Around {
  readonly road: Road;
  readonly car: RoadCar;
  readonly traffic: RoadTraffic;
  /** Those whom the drive is about: the lorry to drive past, or who comes on the slip road. */
  readonly about: readonly RoadDriver[];
  /** The railway, the deer and who walks along a country road, in the drives that have them. */
  readonly crossing?: LevelCrossing | undefined;
  readonly deer?: Deer | undefined;
  readonly onFoot?: OnFoot | undefined;
}

/** How hard somebody has to brake for the learner before it is a tip, and before it is a fault, in m/s². */
const slows = 1.5;
const brakes = 2.7;
/** How hard the car would have to brake before the teacher does it, when the learner does not brake and when it does, in m/s². */
const teacherBrakes = { rolling: 4.8, braking: 6.4 };
/** Whoever is so much faster ahead, in m/s, drives away from the learner. */
const drivesAway = 2.5;
/** Less than so many seconds to somebody in the lane that one comes into is a fault. */
const muchTooClose = 0.25;
/** The words that ask the learner to show an arrow. */
const asksForArrow: readonly RoadSaying[] = [
  'signalLeft',
  'signalRight',
  'freeLeft',
  'freeToPass',
  'driveAside',
];

/** How near somebody ahead is too near, and dangerously near, in seconds, and from which speed on one counts it in seconds, in m/s. */
export interface Near {
  readonly much: number;
  readonly very: number;
  readonly from: number;
}

/** What the teacher brakes for. */
export interface Braking {
  /** Who is ahead, when it is somebody. */
  readonly who?: RoadDriver;
  /** Whether it can let go of the brake, or that the drive ends when the car stands there. */
  readonly until: (() => boolean) | 'end';
}

/** A change of lanes: when it began, when it was done, and between which lanes. */
export interface Came {
  readonly at: number;
  readonly from: Lane;
  readonly to: Lane;
  done?: number;
}

export abstract class RoadTeacher {
  /** What it says now. */
  line: RoadLine;
  /** How the drive ended: as it should, or by the teacher's brake. */
  ended: 'out' | 'stopped' | undefined;
  protected readonly road: Road;
  protected readonly car: RoadCar;
  protected readonly traffic: RoadTraffic;
  protected readonly about: readonly RoadDriver[];
  protected readonly help: Help;
  private readonly task: RoadLine;
  /** The IDs of those who have used their horn since somebody last asked. */
  private horns: string[] = [];

  protected time = 0;
  private spokeAt = 0;
  protected came: Came | undefined;
  /** From when until when it last told the learner to show where the car is going. */
  private told: { readonly from: number; until: number } | undefined;
  private tapped: { readonly at: number; readonly told: boolean } | undefined;
  /** Who had to brake, or whom the teacher held the car for. */
  private just:
    { readonly at: number; readonly line: RoadLine; readonly who?: RoadDriver } | undefined;
  private praise: { readonly at: number; readonly line: RoadLine } | undefined;
  protected braking: Braking | undefined;
  /** When the teacher braked last. */
  protected brakedAt: number | undefined;
  /** For how long, in seconds: near somebody ahead, very near, slow, braking hard, and standing. */
  private readonly lasts = { near: 0, very: 0, slow: 0, hard: 0, still: 0 };
  protected readonly seen = new Map<RoadSubject, RoadJudged>();

  constructor({ road, car, traffic, about }: Around, event: RoadEvent, help: Help) {
    this.road = road;
    this.car = car;
    this.traffic = traffic;
    this.about = about;
    this.help = help;
    this.task = asksForOnRoad(event);
    this.line = this.task;
  }

  /** The road user to mark in the picture now: whom the teacher braked for, or who has just had to brake. */
  get marks(): string | undefined {
    if (this.braking?.who !== undefined) return this.braking.who.id;
    return this.since(this.just?.at) < 2.8 ? this.just?.who?.id : undefined;
  }

  /** The IDs of those who have used their horn since the last time, and forgets them. */
  heard(): string[] {
    const { horns } = this;
    this.horns = [];
    return horns;
  }

  /** The learner has tapped an arrow. */
  signalled(): void {
    if (this.car.heads === 'straight') return;
    const { told, time } = this;
    // Whoever does it at the same moment as the teacher says it did not need to hear it.
    const heard = told !== undefined && time - told.until < 4 && told.until - told.from > 0.9;
    this.tapped = { at: time, told: heard };
  }

  /** Looks at the drive after a short time, in seconds, and at what came of the learner's arrow. */
  watch(seconds: number, outcome: Outcome | undefined): void {
    this.time += seconds;
    if (outcome?.kind === 'over') this.comesOver(outcome.change);
    else if (outcome?.kind === 'held') this.holds(outcome);
    const { came } = this;
    if (came !== undefined && came.done === undefined && !this.changes) {
      came.done = this.time;
      this.isOver?.(came);
    }
    this.sees(seconds);
    this.save();
    if (this.ended === undefined && this.braking === undefined && this.isDone()) this.ended = 'out';
    this.speak(seconds);
  }

  // ------------------------------------------------ what each road has of its own

  /** Looks at everything that the teacher judges on this road. */
  protected abstract sees(seconds: number): void;
  /** Whether the drive has come to its end. */
  protected abstract isDone(): boolean;
  /** The word in time that belongs to what the teacher asks for. */
  protected abstract hint(seconds: number): RoadLine | undefined;
  /** What the learner did, one for each subject that the drive came to. */
  abstract judge(): RoadJudged[];
  /** What the teacher has to brake for besides somebody ahead. The car would have to brake harder than `most` for it, in m/s². */
  protected abstract mustBrake(most: number): Braking | undefined;

  /** The car has come over to another lane. */
  protected isOver?(came: Came): void;
  /** Whether the learner showed late that the car comes over. */
  protected isLate?(came: Came): boolean;
  /** Looks at how the car comes into a lane, besides whom it comes close to. */
  protected comesInto?(came: Came): void;
  /** Something that cannot wait, before the distance and the words in time. */
  protected urges(): RoadLine | undefined {
    return undefined;
  }
  /** How near somebody ahead may be. */
  protected get near(): Near {
    return { much: 1.5, very: 0.9, from: 8 };
  }
  /** Whether there is a reason to drive slowly or to stand here. */
  protected hasReason(): boolean {
    return false;
  }
  /** Whether it is judged here that one drives much slower than one can, and that one brakes hard. */
  protected mindsPace(): { readonly slow: boolean; readonly hard: boolean } {
    return { slow: true, hard: true };
  }
  /** Whether the car is on its way to the speed of the others, however slow it still is. */
  protected speedsUp(): boolean {
    return false;
  }
  /** What it is to stand here without a reason. */
  protected get standing(): RoadRemark {
    return { subject: 'flow', why: 'stood' };
  }
  /** Remembers that the learner slowed down without a reason. */
  protected slowed(_: 'help' | 'miss', who?: RoadDriver): boolean {
    return this.note({ subject: 'flow', why: 'slowed' }, 'help', who);
  }

  // ------------------------------------------------------------ what it remembers

  protected get changes(): boolean {
    return this.car.driver.change !== undefined;
  }

  /** Whether the learner is braking, so that nobody has to say it. */
  protected get slowsDown(): boolean {
    return this.car.brake;
  }

  /** How long ago something was, in seconds. What has not been was never. */
  protected since(at: number | undefined): number {
    return at === undefined ? Infinity : this.time - at;
  }

  /** Whether something has been, and more than so many seconds ago. */
  protected isLongAgo(at: number | undefined, seconds: number): boolean {
    return at !== undefined && this.time - at > seconds;
  }

  /** For how long the car has stood without a reason, in seconds. */
  protected get stoodFor(): number {
    return this.lasts.still;
  }

  /** Remembers the worst of each subject, with its moment. Gives whether it was new. */
  protected note(remark: RoadRemark, grade: 'help' | 'miss', who?: RoadDriver): boolean {
    const before = this.seen.get(remark.subject);
    if (before !== undefined && (before.grade === 'miss' || grade === 'help')) return false;
    this.seen.set(remark.subject, {
      ...remark,
      grade,
      at: this.time,
      ...(who !== undefined && { who: who.id }),
    });
    return true;
  }

  /** Says something at once, for as long as it takes to read it. */
  protected says(line: RoadLine, who?: RoadDriver): void {
    this.just = {
      at: this.time,
      line: { ...line, ...(who !== undefined && { who: who.id }) },
      ...(who !== undefined && { who }),
    };
  }

  protected praises(says: RoadSaying): void {
    this.praise = { at: this.time, line: { says, tone: 'good' } };
  }

  protected honks(who: RoadDriver): void {
    this.horns.push(who.id);
  }

  /** What was seen of a subject, or else that it went well, and with whom when it is about somebody. */
  protected good(remark: RoadRemark, who?: RoadDriver): RoadJudged {
    const went = { ...remark, grade: 'good', ...(who !== undefined && { who: who.id }) } as const;
    return this.seen.get(remark.subject) ?? went;
  }

  /** What was seen of a subject that is only worth a word when it did not go well. */
  protected ifSeen(subject: RoadSubject): RoadJudged[] {
    const seen = this.seen.get(subject);
    return seen === undefined ? [] : [seen];
  }

  // ------------------------------------------------------------------ what it sees

  /** The car begins to come over to another lane. */
  private comesOver({ from, to }: { from: Lane; to: Lane }): void {
    const came: Came = { at: this.time, from, to };
    this.came = came;
    this.showed(this.isLate?.(came) === true);
    this.comesInto?.(came);
    this.comesClose(to);
  }

  /** Remembers whether the learner showed late where the car goes, or only when the teacher had said it. */
  protected showed(isLate: boolean): void {
    if (isLate) this.note({ subject: 'signals', why: 'late' }, 'help');
    else if (this.tapped?.told === true && this.help < 2) {
      this.note({ subject: 'signals', why: 'told' }, 'help');
    }
  }

  /** Whether the car comes in so close to somebody that there is no distance left, before them or behind them. */
  private comesClose(to: Lane): void {
    const near = this.traffic.isClose(to);
    if (near === undefined) return;
    const { who, seconds, behind } = near;
    const grade = seconds < muchTooClose ? 'miss' : 'help';
    const remark: RoadRemark = behind
      ? { subject: 'lane', why: 'cutIn' }
      : { subject: 'distance', why: 'close' };
    if (!this.note(remark, grade, who)) return;
    const says = behind ? 'cutInClose' : 'tooClose';
    this.says({ says, tone: grade === 'miss' ? 'stop' : 'warn' }, who);
  }

  /** The teacher held the car in its lane, because somebody could not have braked in time. */
  protected holds({ who }: Held): void {
    if (who === undefined) return;
    this.note({ subject: 'lane', why: 'held' }, 'miss', who);
    this.says({ says: 'heldBack', tone: 'stop', about: 'signal' }, who);
  }

  /** The speed that the learner can have where the car is, in m/s: the limit, or that of somebody who is near ahead. */
  protected allowed(): number {
    const { car, traffic } = this;
    const { driver } = car;
    const ahead = traffic.nearest(driver.change?.from ?? driver.lane, driver, 'ahead');
    if (ahead === undefined || gapTo(driver, ahead) > driver.speed * 4) return car.limit;
    return Math.min(car.limit, ahead.speed);
  }

  /** Who has to brake because of the learner, and what the learner did then. */
  protected whoBrakes(): void {
    // When the teacher brakes, that is not what the learner does.
    if (this.car.braked) return;
    for (const [who, needs] of this.traffic.brakesForYou) {
      if (needs > slows) this.hinders(who, needs > brakes);
    }
  }

  /** Somebody has to brake for the learner, and maybe hard. */
  protected hinders(who: RoadDriver, hard: boolean): void {
    const { car, came } = this;
    if (isSameLane(who.lane, car.driver.lane) && this.since(came?.at) < 7) {
      const grade = hard ? 'miss' : 'help';
      if (!this.note({ subject: 'lane', why: 'cutIn' }, grade, who)) return;
      this.says({ says: hard ? 'hadToBrake' : 'hadToSlow', tone: hard ? 'stop' : 'warn' }, who);
      if (hard) this.honks(who);
    } else if (hard && this.brakesForNothing() && this.slowed('miss', who)) {
      this.says({ says: 'hadToBrake', tone: 'warn', about: 'brake' }, who);
    }
  }

  /** Whether the learner is so slow, where somebody behind has to brake hard, that it is the learner's fault. */
  protected brakesForNothing(): boolean {
    return this.car.driver.speed < this.allowed() * 0.8;
  }

  /** How near the learner is to somebody ahead (3 kap. 2 §). */
  protected distance(seconds: number): void {
    const { car, traffic, lasts, came, near } = this;
    const { driver } = car;
    const ahead = traffic.nearest(driver.lane, driver, 'ahead');
    const time = ahead === undefined ? Infinity : gapTo(driver, ahead) / driver.speed;
    // Whoever has just come over, or has let somebody in, does what one should when the distance grows.
    const opens = ahead !== undefined && driver.speed < ahead.speed + 0.3;
    const leaves = ahead !== undefined && driver.speed < ahead.speed - drivesAway;
    const grows = leaves || (!car.gas && (opens || this.since(came?.at) < 6));
    const counts = driver.speed > near.from && !grows;
    lasts.near = counts && time < near.much ? lasts.near + seconds : 0;
    lasts.very = counts && time < near.very ? lasts.very + seconds : 0;
    if (lasts.near > 1.5) this.note({ subject: 'distance', why: 'close' }, 'help', ahead);
    if (lasts.very > 1 && this.note({ subject: 'distance', why: 'close' }, 'miss', ahead)) {
      this.says({ says: 'tooClose', tone: 'stop', about: 'pedal' }, ahead);
    }
  }

  /** Whether there is room in the right lane, with nobody there whom the learner drives past soon. */
  protected isFreeRight(): boolean {
    const { car, traffic, road } = this;
    const { driver } = car;
    const right = laneAt(road, 'right', driver.s)!;
    if (car.beside(right, traffic.others) !== undefined) return false;
    if (!traffic.hasRoom(driver, right)) return false;
    const ahead = traffic.nearest(right, driver, 'ahead');
    if (ahead === undefined) return true;
    return gapTo(driver, ahead) / Math.max(driver.speed - ahead.speed, 0.1) > 12;
  }

  /** Whether the learner drives much slower than one can, or stands (3 kap. 16 § and 9 kap. 1 §). */
  protected pace(seconds: number): void {
    const { car, lasts } = this;
    const { driver } = car;
    const reason = car.braked || this.braking !== undefined || this.hasReason();
    const minds = this.mindsPace();
    const allowed = this.allowed();
    const slow = !reason && !this.speedsUp() && driver.speed < allowed * 0.62 && allowed > 8;
    lasts.slow = slow ? lasts.slow + seconds : 0;
    lasts.still = slow && driver.speed < 0.6 ? lasts.still + seconds : 0;
    if (lasts.still > 3) this.note(this.standing, 'help');
    if (lasts.still > 8) this.note(this.standing, 'miss');
    // To brake suddenly without a reason hinders too.
    const hard = minds.hard && !reason && driver.speed < allowed * 0.95 && driver.pull < -4.2;
    lasts.hard = hard ? lasts.hard + seconds : 0;
    if ((lasts.hard > 0.4 || (lasts.slow > 6 && minds.slow)) && this.slowed('help')) {
      this.says({ says: 'noReason', tone: 'warn', about: 'pedal' });
    }
  }

  /**
   * The teacher has a brake too. It brakes when the car comes so near somebody
   * ahead, or something else, that the learner could hardly stop in time. No
   * drive shows two who touch (SYS-185).
   */
  private save(): void {
    const { car, braking } = this;
    const { driver } = car;
    if (braking !== undefined) {
      if (braking.until === 'end') {
        if (driver.speed < 0.05) this.ended = 'stopped';
        return;
      }
      if (!braking.until()) return;
      this.braking = undefined;
      car.braked = false;
      return;
    }
    const most = car.brake ? teacherBrakes.braking : teacherBrakes.rolling;
    const who = this.nearsTooMuch(most);
    if (who !== undefined) {
      this.braking = { who, until: () => driver.speed <= tailSpeedOf(who) + 0.2 };
      this.note({ subject: 'distance', why: 'braked' }, 'miss', who);
      this.says({ says: 'stop', tone: 'stop' }, who);
    } else this.braking = this.mustBrake(most);
    if (this.braking === undefined) return;
    car.braked = true;
    this.brakedAt = this.time;
  }

  /** Who is so near ahead that the car has to brake harder than so, in m/s². */
  private nearsTooMuch(most: number): RoadDriver | undefined {
    const { car, traffic } = this;
    const { driver } = car;
    const { change, lane, speed } = driver;
    const ahead = traffic.nearest(lane, driver, 'ahead');
    const theirs = ahead === undefined ? Infinity : tailSpeedOf(ahead);
    if (ahead !== undefined && theirs < speed) {
      const gap = gapTo(driver, ahead);
      if (needToBrake(speed, gap, theirs) > most || gap < 1 + speed * 0.2) return ahead;
    }
    // Until the car is out of the lane that it leaves, somebody there is ahead of it too.
    if (change === undefined || !isInWay(driver, change.from)) return undefined;
    const left = traffic.nearest(change.from, driver, 'ahead');
    if (left === undefined || left.speed >= speed) return undefined;
    const out = Math.max(0, 0.6 - change.part) * takesToComeOver(speed);
    return gapTo(driver, left) - (speed - left.speed) * out < 1.5 ? left : undefined;
  }

  // ------------------------------------------------------------------ what it says

  /** What is most important to hear now. The first that has something to say is heard. */
  private wants(seconds: number): RoadLine {
    const { car, just, praise, help, near } = this;
    const { driver } = car;
    if (this.braking !== undefined) return just!.line;
    if (just !== undefined && this.since(just.at) < 2.8) return just.line;
    if (this.stoodFor > 1.5) return { says: 'driveOn', tone: 'warn', about: 'pedal' };
    const urged = this.urges();
    if (urged !== undefined) return urged;
    const ahead = this.traffic.nearest(driver.lane, driver, 'ahead');
    if (ahead !== undefined && !this.changes) {
      const time = gapTo(driver, ahead) / Math.max(driver.speed, 1);
      const nears = driver.speed > ahead.speed - 0.4 && !this.slowsDown;
      if (time < ([1.2, 1.7, 2.3] as const)[help] && nears && driver.speed > near.from) {
        return { says: 'easeOff', tone: 'tip', about: 'pedal', who: ahead.id };
      }
    }
    if (praise !== undefined && this.since(praise.at) < 2) return praise.line;
    const tip = this.hint(seconds);
    if (tip === undefined) return this.goal;
    if (asksForArrow.includes(tip.says)) {
      const { told, time } = this;
      if (told !== undefined && time - told.until < 0.2) told.until = time;
      else this.told = { from: time, until: time };
    }
    return tip;
  }

  /** What the learner has to do now, which stands there while there is nothing else to say. */
  protected get goal(): RoadLine {
    return this.task;
  }

  /** How far the car comes while the learner looks round before an arrow, in metres. The teacher says it so much earlier. */
  protected get looksOn(): number {
    return this.car.looksFor * this.car.driver.speed;
  }

  /** Says what it wants to. What it says stays long enough to be read, unless something matters more. */
  private speak(seconds: number): void {
    const { line } = this;
    const wanted = this.wants(seconds);
    const isSame = wanted.says === line.says && wanted.who === line.who;
    if (isSame && wanted.tone === line.tone) return;
    const least = line.tone === 'task' ? 0.4 : 1.5;
    if (!mattersMore(wanted, line) && this.since(this.spokeAt) < least) return;
    this.line = wanted;
    this.spokeAt = this.time;
  }
}
