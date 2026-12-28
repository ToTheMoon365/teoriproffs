// What the film of an introduction on a road is made of: when everything happens
// in its drive, from which its steps get their times, and the pieces of the
// road that it shows. The scripts themselves lie with their roads.
import type { RoadDrive, RoadShot } from './drive.ts';
import { noseOf, tailOf, type RoadDriver } from './driver.ts';
import type { RoadEvent } from './events.ts';
import { laneAt, type Along, type LaneId } from './road.ts';

/** When what a step is about happens in a drive, in its seconds. */
export interface Happens {
  /** When each arrow came on, when each change of lanes began, and when it was over, in their order. */
  readonly arrows: readonly number[];
  readonly comes: readonly number[];
  readonly over: readonly number[];
  /** The same for whom the drive is about, who comes over once at most. */
  readonly theirs: { readonly comes: number; readonly over: number };
  /** When the car and whom the drive is about come beside each other, and when they no longer are. */
  readonly beside: number;
  readonly past: number;
  /** When the car comes to a place along the road, in metres. */
  readonly at: (s: number) => number;
  /** When something is so for the first time, from a time on. */
  readonly first: (holds: (shot: RoadShot) => boolean, after?: number) => number;
}

/** A piece of a lane that a film shows: the gap that somebody comes into, the lane of the exit, where one brakes, or the distance to who is ahead. */
export interface FilmRoom {
  /** From when until when it is there, in seconds of the drive. */
  readonly from: number;
  readonly until: number;
  /** Where along the road it is at a time, in metres. */
  readonly at: (seconds: number) => { readonly from: number; readonly to: number };
  /** How far to the left of the right lane its middle is, by the metres along the road. */
  readonly aside: Along;
}

/** What is driven in an introduction. */
export interface Script {
  /** Which traffic comes. */
  readonly event: RoadEvent;
  readonly seed: number;
  /** Where the car is when the film begins, in metres along the road, when that is not where the drive does. */
  readonly begins?: number;
  /** For how long everyone has driven already where the drive of a learner begins, in seconds, so that one sees what comes in time. */
  readonly before?: number;
  /** Where the car begins and how fast it goes there, in km/h, when that is not where a learner does. */
  readonly starts?: { readonly s: number; readonly kmh?: number };
  /** The first deer runs when the car is this near, in metres, when that is nearer than in a drive. */
  readonly deerAt?: number;
  /** For how long somebody looks round before each arrow, in seconds, and before the one with which the car comes back, when that is not as long. */
  readonly looks?: number;
  readonly looksBack?: number;
  /** How softly the car brakes before a bend, a sign or a railway, in m/s². */
  readonly eases?: number;
  /** How far behind who is ahead the car stays, in seconds, where the film speaks of the distance. */
  readonly follows?: number;
  /** The arrow comes on so much farther on, in metres, and so does the room for who comes on a slip road (RoadManner). */
  readonly late?: number;
  /** The car comes over from this place on and not before, so that the arrow shows in good time, in metres along the road. */
  readonly comesFrom?: number;
  /** For how long everyone drives on after the end of the drive, in seconds. */
  readonly goesOn?: number;
  /** From when until when the car keeps as far to the right in its lane as it can, in seconds of the drive. */
  readonly keepsRight?: (when: Happens) => readonly [from: number, until: number];
  /** When each step after the first one begins, and when the last one ends, in seconds of the drive. */
  readonly times: (when: Happens) => readonly number[];
  readonly rooms: (drive: RoadDrive, when: Happens) => readonly FilmRoom[];
}

/** The last step begins so long before the car comes over, in seconds, so that one sees all of it. */
export const sees = 1;
/** Where nobody is ahead of who comes in, or behind, the gap goes on for so many metres. */
const open = { ahead: 60, behind: 30 };

/** Where the nose and the tail of somebody are at a time, in metres along the road. */
export function ends(
  drive: RoadDrive,
  who: number,
  seconds: number,
): { nose: number; tail: number } {
  const { front, rear } = drive.movers[who]!.size;
  const { at } = drive.shotAt(seconds).moments[who]!;
  return { nose: at + front, tail: at - rear };
}

/** The distance from the learner's car to somebody ahead of it. */
export const distanceTo = (
  drive: RoadDrive,
  who: number,
  [from, until]: readonly [from: number, until: number],
): FilmRoom => ({
  from,
  until,
  at: (seconds) => ({ from: ends(drive, 0, seconds).nose, to: ends(drive, who, seconds).tail }),
  aside: () => 0,
});

/** The gap in a lane that somebody comes into: between those who are around it there when the drive is over. */
export function roomFor(
  drive: RoadDrive,
  who: number,
  lane: LaneId,
  [from, until]: readonly [from: number, until: number],
): FilmRoom {
  const { movers, road } = drive;
  const own = movers[who]!;
  const others = movers.filter((one) => one !== own && one.lane.id === lane);
  const nearest = (ones: readonly RoadDriver[]): number | undefined => {
    const [one] = [...ones].sort((a, b) => Math.abs(a.s - own.s) - Math.abs(b.s - own.s));
    return one && movers.indexOf(one);
  };
  const ahead = nearest(others.filter((one) => tailOf(one) > noseOf(own)));
  const behind = nearest(others.filter((one) => noseOf(one) < tailOf(own)));
  return {
    from,
    until,
    at: (seconds) => {
      const { nose, tail } = ends(drive, who, seconds);
      const least = behind === undefined ? -Infinity : ends(drive, behind, seconds).nose;
      const most = ahead === undefined ? Infinity : ends(drive, ahead, seconds).tail;
      return { from: Math.max(least, tail - open.behind), to: Math.min(most, nose + open.ahead) };
    },
    aside: (s) => laneAt(road, lane, s)?.middle(s) ?? 0,
  };
}
