// What the teacher beside the learner says in a drive on a road. It is data,
// and the app has the words.
import { tones, type Tone } from '../teacher.ts';

import { asksIn, type Asks, type RoadEvent } from './events.ts';

export type RoadSaying =
  /** What it asks for on a motorway. */
  | 'joinMotorway'
  | 'takeNextExit'
  | 'passLorry'
  | 'passLorries'
  | 'changeLeft'
  | 'stayInLane'
  /** What it asks for on a country road. */
  | 'followRoad'
  | 'intoVillage'
  | 'outOfVillage'
  | 'slowTractor'
  | 'overRails'
  | 'passTractor'
  | 'passCyclist'
  | 'passCar'
  | 'turnLeftThere'
  /** A word in time. */
  | 'gas'
  | 'pickGap'
  | 'signalLeft'
  | 'signalRight'
  | 'waitBeside'
  | 'waitFaster'
  | 'freeLeft'
  | 'backRight'
  | 'notYet'
  | 'brakeNow'
  | 'easeOff'
  | 'makeRoom'
  | 'laneEnds'
  | 'missedMotorwayExit'
  | 'slowForBend'
  | 'slowForVillage'
  | 'longerGap'
  | 'waitForMeeting'
  | 'freeToPass'
  | 'wholeLine'
  /** Behind somebody slow: the line is whole soon, it is whole now, somebody behind drives past already, and who is ahead turns left. */
  | 'waitForLine'
  | 'waitOnLine'
  | 'waitForPasser'
  | 'waitForTurn'
  /** Before a left turn: slow down for it, look behind the lorry that comes, turn when it is free, or drive on with a queue behind. */
  | 'slowForTurn'
  | 'lookBehindLorry'
  | 'freeToTurn'
  | 'driveOnWithQueue'
  /** While somebody drives past the learner, and when they are past. */
  | 'letPast'
  | 'speedAgain'
  | 'stopForLights'
  | 'lookForTrain'
  | 'stopForTrain'
  | 'rollToLine'
  | 'waitForLights'
  | 'waitForTrain'
  | 'waitForRoom'
  | 'freeToGo'
  | 'brakeForDeer'
  | 'moreDeer'
  /** Out of a village: faster only from the sign on. */
  | 'waitForSign'
  | 'fasterNow'
  /** Past somebody who walks: slow down, and drive past slowly when there is no time to go out. */
  | 'slowForWalker'
  | 'slowPast'
  /** With a queue behind: into the lay-by, stop there, and wait until all of them are past. */
  | 'driveAside'
  | 'stopAside'
  | 'waitForQueue'
  /** A good word. */
  | 'goodGap'
  | 'goodBack'
  | 'goodRoom'
  | 'goodDistance'
  | 'goodBend'
  | 'goodSign'
  | 'goodStop'
  | 'goodLook'
  | 'goodBrake'
  | 'goodLet'
  | 'goodWait'
  | 'goodTurn'
  | 'goodFlow'
  | 'goodUntilSign'
  | 'goodAside'
  /** What it says at once. */
  | 'driveOn'
  | 'passOn'
  | 'tooSlow'
  | 'tooClose'
  | 'cutInClose'
  | 'noReason'
  | 'hadToSlow'
  | 'hadToBrake'
  | 'heldBack'
  | 'heldForMeeting'
  | 'heldForLine'
  | 'heldForPasser'
  | 'heldForTurn'
  | 'spedUp'
  | 'tightMeeting'
  | 'tookYouBack'
  | 'tooFastToTurn'
  | 'closeToWalker'
  | 'stopsQueue'
  | 'holdsUpQueue'
  | 'layByEnds'
  | 'brakesHard'
  | 'brakesInBend'
  | 'tooFastInBend'
  | 'tooFastToStop'
  | 'tooFastForDeer'
  | 'stillRed'
  | 'noRoomThere'
  | 'stop';

export interface RoadLine {
  readonly says: RoadSaying;
  readonly tone: Tone;
  /** The control that the words are about. */
  readonly about?: 'pedal' | 'brake' | 'signal';
  /** The ID of the road user that the words are about. */
  readonly who?: string;
}

const tasks: Readonly<Record<Asks, RoadSaying>> = {
  on: 'joinMotorway',
  off: 'takeNextExit',
  pass: 'passLorry',
  over: 'changeLeft',
  along: 'stayInLane',
  follow: 'followRoad',
  village: 'intoVillage',
  rails: 'overRails',
  overtake: 'passTractor',
  turn: 'turnLeftThere',
};
const own: Readonly<Partial<Record<RoadEvent, RoadSaying>>> = {
  passTwo: 'passLorries',
  cyclist: 'passCyclist',
  slowCar: 'passCar',
  shortGap: 'passCar',
  wholeLine: 'passCar',
  passedFirst: 'passCar',
  outOfVillage: 'outOfVillage',
  queueBehind: 'slowTractor',
};

/** What the teacher asks for when a drive begins. */
export const asksForOnRoad = (event: RoadEvent): RoadLine => ({
  says: own[event] ?? tasks[asksIn(event)],
  tone: 'task',
});

/** Whether a line matters more than another one, so that it is said at once. */
export const mattersMore = (one: RoadLine, other: RoadLine): boolean =>
  tones.indexOf(one.tone) > tones.indexOf(other.tone);
