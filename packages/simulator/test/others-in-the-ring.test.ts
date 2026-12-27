import { describe, expect, it } from 'vitest';

import { tried } from '../src/index.ts';
import type { Manner } from '../src/stand-in.ts';
import { poseNow, touch, type Mover } from '../src/traffic.ts';
import { exitOf, take, timeout } from './drives.ts';
import { must } from './must.ts';

/** The pairs of those who are in the picture and touch each other now. */
function touching(movers: readonly Mover[]): string[] {
  const here = movers.filter(({ gone, at }) => !gone && at > -40);
  return here.flatMap((one, index) =>
    here.slice(index + 1).flatMap((other) => {
      const [a, b] = [poseNow(one), poseNow(other)];
      const near = Math.hypot(a.x - b.x, a.y - b.y) < 12;
      return near && touch(one, other) ? [`${one.id} and ${other.id}`] : [];
    }),
  );
}

const manners: readonly (readonly [string, Manner])[] = [
  ['drives by the rules', {}],
  ['stops in the roundabout for 6 seconds', { stops: 6 }],
  ['stops in the roundabout for 14 seconds', { stops: 14 }],
  ['drives in without looking', { blind: true }],
];

describe('TC-APP-321 others in the roundabout (SWR-APP-416, SYS-185)', { timeout }, () => {
  it.each(manners)('never touch each other or a learner who %s', (_, manner) => {
    for (const traffic of ['row', 'busy'] as const) {
      for (const [index, seed] of tried[traffic].entries()) {
        if (index % 2 === 1) continue;
        let steps = 0;
        const found: string[] = [];
        take({ traffic, to: exitOf(index / 2), seed }, manner, (drive) => {
          steps += 1;
          if (steps % 6 === 0) found.push(...touching(drive.movers));
        });
        expect(found, `${traffic}, seed ${String(seed)}`).toEqual([]);
      }
    }
  });

  it('drive in when there is room', () => {
    for (const [index, seed] of tried.busy.entries()) {
      const stood = new Map<string, number>();
      let most = 0;
      take({ traffic: 'busy', to: exitOf(index), seed }, {}, ({ movers }) => {
        for (const { id, speed, gone } of movers.slice(1)) {
          const long = gone || speed > 0.3 ? 0 : (stood.get(id) ?? 0) + 1 / 60;
          stood.set(id, long);
          most = Math.max(most, long);
        }
      });
      expect(most, `seed ${String(seed)}`).toBeLessThan(15);
    }
  });

  it('show to the right before their own road out, and not before the one ahead of it (SWR-APP-439)', () => {
    let seen = 0;
    const setting = { traffic: 'busy', to: 'north', seed: must(tried.busy[0]) } as const;
    const { drive } = take(setting);
    for (let time = 0; time < drive.seconds; time += 0.1) {
      for (const [index, moment] of drive.shotAt(time).moments.entries()) {
        const other = index === 0 ? undefined : drive.others[index - 1];
        if (other === undefined || moment.gone) continue;
        const { route, size } = other;
        const nose = moment.at + size.front;
        const first = drive.ring.exits(other.from)[0] === route.to;
        // From where it has passed the road before, to where it has driven out.
        if (nose > route.leaves && moment.at < route.crossingOut) {
          expect(moment.signal).toBe('right');
          seen += 1;
        }
        if (!first && nose < route.enters) expect(moment.signal).toBe('straight');
        if (moment.at > route.crossingOut + 2) expect(moment.signal).toBe('straight');
      }
    }
    expect(seen).toBeGreaterThan(50);
  });
});
