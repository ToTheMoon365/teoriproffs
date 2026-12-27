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
  | 'overRails'
  | 'passTractor'
  | 'passCyclist'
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
  | 'tightMeeting'
  | 'tookYouBack'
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
};
const own: Readonly<Partial<Record<RoadEvent, RoadSaying>>> = {
  passTwo: 'passLorries',
  cyclist: 'passCyclist',
};

/** What the teacher asks for when a drive begins. */
export const asksForOnRoad = (event: RoadEvent): RoadLine => ({
  says: own[event] ?? tasks[asksIn(event)],
  tone: 'task',
});

/** Whether a line matters more than another one, so that it is said at once. */
export const mattersMore = (one: RoadLine, other: RoadLine): boolean =>
  tones.indexOf(one.tone) > tones.indexOf(other.tone);
