// A drive on a motorway, from the pedals to what the teacher saw. It draws
// nothing. The picture asks for the moments, and the app for what the teacher
// says and what it saw.
import { between, type Moment } from '../playback.ts';
import type { Turn } from '../scene.ts';
import type { Help } from '../teacher.ts';
import type { Place, Track } from '../way.ts';

import { RoadCar, type Side } from './car.ts';
import { castOf, type Cast } from './cast.ts';
import { asideAhead, gapTo, momentOf, type RoadDriver } from './driver.ts';
import { asksIn, startIn, type MotorwayEvent } from './events.ts';
import { exit, motorway } from './motorway.ts';
import type { Road } from './road.ts';
import { RoadStandIn, type RoadManner } from './stand-in.ts';
import { RoadTeacher, type RoadJudged, type RoadLine } from './teacher.ts';
import { RoadTraffic } from './traffic.ts';

/** The steps in which a drive is worked out, in seconds. Every second one is written down. */
const step = 1 / 60;
const perSecond = 30;

/** Where everyone is at one moment, the learner first, and the highest speed that is allowed where the learner is then, in km/h. */
export interface RoadShot {
  readonly moments: readonly Moment[];
  readonly most: number;
}

export class RoadDrive {
  readonly road: Road;
  readonly event: MotorwayEvent;
  /** Everyone in the drive, the learner first, in the order of the moments. */
  readonly movers: readonly RoadDriver[];
  readonly others: readonly RoadDriver[];
  private readonly car: RoadCar;
  private readonly cast: Cast;
  private readonly traffic: RoadTraffic;
  private readonly teacher: RoadTeacher;
  private standIn: RoadStandIn | undefined;
  private readonly frames: RoadShot[] = [];
  private steps = 0;
  /** The time that has passed and is not worked out yet, in seconds, and where everyone was before the last step. */
  private owed = 0;
  private last: readonly Moment[];

  /**
   * @param comesFrom In a film the car comes over to another lane from this place on, and not before, in metres along the road.
   * @param looksFor For how long the learner looks round between their tap and the arrow, in seconds (D-225).
   */
  constructor(
    event: MotorwayEvent,
    {
      seed,
      help,
      comesFrom,
      looksFor,
    }: { seed: number; help: Help; comesFrom?: number; looksFor?: number },
  ) {
    const road = motorway();
    const { lane, s, kmh } = startIn(event);
    const car = new RoadCar(road, { lane, s, speed: kmh / 3.6, comesFrom, looksFor });
    const cast = castOf(road, event, seed);
    const { others, about, shadow } = cast;
    const traffic = new RoadTraffic(road, car, others, shadow);
    this.road = road;
    this.event = event;
    this.car = car;
    this.cast = cast;
    this.others = others;
    this.movers = [car.driver, ...others];
    this.traffic = traffic;
    this.teacher = new RoadTeacher({ road, car, traffic, event, about, help });
    this.last = this.movers.map(momentOf);
    this.write();
  }

  /** How long the drive has taken, in seconds. */
  get seconds(): number {
    return this.steps * step;
  }

  /** Those whom the drive is about: the lorry to drive past, or who comes on the slip road. */
  get about(): readonly RoadDriver[] {
    return this.cast.about;
  }

  /** What the teacher says now. */
  get line(): RoadLine {
    return this.teacher.line;
  }

  /** The ID of the road user to mark now: who had to brake, or whom the teacher braked for. */
  get marks(): string | undefined {
    return this.teacher.marks;
  }

  /** The IDs of those who have used their horn since the last time. */
  horns(): string[] {
    return this.teacher.heard();
  }

  /** How the drive ended, or undefined while it goes on. */
  get ended(): 'out' | 'stopped' | undefined {
    return this.teacher.ended;
  }

  /** The arrow that the learner has tapped, which shows as soon as they have looked round. */
  get signal(): Turn {
    return this.car.heads;
  }

  /** To which side the learner looks round before the arrow comes on, and for how much of that time they have, from 0 to 1. */
  get looks(): { readonly side: Side; readonly part: number } | undefined {
    const { looks, looksFor } = this.car;
    return looks && { side: looks.side, part: 1 - looks.left / looksFor };
  }

  /** The speed of the learner's car, and the highest that is allowed where it is, in km/h. */
  get speed(): { readonly now: number; readonly most: number } {
    const { car, road } = this;
    const { speed, lane, s } = car.driver;
    return { now: speed * 3.6, most: road.limit(lane.id, s) };
  }

  /** Whether the drive has come to where a driver has to decide something, for the list (SYS-182). */
  get decides(): boolean {
    const { car, event, cast } = this;
    const { driver } = car;
    const [first] = cast.about;
    switch (asksIn(event)) {
      case 'on':
        return driver.s > startIn(event).s + 36;
      case 'off':
        return driver.s > exit.opens - (event === 'offByLorry' ? 270 : 170);
      case 'pass':
        // Beside two there is something to decide when the first of them is behind.
        if (event === 'passTwo') return first !== undefined && first.s < driver.s - 4;
        return first !== undefined && gapTo(driver, first) < 97;
      case 'over':
        return this.seconds > 1.6;
      case 'along':
        return driver.s > startIn(event).s + 92;
    }
  }

  /** The way that the learner's car takes from here when it goes on as now, for the line in front of it. */
  get path(): Track {
    const { road, car } = this;
    const { driver } = car;
    return {
      length: road.line.length,
      at: (s): Place => road.line.at(s, asideAhead(driver, s - driver.s)),
    };
  }

  /** The learner holds the pedal, or lets go of it. */
  press(down: boolean): void {
    this.car.gas = down;
  }

  /** The learner holds the brake, or lets go of it. */
  brake(down: boolean): void {
    this.car.brake = down;
  }

  /** The learner taps an arrow. */
  tap(side: Side): void {
    if (this.ended !== undefined) return;
    this.car.tap(side, this.others);
    this.teacher.signalled();
  }

  /** Somebody drives in the learner's place from now on. */
  letDrive(manner: RoadManner): void {
    const { road, car, traffic, event, cast } = this;
    this.standIn = new RoadStandIn({ road, car, traffic, event, about: cast.about }, manner);
  }

  /** Lets time pass, in seconds. */
  step(seconds: number): void {
    this.owed += seconds;
    while (this.owed >= step && this.ended === undefined) {
      this.owed -= step;
      this.last = this.movers.map(momentOf);
      this.once();
    }
  }

  private once(): void {
    const { traffic, teacher } = this;
    const side = this.standIn?.act();
    if (side !== undefined) this.tap(side);
    teacher.watch(step, traffic.step(step));
    this.steps += 1;
    if (this.steps % 2 === 0 || this.ended !== undefined) this.write();
  }

  /** Drives on after the end, for a film that shows what comes then. The teacher has seen what it asked for. */
  goOn(seconds: number): void {
    for (let left = Math.round(seconds / step); left > 0; left -= 1) {
      this.standIn?.act();
      this.traffic.step(step);
      this.steps += 1;
      if (this.steps % 2 === 0) this.write();
    }
  }

  /** What the teacher saw, one for each subject. */
  judge(): RoadJudged[] {
    return this.teacher.judge();
  }

  /**
   * Where everyone is now. The picture lies between the last two steps, so that
   * everything in it moves evenly however unevenly the pictures come (SWR-APP-479).
   */
  now(): RoadShot {
    const part = Math.min(this.owed / step, 1);
    return {
      moments: this.movers.map((mover, who) => between(this.last[who]!, momentOf(mover), part)),
      most: this.speed.most,
    };
  }

  /** Where everyone was so many seconds into the drive. */
  shotAt(seconds: number): RoadShot {
    const { frames } = this;
    const place = Math.min(Math.max(seconds, 0) * perSecond, frames.length - 1);
    const index = Math.min(Math.floor(place), Math.max(frames.length - 2, 0));
    const from = frames[index]!;
    const to = frames[index + 1] ?? from;
    const part = place - index;
    return {
      moments: from.moments.map((moment, who) => between(moment, to.moments[who]!, part)),
      most: from.most,
    };
  }

  private write(): void {
    this.frames.push({ moments: this.movers.map(momentOf), most: this.speed.most });
  }
}
