// What one does at each kind of place, step by step as one drives there
// (EP-024). It is the knowledge on the page of a moment, so each step has its
// provision, whose wording was read at its source (D-230). A step without one
// is advice. One looks before one signals, and signals before one moves (D-225).
import type { ParseKeys } from 'i18next';

import type { Law } from './lessons';
import type { Met } from './signs';

type StepId =
  Extract<ParseKeys, `driving.steps.${string}.title`> extends `driving.steps.${infer Id}.title`
    ? Id
    : never;

export interface Step {
  readonly id: StepId;
  readonly law: Law;
  readonly sections: readonly string[];
}

const by =
  (law: Law) =>
  (id: StepId, ...sections: readonly string[]): Step => ({ id, law, sections });
const step = by('traffic');
const sign = by('signs');

const looksRight = step('looksRight', '3 kap. 26 §', '3 kap. 65 §');
const changesLane = step('changesLane', '3 kap. 43 §', '3 kap. 65 §');
const outOfRing = [step('ringOut', '3 kap. 65 §'), step('ringLeave', '3 kap. 61 §')] as const;
const intoStreet = step('intoStreet', '3 kap. 61 §');
const showsIt = step('showsIt', '3 kap. 5 §');
const calmBrake = step('calmBrake', '3 kap. 16 §');

export const stepsAt: Readonly<Record<Met, readonly Step[]>> = {
  ring: [step('ringSlow', '3 kap. 15 §'), step('ringWait', '3 kap. 22 §'), ...outOfRing],
  ringTwo: [
    step('ringLane', '3 kap. 25 §'),
    step('ringWaitTwo', '3 kap. 22 §'),
    changesLane,
    ...outOfRing,
  ],
  ringSmall: [
    step('ringSlow', '3 kap. 15 §'),
    step('ringSame', '3 kap. 22 §'),
    step('ringSoon', '3 kap. 65 §'),
    step('ringLeave', '3 kap. 61 §'),
  ],
  rightHand: [
    step('noSign', '3 kap. 18 §'),
    step('crossSlow', '3 kap. 15 §'),
    showsIt,
    step('crossClear', '3 kap. 20 §'),
  ],
  tRight: [
    step('teeBoth', '3 kap. 18 §'),
    step('teeEnds', '3 kap. 18 §'),
    step('teeYard', '3 kap. 21 §'),
    showsIt,
  ],
  giveWay: [
    step('waySlow', '3 kap. 5 §'),
    sign('wayLook', '2 kap. 6 §'),
    step('wayStop', '3 kap. 5 §'),
    step('wayGo', '3 kap. 5 §'),
  ],
  stop: [
    step('stopLine', '3 kap. 19 §'),
    step('stopNoLine', '3 kap. 19 §'),
    step('stopGo', '3 kap. 19 §', '3 kap. 5 §'),
  ],
  signals: [
    sign('yellow', '3 kap. 6 §'),
    step('red', '3 kap. 19 §'),
    step('green', '3 kap. 60 §'),
    step('lightsTurn', '3 kap. 60 §'),
  ],
  mainRoad: [
    step('mainFirst', '3 kap. 21 §'),
    step('mainCare', '3 kap. 14 §'),
    step('mainPark', '3 kap. 55 §'),
    sign('mainEnds', '2 kap. 6 §'),
  ],
  right: [
    looksRight,
    step('rightEdge', '3 kap. 26 §'),
    step('waitBefore', '3 kap. 20 §'),
    intoStreet,
    step('signalOff', '3 kap. 65 §'),
  ],
  left: [
    step('looksLeft', '3 kap. 26 §', '3 kap. 65 §'),
    step('leftMiddle', '3 kap. 26 §'),
    step('waitLeft', '3 kap. 20 §'),
    step('leftWait', '3 kap. 24 §'),
    intoStreet,
  ],
  joins: [
    step('joinSpeed', '3 kap. 23 §'),
    step('looksLeft', '3 kap. 43 §', '3 kap. 65 §'),
    step('joinIn', '3 kap. 23 §'),
    step('distance', '3 kap. 2 §'),
  ],
  changesLane: [
    step('laneLine', '3 kap. 9 §'),
    step('looksLeft', '3 kap. 43 §', '3 kap. 65 §'),
    step('laneFree', '3 kap. 43 §', '3 kap. 66 §'),
    step('laneOff', '3 kap. 65 §'),
    step('laneBack', '3 kap. 37 §', '3 kap. 7 §'),
  ],
  motorway: [
    step('laneRight', '3 kap. 7 §'),
    changesLane,
    step('neverStop', '9 kap. 1 §'),
    step('most110', '9 kap. 1 §'),
  ],
  motorwayEnds: [
    sign('endSign', '2 kap. 12 §'),
    step('endSlow', '3 kap. 17 §'),
    step('leaveSlow'),
    step('endMeet', '9 kap. 1 §', '3 kap. 15 §'),
  ],
  leaves: [
    step('leaveLane', '3 kap. 23 §'),
    step('looksRight', '3 kap. 43 §', '3 kap. 65 §'),
    step('leaveIn', '3 kap. 23 §'),
    step('leaveSlow'),
  ],
  walkers: [
    step('walkSlow', '3 kap. 15 §'),
    step('walkWait', '3 kap. 61 §'),
    step('walkPass', '3 kap. 40 §'),
    step('walkFree', '3 kap. 62 §'),
  ],
  cyclists: [
    sign('bikeWhich', '2 kap. 6 §'),
    step('bikePass', '3 kap. 61 §'),
    step('bikeOver', '3 kap. 61 a §'),
    step('bikeTurn', '3 kap. 61 §'),
  ],
  rail: [
    step('railSlow', '2 kap. 7 §'),
    step('railStop', '2 kap. 7 §'),
    step('railFree', '2 kap. 7 §'),
  ],
  busStop: [
    step('busOut', '3 kap. 45 §'),
    step('busStands', '3 kap. 15 §'),
    step('busFree', '3 kap. 54 §'),
  ],
  hump: [step('humpSlow', '3 kap. 14 §'), calmBrake, step('humpOver')],
  camera: [step('cameraAll', '3 kap. 17 §'), calmBrake, sign('cameraSign', '2 kap. 12 §')],
  park: [
    step('parkWait', '3 kap. 21 §'),
    step('parkWalk'),
    step('parkLook', '3 kap. 43 §', '3 kap. 65 §'),
  ],
};

/** The signs that stand at a place or before it, by their codes, the most important first. */
export const signsAt: Readonly<Record<Met, readonly string[]>> = {
  // The sign of giving way stands under the one of the roundabout (TSFS 2019:74, 5 kap. 8 §).
  ring: ['d3', 'b1'],
  ringTwo: ['d3', 'b1'],
  ringSmall: ['d3', 'b1'],
  // No sign tells that the right-hand rule holds, but this one warns of such a crossroads.
  rightHand: ['a28'],
  tRight: ['a28'],
  giveWay: ['b1'],
  stop: ['b2'],
  signals: ['a22'],
  mainRoad: ['b4', 'b5'],
  right: [],
  left: [],
  changesLane: [],
  joins: ['e1'],
  motorway: ['e1', 'e2'],
  motorwayEnds: ['e2'],
  leaves: ['f7'],
  walkers: ['b3', 'a13'],
  cyclists: ['b8', 'a16'],
  rail: ['a39', 'a35', 'a36'],
  busStop: ['e22'],
  hump: ['a9'],
  camera: ['e24'],
  park: ['e19'],
};
