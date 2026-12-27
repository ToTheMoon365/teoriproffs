import { describe, expect, it } from 'vitest';

import { traffics, tried, type TrafficKind } from '../src/index.ts';
import { exits, helpOf, remarksOf, take, timeout } from './drives.ts';

/** With these the learner has somebody to wait for. */
const waitsIn: readonly TrafficKind[] = ['row', 'busy'];

describe.each(traffics)(
  'TC-APP-318 drive by the book (SWR-APP-407, SWR-APP-412, SWR-APP-415, SYS-257, SYS-263): %s',
  { timeout },
  (traffic) => {
    it.each(exits)('ends out by the road to the %s without a remark', (to) => {
      for (const [index, seed] of tried[traffic].entries()) {
        const help = helpOf(index + exits.indexOf(to));
        const taken = take({ traffic, to, seed, help });
        const { drive, remarks, longest } = taken;
        const which = `seed ${String(seed)}, help ${String(help)}`;
        expect(drive.ended, which).toBe('out');
        expect(drive.took, which).toBe(exits.indexOf(to) + 1);
        expect(remarksOf(taken), which).toEqual([]);
        expect(remarks.map(({ subject }) => subject)).toEqual([
          'yielding',
          'signals',
          'flow',
          'exit',
        ]);
        expect(remarks[0]?.why, which).toBe(waitsIn.includes(traffic) ? 'waited' : 'free');
        expect(longest, which).toBeLessThan(15);
        expect(drive.seconds, which).toBeLessThan(60);
      }
    });
  },
);

describe('TC-APP-318 the number of the road out (SWR-APP-407, SYS-263)', () => {
  it('counts the roads in the order in which they come, with the own road as the fourth', () => {
    const askedFor = exits.map((to) => take({ traffic: 'none', to, seed: 1, help: 2 }).said[0]);
    expect(askedFor.map((line) => line?.says)).toEqual([
      'takeExit',
      'takeExit',
      'takeExit',
      'turnBack',
    ]);
    const without = exits.map((to) => take({ traffic: 'none', to, seed: 1, help: 0 }).said[0]);
    expect(without.map((line) => line?.says)).toEqual([
      'turnRight',
      'straightOn',
      'turnLeft',
      'turnBack',
    ]);
  });
});
