// A drive in the app (S36): what the app says of it goes in, and what the app
// shows of it comes out. The scene lets it go on with each picture that it
// draws, in the web view where the engine runs fast (ADR-013). When the phone
// cannot draw the scene, the app lets it go on itself (SWR-APP-372).
import {
  choicesIn,
  Drive,
  type Choice,
  type Decision,
  type Help,
  type Judged,
  type Line,
  type Road,
  type RoundaboutPlace,
  type Shot,
  type TrafficKind,
  type Turn,
} from '@teoriproffs/simulator';

/** The seconds round a remark, which the learner sees again (SWR-APP-431). */
export interface Again {
  /** Goes up by one each time that they play. */
  readonly run: number;
  /** When it was, in seconds from the start of the drive, and the ID of the road user that it is about. */
  readonly at: number;
  readonly who?: string | undefined;
}

/** All that the app says of a drive. */
export interface RideOrders {
  /** Goes up by one for each drive. */
  readonly run: number;
  readonly to: Road;
  readonly traffic: TrafficKind;
  readonly seed: number;
  readonly help: Help;
  /** Whether the learner holds the pedal. The time begins when they first do (SWR-APP-419). */
  readonly pressed: boolean;
  /** Every tap on an arrow in this drive, from the first. */
  readonly taps: readonly Exclude<Turn, 'straight'>[];
  /** The drive stops where the learner has to decide, and goes on as they choose, and nothing moves (SWR-APP-435). */
  readonly list: boolean;
  readonly chosen?: Choice | undefined;
  readonly again?: Again | undefined;
}

/** How a drive ended, and what the teacher saw. */
export interface Ending {
  readonly by: 'out' | 'stopped';
  readonly judged: readonly Judged[];
  /** The number of the road by which the learner drove out. */
  readonly took: number;
  /** How many times the learner drove past the road that the teacher asked for. */
  readonly laps: number;
  /** For how long the car stood in the ring without a reason, in whole seconds. */
  readonly stoodFor: number;
}

/** What a drive has come to. */
export interface RideState {
  /** Which drive it is, by its run. */
  readonly run: number;
  readonly line: Line;
  readonly signal: Turn;
  /** What the learner has to decide, while the drive waits for a choice from the list. */
  readonly decision?: Decision;
  readonly ending?: Ending;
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

export class Ride {
  readonly drive: Drive;
  private readonly tell: (state: RideState) => void;
  private orders: RideOrders;
  private goes = false;
  private tapped = 0;
  private decided = false;
  private ending: Ending | undefined;
  /** What it said last. */
  private said = '';
  private shows: { readonly again: Again; at: number } | undefined;

  constructor(place: RoundaboutPlace, orders: RideOrders, tell: (state: RideState) => void) {
    const { to, traffic, seed, help, list } = orders;
    this.drive = new Drive({ place, to, traffic }, { seed, help });
    this.tell = tell;
    this.orders = orders;
    // Up to where the learner decides, somebody drives who waits at the line.
    if (list) this.drive.letDrive({ dreams: Infinity });
    this.follow(orders);
  }

  /** Takes in what the app says now. */
  follow(orders: RideOrders): void {
    this.orders = orders;
    const { drive } = this;
    for (const turn of orders.taps.slice(this.tapped)) drive.tap(turn);
    this.tapped = orders.taps.length;
    drive.press(orders.pressed);
    this.goes ||= orders.pressed;
    const chosen = choicesIn(orders).find(({ choice }) => choice === orders.chosen);
    if (chosen !== undefined && !this.decided) {
      this.decided = true;
      drive.letDrive(chosen.manner);
    }
    const { again } = orders;
    if (again?.run !== this.shows?.again.run) {
      this.shows = again && { again, at: orders.list ? again.at : Math.max(0, again.at - before) };
    }
    this.say();
  }

  /** Whether the list has more to work out before there is something new to see. */
  get works(): boolean {
    const { drive } = this;
    return (
      this.orders.list &&
      drive.ended === undefined &&
      (this.decided || drive.decision === undefined)
    );
  }

  /** Whether the next picture is another one than this. */
  get moves(): boolean {
    const { shows, drive, orders } = this;
    if (shows !== undefined) return shows.at < this.until(shows.again);
    return !orders.list && this.goes && drive.ended === undefined;
  }

  /** Lets time pass, in seconds. */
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

  /** Where everyone is in the picture now. */
  get shot(): Shot {
    return this.shows === undefined ? this.drive.now() : this.drive.shotAt(this.shows.at);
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
    const { drive, orders } = this;
    const { line, signal, ended, decision } = drive;
    if (ended !== undefined) {
      this.ending ??= {
        by: ended,
        judged: drive.judge(),
        took: drive.took,
        laps: drive.laps,
        stoodFor: drive.stoodFor,
      };
    }
    const state: RideState = {
      run: orders.run,
      line,
      signal,
      ...(orders.list && !this.decided && decision !== undefined && { decision }),
      ...(this.ending !== undefined && { ending: this.ending }),
    };
    const said = JSON.stringify(state);
    if (said === this.said) return;
    this.said = said;
    this.tell(state);
  }
}
