import { describe, expect, it } from 'vitest';

import { asksIn, motorwayEvents, offRoad, seedOnRoad, triedOnRoad } from '../src/index.ts';
import { helpOf, timeout } from './drives.ts';
import { must } from './must.ts';
import { mine, remarksOnRoad, takeRoad, whoTouch } from './road-drives.ts';

describe('TC-APP-331 by the rules on the motorway (SWR-APP-444, SWR-APP-446)', { timeout }, () => {
  it.each(motorwayEvents)('gets no remark in any traffic: %s', (event) => {
    for (const [index, seed] of triedOnRoad(event).entries()) {
      let touched: string | undefined;
      const taken = takeRoad(event, { seed, help: helpOf(index) }, (drive) => {
        touched ??= whoTouch(drive);
      });
      expect({ seed, remarks: remarksOnRoad(taken) }).toEqual({ seed, remarks: [] });
      expect(taken.drive.ended).toBe('out');
      expect(touched).toBeUndefined();
      expect(taken.horns).toEqual([]);
      // Nobody has to sit through a long drive.
      expect(taken.drive.seconds).toBeGreaterThan(5);
      expect(taken.drive.seconds).toBeLessThan(40);
    }
  });

  it('has asphalt under everyone who drives there, also where lanes begin and end (SWR-APP-441)', () => {
    let nearest = -Infinity;
    for (const event of motorwayEvents) {
      takeRoad(event, { seed: must(triedOnRoad(event)[1]) }, ({ road, movers }) => {
        for (const { s, d, size, gone } of movers) {
          if (gone) continue;
          const aside = [d - size.half, d + size.half].map((edge) => offRoad(road, s, edge));
          nearest = Math.max(nearest, ...aside);
        }
      });
    }
    expect(nearest).toBeLessThan(0);
  });

  it('ends where the teacher asked for', () => {
    const lanes = { on: 'right', off: 'off', pass: 'right', over: 'left', along: 'right' } as const;
    for (const event of motorwayEvents) {
      const { drive } = takeRoad(event, { seed: must(triedOnRoad(event)[0]) });
      expect([event, mine(drive).lane.id]).toEqual([event, lanes[asksIn(event)]]);
    }
  });

  it('judges what the drive was about, and first what matters most there', () => {
    const subjects = motorwayEvents.map((event) => {
      const { remarks } = takeRoad(event, { seed: must(triedOnRoad(event)[0]) });
      return [asksIn(event), remarks.map(({ subject }) => subject)];
    });
    const by = Object.fromEntries(subjects) as Record<string, string[]>;
    expect(by).toEqual({
      on: ['speed', 'lane', 'distance', 'signals'],
      off: ['exit', 'speed', 'distance', 'signals'],
      pass: ['lane', 'distance', 'signals'],
      over: ['lane', 'distance', 'signals'],
      along: ['flow', 'distance'],
    });
  });

  it('gives the same drive for a seed, and another one for the next', () => {
    const start = (seed: number): number[] =>
      takeRoad('onInRow', { seed })
        .drive.shotAt(0)
        .moments.map(({ at }) => at);
    expect(start(4)).toEqual(start(4));
    expect(start(4)).not.toEqual(start(14));
    const seeds = Array.from({ length: 12 }, (_, number) => seedOnRoad('onInRow', number));
    expect(new Set(seeds).size).toBe(12);
    expect(seedOnRoad('onInRow', 12)).toBe(seeds[0]);
  });
});
