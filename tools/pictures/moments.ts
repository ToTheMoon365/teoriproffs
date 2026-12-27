// Which second of a drive its picture shows. In a roundabout it is the learner
// at the line. A motorway or a country road is the same one each time, so its
// picture has to show what happens there: the learner between two lanes, beside
// a lorry, before a railway, or with somebody who comes from behind.
import {
  Drive,
  exit,
  RoadDrive,
  sharpBend,
  village,
  type RoadDriver,
  type RoadEvent,
} from '@teoriproffs/simulator';

import type { Situation } from '../world/world.ts';

interface Happens {
  /** Whether it is what the picture shows. `you` is the learner, and `who` are those whom it is about. */
  readonly now: (you: RoadDriver, who: readonly RoadDriver[]) => boolean;
  /** How much farther back the picture begins, in dp, when somebody behind the learner belongs to it, or below zero when somebody ahead does. */
  readonly back?: number;
}

/** Whether somebody has just come over the line between two lanes. */
const isOver = ({ change, lane, s, d }: RoadDriver): boolean =>
  change !== undefined && Math.abs(d - lane.middle(s)) < 1.9;
/** How far ahead of the learner somebody is, in metres. */
const ahead = (you: RoadDriver, who: RoadDriver | undefined): number =>
  who === undefined ? Infinity : who.s - you.s;
/** Whether the learner has stopped. */
const stands = ({ speed }: RoadDriver): boolean => speed < 0.2;
/** Whether the lane of a slip road runs beside the motorway where somebody is. */
const isAlong = ({ lane, d }: RoadDriver): boolean => lane.id === 'on' && d > -4.4;

const happens: Readonly<Record<RoadEvent, Happens>> = {
  on: { now: isOver },
  onInRow: { now: isAlong, back: 85 },
  onByLorry: { now: isAlong, back: 20 },
  onShort: { now: isOver },
  // Beside the striped ground, where the exit parts from the motorway.
  off: { now: ({ s }) => s > exit.leaves + 22 },
  offByLorry: { now: isOver },
  offQueue: { now: (you, [last]) => ahead(you, last) < 18 },
  pass: { now: (you, [lorry]) => ahead(you, lorry) < 2 },
  passTwo: { now: (you, [, second]) => ahead(you, second) < 13 },
  fastBehind: { now: (you, [fast]) => ahead(you, fast) > -12, back: 100 },
  blindSpot: { now: (_, [who]) => who !== undefined, back: 30 },
  letIn: { now: (_, [who]) => who !== undefined && isAlong(who), back: -25 },
  letInFull: { now: (_, [who]) => who?.signal === 'left' },
  ahead: { now: (you, [turns]) => turns?.signal !== 'straight' && ahead(you, turns) < 40 },
  closeBehind: { now: (you, [behind]) => ahead(you, behind) > -14, back: 20 },
  bend: { now: ({ s }) => s > sharpBend.from - 30 },
  tractor: { now: isOver },
  cyclist: { now: isOver },
  village: { now: ({ s }) => s > village.from - 45 },
  barriers: { now: stands },
  queueAtRails: { now: stands },
  openRails: { now: ({ speed }) => speed < 8 },
  deer: { now: stands },
};

/** The second of a drive by the rules that its picture shows, and how much farther back the picture begins. */
export function pictured({ task, seed }: NonNullable<Situation['drive']>): {
  readonly at: number;
  readonly back: number;
} {
  if (!('event' in task)) {
    const drive = new Drive(task, { seed, help: 2 });
    drive.letDrive({});
    while (drive.toLine > 1 && drive.ended === undefined) drive.step(1 / 60);
    return { at: drive.seconds, back: 0 };
  }
  const drive = new RoadDrive(task.event, { seed, help: 2 });
  const { now, back = 0 } = happens[task.event];
  const { about } = drive;
  const [you] = drive.movers;
  if (you === undefined) throw new Error('Nobody drives here.');
  drive.letDrive({});
  while (drive.ended === undefined && !(drive.decides && now(you, about))) drive.step(1 / 60);
  if (drive.ended !== undefined) throw new Error(`The picture of ${task.event} never comes.`);
  return { at: drive.seconds, back };
}
