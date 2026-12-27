// The teacher in the seat beside the learner on a motorway (D-212). It sees the
// speed, the lane, the distance and the signals, and says it in time. It keeps
// the car in its lane when somebody could not brake in time, brakes when it has
// to, and remembers what it saw for the end. What it says is data, and the app
// has the words.
import { trafikforordningen, type CitedProvision } from '../provisions.ts';
import type { Grade, Help, Tone } from '../teacher.ts';

import type { Outcome, RoadCar } from './car.ts';
import { gapTo, isInWay, needToBrake, noseOf, type RoadDriver } from './driver.ts';
import { asksIn, type Asks, type MotorwayEvent } from './events.ts';
import { exit, exitLimit } from './motorway.ts';
import { laneAt, type Lane, type Road } from './road.ts';
import type { RoadTraffic } from './traffic.ts';

/** What the teacher judges: the speed, the lane, the distance, the turn signals, the traffic, and the exit. */
export type RoadSubject = RoadRemark['subject'];

/** What the teacher saw of a subject. */
export type RoadRemark =
  | { readonly subject: 'speed'; readonly why: 'theirs' | 'slow' | 'inExit' | 'early' | 'sign' }
  | {
      readonly subject: 'lane';
      readonly why: 'room' | 'back' | 'cutIn' | 'held' | 'beside' | 'ended' | 'stayed' | 'never';
    }
  | { readonly subject: 'distance'; readonly why: 'kept' | 'close' | 'braked' }
  | { readonly subject: 'signals'; readonly why: 'inTime' | 'late' | 'told' }
  | {
      readonly subject: 'flow';
      readonly why: 'madeRoom' | 'kept' | 'noRoom' | 'slowed' | 'lingered' | 'stood';
    }
  | { readonly subject: 'exit'; readonly why: 'asked' | 'late' | 'missed' | 'other' };

/** A remark with its grade, and the moment and the road user that it is about. */
export type RoadJudged = RoadRemark & {
  readonly grade: Grade;
  /** When it was, in seconds from the start of the drive. What went well has no moment. */
  readonly at?: number;
  readonly who?: string;
};

const signs: CitedProvision = {
  name: 'Vägmärkesförordningen',
  number: '2007:90',
  section: '2 kap. 8 §',
};

/** Every provision that the teacher can name on a motorway, in the order of the statutes. */
export const provisionsOnRoad: readonly CitedProvision[] = [
  ...[
    '3 kap. 2 §',
    '3 kap. 16 §',
    '3 kap. 23 §',
    '3 kap. 37 §',
    '3 kap. 43 §',
    '3 kap. 65 §',
    '9 kap. 1 §',
  ].map(trafikforordningen),
  signs,
];

/** The provision behind a remark. To drive past the exit, or off by another one, breaks none. */
export function provisionOfRoadRemark(remark: RoadRemark): CitedProvision | undefined {
  switch (remark.subject) {
    case 'speed':
      if (remark.why === 'sign') return signs;
      // Whoever brakes on the motorway itself hinders those behind.
      return trafikforordningen(remark.why === 'early' ? '3 kap. 16 §' : '3 kap. 23 §');
    case 'lane':
      if (remark.why === 'ended') return trafikforordningen('3 kap. 23 §');
      if (remark.why === 'never') return undefined;
      return trafikforordningen(
        remark.why === 'back' || remark.why === 'stayed' ? '3 kap. 37 §' : '3 kap. 43 §',
      );
    case 'distance':
      return trafikforordningen('3 kap. 2 §');
    case 'signals':
      return trafikforordningen('3 kap. 65 §');
    case 'flow':
      if (remark.why === 'stood') return trafikforordningen('9 kap. 1 §');
      return trafikforordningen(
        remark.why === 'madeRoom' || remark.why === 'noRoom' ? '3 kap. 43 §' : '3 kap. 16 §',
      );
    case 'exit':
      return remark.why === 'late' || remark.why === 'asked'
        ? trafikforordningen('3 kap. 23 §')
        : undefined;
  }
}

/** What the teacher says on a motorway. */
export type RoadSaying =
  /** What it asks for. */
  | 'joinMotorway'
  | 'takeNextExit'
  | 'passLorry'
  | 'passLorries'
  | 'changeLeft'
  | 'stayInLane'
  /** A word in time. */
  | 'gas'
  | 'pickGap'
  | 'signalLeft'
  | 'signalRight'
  | 'waitBeside'
  | 'waitFaster'
  | 'freeLeft'
  | 'backRight'
  | 'notYet'
  | 'brakeNow'
  | 'easeOff'
  | 'makeRoom'
  | 'laneEnds'
  | 'missedMotorwayExit'
  | 'goodGap'
  | 'goodBack'
  | 'goodRoom'
  /** What it says at once. */
  | 'driveOn'
  | 'passOn'
  | 'tooSlow'
  | 'tooClose'
  | 'cutInClose'
  | 'noReason'
  | 'hadToSlow'
  | 'hadToBrake'
  | 'heldBack'
  | 'stop';

export interface RoadLine {
  readonly says: RoadSaying;
  readonly tone: Tone;
  /** The control that the words are about. */
  readonly about?: 'pedal' | 'brake' | 'signal';
  /** The ID of the road user that the words are about. */
  readonly who?: string;
}

const tones: readonly Tone[] = ['task', 'good', 'tip', 'warn', 'stop'];

const tasks: Readonly<Record<Asks, RoadSaying>> = {
  on: 'joinMotorway',
  off: 'takeNextExit',
  pass: 'passLorry',
  over: 'changeLeft',
  along: 'stayInLane',
};
/** What the teacher asks for when a drive begins. */
export const asksForOnRoad = (event: MotorwayEvent): RoadLine => ({
  says: event === 'passTwo' ? 'passLorries' : tasks[asksIn(event)],
  tone: 'task',
});

/** How hard somebody has to brake for the learner before it is a tip, and before it is a fault, in m/s². */
const slows = 1.5;
const brakes = 2.7;
/** How hard the car would have to brake before the teacher does it, when the learner does not brake and when it does, in m/s². */
const teacherBrakes = { rolling: 4.8, braking: 6.4 };
/** How near somebody ahead is too near, and dangerously near, in seconds. */
const near = { much: 1.5, very: 0.9 };
/** Less than so many seconds to somebody in the lane that one comes into is a fault. */
const muchTooClose = 0.25;
/**
 * How long one may take to drive past somebody, before it is a tip and before
 * it is a fault, in seconds. Somebody whom one is about to pass is so near, in
 * metres, and one who drives past is so much faster, in metres per second.
 */
const passes = { long: 8, tooLong: 14, near: 250, faster: 2.5 };
/** How long one may stay in the left lane when the right one is free, before it is a tip and before it is a fault, in seconds. */
const stays = { long: 6, tooLong: 11 };
/** How much of the speed of the others one has to have when one comes over to their lane. */
const enough = { good: 0.85, least: 0.7 };

export class RoadTeacher {
  /** What it says now. */
  line: RoadLine;
  /** How the drive ended: as it should, or by the teacher's brake. */
  ended: 'out' | 'stopped' | undefined;
  private readonly road: Road;
  private readonly car: RoadCar;
  private readonly traffic: RoadTraffic;
  private readonly asks: Asks;
  /** Those whom the drive is about: the lorry to drive past, or who comes on the slip road. */
  private readonly about: readonly RoadDriver[];
  private readonly help: Help;
  private readonly task: RoadLine;
  /** The IDs of those who have used their horn since somebody last asked. */
  private horns: string[] = [];

  private time = 0;
  private spokeAt = 0;
  /** The last change of lanes: when it began, when it was done, and between which lanes. */
  private came:
    { readonly at: number; readonly from: Lane; readonly to: Lane; done?: number } | undefined;
  /** From when until when it last told the learner to show where the car is going. */
  private told: { readonly from: number; until: number } | undefined;
  private tapped: { readonly at: number; readonly told: boolean } | undefined;
  /** Who had to brake, or whom the teacher held the car for. */
  private just:
    { readonly at: number; readonly line: RoadLine; readonly who?: RoadDriver } | undefined;
  private praise: { readonly at: number; readonly line: RoadLine } | undefined;
  /** Whom the teacher brakes for, or the end of the lane. */
  private brakesFor: RoadDriver | 'end' | undefined;
  private missedAt: number | undefined;
  /** When the one on the slip road came over, or was left behind. */
  private joinedAt: number | undefined;
  private madeRoom = false;
  /** For how long, in seconds: near somebody ahead, very near, in the left lane without a reason, slow, and without the gas. */
  private readonly long = {
    near: 0,
    very: 0,
    left: 0,
    beside: 0,
    past: 0,
    slow: 0,
    hard: 0,
    still: 0,
    noGas: 0,
    free: 0,
  };
  private wasAt: number;
  private readonly seen = new Map<RoadSubject, RoadJudged>();

  constructor({
    road,
    car,
    traffic,
    event,
    about,
    help,
  }: {
    road: Road;
    car: RoadCar;
    traffic: RoadTraffic;
    event: MotorwayEvent;
    about: readonly RoadDriver[];
    help: Help;
  }) {
    this.road = road;
    this.car = car;
    this.traffic = traffic;
    this.asks = asksIn(event);
    this.about = about;
    this.help = help;
    this.wasAt = car.driver.s;
    this.task = asksForOnRoad(event);
    this.line = this.task;
  }

  /** The road user to mark in the picture now: whom the teacher braked for, or who has just had to brake. */
  get marks(): string | undefined {
    if (this.brakesFor !== undefined && this.brakesFor !== 'end') return this.brakesFor.id;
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
    else if (outcome?.kind === 'held') this.holds(outcome.who);
    if (this.came !== undefined && this.came.done === undefined && !this.changes) this.over();
    this.waitsBeside();
    this.whoBrakes();
    this.distance(seconds);
    this.staysLeft(seconds);
    this.pace(seconds);
    this.exits();
    this.letsIn();
    this.save();
    this.ends();
    this.speak(seconds);
    this.wasAt = this.car.driver.s;
  }

  private get changes(): boolean {
    return this.car.driver.change !== undefined;
  }

  /** How long ago something was, in seconds. What has not been was never. */
  private since(at: number | undefined): number {
    return at === undefined ? Infinity : this.time - at;
  }

  /** Whether something has been, and more than so many seconds ago. */
  private isOver(at: number | undefined, seconds: number): boolean {
    return at !== undefined && this.time - at > seconds;
  }

  /** Remembers the worst of each subject, with its moment. Gives whether it was new. */
  private note(remark: RoadRemark, grade: 'help' | 'miss', who?: RoadDriver): boolean {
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

  private says(line: RoadLine, who?: RoadDriver): void {
    this.just = {
      at: this.time,
      line: { ...line, ...(who !== undefined && { who: who.id }) },
      ...(who !== undefined && { who }),
    };
  }

  // ------------------------------------------------------------------ what it sees

  /** The car begins to come over to another lane. */
  private comesOver({ from, to }: { from: Lane; to: Lane }): void {
    const { car, help, tapped } = this;
    this.came = { at: this.time, from, to };
    const at = car.tappedAt ?? 0;
    const passage = from.beside[to.id === 'left' || from.id === 'on' ? 'left' : 'right']!;
    const late =
      from.id === 'on'
        ? at > passage.from + (passage.until - passage.from) * 0.5
        : to.id === 'off' && at > exit.opens - 20;
    if (late) this.note({ subject: 'signals', why: 'late' }, 'help');
    else if (tapped?.told === true && help < 2) {
      this.note({ subject: 'signals', why: 'told' }, 'help');
    }
    if (from.id === 'on') this.joins(to);
    if (to.id === 'off') this.leaves();
    this.comesClose(to);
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

  /** Whether the car has the speed of those whose lane it comes into (3 kap. 23 §). */
  private joins(to: Lane): void {
    const { car, traffic } = this;
    const { driver } = car;
    const after = traffic.nearest(to, driver, 'behind');
    const before = traffic.nearest(to, driver, 'ahead');
    // Nobody can drive faster than who is near ahead.
    const near = [
      ...(before !== undefined && gapTo(driver, before) < driver.speed * 3.5 ? [before.speed] : []),
      ...(after !== undefined && gapTo(after, driver) < after.speed * 4.5 ? [after.speed] : []),
    ];
    const theirs = near.length > 0 ? Math.min(...near) : car.limit * 0.95;
    const part = driver.speed / theirs;
    if (part >= enough.good) return;
    const grade = part < enough.least && near.length > 0 ? 'miss' : 'help';
    if (this.note({ subject: 'speed', why: 'slow' }, grade, after)) {
      this.says({ says: 'tooSlow', tone: grade === 'miss' ? 'stop' : 'warn', about: 'pedal' });
    }
  }

  /** Whether the car comes into the lane of the exit as soon as it can, and with its speed left (3 kap. 23 §). */
  private leaves(): void {
    const { car, asks } = this;
    const { driver } = car;
    if (asks !== 'off') {
      this.note({ subject: 'exit', why: 'other' }, 'help');
      return;
    }
    if (driver.s > exit.opens + 105) this.note({ subject: 'exit', why: 'late' }, 'help');
    if (driver.speed < this.allowed() * 0.8) {
      this.note({ subject: 'speed', why: 'early' }, 'help');
    }
  }

  /** The speed that the learner can have where the car is, in m/s: the limit, or that of somebody who is near ahead. */
  private allowed(): number {
    const { car, traffic } = this;
    const { driver } = car;
    const ahead = traffic.nearest(driver.change?.from ?? driver.lane, driver, 'ahead');
    if (ahead === undefined || gapTo(driver, ahead) > driver.speed * 4) return car.limit;
    return Math.min(car.limit, ahead.speed);
  }

  /** The teacher held the car in its lane, because somebody could not have braked in time. */
  private holds(who: RoadDriver): void {
    this.note({ subject: 'lane', why: 'held' }, 'miss', who);
    this.says({ says: 'heldBack', tone: 'stop', about: 'signal' }, who);
  }

  /** The learner wants over although somebody is beside the car. On a slip road that is how one shows it in time. */
  private waitsBeside(): void {
    const { car, asks } = this;
    if (asks !== 'over' || car.waitsFor === undefined) return;
    if (this.note({ subject: 'lane', why: 'beside' }, 'help', car.waitsFor)) {
      this.says({ says: 'waitBeside', tone: 'warn', about: 'signal' }, car.waitsFor);
    }
  }

  /** The car has come over. */
  private over(): void {
    const { came, seen, asks, about, car } = this;
    came!.done = this.time;
    if (seen.has('lane') || seen.has('speed')) return;
    const back = came!.to.id === 'right' && came!.from.id === 'left';
    const passed = about.every((one) => one.s < car.driver.s);
    if (back && asks === 'pass' && passed) this.praises('goodBack');
    else if (asks === 'on' || asks === 'over') this.praises('goodGap');
  }

  private praises(says: RoadSaying): void {
    this.praise = { at: this.time, line: { says, tone: 'good' } };
  }

  /** Who has to brake because of the learner, and what the learner did then. */
  private whoBrakes(): void {
    const { car, came, asks } = this;
    const { lane } = car.driver;
    // When the teacher brakes, that is not what the learner does.
    if (car.braked) return;
    for (const [who, needs] of this.traffic.brakesForYou) {
      if (needs <= slows) continue;
      const hard = needs > brakes;
      const cameIn = who.lane === lane && this.since(came?.at) < 7;
      if (cameIn) {
        const grade = hard ? 'miss' : 'help';
        if (!this.note({ subject: 'lane', why: 'cutIn' }, grade, who)) continue;
        this.says({ says: hard ? 'hadToBrake' : 'hadToSlow', tone: hard ? 'stop' : 'warn' }, who);
        if (hard) this.horns.push(who.id);
      } else if (hard && car.driver.speed < this.allowed() * 0.8) {
        const noted =
          asks === 'off' && lane.id !== 'off'
            ? this.note({ subject: 'speed', why: 'early' }, 'miss', who)
            : this.note({ subject: 'flow', why: 'slowed' }, 'help', who);
        if (noted) this.says({ says: 'hadToBrake', tone: 'warn', about: 'brake' }, who);
      }
    }
  }

  /** How near the learner is to somebody ahead (3 kap. 2 §). */
  private distance(seconds: number): void {
    const { car, traffic, long, came } = this;
    const { driver } = car;
    const ahead = traffic.nearest(driver.lane, driver, 'ahead');
    const time = ahead === undefined ? Infinity : gapTo(driver, ahead) / driver.speed;
    // Whoever has just come over, or has let somebody in, does what one should when the distance grows.
    const opens = ahead !== undefined && driver.speed < ahead.speed + 0.3;
    const grows = !car.gas && (opens || this.since(came?.at) < 6);
    const counts = driver.speed > 8 && !grows;
    long.near = counts && time < near.much ? long.near + seconds : 0;
    long.very = counts && time < near.very ? long.very + seconds : 0;
    if (long.near > 1.5) this.note({ subject: 'distance', why: 'close' }, 'help', ahead);
    if (long.very > 1 && this.note({ subject: 'distance', why: 'close' }, 'miss', ahead)) {
      this.says({ says: 'tooClose', tone: 'stop', about: 'pedal' }, ahead);
    }
  }

  /** How long the learner stays in the left lane when there is room in the right one (3 kap. 7 § and 37 §). */
  private staysLeft(seconds: number): void {
    const { car, long, asks } = this;
    const { driver } = car;
    if (driver.lane.id !== 'left' || this.changes || asks === 'over') {
      long.left = 0;
      long.beside = 0;
      long.past = 0;
      return;
    }
    const right = laneAt(this.road, 'right', driver.s)!;
    const next = this.toPass();
    const beside = car.beside(right, this.traffic.others) !== undefined;
    // Who is behind the lorry, in the lane for driving past it, has to come nearer.
    const crawls = next !== undefined && driver.speed < next.speed + passes.faster;
    long.beside = beside ? long.beside + seconds : 0;
    long.past = beside || crawls ? long.past + seconds : 0;
    if (long.past > passes.long) this.note({ subject: 'flow', why: 'lingered' }, 'help');
    if (long.past > passes.tooLong) this.note({ subject: 'flow', why: 'lingered' }, 'miss');
    if (next !== undefined || !this.isFreeRight()) return;
    long.left += seconds;
    if (long.left > stays.long) this.note({ subject: 'lane', why: 'stayed' }, 'help');
    if (long.left > stays.tooLong) this.note({ subject: 'lane', why: 'stayed' }, 'miss');
  }

  /** Who is left to drive past of those whom the teacher asked for, and near enough to stay in the left lane for. */
  private toPass(): RoadDriver | undefined {
    const { driver } = this.car;
    if (this.asks !== 'pass') return undefined;
    return this.about.find(({ s }) => s > driver.s && s - driver.s < passes.near);
  }

  /** Whether there is room in the right lane, with nobody there whom the learner drives past soon. */
  private isFreeRight(): boolean {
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
  private pace(seconds: number): void {
    const { car, long, asks } = this;
    const { driver } = car;
    const reason = car.braked || this.brakesFor !== undefined || driver.lane.id === 'off';
    const allowed = this.allowed();
    const slow = !reason && driver.speed < allowed * 0.62 && allowed > 8;
    long.slow = slow ? long.slow + seconds : 0;
    long.still = slow && driver.speed < 0.6 ? long.still + seconds : 0;
    if (long.still > 3) this.note({ subject: 'flow', why: 'stood' }, 'help');
    if (long.still > 8) this.note({ subject: 'flow', why: 'stood' }, 'miss');
    // On a slip road one is slow at first, and that is judged where one comes over.
    const onMotorway = driver.lane.id === 'right' || driver.lane.id === 'left';
    // To brake suddenly without a reason hinders too.
    const hard = onMotorway && !reason && driver.speed < allowed * 0.95 && driver.pull < -4.2;
    long.hard = hard ? long.hard + seconds : 0;
    if (long.hard > 0.4 || (long.slow > 6 && onMotorway && asks !== 'off')) {
      const why = asks === 'off' ? 'early' : 'slowed';
      const noted =
        why === 'early'
          ? this.note({ subject: 'speed', why }, 'help')
          : this.note({ subject: 'flow', why }, 'help');
      if (noted) this.says({ says: 'noReason', tone: 'warn', about: 'pedal' });
    }
  }

  /** What the learner does at the exit: drives past it, or too fast past its sign. */
  private exits(): void {
    const { car, asks, wasAt } = this;
    const { s, lane, speed } = car.driver;
    if (asks !== 'off') return;
    if (lane.id !== 'off' && s > exit.leaves && this.missedAt === undefined) {
      this.missedAt = this.time;
      this.note({ subject: 'exit', why: 'missed' }, 'help');
    }
    if (lane.id === 'off' && wasAt < exitLimit.from && s >= exitLimit.from) {
      const over = speed * 3.6 - exitLimit.most;
      if (over > 6) this.note({ subject: 'speed', why: 'sign' }, over > 18 ? 'miss' : 'help');
    }
  }

  /** Whether the learner makes room for who comes on the slip road (3 kap. 43 §, second paragraph). */
  private letsIn(): void {
    const { asks, about, joinedAt, car } = this;
    const [who] = about;
    if (asks !== 'along' || joinedAt !== undefined || who === undefined) return;
    const slip = who.lane.id === 'on' ? who.lane : undefined;
    if (slip === undefined) {
      this.joinedAt = this.time;
      this.madeRoom = who.s > car.driver.s || car.driver.lane.id === 'left';
      if (this.madeRoom && !this.seen.has('flow')) this.praises('goodRoom');
      return;
    }
    // Who has to slow down much, or comes near the end of the lane, got no room.
    const passage = slip.beside.left!;
    const nearEnd = who.s > passage.until - 130;
    const slowed = who.s > passage.from && who.speed < who.wants * 0.75;
    const beside = Math.abs(who.s - car.driver.s) < 45;
    if ((nearEnd || slowed) && beside) this.note({ subject: 'flow', why: 'noRoom' }, 'help', who);
    if (nearEnd && who.s < car.driver.s - 45) this.joinedAt = this.time;
  }

  /**
   * The teacher has a brake too. It brakes when the car comes so near somebody
   * ahead, or the end of its lane, that the learner could hardly stop in time.
   * No drive shows two who touch (SYS-185).
   */
  private save(): void {
    const { car } = this;
    const { driver } = car;
    if (this.brakesFor === 'end') {
      if (driver.speed < 0.05) this.ended = 'stopped';
      return;
    }
    if (this.brakesFor !== undefined) {
      if (driver.speed > this.brakesFor.speed + 0.2) return;
      this.brakesFor = undefined;
      car.braked = false;
      return;
    }
    const most = car.brake ? teacherBrakes.braking : teacherBrakes.rolling;
    const who = this.nearsTooMuch(most);
    if (who !== undefined) {
      this.brakesFor = who;
      car.braked = true;
      this.note({ subject: 'distance', why: 'braked' }, 'miss', who);
      this.says({ says: 'stop', tone: 'stop' }, who);
    } else if (driver.lane.id === 'on' && !this.changes) {
      const room = driver.lane.to - 8 - noseOf(driver);
      if (driver.speed ** 2 / (2 * Math.max(room, 0.4)) <= most + 0.6) return;
      this.brakesFor = 'end';
      car.braked = true;
      this.note({ subject: 'lane', why: 'ended' }, 'miss');
      this.says({ says: 'stop', tone: 'stop' });
    }
  }

  /** Who is so near ahead that the car has to brake harder than so, in m/s². */
  private nearsTooMuch(most: number): RoadDriver | undefined {
    const { car, traffic } = this;
    const { driver } = car;
    const { change, lane, speed } = driver;
    const ahead = traffic.nearest(lane, driver, 'ahead');
    if (ahead !== undefined && ahead.speed < speed) {
      const gap = gapTo(driver, ahead);
      if (needToBrake(speed, gap, ahead.speed) > most || gap < 1 + speed * 0.2) return ahead;
    }
    // Until the car is out of the lane that it leaves, somebody there is ahead of it too.
    if (change === undefined || !isInWay(driver, change.from)) return undefined;
    const left = traffic.nearest(change.from, driver, 'ahead');
    if (left === undefined || left.speed >= speed) return undefined;
    const out = Math.max(0, 0.6 - change.part) * 3.1;
    return gapTo(driver, left) - (speed - left.speed) * out < 1.5 ? left : undefined;
  }

  /** Whether the drive has come to its end. */
  private ends(): void {
    const { car, asks, about, came, long, brakesFor } = this;
    const { s, lane, speed } = car.driver;
    if (this.ended !== undefined || brakesFor !== undefined) return;
    const past = about.every((one) => one.s < s - 24);
    const done = this.changes || came?.done === undefined ? 0 : this.time - came.done;
    // In a queue the drive ends when the car has come up to it.
    const ahead = this.traffic.nearest(lane, car.driver, 'ahead');
    const queue = ahead !== undefined && ahead.speed < 0.4 && gapTo(car.driver, ahead) < 12;
    const stands = speed < (queue ? 2.6 : 0.4);
    const ended: Readonly<Record<Asks, boolean>> = {
      on: lane.id !== 'on' && done > 4,
      off: (lane.id === 'off' && (s > exit.to - 40 || stands)) || this.isOver(this.missedAt, 3.5),
      pass: lane.id === 'right' && past && done > 2.2,
      over: lane.id === 'left' && done > 2.6,
      along: this.isOver(this.joinedAt, 3),
    };
    const lost = lane.id === 'off' && asks !== 'off' && done > 1.5;
    // Nobody drives on for ever, and the road has an end.
    const seenEnough = long.left > stays.tooLong + 3 || long.past > passes.tooLong + 2;
    const far = this.time > 75 || s > this.road.line.length - 260 || seenEnough;
    if (!ended[asks] && !lost && !far) return;
    if (far && !ended[asks]) {
      if (lane.id === 'on') this.note({ subject: 'lane', why: 'ended' }, 'miss');
      if (lane.id === 'right') this.note({ subject: 'lane', why: 'never' }, 'help');
    }
    this.ended = 'out';
  }

  // ------------------------------------------------------------------ what it says

  /** What is most important to hear now. The first that has something to say is heard. */
  private wants(seconds: number): RoadLine {
    const { car, just, praise, long, help } = this;
    const { driver } = car;
    if (this.brakesFor !== undefined) return just!.line;
    if (just !== undefined && this.since(just.at) < 2.8) return just.line;
    if (long.still > 1.5) return { says: 'driveOn', tone: 'warn', about: 'pedal' };
    if (long.beside > passes.long - 3) return { says: 'passOn', tone: 'tip', about: 'pedal' };
    if (this.missedAt !== undefined) return { says: 'missedMotorwayExit', tone: 'tip' };
    const ahead = this.traffic.nearest(driver.lane, driver, 'ahead');
    if (ahead !== undefined && !this.changes) {
      const time = gapTo(driver, ahead) / Math.max(driver.speed, 1);
      const nears = driver.speed > ahead.speed - 0.4 && !car.brake;
      if (time < ([1.2, 1.7, 2.3] as const)[help] && nears && driver.speed > 8) {
        return { says: 'easeOff', tone: 'tip', about: 'pedal', who: ahead.id };
      }
    }
    if (praise !== undefined && this.since(praise.at) < 2) return praise.line;
    const tip = this.hint(seconds);
    if (tip === undefined) return this.task;
    if (tip.says === 'signalLeft' || tip.says === 'signalRight' || tip.says === 'freeLeft') {
      const { told, time } = this;
      if (told !== undefined && time - told.until < 0.2) told.until = time;
      else this.told = { from: time, until: time };
    }
    return tip;
  }

  /** How far the car comes while the learner looks round before an arrow, in metres. The teacher says it so much earlier. */
  private get looksOn(): number {
    return this.car.looksFor * this.car.driver.speed;
  }

  /** The word in time that belongs to what the teacher asks for. */
  private hint(seconds: number): RoadLine | undefined {
    const { car, asks } = this;
    if (car.waitsFor !== undefined) {
      return { says: 'waitBeside', tone: 'tip', about: 'signal', who: car.waitsFor.id };
    }
    if (this.changes) return undefined;
    switch (asks) {
      case 'on':
        return this.hintOn(seconds);
      case 'off':
        return this.hintOff();
      case 'pass':
        return this.hintPass(seconds);
      case 'over':
        return this.hintOver(seconds);
      case 'along':
        return this.hintAlong(seconds);
    }
  }

  private hintOn(seconds: number): RoadLine | undefined {
    const { car, help, long, traffic, road } = this;
    const { driver } = car;
    const { lane, s } = driver;
    if (lane.id !== 'on') return undefined;
    const passage = lane.beside.left!;
    const slow = driver.speed < car.limit * 0.85 && !car.gas;
    long.noGas = slow ? long.noGas + seconds : 0;
    if (long.noGas > ([2.6, 1.3, 0.3] as const)[help]) {
      return { says: 'gas', tone: 'tip', about: 'pedal' };
    }
    if (car.heads === 'left') return undefined;
    const halfway = passage.from + (passage.until - passage.from) * 0.5;
    const when = ([halfway, passage.from + 60, passage.from - 30] as const)[help];
    if (s + this.looksOn < when) return undefined;
    const right = laneAt(road, 'right', s)!;
    if (s > halfway + 40) return { says: 'laneEnds', tone: 'warn', about: 'signal' };
    if (traffic.hasRoom(driver, right)) return { says: 'signalLeft', tone: 'tip', about: 'signal' };
    return { says: 'pickGap', tone: 'tip', about: 'pedal' };
  }

  private hintOff(): RoadLine | undefined {
    const { car, help } = this;
    const { lane, s, speed } = car.driver;
    if (lane.id === 'off') {
      const from = exitLimit.from - ([72, 122, 177] as const)[help];
      const needs = speed * 3.6 > exitLimit.most + 6 && s < exitLimit.from + 40;
      return needs && s > from && !car.brake
        ? { says: 'brakeNow', tone: 'tip', about: 'brake' }
        : undefined;
    }
    if (this.missedAt !== undefined) return undefined;
    const slows = car.brake && speed < this.allowed() * 0.95 && s > exit.opens - 260;
    if (slows && help > 0) return { says: 'notYet', tone: 'warn', about: 'brake' };
    const from = exit.opens - ([10, 100, 240] as const)[help];
    return car.heads !== 'right' && s + this.looksOn > from
      ? { says: 'signalRight', tone: 'tip', about: 'signal' }
      : undefined;
  }

  private hintPass(seconds: number): RoadLine | undefined {
    const { car, help, about, long, traffic } = this;
    const { driver } = car;
    if (car.heads !== 'straight') return undefined;
    if (driver.lane.id === 'left') {
      // Whoever does not come nearer to the lorry has nothing to do in the left lane yet but drive past it.
      const slow = this.toPass() !== undefined && !car.gas && driver.speed < car.limit * 0.92;
      long.noGas = slow ? long.noGas + seconds : 0;
      if (long.noGas > ([2.6, 1.3, 0.5] as const)[help]) {
        return { says: 'tooSlow', tone: 'tip', about: 'pedal' };
      }
      const from = Math.max(([stays.long - 1, 3, 0.4] as const)[help] - car.looksFor, 0.2);
      return long.left > from ? { says: 'backRight', tone: 'tip', about: 'signal' } : undefined;
    }
    const next = about.find((one) => one.s > driver.s);
    if (next === undefined) return undefined;
    const time = gapTo(driver, next) / Math.max(driver.speed, 1);
    if (time > ([1.9, 2.6, 3.4] as const)[help]) return undefined;
    return this.hintLeft(traffic);
  }

  private hintOver(seconds: number): RoadLine | undefined {
    const { car, help, long, traffic, road } = this;
    const { driver } = car;
    if (driver.lane.id !== 'right' || car.heads !== 'straight') return undefined;
    const free = traffic.hasRoom(driver, laneAt(road, 'left', driver.s)!);
    long.free = free ? long.free + seconds : 0;
    if (long.free > ([6, 2.5, 0.8] as const)[help]) {
      return { says: 'freeLeft', tone: 'tip', about: 'signal' };
    }
    return help === 2 && !free ? this.hintLeft(traffic) : undefined;
  }

  /** What there is to say of the left lane: it is free, or somebody there is beside or comes fast. */
  private hintLeft(traffic: RoadTraffic): RoadLine | undefined {
    const { car, road } = this;
    const { driver } = car;
    const left = laneAt(road, 'left', driver.s)!;
    const beside = car.beside(left, traffic.others);
    if (beside !== undefined) return { says: 'waitBeside', tone: 'tip', who: beside.id };
    const comes = traffic.nearest(left, driver, 'behind');
    if (comes !== undefined && !traffic.hasRoom(driver, left)) {
      return { says: 'waitFaster', tone: 'tip', who: comes.id };
    }
    return { says: 'signalLeft', tone: 'tip', about: 'signal' };
  }

  private hintAlong(seconds: number): RoadLine | undefined {
    const { car, help, about, long } = this;
    const [who] = about;
    if (who?.lane.id !== 'on') return undefined;
    const passage = who.lane.beside.left!;
    const beside = Math.abs(who.s - car.driver.s) < 45 && who.s > passage.from - 90;
    long.free = beside && car.gas && car.driver.lane.id === 'right' ? long.free + seconds : 0;
    return long.free > ([4, 2.2, 0.2] as const)[help]
      ? { says: 'makeRoom', tone: 'tip', about: 'pedal', who: who.id }
      : undefined;
  }

  /** Says what it wants to. What it says stays long enough to be read, unless something matters more. */
  private speak(seconds: number): void {
    const { line } = this;
    const wanted = this.wants(seconds);
    if (wanted.says === line.says && wanted.who === line.who) return;
    const matters = tones.indexOf(wanted.tone) > tones.indexOf(line.tone);
    const least = line.says === this.task.says ? 0.4 : 1.5;
    if (!matters && this.since(this.spokeAt) < least) return;
    this.line = wanted;
    this.spokeAt = this.time;
  }

  // ------------------------------------------------------------------ the end

  /** What the learner did, one for each subject that the drive came to. */
  judge(): RoadJudged[] {
    const { seen, asks, came } = this;
    const good = (remark: RoadRemark): RoadJudged =>
      seen.get(remark.subject) ?? { ...remark, grade: 'good' };
    const signals = came === undefined ? [] : [good({ subject: 'signals', why: 'inTime' })];
    const flow = seen.get('flow');
    const others = flow === undefined ? [] : [flow];
    const distance = good({ subject: 'distance', why: 'kept' });
    const lane = good({ subject: 'lane', why: asks === 'pass' ? 'back' : 'room' });
    switch (asks) {
      case 'on':
        return [
          ...(came === undefined ? [] : [good({ subject: 'speed', why: 'theirs' })]),
          lane,
          distance,
          ...signals,
          ...others,
        ];
      case 'off':
        return [
          good({ subject: 'exit', why: 'asked' }),
          good({ subject: 'speed', why: 'inExit' }),
          distance,
          ...signals,
          ...(seen.has('lane') ? [lane] : []),
          ...others,
        ];
      case 'pass':
      case 'over':
        return [
          lane,
          distance,
          ...signals,
          ...(seen.has('exit') ? [seen.get('exit')!] : []),
          ...others,
        ];
      case 'along':
        return [
          good({ subject: 'flow', why: this.madeRoom ? 'madeRoom' : 'kept' }),
          distance,
          ...(came === undefined ? [] : [lane]),
          ...signals,
        ];
    }
  }
}
