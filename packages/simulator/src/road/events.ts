// What can happen in a drive on a road. Each event is a situation of its own:
// where the drive begins, what the teacher asks for, and what the learner has
// to decide there.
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

/**
 * - `ahead` and `closeBehind`: a car ahead that slows down and turns off, and
 *   somebody who drives close behind while one ahead slows down;
 * - `bend`: a sharp bend with a sign before it;
 * - `tractor` and `cyclist`: somebody slow ahead, while others come towards;
 * - `village`: into a village with its lower speed;
 * - `barriers`, `queueAtRails` and `openRails`: over a railway, where the
 *   lights turn red, where a queue stands just behind the rails, and where
 *   there are no lights and no barriers;
 * - `deer`: a deer runs over the road, and there may be more of them;
 * - `slowCar`, `wholeLine`, `shortGap` and `passedFirst`: a slow car ahead, on a
 *   long straight where nobody comes, before a bend with a whole line, where
 *   others come with a gap between them that is too short, and where somebody
 *   behind has begun to drive past already;
 * - `overtaken`: somebody behind drives past the learner;
 * - `turnsLeft`: a slow car ahead that turns left;
 * - `leftFree`, `leftClose`, `leftMeets`, `leftQueue`, `leftHidden` and
 *   `leftPassed`: the learner turns left off the road, with nobody near, with
 *   somebody close behind, with others who come towards, with a queue behind
 *   and no gap between those who come towards, with a car behind a lorry that
 *   comes towards, and with somebody from behind who drives past already;
 * - `outOfVillage`: out of a village, where one waits with the speed for a sign;
 * - `redLight` and `barriersRise`: over a railway where a red light blinks and
 *   no train is seen, and over one whose barriers are on their way up;
 * - `walker`: somebody walks along the road, towards the learner;
 * - `queueBehind`: the learner is the slow one, and a queue grows behind.
 */
export const countryEvents = [
  'ahead',
  'closeBehind',
  'bend',
  'tractor',
  'cyclist',
  'village',
  'barriers',
  'queueAtRails',
  'openRails',
  'deer',
  'slowCar',
  'wholeLine',
  'overtaken',
  'shortGap',
  'passedFirst',
  'turnsLeft',
  'leftFree',
  'leftClose',
  'leftMeets',
  'leftQueue',
  'leftHidden',
  'leftPassed',
  'outOfVillage',
  'redLight',
  'barriersRise',
  'walker',
  'queueBehind',
] as const;
export type CountryEvent = (typeof countryEvents)[number];

/** The drives in which the learner turns left off the country road. */
export const leftTurns = [
  'leftFree',
  'leftClose',
  'leftMeets',
  'leftQueue',
  'leftHidden',
  'leftPassed',
] as const satisfies readonly CountryEvent[];
export type LeftTurn = (typeof leftTurns)[number];
export const isLeftTurn = (event: RoadEvent): event is LeftTurn =>
  leftTurns.some((one) => one === event);

export type RoadEvent = MotorwayEvent | CountryEvent;
export const isOnCountryRoad = (event: RoadEvent): event is CountryEvent =>
  countryEvents.some((one) => one === event);

/**
 * What the teacher asks for: on to the motorway, off it, past somebody, over to
 * the left lane, or only to drive on; and on a country road to follow it, into
 * the village or out of it, over the railway, past somebody slow when it is
 * free, and off it to the left when one can.
 */
export type Asks =
  'on' | 'off' | 'pass' | 'over' | 'along' | 'follow' | 'village' | 'rails' | 'overtake' | 'turn';

const asked: Readonly<Record<RoadEvent, Asks>> = {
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
  ahead: 'follow',
  closeBehind: 'follow',
  bend: 'follow',
  deer: 'follow',
  overtaken: 'follow',
  turnsLeft: 'follow',
  tractor: 'overtake',
  cyclist: 'overtake',
  slowCar: 'overtake',
  shortGap: 'overtake',
  wholeLine: 'overtake',
  passedFirst: 'overtake',
  village: 'village',
  barriers: 'rails',
  queueAtRails: 'rails',
  openRails: 'rails',
  leftFree: 'turn',
  leftClose: 'turn',
  leftMeets: 'turn',
  leftQueue: 'turn',
  leftHidden: 'turn',
  leftPassed: 'turn',
  outOfVillage: 'village',
  redLight: 'rails',
  barriersRise: 'rails',
  walker: 'follow',
  queueBehind: 'follow',
};
export const asksIn = (event: RoadEvent): Asks => asked[event];

/** Where the learner's car is when a drive begins, and how fast it goes there, in km/h. */
export interface Start {
  readonly lane: LaneId;
  readonly s: number;
  readonly kmh: number;
  /** How fast the car may go at most, whatever the road allows, in km/h. */
  readonly most?: number;
  /** How fast the gas makes the car although less is allowed, in km/h. Everywhere else the pedal keeps to the limit by itself. */
  readonly gasTo?: number;
}

const onMotorway: Readonly<Record<'on' | 'off' | 'pass' | 'over' | 'along', Start>> = {
  on: { lane: 'on', s: 380, kmh: 70 },
  off: { lane: 'right', s: 1390, kmh: 108 },
  pass: { lane: 'right', s: 600, kmh: 104 },
  over: { lane: 'right', s: 960, kmh: 84 },
  along: { lane: 'right', s: 284, kmh: 108 },
};

const at = (s: number, kmh = 78): Start => ({ lane: 'right', s, kmh });
const starts: Readonly<Record<RoadEvent, Start>> = {
  on: onMotorway.on,
  onInRow: onMotorway.on,
  onByLorry: onMotorway.on,
  onShort: { ...onMotorway.on, s: 2204 },
  off: onMotorway.off,
  offByLorry: onMotorway.off,
  offQueue: onMotorway.off,
  pass: onMotorway.pass,
  // Whoever drives past two is beside the first of them already.
  passTwo: { lane: 'left', s: 600, kmh: 108 },
  fastBehind: onMotorway.over,
  blindSpot: onMotorway.over,
  letIn: onMotorway.along,
  letInFull: onMotorway.along,
  ahead: at(110),
  closeBehind: at(110, 70),
  bend: at(560),
  tractor: at(915),
  cyclist: at(960),
  barriers: at(1590),
  queueAtRails: at(1590),
  deer: at(1975),
  openRails: at(2300),
  village: at(2650),
  slowCar: at(915),
  shortGap: at(915),
  passedFirst: at(915),
  wholeLine: at(610, 60),
  // Out of the bend, where the learner wants to speed up too.
  overtaken: at(912, 50),
  turnsLeft: at(215),
  // Long enough before the side road to look in the mirror, to signal and to brake softly.
  leftFree: at(215),
  leftClose: at(215),
  leftMeets: at(215),
  leftQueue: at(215),
  leftHidden: at(215),
  leftPassed: at(215),
  // In the village, where one sees its last houses and the sign behind them.
  outOfVillage: { ...at(3092, 48), gasTo: 80 },
  redLight: at(2300),
  barriersRise: at(1590),
  walker: at(985),
  // A car that is made into a tractor goes at most 30 km/h (4 kap. 20 § TF), and keeps to the edge (3 kap. 7 §).
  queueBehind: { lane: 'edge', s: 1384, kmh: 29, most: 30 },
};
export const startIn = (event: RoadEvent): Start => starts[event];
