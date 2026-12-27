// What happens in each film of an introduction to a crossing: who comes from
// where and how fast, who walks there, and when each step begins
// (SWR-APP-477, SWR-APP-469).
import type { CrossingIntroduction } from './introductions.ts';
import { quarters, type Colour, type Road, type RoadUser, type Signs } from './scene.ts';
import type { Spot, WalkerPlan } from './walkers.ts';

/** Somebody who comes to the crossing. */
export interface Comer extends RoadUser {
  readonly colour?: Colour;
  /** How far its nose is from its line when the film begins, in metres, and how fast it drives, in m/s. */
  readonly before: number;
  readonly speed: number;
}

/** The learner's own way through the crossing, in metres before the line and in m/s. */
export interface Own {
  readonly to: Road;
  readonly before: number;
  readonly speed: number;
  /** From how far before its line it drives slowly, and how fast then. */
  readonly slow: { readonly from: number; readonly speed: number };
  /** How far to the left it keeps in its lane before it turns, in metres. */
  readonly keeps?: number;
  /** How far before the line it shows where it turns. */
  readonly shows?: number;
  /** For how long it stands at its line at least, to look both ways, in seconds. */
  readonly stays?: number;
}

export interface Script {
  readonly signs: Signs;
  /** Whether there is a crossing for those who walk on each of its roads. */
  readonly walks: boolean;
  readonly own: Own;
  readonly others: readonly Comer[];
  readonly walkers: readonly WalkerPlan[];
  /** When each step but the first begins, and when the last one ends, in seconds of the drive. */
  readonly times: (when: Happens) => readonly number[];
}

/** When everything happens to the learner's car, in seconds. */
export interface Happens {
  /** When its nose is so many metres before its line. */
  readonly before: (metres: number) => number;
  /** When it has come to its line and stands there, and when it drives on. Who has nobody to wait for never stands. */
  readonly stands: number;
  readonly goes: number;
  /** When its nose is so many metres past its line. */
  readonly past: (metres: number) => number;
}

const mainRoad = {
  along: { south: 'B4', north: 'B4', east: 'B1', west: 'B1' },
  cross: { south: 'B1', north: 'B1', east: 'B4', west: 'B4' },
  stop: { south: 'B2', north: 'B2', east: 'B4', west: 'B4' },
} as const satisfies Record<string, Signs>;

/** How far from the middle of a road one walks on its pavements, how far out somebody comes from or goes to, where a corner begins, and where one walks over a road, in metres. */
const [beside, far, corner, over] = [5.2, 64, 9.8, 12];
/** Which side of a road leads round the corner to the next one: 1 is to the right of who drives in there. */
const sideTo = (from: Road, to: Road): 1 | -1 => (quarters(from, to) === 1 ? 1 : -1);
/** On the pavement of one road, round the corner and away along the next one. */
function round(from: Road, to: Road): Spot[] {
  const side = sideTo(from, to) * beside;
  return [
    [from, far, side],
    [from, corner, side],
    [to, corner, -side],
    [to, far, -side],
  ];
}
/** On the pavement of one road, round the corner, over the next one and away on its other side. */
function walksOver(from: Road, to: Road): Pick<WalkerPlan, 'goes' | 'over'> {
  const side = sideTo(from, to);
  return {
    goes: [
      ...round(from, to).slice(0, 3),
      [to, over, -side * beside],
      [to, over, side * beside],
      [to, far, side * beside],
    ],
    over: { road: to, from: side === 1 ? -1 : 1 },
  };
}

/**
 * Everyone drives as fast as one does in a street, and the film shows it at that
 * pace (SWR-APP-469). So each step has as much to drive as it takes to hear
 * its words: a way to the crossing that is long enough, and traffic for as long
 * as the learner's car stands there.
 */
export const scripts: Readonly<Record<CrossingIntroduction, Script>> = {
  // One comes from the right and drives first. The one from the left has the learner to its right, and waits.
  yieldToRight: {
    signs: {},
    walks: false,
    own: { to: 'north', before: 60, speed: 8.6, slow: { from: 17, speed: 4.6 }, stays: 3 },
    others: [
      { id: 'taxi', kind: 'taxi', from: 'east', to: 'west', before: 128, speed: 8.2 },
      { id: 'red', kind: 'car', colour: 'red', from: 'west', to: 'east', before: 130, speed: 8 },
    ],
    walkers: [
      { id: 'woman', looks: 'woman', goes: round('north', 'west'), at: 40 },
      { id: 'man', looks: 'man', goes: round('south', 'east'), at: 34 },
    ],
    times: ({ before, past, stands, goes }) => [
      before(31),
      before(8),
      stands + 2.2,
      goes - 0.3,
      past(20),
    ],
  },
  // Three on the main road drive first, from both sides.
  giveWay: {
    signs: mainRoad.cross,
    walks: true,
    own: { to: 'north', before: 62, speed: 9, slow: { from: 15, speed: 4.6 }, stays: 11.1 },
    others: [
      { id: 'truck', kind: 'truck', from: 'west', to: 'east', before: 106, speed: 10.5 },
      {
        id: 'white',
        kind: 'car',
        colour: 'white',
        from: 'west',
        to: 'east',
        before: 172,
        speed: 11.5,
      },
      {
        id: 'silver',
        kind: 'car',
        colour: 'silver',
        from: 'east',
        to: 'west',
        before: 200,
        speed: 11.5,
      },
    ],
    walkers: [
      // Somebody walks over the road behind the car, which has left room for them.
      { id: 'woman', looks: 'woman', ...walksOver('east', 'south'), steps: 12.6 },
      { id: 'man', looks: 'man', goes: round('north', 'west'), at: 30 },
    ],
    times: ({ before, past, stands, goes }) => [
      before(27.5),
      before(4),
      stands + 3,
      goes - 0.3,
      past(20),
    ],
  },
  // It stands still at the line, also before anybody comes, and drives on when both sides are free.
  stopAtLine: {
    signs: mainRoad.stop,
    walks: true,
    own: { to: 'north', before: 62, speed: 9, slow: { from: 15, speed: 4.6 }, stays: 7.6 },
    others: [
      {
        id: 'white',
        kind: 'car',
        colour: 'white',
        from: 'west',
        to: 'east',
        before: 133,
        speed: 11.5,
      },
      { id: 'taxi', kind: 'taxi', from: 'east', to: 'west', before: 163, speed: 11.5 },
    ],
    walkers: [
      { id: 'man', looks: 'man', ...walksOver('west', 'north'), steps: 11 },
      { id: 'woman', looks: 'woman', goes: round('south', 'east'), at: 34 },
    ],
    times: ({ before, past, stands, goes }) => [before(27.5), stands + 0.4, goes - 0.3, past(20)],
  },
  // The learner drives first, and sees that the others slow down and wait.
  onMainRoad: {
    signs: mainRoad.along,
    walks: true,
    own: { to: 'north', before: 96, speed: 10.5, slow: { from: 30, speed: 9 } },
    others: [
      { id: 'taxi', kind: 'taxi', from: 'east', to: 'west', before: 62, speed: 8 },
      { id: 'green', kind: 'car', colour: 'green', from: 'west', to: 'east', before: 74, speed: 8 },
    ],
    walkers: [
      { id: 'man', looks: 'man', goes: round('south', 'west'), at: 40 },
      { id: 'woman', looks: 'woman', goes: round('north', 'east'), at: 22 },
      { id: 'child', looks: 'child', goes: round('north', 'east'), at: 21.6, beside: 0.6 },
    ],
    times: ({ before, past }) => [before(59), before(20), past(16), past(54)],
  },
  // Two come towards the learner, and there is no room between them.
  turnLeft: {
    signs: {},
    walks: true,
    own: {
      to: 'west',
      before: 96,
      speed: 7.6,
      slow: { from: 17, speed: 4.6 },
      keeps: 0.34,
      shows: 30,
    },
    others: [
      { id: 'truck', kind: 'truck', from: 'north', to: 'south', before: 122, speed: 8.4 },
      {
        id: 'red',
        kind: 'car',
        colour: 'red',
        from: 'north',
        to: 'south',
        before: 148,
        speed: 8.4,
      },
      { id: 'taxi', kind: 'taxi', from: 'north', to: 'south', before: 176, speed: 8.4 },
    ],
    walkers: [
      { id: 'woman', looks: 'woman', ...walksOver('south', 'west'), steps: 17 },
      { id: 'man', looks: 'man', goes: round('east', 'north'), at: 30 },
    ],
    times: ({ before, past, stands, goes }) => [
      before(30),
      before(7),
      stands + 2.4,
      goes - 0.3,
      past(20),
    ],
  },
  // Somebody cycles ahead, straight on. The learner stays behind, and turns when the bike has gone by.
  turnRight: {
    signs: {},
    walks: true,
    own: {
      to: 'east',
      before: 96,
      speed: 7.6,
      slow: { from: 18, speed: 3.6 },
      keeps: -0.35,
      shows: 30,
    },
    others: [{ id: 'bike', kind: 'bike', from: 'south', to: 'north', before: 56, speed: 4.6 }],
    walkers: [
      { id: 'woman', looks: 'woman', ...walksOver('south', 'east'), steps: 17 },
      { id: 'child', looks: 'child', ...walksOver('south', 'east'), steps: 17.3, beside: -0.6 },
      { id: 'man', looks: 'man', goes: round('north', 'west'), at: 30 },
    ],
    times: ({ before, past, goes }) => [before(30), before(6), goes - 0.3, past(27)],
  },
  // Two walk over from the right, and one more from the left. The learner waits for all of them.
  letWalk: {
    signs: {},
    walks: true,
    own: { to: 'north', before: 92, speed: 8.4, slow: { from: 26, speed: 4.8 } },
    others: [],
    walkers: [
      { id: 'woman', looks: 'woman', ...walksOver('east', 'south'), steps: 10.6 },
      { id: 'child', looks: 'child', ...walksOver('east', 'south'), steps: 10.9, beside: 0.6 },
      { id: 'man', looks: 'man', ...walksOver('west', 'south'), steps: 12 },
    ],
    times: ({ before, past, goes }) => [before(46), before(17), goes - 0.3, past(20)],
  },
};
