// Which second of a drive its picture shows. In a roundabout it is the learner
// at the line. A motorway or a country road is the same one each time, so its
// picture has to show what happens there: the learner between two lanes, beside
// a lorry, before a railway, or with somebody who comes from behind.
import {
  Drive,
  exit,
  RoadDrive,
  sharpBend,
  sideRoads,
  village,
  type LaneId,
  type Point,
  type RoadDriver,
  type RoadEvent,
  type RoadShot,
} from '@teoriproffs/simulator';

import type { Situation } from '../world/world.ts';

interface Happens {
  /** Whether it is what the picture shows. `you` is the learner, `who` are those whom it is about, `shot` is everything beside the cars, and `all` is everybody. */
  readonly now: (
    you: RoadDriver,
    who: readonly RoadDriver[],
    shot: Pick<RoadShot, 'animals' | 'rails' | 'onFoot'>,
    all: readonly RoadDriver[],
  ) => boolean;
  /** Whether it may show what comes before the learner has to decide anything. */
  readonly early?: true;
  /** How far ahead of the learner the picture has its middle, in metres, or below zero when somebody behind belongs to it. */
  readonly ahead?: number;
  /** The lane that the learner goes over to there, or follows away from the motorway. */
  readonly to?: LaneId;
  /** How far ahead of the learner the first animal, or the first of `who`, is in the picture, in metres. In the drive they are farther away than a picture is wide. */
  readonly nearer?: number;
}

/** What a picture shows, and when in the drive it is. */
interface Shows extends Omit<Happens, 'now' | 'early' | 'nearer'> {
  readonly at: number;
  readonly nearer?: { readonly metres: number; readonly who?: string | undefined };
  /** Where in a roundabout the picture has its middle, and how large its piece is, in metres. */
  readonly round?: { readonly middle: Point; readonly radius: number };
}

/**
 * The piece of a roundabout in which somebody walks over a road: so far out along that road it has its
 * middle, and so large it is, in metres. It is as it was a moment after the car stopped, in seconds.
 */
const atWalkers = { out: 20, radius: 15.5, later: 0.8 };

/** Whether somebody has just come over the line between two lanes. */
const isOver = ({ change, lane, s, d }: RoadDriver): boolean =>
  change !== undefined && Math.abs(d - lane.middle(s)) < 1.9;
/** How far ahead of the learner somebody is, in metres. */
const ahead = (you: RoadDriver, who: RoadDriver | undefined): number =>
  who === undefined ? Infinity : who.s - you.s;
/** How far it is to where the learner's car begins to turn off, in metres. */
const toCorner = ({ turnsOff, s }: RoadDriver): number => (turnsOff?.from ?? Infinity) - s;
/** Whether the learner has stopped. */
const stands = ({ speed }: RoadDriver): boolean => speed < 0.2;
/** Whether the lane of a slip road runs beside the motorway where somebody is. */
const isAlong = ({ lane, d }: RoadDriver): boolean => lane.id === 'on' && d > -4.4;

const happens: Readonly<Record<RoadEvent, Happens>> = {
  on: { now: isOver, to: 'right' },
  onInRow: { now: isAlong, ahead: -3, to: 'right' },
  onByLorry: { now: isAlong, to: 'right' },
  onShort: { now: isOver, to: 'right' },
  // Beside the striped ground, where the exit parts from the motorway.
  off: { now: ({ s }) => s > exit.leaves + 22, to: 'off' },
  offByLorry: { now: isOver, to: 'off' },
  offQueue: { now: (you, [last]) => ahead(you, last) < 18, ahead: 6, to: 'off' },
  pass: { now: (you, [lorry]) => ahead(you, lorry) < 2 },
  passTwo: { now: (you, [, second]) => ahead(you, second) < 13, ahead: 5 },
  fastBehind: { now: (you, [fast]) => ahead(you, fast) > -12, to: 'left' },
  blindSpot: { now: (_, [who]) => who !== undefined, to: 'left' },
  letIn: { now: (_, [who]) => who !== undefined && isAlong(who), ahead: 8 },
  letInFull: { now: (_, [who]) => who?.signal === 'left', ahead: 5 },
  // The turn signal of the one ahead is on.
  ahead: { now: (you, [turns]) => ahead(you, turns) < 40, ahead: 7, nearer: 14 },
  closeBehind: { now: (you, [behind]) => ahead(you, behind) > -14, ahead: -5 },
  bend: { now: ({ s }) => s > sharpBend.from + 36, ahead: 5 },
  tractor: { now: (you, [slow]) => ahead(you, slow) < 10, ahead: 5 },
  cyclist: { now: (you, [slow]) => ahead(you, slow) < 9, ahead: 4 },
  village: { now: ({ s }) => s > village.from - 9, ahead: 5 },
  barriers: { now: stands, ahead: 5 },
  queueAtRails: { now: stands, ahead: 5 },
  openRails: { now: ({ speed }) => speed < 4, ahead: 6 },
  // One of them is on the road, and another one still waits beside it.
  deer: {
    now: (_you, _who, { animals = [] }) => animals.some(({ d }) => d < 0),
    ahead: 8,
    nearer: 14,
  },
  slowCar: { now: (you, [slow]) => ahead(you, slow) < 4, ahead: 3 },
  wholeLine: { now: ({ s }) => s > sharpBend.from + 14, ahead: 5, nearer: 14 },
  overtaken: { now: (you, [who]) => ahead(you, who) > 1.5 },
  // Somebody comes towards just then.
  shortGap: {
    early: true,
    now: (you, _who, _shot, all) =>
      all.some((one) => one.lane.towards === true && ahead(you, one) > 0 && ahead(you, one) < 10),
    ahead: 6,
    nearer: 14,
  },
  // Somebody comes past from behind.
  passedFirst: { now: (you, [, who]) => ahead(you, who) > -5, ahead: 4, nearer: 14 },
  turnsLeft: { now: (you, [turns]) => ahead(you, turns) < 14, ahead: 6 },
  leftFree: { now: (you) => toCorner(you) < 1, ahead: 5 },
  leftClose: { now: (you) => toCorner(you) < 9, ahead: -1 },
  // Somebody drives by just then, and the learner waits at the middle of the road.
  leftMeets: { now: (you, [comes]) => ahead(you, comes) < 12, ahead: 5 },
  leftQueue: { now: ({ s }) => s > sideRoads.across.at - 10, ahead: -4 },
  leftHidden: { now: (you, [lorry]) => ahead(you, lorry) < 9, ahead: 7 },
  leftPassed: { now: (you, [who]) => ahead(you, who) > -3, ahead: 3 },
  outOfVillage: { now: ({ s }) => s > village.to - 12, ahead: 5 },
  redLight: { now: stands, ahead: 5 },
  barriersRise: { now: (_you, _who, { rails }) => (rails?.down ?? 1) < 0.6, ahead: 5 },
  walker: { now: ({ s }, _who, { onFoot }) => (onFoot?.s ?? Infinity) - s < 7, ahead: 4 },
  // The queue drives past, and the learner stands in the lay-by.
  queueBehind: { now: (you, who) => stands(you) && who.some((one) => ahead(you, one) > 0) },
};

type InRing = ConstructorParameters<typeof Drive>[0];

/** The learner before the first of those who walk over the road, where the car is slowest. */
function letsPass(task: InRing, seed: number): Shows {
  const drive = new Drive(task, { seed, help: 2 });
  drive.letDrive({});
  let slowest = { speed: Infinity, at: 0, road: drive.to };
  while (drive.ended === undefined) {
    const { over } = drive.walkers.find(({ id }) => id === drive.walksOver) ?? {};
    const speed = drive.movers[0]?.speed ?? 0;
    if (over !== undefined && speed < slowest.speed - 0.02) {
      slowest = { speed, at: drive.seconds, road: over.road };
    }
    drive.step(1 / 60);
  }
  const { out, radius, later } = atWalkers;
  const round = { middle: drive.ring.on(slowest.road, out, 0), radius };
  return { at: slowest.at + later, round };
}

/** The second of a drive by the rules that its picture shows, and what it shows of a road. */
export function pictured({ task, seed }: NonNullable<Situation['drive']>): Shows {
  if (!('event' in task)) {
    if (task.walks !== undefined) return letsPass(task, seed);
    const drive = new Drive(task, { seed, help: 2 });
    drive.letDrive({});
    while (drive.toLine > 1 && drive.ended === undefined) drive.step(1 / 60);
    return { at: drive.seconds };
  }
  const drive = new RoadDrive(task.event, { seed, help: 2 });
  const { now, early, nearer, ...shows } = happens[task.event];
  const { about } = drive;
  const [you] = drive.movers;
  if (you === undefined) throw new Error('Nobody drives here.');
  drive.letDrive({});
  const comes = (): boolean =>
    (early === true || drive.decides) && now(you, about, drive.now(), drive.movers);
  while (drive.ended === undefined && !comes()) drive.step(1 / 60);
  if (drive.ended !== undefined) throw new Error(`The picture of ${task.event} never comes.`);
  return {
    at: drive.seconds,
    ...shows,
    ...(nearer !== undefined && { nearer: { metres: nearer, who: about[0]?.id } }),
  };
}
