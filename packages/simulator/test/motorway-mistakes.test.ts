import { describe, expect, it } from 'vitest';

import {
  motorwayEvents,
  provisionOfRoadRemark,
  roadChoicesIn,
  triedOnRoad,
  type RoadManner,
} from '../src/index.ts';
import { helpOf, timeout } from './drives.ts';
import { must } from './must.ts';
import { mannerOf, remarksOnRoad, saysOnRoad, takeRoad, whoTouch } from './road-drives.ts';

const isRight = (manner: RoadManner): boolean => Object.keys(manner).length === 0;

describe('TC-APP-332 mistakes on the motorway (SWR-APP-444, SWR-APP-447)', { timeout }, () => {
  it.each(motorwayEvents)('sees each mistake from the list in any traffic: %s', (event) => {
    const choices = roadChoicesIn(event);
    expect(choices).toHaveLength(3);
    expect(choices.filter(({ manner }) => isRight(manner))).toHaveLength(1);
    for (const { choice, manner } of choices) {
      for (const [index, seed] of triedOnRoad(event).entries()) {
        let touched: string | undefined;
        const taken = takeRoad(event, { seed, help: helpOf(index), manner }, (drive) => {
          touched ??= whoTouch(drive);
        });
        const faults = remarksOnRoad(taken).length;
        expect([choice, seed, faults > 0]).toEqual([choice, seed, !isRight(manner)]);
        expect(touched).toBeUndefined();
        // Each remark has its moment in the drive, and who it is about was there.
        for (const { grade, at, who } of taken.remarks) {
          if (grade === 'good') continue;
          expect(at).toBeGreaterThan(0);
          expect(at).toBeLessThanOrEqual(taken.drive.seconds);
          if (who !== undefined) expect(taken.drive.others.map(({ id }) => id)).toContain(who);
        }
      }
    }
  });

  /** What the teacher sees of a choice, in the first traffic of an event. */
  const seen = (...[event, choice]: Parameters<typeof mannerOf>): string[] =>
    remarksOnRoad(
      takeRoad(event, { seed: must(triedOnRoad(event)[0]), manner: mannerOf(event, choice) }),
    );

  it('sees who comes over too slowly, or never (3 kap. 23 §)', () => {
    expect(seen('onShort', 'slowly')).toContain('speed: slow, miss');
    expect(seen('on', 'toTheEnd')).toEqual(['lane: ended, miss']);
    expect(seen('onByLorry', 'stayBeside')).toEqual(['lane: ended, miss']);
  });

  it('sees who comes over without a look (3 kap. 43 §)', () => {
    expect(seen('onInRow', 'atOnce')).toEqual(['lane: cutIn, help']);
    expect(seen('fastBehind', 'atOnce')).toEqual(['lane: cutIn, miss']);
    expect(seen('blindSpot', 'atOnce')).toEqual(['lane: beside, help']);
  });

  it('sees who brakes on the motorway, comes late to the exit or drives past it (3 kap. 16 § and 23 §)', () => {
    expect(seen('off', 'brakeBefore')).toEqual(['speed: early, miss']);
    expect(seen('off', 'overLate')).toContain('exit: late, help');
    expect(seen('offByLorry', 'passFirst')).toContain('exit: missed, help');
  });

  it('brakes for who does not see the queue (3 kap. 2 §)', () => {
    const manner = mannerOf('offQueue', 'brakeLate');
    const taken = takeRoad('offQueue', { seed: 1, manner });
    expect(remarksOnRoad(taken)).toEqual(['distance: braked, miss']);
    expect(saysOnRoad(taken, 'stop')).toBe(true);
  });

  it('sees who stays in the left lane, or beside the lorry (3 kap. 7 §, 16 § and 37 §)', () => {
    expect(seen('pass', 'passAndStay')).toEqual(['lane: stayed, miss']);
    expect(seen('pass', 'closeFirst')).toContain('distance: close, help');
    expect(seen('passTwo', 'passSlowly')).toEqual(['flow: lingered, miss']);
  });

  it('sees who makes no room, or brakes hard for it (3 kap. 43 § and 16 §)', () => {
    expect(seen('letIn', 'holdSpeed')).toEqual(['flow: noRoom, help']);
    expect(seen('letInFull', 'brakeHard')).toEqual(['flow: slowed, help']);
  });

  it('has the provision behind every remark that breaks one', () => {
    const sections = new Set<string>();
    const without = new Set<string>();
    for (const event of motorwayEvents) {
      for (const { manner } of roadChoicesIn(event)) {
        const [seed] = triedOnRoad(event);
        for (const remark of takeRoad(event, { seed: must(seed), manner }).remarks) {
          const provision = provisionOfRoadRemark(remark);
          if (provision === undefined) without.add(`${remark.subject}: ${remark.why}`);
          else sections.add(provision.section);
        }
      }
    }
    expect([...without].sort()).toEqual(['exit: missed']);
    expect([...sections].sort()).toEqual(
      expect.arrayContaining([
        '3 kap. 16 §',
        '3 kap. 2 §',
        '3 kap. 23 §',
        '3 kap. 37 §',
        '3 kap. 43 §',
        '3 kap. 65 §',
      ]),
    );
  });
});
