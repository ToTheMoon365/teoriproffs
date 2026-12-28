// The way over a railway: one waits for the lights and the barriers, also where
// one sees no train and until the barriers stand still, looks for a train where
// there are none, and does not drive on to the rails before there is room
// behind them (2 kap. 7 §).
import type { Help } from '../../teacher.ts';

import { railsPlaces } from '../country-road.ts';
import { CountryTeacher } from './teacher.ts';
import { noseOf, tailOf } from '../driver.ts';
import type { CountryEvent } from '../events.ts';
import { looksAt, type LevelCrossing } from '../level-crossing.ts';
import type { RoadJudged, RoadRemark } from '../remarks.ts';
import type { RoadLine, RoadSaying } from '../sayings.ts';
import type { Around, Braking } from '../teacher.ts';

/** So far over the line, in metres, one has driven on, and so far over it the car is on its way over the rails. */
const beyond = { line: 0.5, on: 3 };
/** Whoever stands so near the line, in metres, has stopped at it. Farther away one rolls on to it. */
const atLine = 30;
/**
 * The teacher says that one has to stop when it takes such a brake, in m/s². The brake of the app takes harder
 * than that, so whoever presses it when they hear it stands a bit before the line, and not far from it.
 */
const soon = 1.9;
/** So fast it is a fault not to have slowed down where there are no lights, in km/h, and nobody has to be slower than so to look for a train, in m/s. */
const tooFast = 60;
const slowest = 4;

export class RailsTeacher extends CountryTeacher {
  private readonly crossing: LevelCrossing;
  /** For how long, in seconds: with the gas on although one has to stop, and with the way free again. */
  private readonly lasting = { goes: 0, free: 0 };
  /** Whether the learner knows that the road is closed: they slow down for it, or have heard it. */
  private knows = false;
  /** Whether the learner has waited at the line, and whether it was for a train. */
  private waited: 'train' | 'room' | undefined;
  private overAt: number | undefined;
  private wasAt: number;

  constructor(around: Around, event: CountryEvent, help: Help) {
    super(around, event, help);
    this.crossing = around.crossing!;
    this.wasAt = noseOf(around.car.driver);
  }

  /** Where a car has left the rails behind it, in metres along the road. */
  private get safe(): number {
    return this.crossing.railway.at + railsPlaces.safe;
  }

  private get hasRoom(): boolean {
    const { driver } = this.car;
    return this.crossing.hasRoomFor(driver, this.traffic.nearest(driver.lane, driver, 'ahead'));
  }

  private get mayGo(): boolean {
    return !this.crossing.isClosed && this.hasRoom;
  }

  protected looks(seconds: number): void {
    const { car, crossing, lasting, seen } = this;
    const { driver } = car;
    const { speed } = driver;
    const nose = noseOf(driver);
    const { line, isClosed } = crossing;
    const mayGo = this.mayGo;
    const stands = speed < 0.3 && nose > line - atLine && nose < line + 1;
    if (stands && !mayGo && this.waited === undefined) {
      this.waited = isClosed ? 'train' : 'room';
      if (!seen.has('rails') && !seen.has('flow')) this.praises('goodStop');
    }
    lasting.free = mayGo && stands ? lasting.free + seconds : 0;
    const needs = speed ** 2 / (2 * Math.max(line - nose, 1));
    const goes = !mayGo && !this.slowsDown && speed > 2 && needs > soon;
    lasting.goes = goes ? lasting.goes + seconds : 0;
    this.knows ||= isClosed && (this.slowsDown || this.line.about === 'brake');
    if (!crossing.hasLights && !isClosed) this.looksForTrain(nose);
    this.wasAt = nose;
    if (this.overAt === undefined && tailOf(driver) > this.safe) this.overAt = this.time;
  }

  /** Whether the car can still stop before the line where one has to look for a train oneself. */
  private looksForTrain(nose: number): void {
    const { looksFrom } = this.crossing;
    if (this.wasAt >= looksFrom || nose < looksFrom) return;
    const speed = this.car.driver.speed * 3.6;
    if (speed <= looksAt.kmh) {
      if (!this.seen.has('flow')) this.praises('goodLook');
      return;
    }
    const grade = speed > tooFast ? 'miss' : 'help';
    this.note({ subject: 'rails', why: 'fast' }, grade);
    const tone = grade === 'miss' ? 'stop' : 'warn';
    this.says({ says: 'tooFastToStop', tone, about: 'brake' });
  }

  /** The teacher stops the car at the line, and holds it there until it is free. */
  protected override mustBrakeHere(hardest: number): Braking | undefined {
    const { car, crossing } = this;
    const { driver } = car;
    const { speed } = driver;
    const { line, isClosed, hasLights } = crossing;
    const over = noseOf(driver) - line;
    if (this.mayGo || over > beyond.on) return undefined;
    const isOver = over > beyond.line && speed > 0.2;
    const room = Math.max(-0.3 - over, 0.4);
    if (!isOver && (over > 0 || speed ** 2 / (2 * room) <= hardest)) return undefined;
    // Whoever has waited and starts again has not come too fast, and neither has who does not wait when the train is gone.
    const isEarly = isOver || this.waited !== undefined || crossing.comesIn === undefined;
    const lights: RoadSaying = isEarly ? 'stillRed' : 'stopForLights';
    const why: (RoadRemark & { subject: 'rails' })['why'] = !isClosed
      ? 'noRoom'
      : isEarly
        ? 'early'
        : 'braked';
    this.note({ subject: 'rails', why }, 'miss');
    const says = !isClosed ? 'noRoomThere' : hasLights ? lights : 'stopForTrain';
    this.says({ says, tone: 'stop', about: 'brake' });
    // Whoever holds the gas does not drive on before it is free.
    return { until: () => driver.speed === 0 && (this.mayGo || !car.gas) };
  }

  /** Nobody knows when the lights turn red, or when a train comes. */
  protected override mayBrakeHard(): boolean {
    const { crossing, car } = this;
    return crossing.isClosed && noseOf(car.driver) < crossing.line + beyond.on;
  }

  protected override hasReason(): boolean {
    const { crossing, car } = this;
    const nose = noseOf(car.driver);
    if (!this.mayGo && nose < crossing.line + beyond.on) return true;
    // Before the rails without lights one drives slowly, and looks, but does not stop.
    const looks = !crossing.hasLights && car.driver.speed > slowest;
    return looks && nose > crossing.line - 170 && nose < crossing.line - 8;
  }

  protected isDone(): boolean {
    return this.isLongAgo(this.overAt, 2.2) || this.time > 85;
  }

  /** Until the road is open again the learner has to stop at the line, and not to drive over the railway. */
  protected override get goal(): RoadLine {
    const { line, isClosed, hasLights } = this.crossing;
    if (!isClosed || !this.knows || noseOf(this.car.driver) > line + beyond.on) return super.goal;
    return { says: hasLights ? 'stopForLights' : 'stopForTrain', tone: 'task' };
  }

  protected hint(): RoadLine | undefined {
    const { car, crossing, help, lasting } = this;
    const { driver } = car;
    const { line, isClosed, hasLights } = crossing;
    const nose = noseOf(driver);
    if (nose > line + beyond.on) return undefined;
    if (lasting.free > ([2.4, 1.2, 0.3] as const)[help]) {
      return { says: 'freeToGo', tone: 'tip', about: 'pedal' };
    }
    const stands = driver.speed < 0.3;
    // What was said once stands there until the car is at the line.
    const rolls = stands || this.line.says === 'rollToLine';
    if (rolls && !this.mayGo && nose < line - atLine) {
      return { says: 'rollToLine', tone: 'tip', about: 'pedal' };
    }
    if (isClosed) {
      if (stands) return { says: hasLights ? 'waitForLights' : 'waitForTrain', tone: 'tip' };
      return lasting.goes > ([1.8, 0.9, 0.15] as const)[help]
        ? { says: hasLights ? 'stopForLights' : 'stopForTrain', tone: 'warn', about: 'brake' }
        : undefined;
    }
    if (!this.hasRoom) {
      const near = nose > line - ([45, 80, 120] as const)[help];
      return near && (stands || this.hears('waitForRoom'))
        ? { says: 'waitForRoom', tone: 'tip', about: 'brake' }
        : undefined;
    }
    const from = line - ([85, 105, 135] as const)[help];
    const fast = driver.speed * 3.6 > looksAt.kmh - 2;
    return !hasLights && nose > from && nose < line && fast && this.hears('lookForTrain')
      ? { says: 'lookForTrain', tone: 'tip', about: 'brake' }
      : undefined;
  }

  protected saw(): RoadJudged[] {
    return [this.good({ subject: 'rails', why: this.wentWell })];
  }

  private get wentWell(): (RoadRemark & { subject: 'rails' })['why'] {
    switch (this.event) {
      case 'queueAtRails':
        return 'room';
      case 'redLight':
        return 'forLight';
      case 'barriersRise':
        return 'untilUp';
      default:
        return this.waited === 'train' || this.crossing.hasLights ? 'waited' : 'slowed';
    }
  }
}
