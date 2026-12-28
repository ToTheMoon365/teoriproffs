// The list in place of the pedals on a road (SYS-182, SYS-193). The drive stops
// where a driver has to decide something, and each choice is a way to drive on
// from there. The same traffic and the same teacher then say how it went.
import type { RoadEvent } from './events.ts';
import type { RoadManner } from './stand-in.ts';

/** What one can do there, by the names that the texts know it by. */
export type RoadChoice =
  /** On to the motorway: with its speed, at once although one is slow, or to the end of the lane. */
  | 'withSpeed'
  | 'slowly'
  | 'toTheEnd'
  /** Into a gap that is long enough, at once without a look, or on beside the lorry. */
  | 'fitsIn'
  | 'atOnce'
  | 'stayBeside'
  /** Off the motorway: brake in the lane of the exit, already before it, or come over late. */
  | 'brakeInExit'
  | 'brakeBefore'
  | 'overLate'
  /** Stay behind the lorry, or drive past it first. */
  | 'behindLorry'
  | 'passFirst'
  /** Ease off for the queue in time, or first when one is near. */
  | 'easeOffEarly'
  | 'brakeLate'
  /** Past the lorry and back, past it and stay in the left lane, close up behind it first, or on beside it. */
  | 'passAndBack'
  | 'passAndStay'
  | 'closeFirst'
  | 'passSlowly'
  /** Over to the left lane when it is free, or brake for who comes there. */
  | 'whenFree'
  | 'brakeForThem'
  /** Make room for who comes, hold the speed, or brake hard. */
  | 'makeRoom'
  | 'holdSpeed'
  | 'brakeHard'
  /** For somebody ahead who slows down: ease off at once, or up closer to them. */
  | 'easeOffNow'
  | 'longerGap'
  | 'closeUp'
  /** For a bend or a sign: slow down before it, or when one is there. */
  | 'slowBeforeBend'
  | 'brakeInBend'
  | 'slowBeforeSign'
  | 'slowAfterSign'
  | 'brakeAtSign'
  /** Past somebody slow: when nobody comes towards, at once, or close up behind them first. */
  | 'passWhenFree'
  | 'passNow'
  | 'closeUpFirst'
  /** With a bend ahead: past them when it is over. With somebody behind who has begun: after them. Behind who turns left: stay there. */
  | 'passAfterBend'
  | 'letThemFirst'
  | 'stayBehind'
  /** While somebody drives past: let them, or speed up. */
  | 'letThemPast'
  | 'speedUp'
  /** Over a railway: stop at the line, hurry over, or go while the barriers rise. */
  | 'stopAtLine'
  | 'hurryOver'
  | 'goWhileRising'
  /** Where a red light blinks: wait until it is dark, or stop and go when no train is seen. While the barriers rise: wait until they stand still, or go when they are nearly up. */
  | 'waitForDark'
  | 'goWithoutTrain'
  | 'waitUntilUp'
  | 'goNearlyUp'
  /** With a queue behind the rails: wait before them, follow over, or go when the queue moves. */
  | 'waitBeforeRails'
  | 'followOver'
  | 'goWhenItMoves'
  /** Without lights: slow down and look, or slow down late. */
  | 'slowAndLook'
  | 'slowLate'
  /** For a deer: brake and wait for more of them, or brake and drive on at once. */
  | 'brakeAndWait'
  | 'brakeAndGo'
  /** Before a left turn: signal, slow down and turn; signal early and brake softly; or signal late. */
  | 'signalAndTurn'
  | 'signalEarly'
  | 'signalLate'
  /** With others who come towards: turn before them, or wait at the middle of the road; and with a car behind a lorry turn right after the lorry, or wait until one sees. */
  | 'turnBefore'
  | 'waitInMiddle'
  | 'turnBehindLorry'
  | 'waitToSee'
  /** With a queue behind: stop and wait for a gap, or drive on. With somebody who drives past: turn at once, or let them go first. */
  | 'stopAndWait'
  | 'driveOnPast'
  | 'turnNow'
  | 'letThemBy'
  /** Out of a village: drive faster from the sign on, when one sees it, or when the houses end. */
  | 'waitForSign'
  | 'fasterInSight'
  | 'fasterAfterHouses'
  /** Past somebody who walks along the road: slow down and give them room. */
  | 'slowAndRoom'
  /** As the slow one: drive aside for the queue, stay ahead of it, or stop on the road. */
  | 'driveAside'
  | 'stayAhead'
  | 'stopOnRoad';

/** How somebody drives who does it. */
export interface RoadChoosable {
  readonly choice: RoadChoice;
  readonly manner: RoadManner;
}

/** By the rules. */
const right: RoadManner = {};
const toTheEnd: RoadChoosable = { choice: 'toTheEnd', manner: { keepsLane: true } };
const slowly: RoadChoosable = { choice: 'slowly', manner: { most: 66 } };
const atOnce: RoadChoosable = { choice: 'atOnce', manner: { blind: true } };
const fitsIn: RoadChoosable = { choice: 'fitsIn', manner: right };
const withSpeed: RoadChoosable = { choice: 'withSpeed', manner: right };
const brakeBefore: RoadChoosable = { choice: 'brakeBefore', manner: { brakesEarly: true } };
const makeRoom: readonly RoadChoosable[] = [
  { choice: 'holdSpeed', manner: { blocks: true } },
  { choice: 'makeRoom', manner: right },
  { choice: 'brakeHard', manner: { brakesHard: true } },
];

const holdSpeed: RoadChoosable = { choice: 'holdSpeed', manner: { holds: true } };
const brakeHard: RoadChoosable = { choice: 'brakeHard', manner: { brakesHard: true } };
const passWhenFree: RoadChoosable = { choice: 'passWhenFree', manner: right };
const passNow: RoadChoosable = { choice: 'passNow', manner: { blind: true } };
const closeUpFirst: RoadChoosable = { choice: 'closeUpFirst', manner: { closeFirst: true } };
const passAndStay: RoadChoosable = { choice: 'passAndStay', manner: { staysLeft: true } };

const signalLate: RoadChoosable = { choice: 'signalLate', manner: { late: 42 } };
const turnBefore: RoadChoosable = { choice: 'turnBefore', manner: { blind: true } };

const choices: Readonly<Record<RoadEvent, readonly RoadChoosable[]>> = {
  on: [slowly, withSpeed, toTheEnd],
  onInRow: [atOnce, toTheEnd, fitsIn],
  onByLorry: [fitsIn, slowly, { choice: 'stayBeside', manner: { most: 85, keepsLane: true } }],
  onShort: [withSpeed, toTheEnd, slowly],
  off: [
    brakeBefore,
    { choice: 'brakeInExit', manner: right },
    { choice: 'overLate', manner: { late: 150 } },
  ],
  offByLorry: [
    { choice: 'passFirst', manner: { passesFirst: true } },
    { choice: 'behindLorry', manner: right },
    brakeBefore,
  ],
  offQueue: [
    { choice: 'easeOffEarly', manner: right },
    { choice: 'brakeLate', manner: { fastOut: true } },
    brakeBefore,
  ],
  pass: [
    { choice: 'closeFirst', manner: { closeFirst: true } },
    passAndStay,
    { choice: 'passAndBack', manner: right },
  ],
  passTwo: [
    { choice: 'passAndBack', manner: right },
    { choice: 'passSlowly', manner: { most: 86 } },
    passAndStay,
  ],
  fastBehind: [
    atOnce,
    { choice: 'whenFree', manner: right },
    { choice: 'brakeForThem', manner: { brakesHard: true } },
  ],
  blindSpot: [
    { choice: 'whenFree', manner: right },
    { choice: 'brakeForThem', manner: { brakesHard: true } },
    atOnce,
  ],
  letIn: makeRoom,
  letInFull: makeRoom,
  ahead: [holdSpeed, { choice: 'easeOffNow', manner: right }, brakeHard],
  closeBehind: [
    { choice: 'closeUp', manner: { closeFirst: true } },
    brakeHard,
    { choice: 'longerGap', manner: right },
  ],
  bend: [
    { choice: 'slowBeforeBend', manner: right },
    { choice: 'brakeInBend', manner: { slowsThere: true } },
    holdSpeed,
  ],
  village: [
    { choice: 'slowAfterSign', manner: { slowsThere: true } },
    { choice: 'slowBeforeSign', manner: right },
    { choice: 'brakeAtSign', manner: { brakesHard: true } },
  ],
  tractor: [passNow, closeUpFirst, passWhenFree],
  cyclist: [closeUpFirst, passWhenFree, passNow],
  barriers: [
    { choice: 'hurryOver', manner: { holds: true } },
    { choice: 'stopAtLine', manner: right },
    { choice: 'goWhileRising', manner: { goesEarly: true } },
  ],
  queueAtRails: [
    { choice: 'followOver', manner: { noRoom: true } },
    { choice: 'goWhenItMoves', manner: { goesEarly: true } },
    { choice: 'waitBeforeRails', manner: right },
  ],
  openRails: [
    { choice: 'slowAndLook', manner: right },
    holdSpeed,
    { choice: 'slowLate', manner: { slowsThere: true } },
  ],
  deer: [
    { choice: 'brakeAndGo', manner: { goesEarly: true } },
    holdSpeed,
    { choice: 'brakeAndWait', manner: right },
  ],
  slowCar: [closeUpFirst, passAndStay, { choice: 'passAndBack', manner: right }],
  shortGap: [passWhenFree, passNow, closeUpFirst],
  wholeLine: [passNow, { choice: 'passAfterBend', manner: right }, closeUpFirst],
  overtaken: [
    { choice: 'speedUp', manner: { goesEarly: true } },
    { choice: 'letThemPast', manner: right },
    brakeHard,
  ],
  passedFirst: [closeUpFirst, passNow, { choice: 'letThemFirst', manner: right }],
  turnsLeft: [{ choice: 'stayBehind', manner: right }, passNow, holdSpeed],
  leftFree: [signalLate, { choice: 'signalAndTurn', manner: right }, holdSpeed],
  leftClose: [{ choice: 'signalEarly', manner: right }, brakeHard, signalLate],
  leftMeets: [turnBefore, signalLate, { choice: 'waitInMiddle', manner: right }],
  leftQueue: [
    { choice: 'stopAndWait', manner: { stops: true } },
    { choice: 'driveOnPast', manner: right },
    { choice: 'turnNow', manner: { blind: true } },
  ],
  leftHidden: [
    { choice: 'waitToSee', manner: right },
    { choice: 'turnBehindLorry', manner: { goesEarly: true } },
    turnBefore,
  ],
  leftPassed: [
    { choice: 'turnNow', manner: { blind: true } },
    holdSpeed,
    { choice: 'letThemBy', manner: right },
  ],
  outOfVillage: [
    { choice: 'fasterInSight', manner: { fasterFrom: 92 } },
    { choice: 'waitForSign', manner: right },
    { choice: 'fasterAfterHouses', manner: { fasterFrom: 34 } },
  ],
  redLight: [
    { choice: 'waitForDark', manner: right },
    { choice: 'goWithoutTrain', manner: { goesEarly: true } },
    { choice: 'hurryOver', manner: { holds: true } },
  ],
  barriersRise: [
    { choice: 'hurryOver', manner: { holds: true } },
    { choice: 'goNearlyUp', manner: { goesEarly: true } },
    { choice: 'waitUntilUp', manner: right },
  ],
  walker: [holdSpeed, { choice: 'slowAndRoom', manner: right }, brakeHard],
  queueBehind: [
    { choice: 'driveAside', manner: right },
    { choice: 'stayAhead', manner: { keepsLane: true } },
    { choice: 'stopOnRoad', manner: { stops: true } },
  ],
};

/** Three things that a driver could do where the drive stops. The one without a mistake is not always in the same place. */
export const roadChoicesIn = (event: RoadEvent): readonly RoadChoosable[] => choices[event];
