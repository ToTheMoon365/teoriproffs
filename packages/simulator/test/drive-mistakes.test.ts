import { describe, expect, it } from 'vitest';

import { tried, type TrafficKind } from '../src/index.ts';
import type { Manner } from '../src/stand-in.ts';
import type { Help } from '../src/teacher.ts';
import { exitOf, exits, helpOf, remarksOf, take, timeout, type Taken } from './drives.ts';
import { must } from './must.ts';

/** Somebody takes the traffic of some kinds of drives with a mistake, each time to another road out. */
function takeAll(kinds: readonly TrafficKind[], manner: Manner, help?: Help): Taken[] {
  return kinds.flatMap((traffic) =>
    tried[traffic].map((seed, index) =>
      take({ traffic, to: exitOf(index), seed, help: help ?? helpOf(index) }, manner),
    ),
  );
}

const says = ({ said }: Taken, line: string): boolean => said.some(({ says: now }) => now === line);

describe('TC-APP-319 mistakes that the teacher sees (SWR-APP-420, SYS-268)', { timeout }, () => {
  it('remarks on whoever drives in without looking, and on nothing else (SWR-APP-423, SWR-APP-425, SYS-185, SYS-266)', () => {
    for (const taken of takeAll(['row', 'busy'], { blind: true })) {
      const { drive, remarks, said } = taken;
      const [yielding, ...others] = remarks;
      expect(yielding).toMatchObject({ subject: 'yielding', grade: 'miss' });
      expect(others.filter(({ grade }) => grade !== 'good')).toEqual([]);
      // The remark has its moment and the road user that it is about.
      expect(yielding?.at).toBeGreaterThan(1);
      expect(drive.others.map(({ id }) => id)).toContain(yielding?.who);
      if (drive.ended === 'stopped') {
        expect(says(taken, 'stop')).toBe(true);
        expect(['stopped', 'braked']).toContain(yielding?.why);
      } else {
        const told = said.find((line) => line.says === 'hadToBrake');
        expect(told?.who).toBe(yielding?.who);
      }
    }
  });

  it('remarks on whoever stops in the roundabout (SWR-APP-426, SYS-267)', () => {
    let honked = 0;
    for (const taken of takeAll(['busy'], { stops: 9 })) {
      const { to } = taken.drive;
      // Whoever takes the first road out is in the roundabout only for a moment.
      if (to === 'east') continue;
      expect(remarksOf(taken)).toEqual(['flow: stood, miss']);
      expect(taken.drive.stoodFor).toBe(9);
      // The remark is written 8 seconds after the car stands still.
      const stood = must(taken.remarks.find(({ subject }) => subject === 'flow')?.at) - 8;
      const told = must(taken.said.find((line) => line.says === 'stopsTraffic'));
      expect(told.at - stood).toBeLessThan(3);
      expect(told).toMatchObject({ tone: 'warn', about: 'pedal' });
      if (taken.horns.length > 0) honked += 1;
      for (const horn of taken.horns) expect(horn).toBeGreaterThan(stood + 2.9);
    }
    expect(honked).toBeGreaterThan(4);
  });

  it('remarks on whoever waits although there is room (SWR-APP-420, SWR-APP-427)', () => {
    const all = takeAll(['none', 'leaving'], { dreams: 7 });
    for (const taken of all) {
      expect(remarksOf(taken)).toEqual(['flow: room, help']);
      expect(says(taken, 'driveIn')).toBe(true);
      expect(taken.drive.ended).toBe('out');
    }
    // Somebody comes behind the learner in every drive, though not always near enough to have to stand.
    expect(all.filter(({ horns }) => horns.length > 0).length).toBeGreaterThan(all.length / 2);
  });

  it('does not mind a nose over the line that hinders nobody (SWR-APP-423, SYS-266)', () => {
    for (const taken of takeAll(['row', 'busy'], { over: 2 })) expect(remarksOf(taken)).toEqual([]);
  });

  it('lets whoever forgets the signal drive another lap (SWR-APP-414, SYS-263)', () => {
    for (const taken of takeAll(['none'], { forgets: 1 })) {
      const { drive, remarks } = taken;
      expect(remarksOf(taken)).toEqual(['signals: forgot, help']);
      expect(says(taken, 'missedExit')).toBe(true);
      expect(drive.took).toBe(drive.exit);
      expect(remarks.at(-1)).toMatchObject({ subject: 'exit', why: 'lap', grade: 'good' });
    }
  });

  it('remarks on a signal that comes late, and on one that it had to ask for', () => {
    for (const taken of takeAll(['none'], { signals: 2.5 }, 0)) {
      expect(remarksOf(taken)).toEqual(['signals: late, help']);
    }
    for (const taken of takeAll(['none'], { signals: 6 }, 1)) {
      expect(remarksOf(taken)).toEqual(['signals: told, help']);
      expect(says(taken, 'signalNow')).toBe(true);
    }
  });

  it('takes another road out as the wrong way and no fault (SWR-APP-430)', () => {
    for (const [index, seed] of tried.none.entries()) {
      const to = exitOf(1 + (index % 3));
      const taken = take({ traffic: 'none', to, seed, help: 1 }, { takes: 'east' });
      expect(remarksOf(taken)).toEqual(['exit: other, help']);
      expect(taken.drive.took).toBe(1);
      expect(says(taken, 'notThisExit')).toBe(true);
    }
  });

  it('says it before the car comes to where it has to be done, sooner with more help', () => {
    const asked = ([0, 1, 2] as const).map((help) => {
      const taken = take({ traffic: 'none', to: 'west', seed: 1, help }, { forgets: 1 });
      return must(taken.said.find(({ says: now }) => now === 'signalNow' || now === 'signalNext'))
        .at;
    });
    const missed = take({ traffic: 'none', to: 'west', seed: 1, help: 0 }, { forgets: 1 });
    const passed = must(missed.said.find((line) => line.says === 'missedExit')).at;
    const [quiet, reminds, guides] = asked as [number, number, number];
    expect([guides, reminds, quiet, passed]).toEqual(
      [guides, reminds, quiet, passed].sort((one, other) => one - other),
    );
  });

  it('praises whoever waited for room', () => {
    const taken = take({ traffic: 'row', to: 'north', seed: must(tried.row[0]), help: 2 });
    // Between its words the teacher repeats what it asks for.
    const lines = taken.said.map((line) => line.says).filter((line) => line !== 'takeExit');
    expect(lines).toEqual(['giveWay', 'waitForRoom', 'waitedWell', 'signalNext']);
    expect(taken.remarks[0]).toMatchObject({ why: 'waited', grade: 'good' });
    expect(exits).toContain(taken.drive.to);
  });
});
