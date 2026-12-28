// The learner drives a place of the round again (EP-024): the car comes there
// as fast as it did, and the one pedal brakes it. Before a crossroads or a
// roundabout somebody may come, on a street that was too fast a ball rolls
// out, and at a stop sign the wheels have to stand still. Nothing here draws,
// so that a test can drive it.
import type { AgainEnd, AgainNow, AgainState } from '../../../driving/film/film';
import type { FilmStop } from '../../../driving/film/scene';

import type { Track } from './track';

/** What the learner drives again: all but a hard brake, of which nobody knows why. */
export type AgainStop = Exclude<FilmStop, { kind: 'braked' }>;

const metres = {
  /** How far the front of the car is from its middle. */
  front: 2.1,
  /** How far before the crossroads the car begins, and before the place where they drove too fast. */
  before: 74,
  beforeFast: 22,
  /** How far before the middle of a crossroads the other road begins. */
  edge: 5,
  /** How much further than one sees whoever comes the car is when they set off, and how far they have to go then. */
  sooner: 20,
  theirs: 30,
  /** How far past the way of the car they are out of it, and from how near they are in it. */
  gone: 5,
  near: 22,
  /** Within how many metres before the line the wheels have to stand still. */
  atLine: 4,
  /** From where a ball may roll out, over how many metres, and how much further away than the car needs at the limit. */
  ball: { from: 40, over: 34, spare: 3.5 },
} as const;

const paces = {
  /** How hard the car brakes when the pedal is held, in metres a second each second, and after how many seconds. */
  brakes: 5.2,
  foot: 0.28,
  /** How fast it rolls on by itself from standing, in metres a second, and how much faster it gets in a second. */
  rolls: 4.2,
  pulls: 1.7,
  /** The slowest and the fastest that somebody else comes, and how fast they drive over. */
  theirs: [4.5, 8.4],
  over: 6.6,
  /** How fast it comes to a stop sign. The phone knows only the slowest that it rolled there. */
  toLine: 10,
  /** Slower than this the wheels stand still. */
  stands: 0.25,
} as const;
/** How soon the learner hears how it went: at once, or when one has seen the two cars before each other. Then for how long the car goes on, and how long one looks for somebody, in seconds. */
const says = { soon: 0.25, still: 0.6, goesOn: 2.6, looks: 0.8 } as const;

/** How far a car goes before it stands still on a dry road, in metres, with a second before the foot brakes. */
export const needs = (speed: number): number => speed + speed ** 2 / (2 * 0.6 * 9.81);
const kmh = (speed: number): number => Math.round(speed * 3.6);

export class Again {
  /** Where the middle of the car is on the track, in metres, and how fast it goes, in metres a second. */
  car: number;
  speed: number;
  /** Where somebody else is on their way, in metres, or nothing while nobody comes. */
  other: number | undefined;
  /** Where the ball is on the track, and for how long it has rolled. */
  ball: { readonly at: number; seconds: number } | undefined;
  brakes = false;
  /** Whether time stands still, because the car could not stop. */
  still = false;
  private readonly stop: AgainStop;
  private readonly tries: number;
  /** Where the sign of the place stands, in metres on the track. */
  readonly sign: number;
  /** The place before which the car has to be able to stop. For a street it is nowhere. */
  private readonly edge: number;
  private readonly own: number;
  private readonly comes: { readonly meets: number; readonly long: number } | undefined;
  private readonly rolls: number;
  private foot = 0;
  private end: AgainEnd | undefined;
  /** For how long it is decided how it went, in seconds. */
  private since = 0;
  /** How fast the car was where one sees whoever comes, or when the ball rolled out. */
  private saw: number | undefined;
  private reacted: number | undefined;
  /** How near the edge the car stood still. */
  private stood: number | undefined;
  /** What the learner has to know now, and for how long they have seen the other road, in seconds. */
  private now: Exclude<AgainNow, 'over'> = 'comes';
  private sees = 0;

  /**
   * `meets` is where the way of somebody else meets that of the car, in metres on
   * their way, and `luck` from 0 to 1 is what the learner cannot know before:
   * whether anybody comes, and where the ball rolls out.
   */
  constructor(
    stop: AgainStop,
    track: Track,
    { tries, luck }: { readonly tries: number; readonly luck: number },
    other?: { readonly meets: number; readonly long: number },
  ) {
    this.stop = stop;
    this.tries = tries;
    this.own = stop.kind === 'rolled' ? paces.toLine : Math.max(stop.speed / 3.6, paces.rolls);
    this.speed = this.own;
    const place =
      stop.kind === 'couldNotStop' ? stop.from : stop.kind === 'rolled' ? stop.line : stop.along;
    const there = track.on(stop.way, place);
    this.edge = stop.kind === 'fast' ? Infinity : there - metres.edge;
    const before = stop.kind === 'fast' ? metres.beforeFast : metres.edge + metres.before;
    this.car = Math.max(there - before, 0);
    this.sign = stop.kind === 'fast' ? this.car + metres.front + 16 : this.edge + 0.8;
    // The first time somebody always comes, and later the learner cannot know.
    this.comes = tries === 1 || luck < 0.6 ? other : undefined;
    this.rolls = this.car + metres.front + metres.ball.from + metres.ball.over * luck;
  }

  /** The front of the car, in metres on the track. */
  get front(): number {
    return this.car + metres.front;
  }

  /** How much of what the car needs to stop is free, in metres. All of it is once one has seen that nobody comes. */
  get free(): number {
    if (this.stop.kind === 'fast') return this.stop.calm.needs;
    return this.now === 'free' ? Infinity : Math.max(this.edge - this.front, 0);
  }

  /** Whether the car is through the crossroads, where nothing has to be free any more. */
  get isOver(): boolean {
    return this.front > this.edge + 0.6;
  }

  state(): AgainState {
    const { tries, end } = this;
    const isTold = end !== undefined && this.since >= (this.still ? says.still : says.soon);
    return isTold ? { tries, now: 'over', end } : { tries, now: this.now };
  }

  step(seconds: number, brakes: boolean): void {
    if (this.end !== undefined) {
      this.since += seconds;
      if (this.still || this.since > says.goesOn) return;
      // Through the crossroads the car rolls on by itself, whatever the foot does.
      this.drives(seconds, this.stop.kind === 'fast');
      this.passes(seconds);
      return;
    }
    if (brakes && !this.brakes && this.ball !== undefined) this.reacted ??= this.ball.seconds;
    this.brakes = brakes;
    this.drives(seconds, brakes);
    this.passes(seconds);
    if (this.stop.kind === 'fast') this.street(this.stop, seconds);
    else this.crossing(this.stop, seconds);
  }

  /** Moves the car: the pedal brakes it, and without it it rolls on. */
  private drives(seconds: number, brakes: boolean): void {
    this.foot = brakes ? Math.min(this.foot + seconds / paces.foot, 1) : 0;
    const before = this.speed;
    if (brakes) this.speed = Math.max(before - paces.brakes * this.foot * seconds, 0);
    else {
      const to = this.isOver ? this.own : paces.rolls;
      if (before < to) this.speed = Math.min(before + paces.pulls * seconds, to);
    }
    if (this.speed < paces.stands && brakes) this.speed = 0;
    this.car += ((before + this.speed) / 2) * seconds;
  }

  /** Moves whoever else is there. They come as the car does until they are near, and then they drive over. */
  private passes(seconds: number): void {
    if (this.ball !== undefined) this.ball.seconds += seconds;
    const { comes } = this;
    if (comes === undefined || this.still) return;
    const away = this.edge - this.front;
    if (this.other === undefined) {
      if (away < this.view + metres.sooner) this.other = Math.max(comes.meets - metres.theirs, 0);
      return;
    }
    const [slow, fast] = paces.theirs;
    const isNear = away < 4 || this.other > comes.meets - 13;
    const pace = isNear ? paces.over : Math.min(Math.max(this.speed, slow), fast);
    this.other = Math.min(this.other + pace * seconds, comes.long);
  }

  /** From how far before the edge one sees who comes, in metres. */
  private get view(): number {
    return this.stop.kind === 'couldNotStop' ? this.stop.sees - metres.edge : 11;
  }

  /** From how far before the way of the car somebody else is, or nothing when nobody comes any more, in metres. */
  private get theirs(): number | undefined {
    const { comes, other } = this;
    if (comes === undefined || other === undefined) return undefined;
    return other < comes.meets + metres.gone ? comes.meets - other : undefined;
  }

  private crossing(stop: Exclude<AgainStop, { kind: 'fast' }>, seconds: number): void {
    const away = this.edge - this.front;
    const { theirs } = this;
    if (away <= this.view) {
      this.saw ??= this.speed;
      this.sees += seconds;
    }
    if (this.speed === 0 && away >= -0.6) this.stood = Math.min(this.stood ?? Infinity, away);
    this.now = this.words(stop, away);
    if (away > -0.6) return;
    const speed = kmh(this.saw ?? this.speed);
    const came = { speed, needs: Math.round(needs(speed / 3.6)), room: Math.round(this.view) };
    if (stop.kind === 'rolled' && (this.stood ?? Infinity) > metres.atLine) {
      this.ends({ kind: 'rolled', speed: Math.max(kmh(this.speed), 1) }, true);
    } else if (theirs !== undefined && theirs < metres.near) {
      this.ends({ kind: 'late', ...came }, true);
    } else if (stop.kind === 'rolled') this.ends({ kind: 'stood' });
    else if (this.comes !== undefined) {
      const { stood } = this;
      this.ends({ kind: 'waited', speed, ...(stood !== undefined && { room: Math.round(stood) }) });
    } else {
      const isCalm = came.needs <= this.view + 1 || this.stood !== undefined;
      this.ends({ kind: isCalm ? 'calm' : 'lucky', ...came });
    }
  }

  private street(stop: Extract<AgainStop, { kind: 'fast' }>, seconds: number): void {
    const { ball, front } = this;
    if (ball === undefined) {
      if (front < this.rolls) return;
      this.now = 'sees';
      this.saw = this.speed;
      this.ball = { at: front + stop.calm.needs + metres.ball.spare, seconds };
      // Whose foot is on the brake already did not have to react.
      if (this.brakes) this.reacted = 0;
      return;
    }
    const speed = kmh(this.saw ?? this.speed);
    const room = ball.at - 0.7 - front;
    if (room <= 0) this.ends({ kind: 'hit', speed, still: Math.max(kmh(this.speed), 1) }, true);
    else if (this.speed === 0) {
      const { reacted = 0 } = this;
      this.ends({
        kind: 'stopped',
        speed,
        room: Math.max(Math.round(room), 1),
        ...(reacted > 0 && { reacted: Math.round(reacted * 10) / 10 }),
      });
    }
  }

  private ends(end: AgainEnd, still = false): void {
    this.end = end;
    this.still = still;
  }

  /** What the learner has to know so many metres before the crossroads. */
  private words({ kind }: AgainStop, away: number): Exclude<AgainNow, 'over'> {
    if (kind === 'rolled') return (this.stood ?? Infinity) <= metres.atLine ? 'free' : 'comes';
    if (away > this.view) return 'comes';
    if (this.theirs !== undefined) return this.speed === 0 ? 'waits' : 'sees';
    // One looks before one drives on, and who came too fast has no time to.
    const isCalm = needs(this.saw ?? 0) <= this.view + 1 || this.stood !== undefined;
    return isCalm && this.sees > says.looks ? 'free' : 'sees';
  }
}
