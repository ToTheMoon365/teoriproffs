// What the teacher looks for on a motorway: the speed of those whose lane one
// comes into, the way off by the exit, the way back to the right, and room for
// whoever comes on the slip road.
import type { Help } from '../../teacher.ts';

import { gapTo, noseOf, type RoadDriver } from '../driver.ts';
import { asksIn, type Asks, type MotorwayEvent } from '../events.ts';
import { exit, exitLimit } from '../motorway.ts';
import type { RoadJudged } from '../remarks.ts';
import { laneAt, type Lane } from '../road.ts';
import type { RoadLine } from '../sayings.ts';
import { RoadTeacher, type Around, type Braking, type Came } from '../teacher.ts';
import type { RoadTraffic } from '../traffic.ts';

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

export class MotorwayTeacher extends RoadTeacher {
  private readonly asks: Asks;
  private missedAt: number | undefined;
  /** When the one on the slip road came over, or was left behind. */
  private joinedAt: number | undefined;
  private madeRoom = false;
  /** For how long, in seconds: in the left lane without a reason, beside somebody there, driving past them, without the gas, and with a free lane. */
  private readonly long = { left: 0, beside: 0, past: 0, noGas: 0, free: 0 };
  private wasAt: number;

  constructor(around: Around, event: MotorwayEvent, help: Help) {
    super(around, event, help);
    this.asks = asksIn(event);
    this.wasAt = around.car.driver.s;
  }

  protected sees(seconds: number): void {
    this.waitsBeside();
    this.whoBrakes();
    this.distance(seconds);
    this.staysLeft(seconds);
    this.pace(seconds);
    this.exits();
    this.letsIn();
    this.wasAt = this.car.driver.s;
  }

  // ------------------------------------------------------------------ what it sees

  protected override isLate({ from, to }: Came): boolean {
    const at = this.car.tappedAt ?? 0;
    const passage = from.beside[to.id === 'left' || from.id === 'on' ? 'left' : 'right']!;
    return from.id === 'on'
      ? at > passage.from + (passage.until - passage.from) * 0.5
      : to.id === 'off' && at > exit.opens - 20;
  }

  protected override comesInto({ from, to }: Came): void {
    if (from.id === 'on') this.joins(to);
    if (to.id === 'off') this.leaves();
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

  /** The learner wants over although somebody is beside the car. On a slip road that is how one shows it in time. */
  private waitsBeside(): void {
    const { car, asks } = this;
    if (asks !== 'over' || car.waitsFor === undefined) return;
    if (this.note({ subject: 'lane', why: 'beside' }, 'help', car.waitsFor)) {
      this.says({ says: 'waitBeside', tone: 'warn', about: 'signal' }, car.waitsFor);
    }
  }

  protected override isOver({ from, to }: Came): void {
    const { seen, asks, about, car } = this;
    if (seen.has('lane') || seen.has('speed')) return;
    const back = to.id === 'right' && from.id === 'left';
    const passed = about.every((one) => one.s < car.driver.s);
    if (back && asks === 'pass' && passed) this.praises('goodBack');
    else if (asks === 'on' || asks === 'over') this.praises('goodGap');
  }

  /** On the motorway itself one who is about to leave it brakes too early, and hinders those behind. */
  protected override slowed(grade: 'help' | 'miss', who?: RoadDriver): boolean {
    return this.asks === 'off' && this.car.driver.lane.id !== 'off'
      ? this.note({ subject: 'speed', why: 'early' }, grade, who)
      : super.slowed(grade, who);
  }

  protected override hasReason(): boolean {
    return this.car.driver.lane.id === 'off';
  }

  /** On a slip road one is slow at first, and that is judged where one comes over. */
  protected override mindsPace(): { slow: boolean; hard: boolean } {
    const { id } = this.car.driver.lane;
    const hard = id === 'right' || id === 'left';
    return { hard, slow: hard && this.asks !== 'off' };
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

  /** At the end of the lane on to the motorway the drive ends. */
  protected mustBrake(most: number): Braking | undefined {
    const { driver } = this.car;
    if (driver.lane.id !== 'on' || this.changes) return undefined;
    const room = driver.lane.to - 8 - noseOf(driver);
    if (driver.speed ** 2 / (2 * Math.max(room, 0.4)) <= most + 0.6) return undefined;
    this.note({ subject: 'lane', why: 'ended' }, 'miss');
    this.says({ says: 'stop', tone: 'stop' });
    return { until: 'end' };
  }

  protected isDone(): boolean {
    const { car, asks, about, came, long, time } = this;
    const { s, lane, speed } = car.driver;
    const past = about.every((one) => one.s < s - 24);
    const done = this.changes || came?.done === undefined ? 0 : time - came.done;
    // In a queue the drive ends when the car has come up to it.
    const ahead = this.traffic.nearest(lane, car.driver, 'ahead');
    const queue = ahead !== undefined && ahead.speed < 0.4 && gapTo(car.driver, ahead) < 12;
    const stands = speed < (queue ? 2.6 : 0.4);
    const isDone = (): boolean => {
      switch (asks) {
        case 'on':
          return lane.id !== 'on' && done > 4;
        case 'off':
          return (
            (lane.id === 'off' && (s > exit.to - 40 || stands)) ||
            this.isLongAgo(this.missedAt, 3.5)
          );
        case 'pass':
          return lane.id === 'right' && past && done > 2.2;
        case 'over':
          return lane.id === 'left' && done > 2.6;
        default:
          return this.isLongAgo(this.joinedAt, 3);
      }
    };
    const lost = lane.id === 'off' && asks !== 'off' && done > 1.5;
    // Nobody drives on for ever, and the road has an end.
    const seenEnough = long.left > stays.tooLong + 3 || long.past > passes.tooLong + 2;
    const far = time > 75 || s > this.road.line.length - 260 || seenEnough;
    if (isDone() || lost) return true;
    if (!far) return false;
    if (lane.id === 'on') this.note({ subject: 'lane', why: 'ended' }, 'miss');
    if (lane.id === 'right') this.note({ subject: 'lane', why: 'never' }, 'help');
    return true;
  }

  // ------------------------------------------------------------------ what it says

  protected override urges(): RoadLine | undefined {
    if (this.long.beside > passes.long - 3) return { says: 'passOn', tone: 'tip', about: 'pedal' };
    return this.missedAt === undefined ? undefined : { says: 'missedMotorwayExit', tone: 'tip' };
  }

  protected hint(seconds: number): RoadLine | undefined {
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
      default:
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

  // ------------------------------------------------------------------ the end

  judge(): RoadJudged[] {
    const { asks, came } = this;
    const signals = came === undefined ? [] : [this.good({ subject: 'signals', why: 'inTime' })];
    const others = this.ifSeen('flow');
    const distance = this.good({ subject: 'distance', why: 'kept' });
    const lane = this.good({ subject: 'lane', why: asks === 'pass' ? 'back' : 'room' });
    switch (asks) {
      case 'on':
        return [
          ...(came === undefined ? [] : [this.good({ subject: 'speed', why: 'theirs' })]),
          lane,
          distance,
          ...signals,
          ...others,
        ];
      case 'off':
        return [
          this.good({ subject: 'exit', why: 'asked' }),
          this.good({ subject: 'speed', why: 'inExit' }),
          distance,
          ...signals,
          ...this.ifSeen('lane'),
          ...others,
        ];
      case 'pass':
      case 'over':
        return [lane, distance, ...signals, ...this.ifSeen('exit'), ...others];
      default:
        return [
          this.good({ subject: 'flow', why: this.madeRoom ? 'madeRoom' : 'kept' }),
          distance,
          ...(came === undefined ? [] : [lane]),
          ...signals,
        ];
    }
  }
}
