// The film of an introduction in the scene (S36, SWR-APP-461, SWR-APP-469):
// somebody drives by the rules in the learner's place, step by step. The app
// says how long each step has to last so that one can read it or hear it, and
// the film goes so slowly there. From one step to the next its pace changes
// softly, so that nothing jerks.
import {
  clamp,
  CrossingFilm,
  isInCrossing,
  isInRing,
  RingFilm,
  RoadFilm,
  type CrossingDrive,
  type Drive,
  type Introduction,
  type RoadDrive,
} from '@teoriproffs/simulator';

import type { Marked } from '../introduction';
import type { FilmRun, Goes, RideOrders, RideState } from '../ride';

/** All that the app says of a film. */
export interface FilmOrders {
  readonly shows: Introduction;
  /** For how long each step has to last at least, in seconds. */
  readonly lasts: readonly number[];
  /** Goes up by one each time that the learner goes to a step, and which one it is. */
  readonly jumps: number;
  readonly step: number;
  /** Whether time goes on. */
  readonly plays: boolean;
  /** The names of what the scene shows, and of what the eyes go to. */
  readonly marks: Readonly<Record<Marked, string>>;
}

/** Where a film is. */
export interface FilmState {
  /** How many times the learner had gone to a step. */
  readonly jumps: number;
  readonly step: number;
  /** For how long each step lasts, in seconds. */
  readonly lasts: readonly number[];
  /** Whether the last step is over. */
  readonly over: boolean;
}

/** Which part of a step its still picture shows, in the list (SYS-194). */
const stillAt = 0.6;

/** How much of its own pace the film has left when it stops, and when it begins. */
const ends = 0.1;

/** A curve from one number to another, in a share of the time, which begins and ends as steeply as it is told. */
function curve(
  [from, to]: readonly [number, number],
  [begins, stops]: readonly [number, number],
  share: number,
): number {
  const [two, three] = [share ** 2, share ** 3];
  return (
    from * (2 * three - 3 * two + 1) +
    begins * (three - 2 * two + share) +
    to * (3 * two - 2 * three) +
    stops * (three - two)
  );
}

type AnyFilm = RoadFilm | RingFilm | CrossingFilm;
function filmOf(shows: Introduction): AnyFilm {
  if (isInCrossing(shows)) return new CrossingFilm(shows);
  return isInRing(shows) ? new RingFilm(shows) : new RoadFilm(shows);
}

export class Film implements Goes {
  readonly live = true;
  readonly works = false;
  readonly marked = undefined;
  readonly film: AnyFilm;
  readonly shows: Introduction;
  readonly marks: FilmOrders['marks'];
  /** For how long each step lasts, and when each one begins, in seconds of the film. */
  readonly lasts: readonly number[];
  readonly starts: readonly number[];
  /** How fast the drive goes where one step meets the next, in its seconds for each second of the film. */
  private readonly paces: readonly number[];
  private readonly tell: (state: RideState) => void;
  private orders: FilmRun;
  private time = 0;
  private jumped = 0;
  private said = '';

  constructor(orders: FilmRun, tell: (state: RideState) => void) {
    const film = filmOf(orders.film.shows);
    this.film = film;
    this.shows = orders.film.shows;
    this.marks = orders.film.marks;
    this.tell = tell;
    this.orders = orders;
    // No step goes faster than one drives.
    this.lasts = film.steps.map(({ from, to }, index) =>
      Math.max(orders.film.lasts[index] ?? 0, to - from),
    );
    const { lasts } = this;
    this.starts = lasts.map((_, index) => lasts.slice(0, index).reduce((sum, one) => sum + one, 0));
    const pace = film.steps.map(({ from, to }, index) => (to - from) / lasts[index]!);
    this.paces = [
      pace[0]!,
      ...pace.slice(1).map((one, index) => (one + pace[index]!) / 2),
      pace.at(-1)! * ends,
    ];
    this.follow(orders);
  }

  get drive(): Drive | RoadDrive | CrossingDrive {
    return this.film.drive;
  }

  /** How long the whole film is, in seconds. */
  private get whole(): number {
    return this.starts.at(-1)! + this.lasts.at(-1)!;
  }

  /** The step that shows now, and for how long it has, in seconds. */
  get step(): number {
    return Math.max(0, this.starts.filter((start) => this.time >= start).length - 1);
  }
  get into(): number {
    return this.time - this.starts[this.step]!;
  }

  get over(): boolean {
    return this.time >= this.whole;
  }

  get moves(): boolean {
    const { film, list } = this.orders;
    return film.plays && !list && !this.over;
  }

  /** Where in its drive the film is, in seconds. */
  get at(): number {
    const { step, into, paces } = this;
    const { from, to } = this.film.steps[step]!;
    const lasts = this.lasts[step]!;
    const share = clamp(into / lasts, 0, 1);
    return curve([from, to], [paces[step]! * lasts, paces[step + 1]! * lasts], share);
  }

  follow(orders: RideOrders | FilmRun): void {
    if (orders.film === undefined) return;
    this.orders = orders;
    const { jumps, step } = orders.film;
    if (jumps !== this.jumped) {
      this.jumped = jumps;
      this.time = this.starts[step] ?? this.whole;
    }
    // In the list each step is one picture of it.
    if (orders.list) this.time = this.starts[step]! + this.lasts[step]! * stillAt;
    this.say();
  }

  advance(seconds: number): void {
    if (this.moves) this.time = Math.min(this.whole, this.time + seconds);
    this.say();
  }

  /** Tells where the film is, when it has come to something new. */
  private say(): void {
    const { orders, jumped: jumps, step, lasts, over } = this;
    const state: RideState = {
      run: orders.run,
      signal: 'straight',
      film: { jumps, step, lasts, over },
    };
    const said = JSON.stringify(state);
    if (said === this.said) return;
    this.said = said;
    this.tell(state);
  }
}
