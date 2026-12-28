// Whoever does what the teacher says gets through: the words come in time, and stand there until it is done.
import { describe, expect, it } from 'vitest';

import { RoadDrive, type CountryEvent, type Help, type RoadLine } from '../src/index.ts';
import { timeout } from './drives.ts';
import {
  does,
  finish,
  looksRound,
  remarksOnRoad,
  whoIsHit,
  whoTouch,
  type Act,
} from './road-drives.ts';

/** So long after the teacher has begun to say something the learner does it, in seconds. */
const hearsIn = 0.6;

/** What asks for the foot off the gas, for a wait, and for an arrow. */
const lets = ['easeOff', 'longerGap', 'letPast', 'waitForMeeting', 'waitForSign', 'pickGap'];
const waits = ['goodStop', 'goodAside', 'stopForLights', 'stopForTrain', 'waitForLights'].concat([
  'waitForTrain',
  'waitForRoom',
  'waitForQueue',
]);
const arrows: Readonly<Record<string, 'left' | 'right'>> = {
  driveAside: 'right',
  signalRight: 'right',
  backRight: 'right',
  freeToPass: 'left',
  freeLeft: 'left',
  signalLeft: 'left',
};

/** Where the foot is after somebody has heard this. With nothing to do for it, it is on the gas. */
function foot({ says, about }: RoadLine, { now, most }: RoadDrive['speed']): Act {
  if (about === 'brake' || waits.includes(says)) return 'brake';
  if (says === 'waitForSign' && now < most - 1) return 'gas';
  if (says === 'slowPast') return now < 28 ? 'gas' : 'roll';
  return lets.includes(says) ? 'roll' : 'gas';
}

/** A drive of a learner who only listens, and who looks round before each arrow as in the app. */
function listens(event: CountryEvent, seed: number, help: Help): string[] {
  const drive = new RoadDrive(event, { seed, help, looksFor: looksRound });
  let [says, since, on, shown] = ['', 0, '', ''];
  let hit: string | undefined;
  const taken = finish(
    drive,
    () => {
      const { line, seconds } = drive;
      if (line.says !== says) [says, since, shown] = [line.says, seconds, ''];
      if (on !== '' && seconds - since < hearsIn) return;
      const next = foot(line, drive.speed);
      if (next !== on) does(drive, next);
      on = next;
      const arrow = arrows[says];
      if (arrow === undefined || shown === says) return;
      does(drive, arrow);
      shown = says;
    },
    (now) => {
      hit ??= whoTouch(now) ?? whoIsHit(now);
    },
  );
  return [...remarksOnRoad(taken), ...(hit === undefined ? [] : [hit]), drive.ended ?? 'on'];
}

describe('TC-APP-408 whoever does what the teacher says (SYS-267)', { timeout }, () => {
  it.each<CountryEvent>(['outOfVillage', 'redLight', 'barriersRise', 'walker', 'queueBehind'])(
    'gets through without a remark, however much help there is: %s',
    (event) => {
      for (const help of [0, 1, 2] as const) {
        for (const seed of [1, 2, 3, 4]) expect(listens(event, seed, help)).toEqual(['out']);
      }
    },
  );

  it.each<CountryEvent>([
    ...(['barriers', 'openRails', 'slowCar', 'shortGap', 'overtaken'] as const),
    ...(['leftClose', 'leftMeets', 'leftQueue', 'leftHidden', 'leftPassed'] as const),
  ])('gets through without a remark with the most help: %s', (event) => {
    for (const seed of [1, 2, 3, 4]) expect(listens(event, seed, 2)).toEqual(['out']);
  });
});
