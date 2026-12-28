import { describe, expect, it } from 'vitest';

import {
  countryEvents,
  leftTurns,
  railsPlaces,
  railways,
  RoadDrive,
  sharpBend,
  triedOnRoad,
  village,
  wild,
  type CountryEvent,
  type RoadDriver,
} from '../src/index.ts';
import { timeout } from './drives.ts';
import { must } from './must.ts';
import {
  by,
  does,
  finish,
  gas,
  keeps,
  mine,
  remarksOnRoad,
  saysOnRoad,
  takeRoad,
  watching,
  when,
  whoIsHit,
} from './road-drives.ts';

/** The speed with which one comes softly to a place and stops there, in km/h. */
const stops = ({ s, size }: RoadDriver, at: number): number =>
  Math.sqrt(2 * 1.6 * Math.max(0, at - s - size.front)) * 3.6;

describe(
  'TC-APP-374 what the teacher says on the country road (SYS-267 to SYS-269)',
  { timeout },
  () => {
    it('asks for something first', () => {
      const asked = countryEvents.map((event) => must(by(event, 0, []).said[0]).says);
      expect(asked).toEqual([
        ...['followRoad', 'followRoad', 'followRoad'],
        ...['passTractor', 'passCyclist', 'intoVillage'],
        ...['overRails', 'overRails', 'overRails', 'followRoad'],
        ...['passCar', 'passCar', 'followRoad', 'passCar', 'passCar', 'followRoad'],
        ...leftTurns.map(() => 'turnLeftThere'),
        ...['outOfVillage', 'overRails', 'overRails', 'followRoad', 'slowTractor'],
      ]);
    });

    it.each<[CountryEvent, string]>([
      ['ahead', 'easeOff'],
      ['bend', 'slowForBend'],
      ['village', 'slowForVillage'],
      ['barriers', 'stopForLights'],
      ['queueAtRails', 'waitForRoom'],
      ['openRails', 'lookForTrain'],
      ['deer', 'brakeForDeer'],
      ['redLight', 'stopForLights'],
      ['walker', 'slowForWalker'],
      ['queueBehind', 'driveAside'],
    ])('says it earlier the more help it gives: %s, %s', (event, word) => {
      const times = ([0, 1, 2] as const).map((help) => when(by(event, help, gas), word));
      expect(times).toEqual([...times].sort((one, other) => other - one));
      expect(must(times[2])).toBeLessThan(must(times[0]));
      expect(must(times[1])).toBeLessThan(Infinity);
    });

    it('praises a good distance, a good speed and a stop in time', () => {
      const says: Readonly<Partial<Record<CountryEvent, string>>> = {
        ahead: 'goodDistance',
        bend: 'goodBend',
        village: 'goodSign',
        barriers: 'goodStop',
        tractor: 'goodBack',
        deer: 'goodBrake',
        slowCar: 'goodBack',
        overtaken: 'goodLet',
        turnsLeft: 'goodWait',
        leftMeets: 'goodTurn',
        leftQueue: 'goodFlow',
        outOfVillage: 'goodUntilSign',
        redLight: 'goodStop',
        barriersRise: 'goodStop',
        walker: 'goodRoom',
        queueBehind: 'goodAside',
      };
      for (const [event, word] of Object.entries(says)) {
        const taken = takeRoad(event as CountryEvent, { seed: 1 });
        expect([event, saysOnRoad(taken, word)]).toEqual([event, true]);
      }
    });

    it('asks for a longer distance when somebody drives close behind (3 kap. 2 §)', () => {
      const taken = by('closeBehind', 2, gas);
      expect(when(taken, 'longerGap')).toBeLessThan(when(taken, 'easeOff'));
      expect(saysOnRoad(by('ahead', 2, gas), 'longerGap')).toBe(false);
    });

    it('brakes before the bend for whoever comes too fast, and lets them drive on (3 kap. 15 §)', () => {
      const taken = by('bend', 1, gas);
      expect(remarksOnRoad(taken)).toEqual(['speed: bend, miss']);
      expect(taken.drive.ended).toBe('out');
      const drive = new RoadDrive('bend', { seed: 1, help: 1 });
      let fastest = 0;
      finish(
        drive,
        () => {
          does(drive, 'gas');
        },
        () => {
          const { s, speed } = mine(drive);
          if (s > sharpBend.from + 40 && s < sharpBend.to - 40) fastest = Math.max(fastest, speed);
        },
      );
      // Nobody leaves the road, and nobody comes near it.
      expect(fastest ** 2 / sharpBend.radius).toBeLessThan(5);
    });

    it('is content with whoever is only a little too fast at the sign (2 kap. 8 §)', () => {
      const at = (kmh: number): string[] =>
        remarksOnRoad(
          watching('village', (you) => (you.s < village.from - 100 ? 'gas' : keeps(you, kmh))),
        );
      expect(at(48)).toEqual([]);
      expect(at(60)).toEqual(['speed: pastSign, help']);
      expect(at(76)).toEqual(['speed: pastSign, miss']);
    });

    it('stops the car at the red lights, and holds it until they are out (2 kap. 7 §)', () => {
      const drive = new RoadDrive('barriers', { seed: 1, help: 1 });
      const { at } = railways.barriers;
      let isOverOnRed = false;
      const taken = finish(
        drive,
        () => {
          does(drive, 'gas');
        },
        () => {
          const { s, size } = mine(drive);
          const isOn = s + size.front > at - 4 && s - size.rear < at + 4;
          isOverOnRed ||= isOn && drive.shotAt(drive.seconds).rails?.red === true;
        },
      );
      expect(isOverOnRed).toBe(false);
      expect(must(taken.said.find(({ says }) => says === 'stopForLights'))).toMatchObject({
        about: 'brake',
      });
      expect(remarksOnRoad(taken)).toContain('rails: braked, miss');
      expect(drive.ended).toBe('out');
    });

    it('says when it is free, to whoever stands and waits', () => {
      // Softly to the line, and then no foot on the gas any more.
      const line = railways.barriers.at - railsPlaces.line - 1;
      let [stood, isFree] = [false, false];
      const taken = watching('barriers', (you, { line: { says } }) => {
        stood ||= you.speed < 0.1;
        isFree ||= says === 'freeToGo';
        if (isFree) return 'gas';
        if (stood) return 'roll';
        return you.s < line - 80 ? 'gas' : keeps(you, Math.min(80, stops(you, line)));
      });
      expect(saysOnRoad(taken, 'goodStop')).toBe(true);
      expect(saysOnRoad(taken, 'waitForLights')).toBe(true);
      expect(when(taken, 'freeToGo')).toBeGreaterThan(when(taken, 'waitForLights'));
      expect(remarksOnRoad(taken)).toEqual([]);
      expect(taken.drive.ended).toBe('out');
    });

    it('asks whoever stops long before the line to roll on to it', () => {
      const line = railways.barriers.at - railsPlaces.line - 1;
      const [far, near] = [line - 40, line - 0.5];
      let [hasStood, isFree, asked] = [false, false, 0];
      const taken = watching('barriers', (you, { line: { says } }) => {
        hasStood ||= you.speed < 0.1;
        isFree ||= says === 'freeToGo';
        if (hasStood && says === 'stopForLights') asked = Math.max(asked, line - you.s);
        if (isFree) return 'gas';
        const fast = hasStood ? 25 : 80;
        return keeps(you, Math.min(fast, stops(you, hasStood ? near : far)));
      });
      expect(saysOnRoad(taken, 'rollToLine')).toBe(true);
      // Slowly on to the line is right, so nobody says that one has to stop before it is near.
      expect(asked).toBeLessThan(35);
      expect(when(taken, 'waitForLights')).toBeGreaterThan(when(taken, 'rollToLine'));
      expect(remarksOnRoad(taken)).toEqual([]);
      expect(taken.drive.ended).toBe('out');
    });

    it('TC-APP-428 lets the first deer run when the car is 92 to 104 metres away', () => {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const drive = new RoadDrive('deer', { seed, help: 1 });
        let away: number | undefined;
        finish(
          drive,
          () => {
            does(drive, away === undefined ? 'gas' : 'brake');
          },
          (now) => {
            const { s, size } = mine(now);
            const runs = (now.now().animals ?? []).some(({ speed }) => speed > 0);
            if (runs) away ??= wild.at - s - size.front;
          },
        );
        expect(away).toBeGreaterThan(90);
        expect(away).toBeLessThan(105);
      }
    });

    it('brakes for a deer when the learner does not, and nobody is hit (3 kap. 14 §)', () => {
      // Slowly enough for the other one to run, and then with the gas on.
      let hit: string | undefined;
      const drive = new RoadDrive('deer', { seed: 1, help: 1 });
      const taken = finish(
        drive,
        () => {
          does(drive, drive.seconds < 3.4 ? 'gas' : drive.seconds < 6 ? 'brake' : 'gas');
        },
        (now) => {
          hit ??= whoIsHit(now);
        },
      );
      expect(taken.said.map(({ says }) => says)).toContain('brakeForDeer');
      expect(remarksOnRoad(taken).some((remark) => remark.startsWith('animal'))).toBe(true);
      expect(hit).toBeUndefined();
    });

    it('remarks on whoever stands still although it is free (3 kap. 16 §)', () => {
      const taken = by('village', 1, [[1, 'brake']]);
      expect(remarksOnRoad(taken)).toEqual(['flow: stoodFree, miss']);
      expect(saysOnRoad(taken, 'driveOn')).toBe(true);
    });

    it('has no remark on a thumb that holds the brake in time, and one on a thumb that comes late', () => {
      // Before the sign one holds the brake once, down to the new speed.
      const from = (metres: number): string[] => {
        let braked = false;
        return remarksOnRoad(
          watching('village', (you) => {
            braked ||= you.speed * 3.6 < 50;
            return you.s > village.from - metres && !braked
              ? 'brake'
              : keeps(you, braked ? 49 : 80);
          }),
        );
      };
      for (const metres of [60, 90, 130]) expect([metres, from(metres)]).toEqual([metres, []]);
      expect(from(30)).toEqual(['flow: hard, help']);
    });

    it('never blames the learner for the teacher’s own brake', () => {
      for (const event of ['ahead', 'bend', 'barriers', 'openRails'] as const) {
        for (const seed of triedOnRoad(event).slice(0, 4)) {
          const remarks = remarksOnRoad(by(event, 1, gas, seed));
          expect([event, remarks.filter((remark) => remark.startsWith('flow: hard'))]).toEqual([
            event,
            [],
          ]);
        }
      }
    });
  },
);
