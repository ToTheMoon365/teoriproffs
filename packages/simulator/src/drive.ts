// A drive through a roundabout, from the pedal to what the teacher saw. It
// draws nothing. The picture asks for the moments, and the app for what the
// teacher says and what it saw (SYS-262 to SYS-273).
import { decidesIn, type Decides } from './choices.ts';
import { comersOf } from './comers.ts';
import { OwnCar } from './own-car.ts';
import { between, type Moment } from './playback.ts';
import { RingTraffic, signalOf, type Other } from './ring-traffic.ts';
import { ringWalkers, type WalkedWay } from './ring-walkers.ts';
import { crossesOn, roundaboutOf, type Roundabout } from './roundabout.ts';
import { learnersRoad as own, type Road, type TrafficKind, type Turn } from './scene.ts';
import { StandIn, type Manner } from './stand-in.ts';
import { Teacher, type Help, type Judged, type Line } from './teacher.ts';
import type { Mover } from './traffic.ts';
import { walkedBetween, Walker, type Walked, type WalkerNow, type WalkerPlan } from './walkers.ts';
import type { Way } from './way.ts';

/** What a drive asks for: the place, the road out, the traffic there, and where somebody walks over the learner's road, if anybody does. */
export interface DriveTask {
  readonly place: { readonly turned: number };
  readonly to: Road;
  readonly traffic: TrafficKind;
  readonly walks?: WalkedWay | undefined;
}

/** How far before the line a drive begins in which somebody walks over the road there, in metres, so that there is time to see them. */
const seesThem = 46;
/** In the list the drive stops so far before those who walk, in metres. */
const decidesBefore = 20;

/** The steps in which a drive is worked out, in seconds. Every second one is written down. */
const step = 1 / 60;
const perSecond = 30;

/** What a driver has to decide now, and the ID of the road user that it is about, if any. */
export interface Decision {
  readonly decides: Decides;
  readonly who?: string;
}

/** Where everyone is at one moment, the learner first, and the way that the learner's car takes then. */
export interface Shot {
  readonly moments: readonly Moment[];
  readonly way: Way;
  /** Those who walk there. */
  readonly walkers: readonly WalkerNow[];
}
/** A shot as it is written down. */
interface Frame extends Omit<Shot, 'walkers'> {
  readonly walked: readonly Walked[];
}

export class Drive {
  readonly ring: Roundabout;
  /** Everyone in the drive, the learner first, in the order of the moments. */
  readonly movers: readonly Mover[];
  /** The others, with their colours. */
  readonly others: readonly Other[];
  /** Everyone who walks there. */
  readonly walkers: readonly Walker[];
  readonly to: Road;
  private readonly decides: Decides;
  private readonly car: OwnCar;
  private readonly traffic: RingTraffic;
  private readonly teacher: Teacher;
  private standIn: StandIn | undefined;
  private readonly frames: Frame[] = [];
  private steps = 0;
  /** The time that has passed and is not worked out yet, in seconds, and how everything was before the last step. */
  private owed = 0;
  private last: Frame;

  /**
   * @param before In a film: how far before the line it begins, in metres, when that is farther than a drive of the learner does.
   * @param walkers In a film: those who walk there.
   */
  constructor(
    { place, to, traffic, walks }: DriveTask,
    {
      seed,
      help,
      before = walks === 'in' || walks === 'both' ? seesThem : undefined,
      walkers = ringWalkers({ to, walks }, seed),
    }: { seed: number; help: Help; before?: number | undefined; walkers?: readonly WalkerPlan[] },
  ) {
    const ring = roundaboutOf(place);
    this.walkers = walkers.map((plan) => new Walker(plan, ring));
    const car = new OwnCar(ring, own, before);
    this.ring = ring;
    this.to = to;
    this.decides = decidesIn({ to, traffic, walks });
    this.car = car;
    const walked = walks === undefined || walks === 'in' ? undefined : to;
    const comers = comersOf(ring, { traffic, own, seed, walked });
    this.traffic = new RingTraffic(ring, car.driver, comers, {
      foot: (pull) => car.foot(pull),
      behindLine: () => car.behindLine(),
      glides: () => car.glides,
      walkers: this.walkers,
    });
    this.others = this.traffic.others;
    this.movers = [car.driver, ...this.others];
    this.teacher = new Teacher({ ring, car, traffic: this.traffic, to, help });
    this.last = this.frame();
    this.write();
  }

  /** The number of the road out that the teacher asks for, counted from the learner's own road. */
  get exit(): number {
    return this.car.exits.indexOf(this.to) + 1;
  }

  /** The number of the road by which the learner drove out. */
  get took(): number {
    return this.car.exits.indexOf(this.car.heads) + 1;
  }

  /** How many times the learner drove past the road out that the teacher asked for. */
  get laps(): number {
    return this.teacher.laps;
  }

  /** How long the drive has taken, in seconds. */
  get seconds(): number {
    return this.steps * step;
  }

  /** What the teacher says now. */
  get line(): Line {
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

  get signal(): Turn {
    return this.car.signal;
  }

  /** How far the nose of the learner's car is from the line of the roundabout, in metres. Below zero it is over it. */
  get toLine(): number {
    return this.car.toLine();
  }

  /** How far it is from there to where the car stops for those who walk over the road out, in metres. */
  get toWalkers(): number {
    const { driver } = this.car;
    return driver.route.crossingOut - driver.at - driver.size.front;
  }

  /** The ID of the road user whom a careful driver would let pass before driving in now, or undefined when there is room. */
  get comes(): string | undefined {
    return this.traffic.inTheWay(this.car.driver)?.id;
  }

  /** The ID of who walks over the road ahead now, or is about to, so that the learner has to let them pass. */
  get walksOver(): string | undefined {
    return this.teacher.letsPass;
  }

  /** What a driver has to decide where the car is now, for the list (SYS-182), or undefined before that. */
  get decision(): Decision | undefined {
    const { decides, toLine, traffic } = this;
    if (decides === 'signal') return toLine < 24 ? { decides } : undefined;
    if (decides === 'none') return toLine < 6 ? { decides } : undefined;
    if (decides === 'walks') {
      const who = this.walksAhead();
      return who === undefined ? undefined : { decides, who: who.id };
    }
    const who = decides === 'leaving' ? traffic.leaves(own) : traffic.isNear(this.car.driver);
    return who === undefined ? undefined : { decides, who: who.id };
  }

  /** Who is on the way over the road that the learner's car comes to, or undefined before it is near. */
  private walksAhead(): Walker | undefined {
    const { driver } = this.car;
    const near = crossesOn(driver.route).find(({ stops }) => {
      const gap = stops - driver.at - driver.size.front;
      return gap > 0 && gap < decidesBefore;
    });
    return near && this.walkers.find((walker) => walker.isOnTheWayOver(near));
  }

  /** The way that the learner's car takes now. */
  get way(): Way {
    return this.car.driver.way;
  }

  /** The learner holds the pedal, or lets go of it. */
  press(down: boolean): void {
    this.car.pressed = down;
  }

  /** The learner taps an arrow. */
  tap(turn: Exclude<Turn, 'straight'>): void {
    if (this.ended !== undefined || this.car.where === 'out') return;
    this.car.show(turn);
    this.traffic.turned();
    if (this.car.signal === 'right') this.teacher.signalled();
  }

  /** Somebody drives in the learner's place from now on. */
  letDrive(manner: Manner): void {
    this.standIn = new StandIn(this.car, this.traffic, this.to, manner);
  }

  /** Lets time pass, in seconds. */
  step(seconds: number): void {
    this.owed += seconds;
    while (this.owed >= step && this.ended === undefined) {
      this.owed -= step;
      this.last = this.frame();
      this.once();
    }
  }

  private once(): void {
    const { car, traffic, teacher } = this;
    if (this.standIn?.act(step) === true) this.tap('right');
    for (const walker of this.walkers) {
      const { over, comes } = walker;
      if (over !== undefined && comes !== undefined) {
        walker.sees(car.toWalked(over.road, comes.way));
      }
    }
    traffic.step(step);
    const before = car.driver.way;
    const milestone = car.follow();
    if (car.driver.way !== before) traffic.turned();
    if (milestone?.kind === 'passed' && milestone.road === this.to) this.standIn?.missed();
    teacher.watch(step, milestone);
    this.steps += 1;
    if (this.steps % 2 === 0 || this.ended !== undefined) this.write();
  }

  /** What the teacher saw, one for each subject. */
  judge(): Judged[] {
    return this.teacher.judge();
  }

  /** For how long the car stood in the ring without a reason, in whole seconds. */
  get stoodFor(): number {
    return this.teacher.stoodFor;
  }

  /**
   * Where everyone is now. The picture lies between the last two steps, so that
   * everything in it moves evenly however unevenly the pictures come (SWR-APP-479).
   */
  now(): Shot {
    const { last, way } = this;
    const part = Math.min(this.owed / step, 1);
    return {
      way,
      moments: this.moments().map((moment, who) =>
        // The learner's car may have taken another way, with other metres.
        who === 0 && last.way !== way
          ? { ...moment, at: moment.at - moment.speed * step * (1 - part) }
          : between(last.moments[who]!, moment, part),
      ),
      walkers: this.walkers.map((walker, who) =>
        walker.seen(walkedBetween(last.walked[who]!, walker, part)),
      ),
    };
  }

  /** Where everyone was so many seconds into the drive. */
  shotAt(seconds: number): Shot {
    const { frames } = this;
    // The last one is written at the end, which can be in the middle between two others.
    const last = seconds >= this.seconds;
    const place = last ? frames.length - 1 : Math.max(seconds, 0) * perSecond;
    const index = Math.min(Math.floor(place), Math.max(frames.length - 2, 0));
    const from = frames[index]!;
    const to = frames[index + 1] ?? from;
    const part = place - index;
    return {
      way: from.way,
      moments: from.moments.map((moment, who) =>
        // The learner's car may be on another way in the next one, with other metres.
        who === 0 && from.way !== to.way
          ? { ...moment, at: moment.at + (moment.speed * part) / perSecond }
          : between(moment, to.moments[who]!, part),
      ),
      walkers: this.walkers.map((walker, who) =>
        walker.seen(walkedBetween(from.walked[who]!, to.walked[who]!, part)),
      ),
    };
  }

  private moments(): Moment[] {
    const moment = ({ at, speed, pull, gone }: Mover, signal: Turn): Moment => ({
      at,
      speed,
      pull,
      signal,
      gone,
    });
    return [
      moment(this.car.driver, this.car.signal),
      ...this.others.map((other) => moment(other, signalOf(other))),
    ];
  }

  /** How everything is now. */
  private frame(): Frame {
    return {
      moments: this.moments(),
      way: this.way,
      walked: this.walkers.map(({ at, speed }) => ({ at, speed })),
    };
  }

  private write(): void {
    this.frames.push(this.frame());
  }
}
