// What can happen in a drive on the motorway. Each event is a situation of its
// own: where the drive begins, what the teacher asks for, and what the learner
// has to decide there.
import type { LaneId } from './road.ts';

/**
 * - `on`, `onInRow`, `onByLorry` and `onShort`: on to the motorway, where the
 *   lane beside is free, where cars come in a row with one gap that is long
 *   enough, where a lorry is beside, and where the acceleration lane is short;
 * - `off`, `offByLorry` and `offQueue`: off by the next exit, with nothing
 *   special, with a slow lorry just before it, and with a queue in it;
 * - `pass` and `passTwo`: past a slow lorry and back to the right, and past two
 *   that drive near each other;
 * - `fastBehind` and `blindSpot`: over to the left lane, where one comes fast
 *   from behind, and where one is beside the car, where no mirror shows it;
 * - `letIn` and `letInFull`: somebody comes on the slip road beside the
 *   learner, with the left lane free and with the left lane full.
 */
export const motorwayEvents = [
  'on',
  'onInRow',
  'onByLorry',
  'onShort',
  'off',
  'offByLorry',
  'offQueue',
  'pass',
  'passTwo',
  'fastBehind',
  'blindSpot',
  'letIn',
  'letInFull',
] as const;
export type MotorwayEvent = (typeof motorwayEvents)[number];

/** What the teacher asks for: on to the motorway, off it, past somebody, over to the left lane, or only to drive on. */
export type Asks = 'on' | 'off' | 'pass' | 'over' | 'along';

const asked: Readonly<Record<MotorwayEvent, Asks>> = {
  on: 'on',
  onInRow: 'on',
  onByLorry: 'on',
  onShort: 'on',
  off: 'off',
  offByLorry: 'off',
  offQueue: 'off',
  pass: 'pass',
  passTwo: 'pass',
  fastBehind: 'over',
  blindSpot: 'over',
  letIn: 'along',
  letInFull: 'along',
};
export const asksIn = (event: MotorwayEvent): Asks => asked[event];

/** Where the learner's car is when a drive begins, and how fast it goes there, in km/h. */
export interface Start {
  readonly lane: LaneId;
  readonly s: number;
  readonly kmh: number;
}

const starts: Readonly<Record<Asks, Start>> = {
  on: { lane: 'on', s: 380, kmh: 70 },
  off: { lane: 'right', s: 1390, kmh: 108 },
  pass: { lane: 'right', s: 600, kmh: 104 },
  over: { lane: 'right', s: 960, kmh: 84 },
  along: { lane: 'right', s: 284, kmh: 108 },
};

export function startIn(event: MotorwayEvent): Start {
  const start = starts[asksIn(event)];
  if (event === 'onShort') return { ...start, s: 2204 };
  // Whoever drives past two is beside the first of them already.
  return event === 'passTwo' ? { lane: 'left', s: 600, kmh: 108 } : start;
}
