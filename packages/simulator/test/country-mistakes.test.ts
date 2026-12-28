import { describe, expect, it } from 'vitest';

import {
  countryEvents,
  provisionOfRoadRemark,
  provisionsOnRoad,
  roadChoicesIn,
  triedOnRoad,
  type RoadManner,
} from '../src/index.ts';
import { helpOf, timeout } from './drives.ts';
import { must } from './must.ts';
import {
  keeps,
  mannerOf,
  remarksOnRoad,
  saysOnRoad,
  takeRoad,
  watching,
  whoIsHit,
  whoTouch,
} from './road-drives.ts';

const isRight = (manner: RoadManner): boolean => Object.keys(manner).length === 0;

describe('TC-APP-371 mistakes on the country road', { timeout }, () => {
  it.each(countryEvents)('sees each mistake from the list in any traffic: %s', (event) => {
    const choices = roadChoicesIn(event);
    const cited = provisionsOnRoad(event);
    expect(choices).toHaveLength(3);
    expect(choices.filter(({ manner }) => isRight(manner))).toHaveLength(1);
    for (const { choice, manner } of choices) {
      for (const [index, seed] of triedOnRoad(event).entries()) {
        let hit: string | undefined;
        const taken = takeRoad(event, { seed, help: helpOf(index), manner }, (drive) => {
          hit ??= whoTouch(drive) ?? whoIsHit(drive);
        });
        const faults = remarksOnRoad(taken).length;
        expect([choice, seed, faults > 0]).toEqual([choice, seed, !isRight(manner)]);
        expect(hit).toBeUndefined();
        // Each remark has its moment in the drive, and who it is about was there.
        for (const remark of taken.remarks) {
          const provision = provisionOfRoadRemark(remark);
          if (provision !== undefined) expect(cited).toContainEqual(provision);
          if (remark.grade === 'good') continue;
          expect(remark.at).toBeGreaterThan(0);
          expect(remark.at).toBeLessThanOrEqual(taken.drive.seconds);
          const { who } = remark;
          if (who !== undefined) expect(taken.drive.others.map(({ id }) => id)).toContain(who);
        }
      }
    }
  });

  /** What the teacher sees of a choice, in the first traffic of an event. */
  const taken = (...[event, choice]: Parameters<typeof mannerOf>) =>
    takeRoad(event, { seed: must(triedOnRoad(event)[0]), manner: mannerOf(event, choice) });
  const seen = (...choice: Parameters<typeof mannerOf>): string[] =>
    remarksOnRoad(taken(...choice));

  it('sees who comes too near, or brakes hard for somebody they saw in time (3 kap. 2 § and 16 §)', () => {
    expect(seen('ahead', 'holdSpeed')).toEqual(['distance: braked, miss']);
    expect(seen('ahead', 'brakeHard')).toEqual(['flow: hard, miss']);
    expect(seen('closeBehind', 'closeUp')).toEqual(['distance: close, help']);
  });

  it('sees who comes too fast into the bend, or brakes in it (3 kap. 15 §)', () => {
    expect(seen('bend', 'holdSpeed')).toEqual(['speed: bend, miss']);
    expect(seen('bend', 'brakeInBend')).toEqual(['speed: inBend, help']);
    expect(saysOnRoad(taken('bend', 'brakeInBend'), 'brakesInBend')).toBe(true);
  });

  it('sees who has not slowed down at the sign, or brakes hard there (3 kap. 16 §)', () => {
    expect(seen('village', 'slowAfterSign')).toEqual(['speed: pastSign, miss']);
    expect(seen('village', 'brakeAtSign')).toEqual(['flow: hard, miss']);
  });

  it('sees who wants past somebody while others come towards, or is too near before it (3 kap. 36 § and 2 §)', () => {
    for (const event of ['tractor', 'cyclist'] as const) {
      expect(seen(event, 'passNow')).toEqual(['passing: held, miss']);
      expect(saysOnRoad(taken(event, 'passNow'), 'heldForMeeting')).toBe(true);
      // Without a distance one has no speed when it is free, and needs longer past.
      expect(seen(event, 'closeUpFirst')).toContain('distance: close, help');
    }
  });

  it('sees who wants past somebody where the line is whole, or stays in the other lane (3 kap. 11 § and 37 §)', () => {
    expect(seen('wholeLine', 'passNow')).toEqual(['passing: line, miss']);
    expect(saysOnRoad(taken('wholeLine', 'passNow'), 'heldForLine')).toBe(true);
    expect(seen('slowCar', 'passAndStay')).toContain('lane: stayed, miss');
    expect(seen('shortGap', 'passNow')).toEqual(['passing: held, miss']);
  });

  it('sees who wants out when somebody behind has begun, or past somebody who turns left (3 kap. 32 §)', () => {
    expect(seen('passedFirst', 'passNow')).toEqual(['passing: behind, miss']);
    expect(saysOnRoad(taken('passedFirst', 'passNow'), 'heldForPasser')).toBe(true);
    expect(seen('turnsLeft', 'passNow')).toEqual(['passing: turns, miss']);
    expect(saysOnRoad(taken('turnsLeft', 'passNow'), 'heldForTurn')).toBe(true);
    expect(seen('turnsLeft', 'holdSpeed')).toEqual(['distance: braked, miss']);
  });

  it('sees who speeds up while somebody drives past, or brakes hard for them (3 kap. 38 § and 16 §)', () => {
    expect(seen('overtaken', 'speedUp')).toEqual(['passing: spedUp, miss']);
    expect(saysOnRoad(taken('overtaken', 'speedUp'), 'spedUp')).toBe(true);
    expect(seen('overtaken', 'brakeHard')).toEqual(['flow: hard, miss']);
  });

  it('sees who turns left before somebody who comes, or comes too fast to the corner (3 kap. 24 § and 15 §)', () => {
    expect(seen('leftMeets', 'turnBefore')).toEqual(['turn: braked, miss']);
    expect(seen('leftHidden', 'turnBefore')).toEqual(['turn: braked, miss']);
    expect(seen('leftHidden', 'turnBehindLorry')).toEqual(['turn: braked, miss']);
    for (const event of ['leftFree', 'leftPassed'] as const) {
      expect(seen(event, 'holdSpeed')).toEqual(['speed: corner, miss']);
      expect(saysOnRoad(taken(event, 'holdSpeed'), 'tooFastToTurn')).toBe(true);
    }
  });

  it('sees who turns left without a thought for those behind, or shows it late (3 kap. 26 § and 65 §)', () => {
    expect(seen('leftPassed', 'turnNow')).toEqual(['turn: behind, miss']);
    expect(seen('leftQueue', 'stopAndWait')).toEqual(['turn: queue, miss']);
    expect(saysOnRoad(taken('leftQueue', 'stopAndWait'), 'stopsQueue')).toBe(true);
    expect(seen('leftClose', 'brakeHard')).toEqual(['flow: hard, miss']);
    for (const event of ['leftFree', 'leftClose', 'leftMeets'] as const) {
      expect(seen(event, 'signalLate')).toEqual(['signals: late, help']);
    }
  });

  it('sees who does not wait for the lights, for the train or for room (2 kap. 7 §)', () => {
    expect(seen('barriers', 'hurryOver')).toEqual(['rails: braked, miss']);
    expect(seen('barriers', 'goWhileRising')).toEqual(['rails: early, miss']);
    expect(seen('queueAtRails', 'followOver')).toEqual(['rails: noRoom, miss']);
    expect(seen('queueAtRails', 'goWhenItMoves')).toEqual(['rails: noRoom, miss']);
    expect(must(seen('openRails', 'holdSpeed')[0])).toMatch(/^rails: (fast|braked), miss$/u);
  });

  it('sees who does not wait until red lights are out, with barriers or without (2 kap. 7 §)', () => {
    expect(seen('redLight', 'goWithoutTrain')).toEqual(['rails: early, miss']);
    expect(seen('redLight', 'hurryOver')).toEqual(['rails: braked, miss']);
    expect(seen('barriersRise', 'hurryOver')).toEqual(['rails: early, miss']);
    expect(seen('barriersRise', 'goNearlyUp')).toEqual(['rails: early, miss']);
  });

  it('sees who drives faster before the sign that lets them (2 kap. 8 § VMF)', () => {
    for (const choice of ['fasterInSight', 'fasterAfterHouses'] as const) {
      expect(seen('outOfVillage', choice)).toEqual(['speed: beforeSign, miss']);
      expect(saysOnRoad(taken('outOfVillage', choice), 'waitForSign')).toBe(true);
    }
  });

  it('sees who drives close and fast past somebody on foot, or brakes hard for them (3 kap. 14 § and 2 kap. 1 §)', () => {
    expect(seen('walker', 'holdSpeed')).toEqual(['walker: close, miss']);
    expect(saysOnRoad(taken('walker', 'holdSpeed'), 'closeToWalker')).toBe(true);
    expect(seen('walker', 'brakeHard')).toEqual(['flow: hard, help']);
    // Without room one drives past slowly.
    const slowly = (kmh: number): string[] => {
      const past = watching('walker', (you, drive) => {
        const { onFoot } = drive.shotAt(drive.seconds);
        const isNear = onFoot !== undefined && onFoot.s > you.s - 5 && onFoot.s < you.s + 130;
        return keeps(you, isNear ? kmh : 78);
      });
      return past.remarks.map(({ why, grade }) => `${why}, ${grade}`);
    };
    expect(slowly(28)).toEqual(['slowly, good']);
    expect(slowly(50)[0]).toBe('close, help');
  });

  it('sees who keeps a queue behind, or stops it on the road (3 kap. 38 § and 47 §)', () => {
    expect(seen('queueBehind', 'stayAhead')).toEqual(['aside: stayed, miss']);
    expect(saysOnRoad(taken('queueBehind', 'stayAhead'), 'holdsUpQueue')).toBe(true);
    expect(must(seen('queueBehind', 'stopOnRoad')[0])).toBe('aside: stopped, miss');
    expect(saysOnRoad(taken('queueBehind', 'stopOnRoad'), 'stopsQueue')).toBe(true);
  });

  it('sees who does not slow down for a deer, or drives on before the next one (3 kap. 14 §)', () => {
    // The first one runs so near the car that the teacher has to brake.
    expect(seen('deer', 'holdSpeed')).toEqual(['animal: braked, miss']);
    expect(seen('deer', 'brakeAndGo')).toEqual(['animal: early, help']);
    // Somebody slows down for the first one, and is fast again before the next one.
    let began = Infinity;
    const brakesOnce = watching('deer', (you, drive) => {
      const { seconds } = drive;
      const runs = (drive.now().animals ?? []).some(({ speed }) => speed > 0);
      if (runs) began = Math.min(began, seconds);
      return keeps(you, seconds > began && seconds < began + 2.4 ? 45 : 80);
    });
    expect(remarksOnRoad(brakesOnce)).toEqual(['animal: fast, miss']);
  });
});
