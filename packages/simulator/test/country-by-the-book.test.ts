import { describe, expect, it } from 'vitest';

import {
  asksIn,
  countryEvents,
  layBy,
  leftTurns,
  offRoad,
  railways,
  seedOnRoad,
  sharpBend,
  sideRoads,
  train,
  triedOnRoad,
  village,
  wild,
  type CountryEvent,
  type RoadDrive,
  type RoadDriver,
} from '../src/index.ts';
import { helpOf, timeout } from './drives.ts';
import { must } from './must.ts';
import { looksRound, mine, remarksOnRoad, takeRoad, whoIsHit, whoTouch } from './road-drives.ts';

const by = (drive: RoadDrive): RoadDriver => must(drive.about[0]);
/** How many seconds behind who is ahead the learner drives. */
const secondsTo = (you: RoadDriver, ahead: RoadDriver): number =>
  (ahead.s - ahead.size.rear - you.s - you.size.front) / you.speed;
/** Whether somebody comes towards the learner, and has not met them yet. */
const isMet = ({ movers, others }: RoadDrive): boolean =>
  others.some(({ lane, s }) => lane.towards === true && s > must(movers[0]).s);
/** How far it is to the next one who comes towards the learner, in metres. */
const toNext = ({ movers, others }: RoadDrive): number =>
  Math.min(
    ...others
      .filter(({ lane, s }) => lane.towards === true && s > must(movers[0]).s)
      .map(({ s }) => s - must(movers[0]).s),
  );

/** The drives in which one drives past somebody slow, and what went well in it then. */
const passing = ['tractor', 'cyclist', 'slowCar', 'shortGap', 'wholeLine', 'passedFirst'] as const;
const wentWell: Readonly<Record<(typeof passing)[number], string>> = {
  tractor: 'free',
  cyclist: 'free',
  slowCar: 'free',
  shortGap: 'free',
  wholeLine: 'afterLine',
  passedFirst: 'letFirst',
};

describe('TC-APP-370 by the rules on the country road', { timeout }, () => {
  it.each(countryEvents)('gets no remark in any traffic: %s', (event) => {
    for (const [index, seed] of triedOnRoad(event).entries()) {
      let hit: string | undefined;
      const taken = takeRoad(event, { seed, help: helpOf(index) }, (drive) => {
        hit ??= whoTouch(drive) ?? whoIsHit(drive);
      });
      expect({ seed, remarks: remarksOnRoad(taken) }).toEqual({ seed, remarks: [] });
      expect(taken.drive.ended).toBe('out');
      expect(hit).toBeUndefined();
      expect(taken.horns).toEqual([]);
      // Nobody has to sit through a long drive, although one waits for a train.
      expect(taken.drive.seconds).toBeGreaterThan(12);
      expect(taken.drive.seconds).toBeLessThan(40);
    }
  });

  // The teacher is silent, as in a film, so nobody is told when it is free.
  it.each([
    ['the learner', { looksFor: looksRound }],
    ['somebody in a film', { manner: { looks: 3 } }],
  ])('drives past somebody when %s looks round before each arrow (D-225)', (_, looks) => {
    for (const event of passing) {
      for (const seed of triedOnRoad(event)) {
        let hit: string | undefined;
        const taken = takeRoad(event, { seed, help: 0, ...looks }, (drive) => {
          hit ??= whoTouch(drive);
        });
        const [first] = taken.remarks;
        expect([event, seed, hit, remarksOnRoad(taken)]).toEqual([event, seed, undefined, []]);
        expect([event, seed, first?.why]).toEqual([event, seed, wentWell[event]]);
        expect(taken.drive.seconds).toBeLessThan(45);
      }
    }
  });

  // With a look round before each arrow there is less time, and one can slow down instead of driving out.
  it.each<[CountryEvent, readonly string[]]>([
    ['walker', ['room', 'slowly']],
    ['queueBehind', ['letBy']],
  ])('has time for the looks before each arrow too: %s (D-225)', (event, right) => {
    for (const seed of triedOnRoad(event)) {
      let hit: string | undefined;
      const taken = takeRoad(event, { seed, help: 0, looksFor: looksRound }, (drive) => {
        hit ??= whoTouch(drive) ?? whoIsHit(drive);
      });
      expect([seed, hit, remarksOnRoad(taken)]).toEqual([seed, undefined, []]);
      expect(right).toContain(must(taken.remarks[0]).why);
      expect(taken.drive.seconds).toBeLessThan(42);
    }
  });

  it('has asphalt under everyone who drives there', () => {
    let nearest = -Infinity;
    for (const event of countryEvents) {
      takeRoad(event, { seed: must(triedOnRoad(event)[1]) }, ({ road, movers }) => {
        for (const { s, d, size, gone, turnsOff } of movers) {
          // Whoever turns off comes to the asphalt of the side road.
          if (gone || turnsOff !== undefined) continue;
          const aside = [d - size.half, d + size.half].map((edge) => offRoad(road, s, edge));
          nearest = Math.max(nearest, ...aside);
        }
      });
    }
    expect(nearest).toBeLessThan(0);
  });

  it.each<[CountryEvent, (drive: RoadDrive, you: RoadDriver) => boolean]>([
    ['ahead', (drive, you) => by(drive).signal === 'right' && by(drive).s > you.s],
    [
      'closeBehind',
      ({ about }, you) =>
        about.some((one) => one.s > you.s) &&
        about.some((one) => one.s < you.s && secondsTo(one, you) < 1.4),
    ],
    ['bend', (_, { s }) => s > sharpBend.sign && s < sharpBend.from - 60],
    ['village', (_, { s, speed }) => s < village.from - 60 && speed * 3.6 > 70],
    [
      'tractor',
      (drive, you) => by(drive).form === 'tractor' && by(drive).s > you.s && isMet(drive),
    ],
    ['cyclist', (drive, you) => by(drive).kind === 'bike' && by(drive).s > you.s && isMet(drive)],
    ['barriers', (drive) => drive.shotAt(drive.seconds).rails?.red === true],
    [
      'queueAtRails',
      ({ about }) => about.length > 1 && about.every(({ s }) => s > railways.barriers.at),
    ],
    ['openRails', (_, { s, speed }) => s < railways.open.at - 90 && speed * 3.6 > 70],
    [
      'deer',
      (drive, { s }) =>
        s < wild.at && drive.shotAt(drive.seconds).animals?.some(({ speed }) => speed > 0) === true,
    ],
    ['slowCar', (drive, you) => by(drive).speed * 3.6 < 51 && by(drive).s > you.s],
    ['shortGap', (drive, you) => by(drive).s > you.s && toNext(drive) > 160 && toNext(drive) < 280],
    [
      'wholeLine',
      (drive, { s }) => by(drive).s > s && by(drive).s < sharpBend.from && s > sharpBend.sign - 5,
    ],
    [
      'overtaken',
      (drive, you) =>
        by(drive).signal === 'left' && by(drive).s < you.s && secondsTo(by(drive), you) < 1.2,
    ],
    [
      'passedFirst',
      ({ about }, you) =>
        about.some((one) => one.s > you.s) &&
        about.some((one) => one.s < you.s && one.lane.id === 'left' && one.speed > you.speed),
    ],
    ['turnsLeft', (drive, you) => by(drive).signal === 'left' && by(drive).s > you.s],
    ['leftFree', (drive) => !isMet(drive)],
    ['leftClose', (drive, you) => by(drive).s < you.s && secondsTo(by(drive), you) < 1],
    ['leftMeets', (drive) => by(drive).lane.towards === true && isMet(drive)],
    [
      'leftQueue',
      (drive, you) =>
        drive.about.length > 3 && drive.about.every(({ s }) => s < you.s) && isMet(drive),
    ],
    [
      'leftHidden',
      ({ about: [lorry, hidden] }) =>
        lorry?.kind === 'truck' && must(hidden).s > lorry.s && must(hidden).s < lorry.s + 40,
    ],
    [
      'leftPassed',
      (drive, you) => by(drive).lane.id === 'left' && by(drive).s < you.s && !isMet(drive),
    ],
    ['outOfVillage', (_, { s, speed }) => s < village.to - 60 && speed * 3.6 < 51],
    // It blinks, and no train is to be seen.
    [
      'redLight',
      (drive) => {
        const { rails } = drive.shotAt(drive.seconds);
        const far = rails?.train === undefined || rails.train < -300;
        return rails?.red === true && rails.at === railways.open.at && far;
      },
    ],
    // The train is past, and the barriers are not all the way up.
    [
      'barriersRise',
      (drive) => {
        const { rails } = drive.shotAt(drive.seconds);
        return rails?.red === true && rails.down > 0 && (rails.train ?? Infinity) > train.long;
      },
    ],
    // They walk towards the learner, on the shoulder beside the learner's lane.
    [
      'walker',
      (drive, { s, d }) => {
        const { onFoot } = drive.shotAt(drive.seconds);
        return must(onFoot).s > s + 60 && must(onFoot).d < d;
      },
    ],
    [
      'queueBehind',
      ({ about }, { s, speed }) =>
        s < layBy.into && speed * 3.6 < 31 && about.length === 4 && about.every((one) => one.s < s),
    ],
  ])('is as the list says where the learner has to decide: %s', (event, isTrue) => {
    for (const seed of triedOnRoad(event)) {
      let decides: number | undefined;
      let decided = false;
      takeRoad(event, { seed }, (drive) => {
        if (drive.decides) decides ??= drive.seconds;
        // The lights and the deer have begun a moment later.
        if (decided || decides === undefined || drive.seconds < decides + 0.1) return;
        decided = true;
        expect([seed, isTrue(drive, mine(drive))]).toEqual([seed, true]);
      });
      expect(decided).toBe(true);
    }
  });

  it('ends past what the drive was about, in the right lane', () => {
    const past: Readonly<Record<CountryEvent, number>> = {
      ahead: sideRoads.first.at,
      closeBehind: sideRoads.first.at,
      bend: sharpBend.to,
      tractor: 915,
      cyclist: 960,
      village: village.from,
      barriers: railways.barriers.at,
      queueAtRails: railways.barriers.at,
      openRails: railways.open.at,
      deer: wild.at,
      slowCar: 915,
      shortGap: 915,
      wholeLine: sharpBend.to,
      overtaken: 912,
      passedFirst: 915,
      turnsLeft: sideRoads.across.at,
      leftFree: sideRoads.across.at,
      leftClose: sideRoads.across.at,
      leftMeets: sideRoads.across.at,
      leftQueue: sideRoads.across.at,
      leftHidden: sideRoads.across.at,
      leftPassed: sideRoads.across.at,
      outOfVillage: village.to,
      redLight: railways.open.at,
      barriersRise: railways.barriers.at,
      walker: 985 + 220,
      queueBehind: layBy.out,
    };
    for (const event of countryEvents) {
      const { drive } = takeRoad(event, { seed: must(triedOnRoad(event)[0]) });
      // Whoever drives slowly keeps at the edge of the road (3 kap. 7 §).
      const lane = event === 'queueBehind' ? 'edge' : 'right';
      expect([event, mine(drive).lane.id]).toEqual([event, lane]);
      expect(mine(drive).s).toBeGreaterThan(past[event]);
    }
  });

  it('judges what the drive was about, and first what matters most there', () => {
    const first = Object.fromEntries(
      countryEvents.map((event) => {
        const { remarks } = takeRoad(event, { seed: must(triedOnRoad(event)[0]) });
        return [event, remarks.map(({ subject }) => subject)];
      }),
    );
    expect(first).toEqual({
      ahead: ['distance', 'flow'],
      closeBehind: ['distance', 'flow'],
      bend: ['speed'],
      tractor: ['passing', 'distance', 'lane', 'signals'],
      cyclist: ['passing', 'distance', 'lane', 'signals'],
      village: ['speed'],
      barriers: ['rails'],
      queueAtRails: ['rails'],
      openRails: ['rails'],
      deer: ['animal'],
      slowCar: ['passing', 'distance', 'lane', 'signals'],
      shortGap: ['passing', 'distance', 'lane', 'signals'],
      wholeLine: ['passing', 'distance', 'lane', 'signals'],
      overtaken: ['passing'],
      passedFirst: ['passing', 'distance', 'lane', 'signals'],
      turnsLeft: ['passing', 'distance', 'flow'],
      leftFree: ['turn', 'signals', 'flow'],
      leftClose: ['turn', 'signals', 'flow'],
      leftMeets: ['turn', 'signals', 'flow'],
      leftQueue: ['turn'],
      leftHidden: ['turn', 'signals', 'flow'],
      leftPassed: ['turn', 'signals', 'flow'],
      outOfVillage: ['speed'],
      redLight: ['rails'],
      barriersRise: ['rails'],
      walker: ['walker'],
      queueBehind: ['aside'],
    });
  });

  it('asks for a few things, and for more than one situation each', () => {
    expect(countryEvents.map(asksIn)).toEqual([
      ...['follow', 'follow', 'follow'],
      ...['overtake', 'overtake', 'village'],
      ...['rails', 'rails', 'rails', 'follow'],
      ...['overtake', 'overtake', 'follow', 'overtake', 'overtake', 'follow'],
      ...leftTurns.map(() => 'turn'),
      ...['village', 'rails', 'rails', 'follow', 'follow'],
    ]);
  });

  it('gives the same drive for a seed, and another one for the next', () => {
    const start = (seed: number): number[] =>
      takeRoad('tractor', { seed })
        .drive.shotAt(0)
        .moments.map(({ at }) => at);
    expect(start(4)).toEqual(start(4));
    expect(start(4)).not.toEqual(start(5));
    const seeds = Array.from({ length: 12 }, (_, number) => seedOnRoad('tractor', number));
    expect(new Set(seeds).size).toBe(12);
    expect(seedOnRoad('tractor', 12)).toBe(seeds[0]);
  });
});
