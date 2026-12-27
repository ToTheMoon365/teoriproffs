// The list in place of the pedals on a motorway (SYS-182, SYS-193). The drive
// stops where a driver has to decide something, and each choice is a way to
// drive on from there. The same traffic and the same teacher then say how it
// went.
import type { MotorwayEvent } from './events.ts';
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
  | 'brakeHard';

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

const choices: Readonly<Record<MotorwayEvent, readonly RoadChoosable[]>> = {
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
    { choice: 'passAndStay', manner: { staysLeft: true } },
    { choice: 'passAndBack', manner: right },
  ],
  passTwo: [
    { choice: 'passAndBack', manner: right },
    { choice: 'passSlowly', manner: { most: 86 } },
    { choice: 'passAndStay', manner: { staysLeft: true } },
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
};

/** Three things that a driver could do where the drive stops. The one without a mistake is not always in the same place. */
export const roadChoicesIn = (event: MotorwayEvent): readonly RoadChoosable[] => choices[event];
