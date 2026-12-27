import { describe, expect, it } from 'vitest';

import { RoadDrive, triedOnRoad, type Help, type MotorwayEvent } from '../src/index.ts';
import { must } from './must.ts';
import {
  does,
  finish,
  handle,
  mine,
  remarksOnRoad,
  saysOnRoad,
  type Acts,
  type OnRoad,
} from './road-drives.ts';

const by = (event: MotorwayEvent, help: Help, acts: Acts, seed = 1): OnRoad =>
  handle(event, { seed, help, acts });
/** When the teacher first said something, in seconds. */
const when = ({ said }: OnRoad, line: string): number =>
  said.find(({ says }) => says === line)?.at ?? Infinity;

describe('TC-APP-336 what the teacher says on the motorway (SWR-APP-444, SYS-267 to SYS-269)', () => {
  it('asks for something first, and says it again when there is nothing else', () => {
    const asked = (['on', 'off', 'pass', 'passTwo', 'fastBehind', 'letIn'] as const).map(
      (event) => must(by(event, 0, []).said[0]).says,
    );
    expect(asked).toEqual([
      'joinMotorway',
      'takeNextExit',
      'passLorry',
      'passLorries',
      'changeLeft',
      'stayInLane',
    ]);
  });

  it('says it earlier the more help it gives', () => {
    const acts: Acts = [[2, 'gas']];
    const [little, some, much] = ([0, 1, 2] as const).map((help) => by('on', help, acts));
    expect(when(must(much), 'gas')).toBeLessThan(when(must(some), 'gas'));
    expect(when(must(little), 'gas')).toBe(Infinity);
    const signals = [little, some, much].map((taken) => when(must(taken), 'signalLeft'));
    expect(signals).toEqual([...signals].sort((one, other) => other - one));
  });

  it('brakes at the end of the lane, and the drive ends there', () => {
    const taken = by('on', 1, [[1, 'gas']]);
    expect(taken.drive.ended).toBe('stopped');
    expect(must(taken.said.at(-1))).toMatchObject({ says: 'stop', tone: 'stop' });
    expect(when(taken, 'laneEnds')).toBeLessThan(when(taken, 'stop'));
    expect(remarksOnRoad(taken)).toEqual(['lane: ended, miss']);
  });

  it('keeps the car in its lane when somebody could not brake in time (SWR-APP-445)', () => {
    // The fast one is only just behind when the learner taps the arrow.
    const taken = by('fastBehind', 1, [[1.7, 'left']]);
    expect(remarksOnRoad(taken)).toContain('lane: held, miss');
    const held = must(taken.said.find(({ says }) => says === 'heldBack'));
    expect(held).toMatchObject({ tone: 'stop', about: 'signal' });
    expect(must(taken.drive.others.find(({ id }) => id === held.who)).lane.id).toBe('left');
  });

  it('remarks on whoever wants over with somebody beside, and not on the slip road (3 kap. 43 §)', () => {
    const taken = by('blindSpot', 1, [[2, 'left']]);
    expect(remarksOnRoad(taken)).toContain('lane: beside, help');
    expect(saysOnRoad(taken, 'waitBeside')).toBe(true);
    const slip = by(
      'onInRow',
      1,
      [
        [0.8, 'gas'],
        [6, 'left'],
      ],
      4,
    );
    expect(remarksOnRoad(slip).filter((remark) => remark.startsWith('lane: beside'))).toEqual([]);
  });

  it('remarks on whoever comes over close before a faster one, even with the gas held', () => {
    // The learner speeds up from the start, so nobody has to brake hard. The one behind still has no distance left.
    for (const seed of triedOnRoad('fastBehind')) {
      const acts: Acts = [
        [0.1, 'gas'],
        [0.6, 'left'],
      ];
      const taken = by('fastBehind', 1, acts, seed);
      expect([seed, ...remarksOnRoad(taken)]).toEqual([seed, 'lane: cutIn, help']);
      const told = must(taken.said.find(({ says }) => says === 'cutInClose'));
      expect(must(taken.drive.about[0]).id).toBe(told.who);
    }
  });

  it('says who had to brake, marks them, and lets one hear the horn', () => {
    const acts: Acts = [
      [0.5, 'gas'],
      [6, 'brake'],
      [8, 'right'],
      [9, 'roll'],
    ];
    let marked: string | undefined;
    const taken = handle('off', { seed: 1, acts }, ({ marks }) => {
      marked ??= marks;
    });
    const told = must(taken.said.find(({ says }) => says === 'hadToBrake'));
    expect(told.who).toBe(marked);
    expect(remarksOnRoad(taken)).toEqual(['speed: early, miss']);
  });

  it('praises a good gap, the way back to the right and room for others', () => {
    const on = by('on', 1, [
      [0.5, 'gas'],
      [6, 'left'],
    ]);
    expect(saysOnRoad(on, 'goodGap')).toBe(true);
    const pass = by('pass', 1, [
      [0.5, 'gas'],
      [4, 'left'],
      [22, 'right'],
    ]);
    expect(saysOnRoad(pass, 'goodBack')).toBe(true);
    const letIn = by('letIn', 1, [
      [0.5, 'gas'],
      [5, 'left'],
    ]);
    expect(saysOnRoad(letIn, 'goodRoom')).toBe(true);
    for (const taken of [on, pass, letIn]) expect(remarksOnRoad(taken)).toEqual([]);
  });

  it('remarks on what the learner needed to be told, but not when it tells everything', () => {
    const acts: Acts = [
      [0.5, 'gas'],
      [9, 'right'],
      [13, 'brake'],
      [15, 'roll'],
    ];
    expect(remarksOnRoad(by('off', 1, acts))).toEqual(['signals: told, help']);
    expect(remarksOnRoad(by('off', 2, acts))).toEqual([]);
  });

  it('remarks on whoever drives beside a lorry for long (3 kap. 16 §)', () => {
    // The learner slows down beside the first lorry, and drives as fast as it does.
    const drive = new RoadDrive('passTwo', { seed: 1, help: 1 });
    const taken = finish(drive, () => {
      const [lorry] = drive.others;
      const wants = must(lorry).speed + (must(lorry).s - mine(drive).s) * 0.2;
      does(drive, drive.seconds < 20 && mine(drive).speed > wants ? 'roll' : 'gas');
    });
    expect(remarksOnRoad(taken).some((remark) => remark.startsWith('flow: lingered'))).toBe(true);
    expect(saysOnRoad(taken, 'passOn')).toBe(true);
  });

  it('asks for more gas, and not to change back, while the lorry is still ahead', () => {
    // The learner comes over in time, and then forgets the gas in the left lane.
    const drive = new RoadDrive('pass', { seed: 1, help: 1 });
    let ahead = '';
    const taken = finish(
      drive,
      () => {
        if (drive.seconds > 0.5 && drive.seconds < 4) does(drive, 'gas');
        if (drive.seconds > 4 && drive.seconds < 4.02) does(drive, 'left');
        if (drive.seconds > 6) does(drive, 'roll');
      },
      ({ line, others }) => {
        if (must(others[0]).s > mine(drive).s) ahead += ` ${line.says}`;
      },
    );
    expect(ahead).toContain('tooSlow');
    expect(ahead).not.toContain('backRight');
    expect(remarksOnRoad(taken)).toContain('flow: lingered, miss');
    expect(remarksOnRoad(taken).some((remark) => remark.startsWith('lane'))).toBe(false);
  });

  it('remarks on whoever stops on the motorway (9 kap. 1 §)', () => {
    const taken = by('letIn', 1, [[1, 'brake']]);
    expect(remarksOnRoad(taken).some((remark) => remark.startsWith('flow'))).toBe(true);
    const on = by('on', 1, []);
    expect(remarksOnRoad(on)).toEqual(['lane: ended, miss', 'flow: stood, miss']);
    expect(saysOnRoad(on, 'driveOn')).toBe(true);
  });
});
