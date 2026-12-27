// Somebody on a country road who drives past the learner, and past whoever the
// learner is behind: out to the lane of those who come towards, by them, and
// back to the right as soon as there is room (3 kap. 36 and 37 §§).
import { comeOver, type RoadDriver } from './driver.ts';
import { laneAt, wholeAt, type Lane, type Road } from './road.ts';

/** For how long its arrow shows before it goes out, in seconds. */
const shows = 1.1;
/**
 * Nobody goes out who meets somebody within so many seconds. Whoever is out,
 * and is not past when somebody is that near, goes back behind the learner.
 */
const meets = { begins: 15, givesUp: 6.5 };

/** Who drives past, and from where along the road on, in metres. Whoever begins in the left lane is out already. */
export interface Passes {
  readonly who: RoadDriver;
  readonly from: number;
}

/** What it has to know of the others there. */
interface There {
  readonly road: Road;
  /** Whether nobody ahead of it has shown that they go to the left themselves (3 kap. 32 §). */
  readonly mayBegin: boolean;
  /** Whether it is ahead of the learner. */
  readonly isAhead: boolean;
  /** How long it is until it meets the next one who comes towards, in seconds. */
  readonly meetsIn: number;
  readonly hasRoom: (lane: Lane) => boolean;
}

export class Passer {
  readonly who: RoadDriver;
  /** Whether it has driven past, and is in the right lane again or on its way there. */
  private isPast = false;
  /** Whether it goes back behind the learner, because somebody comes before it is past. */
  givesUp = false;
  private readonly from: number;
  /** For how long its arrow has shown, in seconds. */
  private shown = 0;

  constructor({ who, from }: Passes) {
    this.who = who;
    this.from = from;
  }

  /** Whether it shows that it drives past, or does it: from then on nobody ahead of it may begin to (3 kap. 32 §). */
  get hasBegun(): boolean {
    const { who } = this;
    return !this.isPast && (who.lane.id === 'left' || who.signal === 'left');
  }

  /** Lets it go out, and back. */
  step(seconds: number, { road, mayBegin, isAhead, meetsIn, hasRoom }: There): void {
    const { who, from } = this;
    const { lane, s } = who;
    if (who.change !== undefined) return;
    if (lane.id === 'right') this.givesUp = false;
    if (this.isPast) {
      who.signal = 'straight';
    } else if (lane.id === 'left') {
      who.signal = 'straight';
      this.givesUp ||= !isAhead && meetsIn < meets.givesUp;
      const right = laneAt(road, 'right', s);
      if (right === undefined || !(isAhead || this.givesUp) || !hasRoom(right)) return;
      this.isPast = isAhead;
      this.shown = 0;
      who.signal = 'right';
      comeOver(who, right);
    } else if (who.signal === 'left') {
      this.shown += seconds;
      if (this.shown >= shows) comeOver(who, laneAt(road, 'left', s)!);
    } else if (mayBegin && s > from && meetsIn > meets.begins) {
      const { left } = lane.beside;
      if (left !== undefined && wholeAt(left, s) === undefined) who.signal = 'left';
    }
  }
}
