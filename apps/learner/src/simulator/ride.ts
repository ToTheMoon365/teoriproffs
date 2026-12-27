// A drive in the app (S36): what the app says of it goes in, and what the app
// shows of it comes out. The scene lets it go on with each picture that it
// draws, in the web view where the engine runs fast (ADR-013). When the phone
// cannot draw the scene, the app lets it go on itself (SWR-APP-372). It goes
// through a roundabout, or along a motorway or a country road.
import {
  choicesIn,
  decidesIn,
  Drive,
  RoadDrive,
  roadChoicesIn,
  type Choice,
  type CrossingDrive,
  type Decision,
  type Help,
  type Judged,
  type Line,
  type Road,
  type RoadChoice,
  type RoadEvent,
  type RoadJudged,
  type RoadLine,
  type RoadPlace,
  type RoundaboutPlace,
  type TrafficKind,
  type Turn,
  type WalkedWay,
} from '@teoriproffs/simulator';

import type { FilmOrders, FilmState } from './world/film';

type Side = Exclude<Turn, 'straight'>;

/** A drive through a roundabout: the road that the teacher asks for, who comes, and where somebody walks over the road. */
export interface RingTask {
  readonly place: RoundaboutPlace;
  readonly to: Road;
  readonly traffic: TrafficKind;
  readonly walks?: WalkedWay | undefined;
}
/** A drive along a motorway or a country road: what happens there. */
export interface RoadTask {
  readonly place: RoadPlace;
  readonly event: RoadEvent;
}
export type RideTask = RingTask | RoadTask;
export const isOnRoad = (task: RideTask): task is RoadTask => 'event' in task;

/** What the teacher says, what it saw, and what one can choose from the list, in either of them. */
export type SaidLine = Line | RoadLine;
export type Seen = Judged | RoadJudged;
export type ListChoice = Choice | RoadChoice;
/** What the learner has to decide where the list comes: on a road it is what happens there. */
export type Decided = Decision | { readonly decides: RoadEvent };

/** The seconds round a remark, which the learner sees again (SWR-APP-431). */
export interface Again {
  /** Goes up by one each time that they play. */
  readonly run: number;
  /** When it was, in seconds from the start of the drive, and the ID of the road user that it is about. */
  readonly at: number;
  readonly who?: string | undefined;
}

/** What the app says of all that goes on in the scene. */
interface Orders {
  /** Another one for each drive and each film. */
  readonly run: number;
  /** The drive stops where the learner has to decide, and goes on as they choose, and nothing moves (SWR-APP-435). */
  readonly list: boolean;
}
/** All that the app says of the film of an introduction: nobody drives yet, and the scene shows how one does it (film.ts). */
export interface FilmRun extends Orders {
  readonly film: FilmOrders;
}
/** All that the app says of a drive. */
export interface RideOrders extends Orders {
  readonly film?: undefined;
  readonly task: RideTask;
  readonly seed: number;
  readonly help: Help;
  /** Whether the learner holds the pedal. The time begins when they first do (SWR-APP-419). */
  readonly pressed: boolean;
  /** Whether the learner holds the brake, which only a car on a road has (SWR-APP-441). */
  readonly brakes: boolean;
  /** Every tap on an arrow in this drive, from the first. */
  readonly taps: readonly Side[];
  readonly chosen?: ListChoice | undefined;
  readonly again?: Again | undefined;
}

/** How a drive ended, and what the teacher saw. */
export interface Ending {
  readonly by: 'out' | 'stopped';
  readonly judged: readonly Seen[];
  /** What a drive in a roundabout has besides. */
  readonly ring?: {
    /** The number of the road by which the learner drove out. */
    readonly took: number;
    /** How many times the learner drove past the road that the teacher asked for. */
    readonly laps: number;
    /** For how long the car stood in the ring without a reason, in whole seconds. */
    readonly stoodFor: number;
  };
}

/** What a drive has come to. */
export interface RideState {
  /** Which drive it is, by its run. */
  readonly run: number;
  /** What the teacher says, who says nothing in a film. */
  readonly line?: SaidLine;
  readonly signal: Turn;
  /** What the learner has to decide, while the drive waits for a choice from the list. */
  readonly decision?: Decided;
  readonly ending?: Ending;
  readonly film?: FilmState;
}

/** What goes on in the scene: the learner's drive (Ride), or the film of an introduction (film.ts). */
export interface Goes {
  readonly drive: Drive | RoadDrive | CrossingDrive;
  /** Whether it is driven now, and is no moment that shows again. */
  readonly live: boolean;
  /** Whether it has come to its end. */
  readonly over: boolean;
  /** Whether it has more to work out before there is something new to see. */
  readonly works: boolean;
  /** Whether the next picture is another one than this. */
  readonly moves: boolean;
  /** Which time of the drive the picture shows, in seconds, or undefined while it is as it is now. */
  readonly at: number | undefined;
  /** The ID of the road user with a mark over it. */
  readonly marked: string | undefined;
  /** Takes in what the app says now, and whether the learner sees the car from outside. */
  follow: (orders: RideOrders | FilmRun, outside?: boolean) => void;
  /** Lets time pass, in seconds. */
  advance: (seconds: number) => void;
}

/** How long before a remark and after it the drive plays again, in seconds. */
const before = 3.4;
const after = 1.5;
/** How fast it plays: almost as fast as it was, and then slowly where it happens. */
const paces = { first: 0.9, there: 0.5 };
const thereFrom = 1.6;
/** When the road user of the remark gets its mark, in seconds before the moment. */
const markedFrom = 1.3;

/** The list has nothing that moves, so its drive is worked out in short whiles, in milliseconds, between which the page answers. */
const while_ = 12;
const step = 1 / 60;

/** What a drive in a roundabout and one on a road do each in their own way. */
abstract class Driving<Engine extends Drive | RoadDrive> {
  readonly drive: Engine;
  constructor(drive: Engine) {
    this.drive = drive;
  }
  /** Whether it has come to where a driver has to decide something. */
  abstract get decides(): Decided | undefined;
  abstract tap(side: Side, outside: boolean): void;
  abstract brake(down: boolean): void;
  /** Lets somebody drive by the rules, or as the learner chose from the list. */
  abstract letDrive(choice?: ListChoice): void;
  abstract ending(by: Ending['by']): Ending;
}

class InRing extends Driving<Drive> {
  private readonly task: RingTask;
  constructor(task: RingTask, { seed, help }: RideOrders) {
    super(new Drive(task, { seed, help }));
    this.task = task;
  }
  get decides(): Decision | undefined {
    return this.drive.decision;
  }
  tap(side: Side): void {
    this.drive.tap(side);
  }
  /** In a roundabout the car brakes when the learner lets go of its pedal. */
  brake(): void {
    return;
  }
  letDrive(choice?: ListChoice): void {
    const { task } = this;
    const chosen = choicesIn(task).find((one) => one.choice === choice);
    // Up to where the learner decides, somebody drives who waits at the line, or by the rules when it is about those who walk.
    const before = decidesIn(task) === 'walks' ? {} : { dreams: Infinity };
    this.drive.letDrive(chosen?.manner ?? before);
  }
  ending(by: Ending['by']): Ending {
    const { drive } = this;
    const { took, laps, stoodFor } = drive;
    return { by, judged: drive.judge(), ring: { took, laps, stoodFor } };
  }
}

/** For how long the learner looks round between their tap and the arrow, in seconds (D-225). Nobody waits for that in the list, or from outside the car, where one sees all that is round it (D-232). */
const looksRound = 2.6;

class OnRoad extends Driving<RoadDrive> {
  constructor({ event }: RoadTask, { seed, help, list }: RideOrders) {
    super(new RoadDrive(event, { seed, help, looksFor: list ? 0 : looksRound }));
  }
  get decides(): Decided | undefined {
    const { decides, event } = this.drive;
    return decides ? { decides: event } : undefined;
  }
  tap(side: Side, outside: boolean): void {
    this.drive.tap(side, outside);
  }
  brake(down: boolean): void {
    this.drive.brake(down);
  }
  letDrive(choice?: ListChoice): void {
    const chosen = roadChoicesIn(this.drive.event).find((one) => one.choice === choice);
    this.drive.letDrive(chosen?.manner ?? {});
  }
  ending(by: Ending['by']): Ending {
    return { by, judged: this.drive.judge() };
  }
}

export class Ride implements Goes {
  /** The drive, by the kind of its place. */
  readonly on: InRing | OnRoad;
  private readonly tell: (state: RideState) => void;
  private orders: RideOrders;
  private goes = false;
  private tapped = 0;
  private decided = false;
  private ending: Ending | undefined;
  /** What it said last. */
  private said = '';
  private shows: { readonly again: Again; at: number } | undefined;

  constructor(orders: RideOrders, tell: (state: RideState) => void) {
    const { task } = orders;
    this.on = isOnRoad(task) ? new OnRoad(task, orders) : new InRing(task, orders);
    this.tell = tell;
    this.orders = orders;
    if (orders.list) this.on.letDrive();
    this.follow(orders);
  }

  get drive(): Drive | RoadDrive {
    return this.on.drive;
  }

  get live(): boolean {
    return !this.orders.list && this.drive.ended === undefined;
  }

  get over(): boolean {
    return this.drive.ended !== undefined;
  }

  follow(orders: RideOrders | FilmRun, outside = false): void {
    if (orders.film !== undefined) return;
    this.orders = orders;
    const { drive, on } = this;
    for (const side of orders.taps.slice(this.tapped)) on.tap(side, outside);
    this.tapped = orders.taps.length;
    drive.press(orders.pressed);
    on.brake(orders.brakes);
    this.goes ||= orders.pressed;
    if (orders.chosen !== undefined && !this.decided) {
      this.decided = true;
      on.letDrive(orders.chosen);
    }
    const { again } = orders;
    if (again?.run !== this.shows?.again.run) {
      this.shows = again && { again, at: orders.list ? again.at : Math.max(0, again.at - before) };
    }
    this.say();
  }

  get works(): boolean {
    const { drive, on } = this;
    return (
      this.orders.list && drive.ended === undefined && (this.decided || on.decides === undefined)
    );
  }

  get moves(): boolean {
    const { shows, drive, orders } = this;
    if (shows !== undefined) return shows.at < this.until(shows.again);
    return !orders.list && this.goes && drive.ended === undefined;
  }

  advance(seconds: number): void {
    const { drive, shows } = this;
    if (this.works) this.workOut();
    else if (shows !== undefined) {
      const pace = shows.at < shows.again.at - thereFrom ? paces.first : paces.there;
      shows.at = Math.min(this.until(shows.again), shows.at + seconds * pace);
    } else if (this.moves) drive.step(seconds);
    this.say();
  }

  /** Works out a part of the list, for no longer than a picture may take. */
  private workOut(): void {
    const more = () => this.works;
    const from = performance.now();
    while (more() && performance.now() - from < while_) {
      for (let count = 0; more() && count < 10; count += 1) this.drive.step(step);
    }
  }

  /** When the seconds round a remark are over. In the list they are one picture of it. */
  private until({ at }: Again): number {
    return Math.min(this.drive.seconds, this.orders.list ? at : at + after);
  }

  /** The time of the seconds that the learner sees again, or undefined while the picture shows the drive as it is now. */
  get at(): number | undefined {
    return this.shows?.at;
  }

  /** The ID of the road user with a mark over it: whom the teacher speaks of, or whom the remark is about. */
  get marked(): string | undefined {
    const { shows, drive } = this;
    if (shows === undefined) return drive.marks;
    return shows.at > shows.again.at - markedFrom ? shows.again.who : undefined;
  }

  /** Tells what the drive has come to, when it is something new. */
  private say(): void {
    if (this.works) return;
    const { drive, orders, on } = this;
    const { line, signal, ended } = drive;
    if (ended !== undefined) this.ending ??= on.ending(ended);
    const decision = orders.list && !this.decided ? on.decides : undefined;
    const state: RideState = {
      run: orders.run,
      line,
      signal,
      ...(decision !== undefined && { decision }),
      ...(this.ending !== undefined && { ending: this.ending }),
    };
    const said = JSON.stringify(state);
    if (said === this.said) return;
    this.said = said;
    this.tell(state);
  }
}
