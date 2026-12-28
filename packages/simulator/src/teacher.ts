// The teacher in the seat beside the learner (D-212). It asks for a road out,
// sees what the learner does among the others, says it in time, brakes when two
// would touch otherwise, and remembers what it saw for the end. What it says is
// data, and the app has the words.
import { hardBrake, softBrake, type Milestone, type OwnCar } from './own-car.ts';
import { trafikforordningen, type CitedProvision } from './provisions.ts';
import type { RingTraffic } from './ring-traffic.ts';
import { crossesOn, type Roundabout } from './roundabout.ts';
import { outwards, type Road } from './scene.ts';
import { cornersAt, cornersOf, overlap, poseNow, touch } from './traffic.ts';
import type { Crosses, Walker } from './walkers.ts';
import { noseOf, type Driver } from './yielding.ts';

/** How much the teacher says: only what is needed, what the learner forgets, or everything before it comes (SYS-269). */
export type Help = 0 | 1 | 2;

/** What the teacher judges: to give way, to let those who walk pass, the turn signals, to keep the traffic going, and the road out. */
export type Subject = 'yielding' | 'walkers' | 'signals' | 'flow' | 'exit';

/** The provision behind the remarks on each subject. To take another road out breaks none. */
export const provisionOfRemark: Readonly<Record<Exclude<Subject, 'exit'>, CitedProvision>> = {
  yielding: trafikforordningen('3 kap. 22 §'),
  walkers: trafikforordningen('3 kap. 61 §'),
  signals: trafikforordningen('3 kap. 65 §'),
  flow: trafikforordningen('3 kap. 16 §'),
};

/** What went well, what needed help or was a little late, and what was a fault. */
export type Grade = 'good' | 'help' | 'miss';

/** What the teacher saw of a subject. */
export type Remark =
  | {
      readonly subject: 'yielding';
      readonly why: 'waited' | 'free' | 'touched' | 'stopped' | 'braked';
    }
  /** The learner let them pass by themselves, or when the teacher said it, drove on before them, or did not stop. */
  | { readonly subject: 'walkers'; readonly why: 'let' | 'told' | 'first' | 'stopped' }
  | { readonly subject: 'signals'; readonly why: 'inTime' | 'late' | 'told' | 'forgot' }
  | { readonly subject: 'flow'; readonly why: 'kept' | 'stood' | 'room' | 'braked' }
  | { readonly subject: 'exit'; readonly why: 'asked' | 'lap' | 'other' };

/** A remark with its grade, and the moment and the road user that it is about. */
export type Judged = Remark & {
  readonly grade: Grade;
  /** When it was, in seconds from the start of the drive. What went well has no moment. */
  readonly at?: number;
  readonly who?: string;
};

/** What the teacher says now. */
export type Saying =
  /** What it asks for: a road out by its number, to turn back, or which way when the learner needs no number any more. */
  | 'takeExit'
  | 'turnBack'
  | 'straightOn'
  | 'turnLeft'
  | 'turnRight'
  /** A word in time (SYS-268). */
  | 'signalAlready'
  | 'signalNext'
  | 'signalNow'
  | 'notThisExit'
  | 'giveWay'
  | 'waitForRoom'
  | 'upToTheLine'
  | 'driveIn'
  | 'missedExit'
  | 'letWalk'
  | 'waitedWell'
  | 'letWell'
  /** What it says at once (SYS-267). */
  | 'driveOn'
  | 'stopsTraffic'
  | 'hadToSlow'
  | 'hadToBrake'
  | 'stop';

/** How much it matters: what is asked for, praise, a tip, what has to be done now, and the teacher's brake. */
export const tones = ['task', 'good', 'tip', 'warn', 'stop'] as const;
export type Tone = (typeof tones)[number];

export interface Line {
  readonly says: Saying;
  readonly tone: Tone;
  /** The control that the words are about. */
  readonly about?: 'pedal' | 'signal';
  /** The ID of the road user that the words are about. */
  readonly who?: string;
}

/**
 * What the teacher asks for when a drive begins, which stands there until there
 * is something else to say. The more the learner knows, the more the words
 * leave to them: to count the roads, or to find the way.
 */
export function asksFor(to: Road, from: Road, help: Help): Line {
  if (to === from) return { says: 'turnBack', tone: 'task' };
  if (help > 0) return { says: 'takeExit', tone: 'task' };
  const turn = Math.sin(outwards[to] - outwards[from] - Math.PI);
  if (Math.abs(turn) < 0.6) return { says: 'straightOn', tone: 'task' };
  return { says: turn > 0 ? 'turnLeft' : 'turnRight', tone: 'task' };
}

/** How hard somebody has to brake for the learner before it is a tip, and before it is a fault, in m/s². */
const slows = 1.5;
const brakes = 2.7;
/** How long the car stands without a reason before the teacher says something, by how much help it gives, in seconds. */
const patience = [3.4, 2.2, 0.7] as const;
/** The teacher looks round so many times a second. */
const looks = 10;
/**
 * How far ahead the learner minds those who walk, and how far past where one stops for them the car has
 * driven on before them, in metres.
 */
const seesWalkers = 24;
const drivesOn = -0.6;
/** Whoever could still have stopped when they let go of the pedal so long after they came, in seconds, had time for them. */
const inTime = 0.7;
/** Whoever has slowed down to this for them has let them pass, in m/s. */
const slowedTo = 4;
/**
 * So long before the last moment to brake for them the teacher reminds whoever still holds the pedal, in
 * seconds, by how much help the learner has. With most help the word comes at once. Whoever has let go of the
 * pedal has seen them, and hears it again only when they would have to brake as hard as this, in m/s².
 */
const reminds = [0.45, 0.8, Infinity] as const;
const lastly = 3.4;

export class Teacher {
  /** What it says now. */
  line: Line;
  /** How the drive ended: out of the roundabout, or by the teacher's brake. */
  ended: 'out' | 'stopped' | undefined;
  /** How many times the learner has driven past the road out. */
  laps = 0;
  private readonly ring: Roundabout;
  private readonly car: OwnCar;
  private readonly traffic: RingTraffic;
  private readonly to: Road;
  private readonly help: Help;
  private readonly task: Line;
  /** The IDs of those who have used their horn since somebody last asked. */
  private horns: string[] = [];

  private time = 0;
  private looked = -Infinity;
  private spokeAt = 0;
  /** Who is in the way at the line. */
  private inTheWay: Driver | undefined;
  /** Those who were in the ring before the learner, and when the learner came into it. */
  private inside = new Set<Driver>();
  private joinedAt: number | undefined;
  /** For how long the learner has waited for others, and has stood without a reason: now, and in the ring in all. */
  private waited = 0;
  private idle = 0;
  private stood = 0;
  private hornAt = -Infinity;
  private brakedAt: { readonly time: number; readonly who: Driver | Walker } | undefined;
  /**
   * Who walks over the road ahead or is about to, and the first of them, whom the words are about. Then
   * whether there was time to stop when they came, whether the learner has let go of the pedal since, and
   * the slowest that the car has been.
   */
  private walks:
    | {
        readonly who: Walker;
        readonly first: Walker;
        readonly over: Crosses;
        readonly inTime: boolean;
        readonly minds: boolean;
        readonly slowest: number;
      }
    | undefined;
  /** When the learner last let somebody walk over, how many times, and whether the teacher had to say it. */
  private letAt: number | undefined;
  private lets = 0;
  private toldWalks = false;
  private just:
    | {
        readonly at: number;
        readonly who: Driver;
        readonly hard: boolean;
        readonly grade: 'help' | 'miss';
      }
    | undefined;
  /** When the learner last tapped the arrow to the right, and how it was then. */
  private shown:
    | {
        readonly at: number;
        readonly metres: number;
        readonly stood: boolean;
        readonly told: boolean;
      }
    | undefined;
  private told = false;
  private missedAt: number | undefined;
  private took: { readonly road: Road; readonly at: number } | undefined;
  private readonly seen = new Map<Subject, Judged>();

  constructor({
    ring,
    car,
    traffic,
    to,
    help,
  }: {
    ring: Roundabout;
    car: OwnCar;
    traffic: RingTraffic;
    to: Road;
    help: Help;
  }) {
    this.ring = ring;
    this.car = car;
    this.traffic = traffic;
    this.to = to;
    this.help = help;
    this.task = asksFor(to, car.driver.from, help);
    this.line = this.task;
  }

  /** The road user to mark in the picture now: whom the teacher braked for, or who has just had to brake. */
  get marks(): string | undefined {
    if (this.brakedAt !== undefined) return this.brakedAt.who.id;
    return this.just !== undefined && this.since(this.just.at) < 2.8 ? this.just.who.id : undefined;
  }

  /** Who walks over the road ahead now or is about to, so that the learner has to let them pass. */
  get letsPass(): string | undefined {
    return this.walks?.who.id;
  }

  /** The IDs of those who have used their horn since the last time, and forgets them. */
  heard(): string[] {
    const { horns } = this;
    this.horns = [];
    return horns;
  }

  /** The learner has tapped an arrow. */
  signalled(): void {
    const { car } = this;
    this.shown = {
      at: this.time,
      metres: car.where === 'in' ? car.toLine() : car.next().metres,
      stood: car.driver.speed < 0.6,
      told: this.told,
    };
  }

  /** Looks at the drive after a short time, in seconds, and at what the car has come to. */
  watch(seconds: number, milestone: Milestone | undefined): void {
    this.time += seconds;
    if (milestone !== undefined) this.follow(milestone);
    if (this.time - this.looked >= 1 / looks) {
      this.looked = this.time;
      this.inTheWay =
        this.car.where === 'in' && this.car.toLine() > -2.6
          ? this.traffic.inTheWay(this.car.driver)
          : undefined;
    }
    this.whoWasThere();
    this.whoWalks();
    this.whoBrakes();
    this.standing(seconds);
    this.save();
    this.speak();
  }

  private follow(milestone: Milestone): void {
    switch (milestone.kind) {
      case 'passed':
        if (milestone.road !== this.to) return;
        this.laps += 1;
        this.missedAt = this.time;
        return;
      case 'leaves':
        this.took = { road: this.car.heads, at: this.time };
        return;
      case 'out':
        this.ended = 'out';
    }
  }

  private since(at: number | undefined): number {
    return at === undefined ? Infinity : this.time - at;
  }

  /** Remembers the worst of each subject, with its moment. */
  private note(remark: Remark, grade: 'help' | 'miss', who?: Driver | Walker): boolean {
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

  // ------------------------------------------------------------------ what it sees

  /** Who was in the ring before the learner: they have the right of way (3 kap. 22 §). */
  private whoWasThere(): void {
    if (this.car.where !== 'in' || this.joinedAt !== undefined) return;
    this.inside = new Set(
      this.traffic.others.filter((other) => !other.gone && noseOf(other) > other.route.line + 1),
    );
    const edge = this.ring.driven + 1.25;
    if (cornersOf(this.car.driver).some(([x, y]) => Math.hypot(x, y) < edge)) {
      this.joinedAt = this.time;
    }
  }

  /** How far it is to where the car stops for those who walk, in metres, or undefined when it no longer drives there. */
  private toWalkers({ road, side }: Crosses): number | undefined {
    const { driver } = this.car;
    const here = crossesOn(driver.route).find((one) => one.road === road && one.side === side);
    return here && here.stops - noseOf(driver);
  }

  /** Who walks over the road ahead or is about to, and whether the learner lets them pass (3 kap. 61 §). */
  private whoWalks(): void {
    const { walkers } = this.traffic;
    const { driver } = this.car;
    const { speed } = driver;
    for (const over of walkers.length === 0 ? [] : crossesOn(driver.route)) {
      const gap = over.stops - noseOf(driver);
      if (gap < drivesOn || gap > seesWalkers) continue;
      const who = walkers.find((walker) => walker.isInWayOf(over));
      if (who === undefined) continue;
      const before = this.walks;
      this.walks = {
        who,
        first: before?.first ?? who,
        over,
        inTime: before?.inTime ?? gap - inTime * speed > (speed * speed) / (2 * softBrake),
        minds: before?.minds === true || !this.car.pressed,
        slowest: Math.min(before?.slowest ?? speed, speed),
      };
      return;
    }
    const { walks } = this;
    if (walks === undefined) return;
    this.walks = undefined;
    const gap = this.toWalkers(walks.over);
    if (gap === undefined) return;
    if (gap < drivesOn && walks.who.isInWayOf(walks.over)) {
      if (walks.inTime) this.note({ subject: 'walkers', why: 'first' }, 'miss', walks.who);
    } else if (walks.slowest < slowedTo) {
      this.letAt = this.time;
      this.lets += 1;
    }
  }

  /** Who has to brake because of the learner, and what the learner did then (SYS-266). */
  private whoBrakes(): void {
    const { where, driver } = this.car;
    for (const [who, needs] of this.traffic.brakesForYou) {
      if (needs <= slows || who.gone) continue;
      const hard = needs > brakes;
      const stopped = where !== 'in' && driver.speed < 1.2;
      const droveIn = this.joinedAt === undefined || this.since(this.joinedAt) < 3.5;
      // Whoever drives in with room enough and then stops hinders by the stop, and not by driving in.
      const subject = this.inside.has(who) && droveIn && !stopped ? 'yielding' : 'flow';
      // To follow a car takes some braking too, so whoever comes later counts only when the learner stands
      // without somebody to let pass.
      const lets = this.walks !== undefined || this.since(this.letAt) < 2;
      if (subject === 'flow' && (lets || !(hard && stopped))) continue;
      const grade = subject === 'yielding' && hard ? 'miss' : 'help';
      if (this.note({ subject, why: 'braked' }, grade, who)) {
        this.just = { at: this.time, who, hard, grade };
      }
    }
  }

  /** How long the car stands without a reason, and who waits behind it (SYS-267). */
  private standing(seconds: number): void {
    const { car } = this;
    const still = car.driver.speed < 0.3;
    const walks = this.walks !== undefined;
    const waits = walks || (this.inTheWay !== undefined && car.toLine() < 9);
    if (still && waits && !walks) this.waited += seconds;
    const reason = waits || car.braked || (still && this.someoneAhead());
    this.idle = still && !reason ? this.idle + seconds : 0;
    if (this.idle === 0) return;
    if (car.where === 'in') {
      // At the line one may take the time to look.
      if (car.toLine() < 6 && this.idle > 3) this.note({ subject: 'flow', why: 'room' }, 'help');
    } else {
      // In the ring everybody else has to stop.
      this.stood += seconds;
      if (this.idle > 2.5) this.note({ subject: 'flow', why: 'stood' }, 'help');
      if (this.idle > 8) this.note({ subject: 'flow', why: 'stood' }, 'miss');
    }
    if (this.idle <= (car.where === 'in' ? 5 : 3) || this.since(this.hornAt) <= 3.6) return;
    const behind = this.traffic.others.find(
      (other) => !other.gone && other.speed < 0.4 && this.waitsForYou(other),
    );
    if (behind === undefined) return;
    this.hornAt = this.time;
    this.horns.push(behind.id);
  }

  /** Whether someone stands close behind the learner, or before the learner's car when it is in the way. */
  private waitsForYou(other: Driver): boolean {
    return cornersOf(this.car.driver).some(([x, y]) => {
      const passing = other.way.near(x, y);
      const ahead = passing.at - noseOf(other);
      return passing.off < other.size.half + 0.4 && passing.at > other.at && ahead < 7;
    });
  }

  /** Whether the learner stands behind somebody. */
  private someoneAhead(): boolean {
    const { driver } = this.car;
    return this.traffic.others.some((other) => {
      if (other.gone || other.speed >= 1.5) return false;
      const { x, y } = poseNow(other);
      const passing = driver.way.near(x, y);
      const room = passing.at - noseOf(driver) - other.size.rear;
      return passing.off < 1.4 && passing.at > driver.at && room < 4;
    });
  }

  /**
   * The teacher has a brake too. When the car is about to come so near someone
   * in the ring that they could not stop softly, and it still helps, the teacher
   * brakes, and the drive ends there. No drive shows two who touch (SYS-185).
   */
  private save(): void {
    const { car } = this;
    const { driver } = car;
    if (this.brakedAt !== undefined) {
      if (driver.speed < 0.05 || this.since(this.brakedAt.time) > 1.4) this.ended = 'stopped';
    } else if (driver.speed >= 0.8) {
      const who = this.traffic.others.find((other) => this.nearsTooMuch(other));
      if (who !== undefined) {
        this.brakedAt = { time: this.time, who };
        car.braked = true;
        this.note({ subject: 'yielding', why: 'stopped' }, 'miss', who);
      } else if (this.walks !== undefined && this.comesToThem(this.walks)) {
        const { who: walker } = this.walks;
        this.brakedAt = { time: this.time, who: walker };
        car.braked = true;
        // This is what ended the drive, whatever came before it.
        this.seen.delete('walkers');
        this.note({ subject: 'walkers', why: 'stopped' }, 'miss', walker);
      }
    }
    const touched = this.traffic.others.find(
      (other) => !other.gone && touch(driver, other, car.braked ? 0.2 : 0),
    );
    if (touched === undefined) return;
    this.note({ subject: 'yielding', why: 'touched' }, 'miss', touched);
    this.brakedAt ??= { time: this.time, who: touched };
    this.ended = 'stopped';
  }

  /** Whether it is the last moment to stop before somebody who walks on the road. Whoever stands beside it waits. */
  private comesToThem({ who, over }: { readonly who: Walker; readonly over: Crosses }): boolean {
    const { driver, pressed } = this.car;
    const gap = this.toWalkers(over);
    if (gap === undefined || !who.isOnRoadOf(over)) return false;
    const { speed } = driver;
    // The stripes begin half a metre behind where one stops for them.
    const left = gap + 0.5;
    const soft = (speed * speed) / (2 * softBrake);
    return (
      left < (speed * speed) / (2 * hardBrake) + speed * 0.16 + 0.35 && (pressed || soft > left)
    );
  }

  /** Whether it is the last moment to brake for someone who comes in the ring. */
  private nearsTooMuch(other: Driver): boolean {
    const { driver, pressed } = this.car;
    if (other.gone) return false;
    const [me, them] = [poseNow(driver), poseNow(other)];
    if (Math.hypot(them.x - me.x, them.y - me.y) > 22) return false;
    // Those who follow the learner, or whom the learner follows, are looked after by themselves.
    if (Math.cos(them.angle - me.angle) > 0.8 && !this.inside.has(other)) return false;
    const { speed } = driver;
    const stops = (speed * speed) / (2 * hardBrake);
    const goes = (time: number): number => {
      if (pressed) return speed * time + 1.1 * time * time;
      return time < speed / softBrake
        ? speed * time - (softBrake / 2) * time * time
        : (speed * speed) / (2 * softBrake);
    };
    for (let time = 0.1; time < 1.5; time += 0.1) {
      const far = goes(time);
      const mine = cornersAt(driver, driver.at + far, 0.1);
      const theirs = cornersAt(other, other.at + other.speed * time, 0.1);
      if (!overlap(mine, theirs)) continue;
      const last = far < stops + speed * 0.16 + 0.35;
      return last && far > stops * 0.7 && other.speed / (2 * time) > 4.6;
    }
    return false;
  }

  // ------------------------------------------------------------------ what it says

  /** What is most important to hear now. The first that has something to say is heard. */
  private wants(): Line {
    const { car, help, to, idle } = this;
    const { where, signal, driver } = car;
    if (this.brakedAt !== undefined) return { says: 'stop', tone: 'stop' };
    if (this.just !== undefined && this.since(this.just.at) < 2.8) {
      const { hard, grade, who } = this.just;
      const tone = grade === 'miss' ? 'stop' : 'warn';
      return { says: hard ? 'hadToBrake' : 'hadToSlow', tone, who: who.id };
    }
    const walks = this.asksToLetWalk();
    if (walks !== undefined) return walks;
    if (this.since(this.letAt) < 1.9) return { says: 'letWell', tone: 'good' };
    if (where !== 'in' && idle > 1.6) {
      return { says: where === 'ring' ? 'stopsTraffic' : 'driveOn', tone: 'warn', about: 'pedal' };
    }
    const toLine = car.toLine();
    if (where === 'in' && idle > patience[help]) {
      if (toLine < 6) return { says: 'driveIn', tone: 'tip', about: 'pedal' };
      if (this.time > 2.5) return { says: 'upToTheLine', tone: 'tip', about: 'pedal' };
    }
    if (this.since(this.missedAt) < 3) return { says: 'missedExit', tone: 'tip' };
    if (where !== 'out' && signal === 'right' && car.heads !== to && help > 0) {
      return { says: 'notThisExit', tone: 'warn', about: 'signal' };
    }
    if (where !== 'out' && signal !== 'right') {
      const asks = this.asksForSignal();
      if (asks !== undefined) {
        this.told = true;
        return { says: asks, tone: 'tip', about: 'signal' };
      }
    }
    const who = this.inTheWay;
    if (who !== undefined && toLine > -1 && toLine < 16) {
      const braking = driver.speed ** 2 / (2 * Math.max(toLine, 0.3));
      const urgent = car.pressed && braking > ([3.4, 2.4, 0] as const)[help];
      if (driver.speed < 0.6 && (urgent || help === 2))
        return { says: 'waitForRoom', tone: 'task' };
      if (urgent) return { says: 'giveWay', tone: 'tip', who: who.id };
    }
    const waitedWell = this.waited > 1 && !this.seen.has('yielding');
    if (waitedWell && this.since(this.joinedAt) < 1.9) return { says: 'waitedWell', tone: 'good' };
    return this.task;
  }

  /** Whether it is time to say that somebody walks over the road ahead. */
  private asksToLetWalk(): Line | undefined {
    const { walks, car, help } = this;
    if (walks === undefined) return undefined;
    const { speed } = car.driver;
    const gap = Math.max(this.toWalkers(walks.over) ?? Infinity, 0.3);
    const needs = (speed * speed) / (2 * gap);
    // They wait themselves for whoever can no longer stop.
    if (needs > hardBrake) return undefined;
    const left = gap - (speed * speed) / (2 * softBrake);
    const forgets = !walks.minds && left < speed * reminds[help];
    if (help < 2 && !(car.pressed && (forgets || needs > lastly))) return undefined;
    if (help < 2) this.toldWalks = true;
    return { says: 'letWalk', tone: 'tip', about: 'pedal', who: walks.first.id };
  }

  /** Whether it is time to say that the learner has to show to the right. */
  private asksForSignal(): Saying | undefined {
    const { car, help, to } = this;
    if (car.where === 'in') {
      if (to !== car.exits[0] || car.toLine() >= ([2, 9, 26] as const)[help]) return undefined;
      return help === 2 ? 'signalAlready' : 'signalNow';
    }
    const next = car.next();
    if (next.road !== to || next.metres >= ([3.4, 8, 99] as const)[help]) return undefined;
    return help === 2 ? 'signalNext' : 'signalNow';
  }

  /** Says what it wants to. What it says stays long enough to be read, unless something matters more. */
  private speak(): void {
    const { line } = this;
    const wanted = this.wants();
    if (wanted.says === line.says && wanted.who === line.who) return;
    const matters = tones.indexOf(wanted.tone) > tones.indexOf(line.tone);
    const least = line.says === this.task.says ? 0.4 : 1.5;
    if (!matters && this.since(this.spokeAt) < least) return;
    this.line = wanted;
    this.spokeAt = this.time;
  }

  // ------------------------------------------------------------------ the end

  /** What the learner did, one for each subject that the drive came to. */
  judge(): Judged[] {
    const { took, car, shown, seen, help } = this;
    if (this.toldWalks && this.letAt !== undefined && !seen.has('walkers')) {
      seen.set('walkers', { subject: 'walkers', why: 'told', grade: 'help', at: this.letAt });
    }
    if (took !== undefined) {
      const { at } = took;
      const put = (remark: Remark, when: number): void => {
        if (!seen.has(remark.subject))
          seen.set(remark.subject, { ...remark, grade: 'help', at: when });
      };
      const asked = took.road === this.to;
      if (!asked) put({ subject: 'exit', why: 'other' }, at);
      // The arrow has to show in good time. Who shows it while waiting at the line does.
      const first = took.road === car.exits[0] && this.laps === 0;
      const late =
        shown !== undefined &&
        !shown.stood &&
        (first ? shown.metres < 4 && at - shown.at < 3 : shown.metres < 5);
      // Whoever then takes another road has not driven another lap.
      if (asked && this.laps > 0) {
        put({ subject: 'signals', why: 'forgot' }, this.missedAt ?? at);
      } else if (late) put({ subject: 'signals', why: 'late' }, at);
      else if (shown?.told === true && help < 2) put({ subject: 'signals', why: 'told' }, at);
    }
    const good = (remark: Remark): Judged =>
      seen.get(remark.subject) ?? { ...remark, grade: 'good' };
    return [
      good({ subject: 'yielding', why: this.waited > 1 ? 'waited' : 'free' }),
      ...(this.lets === 0 && !seen.has('walkers')
        ? []
        : [good({ subject: 'walkers', why: 'let' })]),
      ...(took === undefined ? [] : [good({ subject: 'signals', why: 'inTime' })]),
      good({ subject: 'flow', why: 'kept' }),
      ...(took === undefined
        ? []
        : [good({ subject: 'exit', why: this.laps > 0 ? 'lap' : 'asked' })]),
    ];
  }

  /** For how long the car stood in the ring without a reason, in whole seconds. */
  get stoodFor(): number {
    return Math.round(this.stood);
  }
}
