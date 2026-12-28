// How the films of the introductions to the motorway are driven.
import type { MotorwayIntroduction } from '../../introductions.ts';
import { exit, exitLimit } from '../motorway.ts';
import { laneAt } from '../road.ts';
import { distanceTo, roomFor, sees, type Script } from '../script.ts';

export const motorwayScripts: Readonly<Record<MotorwayIntroduction, Script>> = {
  // The cars come in a row, and the car is beside the gap in it from the start.
  joinMotorway: {
    event: 'onInRow',
    seed: 28,
    before: 7,
    // So near the motorway that one sees the gap in it.
    starts: { s: 231, kmh: 40 },
    looks: 7.3,
    late: 72,
    comesFrom: 692,
    times: ({ arrows, comes, over }) => {
      const [arrow] = arrows as [number];
      const looks = arrow - 7.3;
      return [looks * 0.5, looks, arrow, comes[0]! - sees, over[0]! + 2.6];
    },
    rooms: (drive, { over }) => [roomFor(drive, 0, 'right', [0, over[0]! - 1])],
  },
  leaveMotorway: {
    event: 'off',
    seed: 1,
    before: 7.1,
    looks: 9,
    times: ({ arrows, comes, over, at }) => {
      const [arrow] = arrows as [number];
      return [arrow - 9, arrow, comes[0]! - sees, over[0]! + 0.3, at(exitLimit.from) + 1.4];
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
    before: 13.5,
    looks: 9,
    looksBack: 4,
    // Back in the right lane somebody looks for the lorry in the mirror from when the car has nearly gone past it.
    times: ({ arrows, over, past }) => [
      arrows[0]! - 9,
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
    before: 4,
    looks: 7.3,
    times: ({ arrows, over }) => {
      const [arrow] = arrows as [number];
      const looks = arrow - 7.3;
      return [looks * 0.5, looks, arrow, over[0]! + 1.6];
    },
    rooms: (drive, { past, over }) => [roomFor(drive, 0, 'left', [past, over[0]! - 1])],
  },
  letIn: {
    event: 'letIn',
    seed: 1,
    before: 4,
    starts: { s: 158 },
    // One sees who comes on the slip road from here on.
    begins: 265,
    late: 70,
    follows: 3,
    goesOn: 8,
    // The car makes room as soon as one lifts the foot.
    times: ({ theirs, first }) => [
      first(({ moments }) => moments[0]!.pull < -0.3),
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
