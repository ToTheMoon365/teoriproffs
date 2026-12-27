// How the films of the introductions to the motorway are driven.
import type { MotorwayIntroduction } from '../../introductions.ts';
import { exit, exitLimit } from '../motorway.ts';
import { laneAt } from '../road.ts';
import { distanceTo, roomFor, sees, type Script } from '../script.ts';

export const motorwayScripts: Readonly<Record<MotorwayIntroduction, Script>> = {
  // The cars come in a row, and the car is beside the gap in it from the start.
  joinMotorway: {
    event: 'onInRow',
    seed: 30,
    looks: 3,
    comesFrom: 696,
    times: ({ arrows, comes, over }) => {
      const [arrow] = arrows as [number];
      return [(arrow - 3) * 0.45, arrow - 3, arrow, comes[0]! - sees, over[0]! + 2.6];
    },
    rooms: (drive, { over }) => [roomFor(drive, 0, 'right', [0, over[0]! - 1])],
  },
  leaveMotorway: {
    event: 'off',
    seed: 1,
    looks: 3,
    times: ({ arrows, comes, over, at }) => {
      const [arrow] = arrows as [number];
      return [arrow - 3, arrow, comes[0]! - sees, over[0]! + 0.3, at(exitLimit.from) + 1.4];
    },
    rooms: (drive, { over }) => [
      {
        from: 0,
        until: over[0]!,
        at: () => ({ from: exit.opens, to: exit.leaves + 34 }),
        aside: laneAt(drive.road, 'off', exit.from)!.middle,
      },
    ],
  },
  passSlower: {
    event: 'pass',
    seed: 3,
    looks: 2.2,
    comesFrom: 830,
    // Back in the right lane somebody looks for the lorry in the mirror from when the car has nearly gone past it.
    times: ({ arrows, over, past }) => [
      arrows[0]! - 2.2,
      arrows[0]!,
      past - 1,
      arrows[1]!,
      over[1]! + 1.2,
    ],
    rooms: (drive, { past, over }) => [roomFor(drive, 0, 'right', [past, over[1]! - 1])],
  },
  changeLanes: {
    event: 'fastBehind',
    seed: 1,
    looks: 3,
    comesFrom: 1240,
    times: ({ arrows, over }) => {
      const [arrow] = arrows as [number];
      return [(arrow - 3) * 0.4, arrow - 3, arrow, over[0]! + 1.6];
    },
    rooms: (drive, { past, over }) => [roomFor(drive, 0, 'left', [past, over[0]! - 1])],
  },
  letIn: {
    event: 'letIn',
    seed: 1,
    begins: 370,
    goesOn: 8,
    times: ({ theirs }) => [
      theirs.comes - 3.6,
      theirs.comes - 0.6,
      theirs.over + 0.2,
      theirs.over + 6.2,
    ],
    rooms: (drive, { theirs }) => {
      const who = drive.movers.indexOf(drive.about[0]!);
      return [
        roomFor(drive, who, 'right', [theirs.comes - 3.6, theirs.over - 1]),
        distanceTo(drive, who, [theirs.over, Infinity]),
      ];
    },
  },
};
