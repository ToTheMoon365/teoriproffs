// Which second of a drive its picture shows. In a roundabout it is the learner
// at the line. A motorway is the same road each time, so its picture has to
// show what happens there: the learner between two lanes, beside a lorry, or
// with somebody who comes from behind.
import {
  Drive,
  exit,
  RoadDrive,
  type LaneId,
  type MotorwayEvent,
  type RoadDriver,
} from '@teoriproffs/simulator';

import type { Situation } from '../world/world.ts';

interface Happens {
  /** Whether it is what the picture shows. `you` is the learner, and `who` are those whom it is about. */
  readonly now: (you: RoadDriver, who: readonly RoadDriver[]) => boolean;
  /** How far ahead of the learner the picture has its middle, in metres, or below zero when somebody behind belongs to it. */
  readonly ahead?: number;
  /** The lane that the learner goes over to there, or follows away from the motorway. */
  readonly to?: LaneId;
}

/** Whether somebody has just come over the line between two lanes. */
const isOver = ({ change, lane, s, d }: RoadDriver): boolean =>
  change !== undefined && Math.abs(d - lane.middle(s)) < 1.9;
/** How far ahead of the learner somebody is, in metres. */
const ahead = (you: RoadDriver, who: RoadDriver | undefined): number =>
  who === undefined ? Infinity : who.s - you.s;
/** Whether the lane of a slip road runs beside the motorway where somebody is. */
const isAlong = ({ lane, d }: RoadDriver): boolean => lane.id === 'on' && d > -4.4;

const happens: Readonly<Record<MotorwayEvent, Happens>> = {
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
};

/** The second of a drive by the rules that its picture shows, and what it shows of a road. */
export function pictured({ task, seed }: NonNullable<Situation['drive']>): {
  readonly at: number;
} & Omit<Happens, 'now'> {
  if (!('event' in task)) {
    const drive = new Drive(task, { seed, help: 2 });
    drive.letDrive({});
    while (drive.toLine > 1 && drive.ended === undefined) drive.step(1 / 60);
    return { at: drive.seconds };
  }
  const drive = new RoadDrive(task.event, { seed, help: 2 });
  const { now, ...shows } = happens[task.event];
  const { about } = drive;
  const [you] = drive.movers;
  if (you === undefined) throw new Error('Nobody drives here.');
  drive.letDrive({});
  while (drive.ended === undefined && !(drive.decides && now(you, about))) drive.step(1 / 60);
  if (drive.ended !== undefined) throw new Error(`The picture of ${task.event} never comes.`);
  return { at: drive.seconds, ...shows };
}
