import { describe, expect, it } from 'vitest';

import {
  countryEvents,
  railsPlaces,
  railways,
  RoadDrive,
  sharpBend,
  sideRoads,
  triedOnRoad,
  village,
  type CountryEvent,
  type Help,
  type RoadDriver,
} from '../src/index.ts';
import { timeout } from './drives.ts';
import { must } from './must.ts';
import {
  does,
  finish,
  handle,
  looksRound,
  mine,
  remarksOnRoad,
  saysOnRoad,
  takeRoad,
  whoIsHit,
  whoTouch,
  type Act,
  type Acts,
  type OnRoad,
} from './road-drives.ts';

const by = (event: CountryEvent, help: Help, acts: Acts, seed = 1): OnRoad =>
  handle(event, { seed, help, acts });
/** When the teacher first said something, in seconds. */
const when = ({ said }: OnRoad, line: string): number =>
  said.find(({ says }) => says === line)?.at ?? Infinity;
/** Drives with a foot that looks at the road: what one does is worked out before each step. */
const watching = (
  event: CountryEvent,
  foot: (you: RoadDriver, drive: RoadDrive) => Act | undefined,
  { seed = 1, help = 1 }: { seed?: number; help?: Help } = {},
): OnRoad => {
  const drive = new RoadDrive(event, { seed, help });
  return finish(drive, () => {
    const act = foot(mine(drive), drive);
    if (act !== undefined) does(drive, act);
  });
};
/** Whoever holds the gas and does nothing else. */
const gas: Acts = [[0.1, 'gas']];
/** The foot of somebody who wants to drive so fast, in km/h. */
const keeps = ({ speed }: RoadDriver, kmh: number): Act => {
  if (speed * 3.6 > kmh + 2) return 'brake';
  return speed * 3.6 < kmh - 0.5 ? 'gas' : 'roll';
};
/** How far it is to somebody ahead, in metres. */
const gapTo = (you: RoadDriver, ahead: RoadDriver): number =>
  ahead.s - ahead.size.rear - you.s - you.size.front;
/** The speed with which one stays so many seconds behind somebody, in km/h. */
const stays = (you: RoadDriver, ahead: RoadDriver, seconds: number): number =>
  (ahead.speed + (gapTo(you, ahead) - 3 - you.speed * seconds) * 0.3) * 3.6;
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

describe('TC-APP-377 past somebody in the lane of the others (3 kap. 36 §)', { timeout }, () => {
  it('keeps the car behind while somebody comes towards, and lets it out when it is free', () => {
    for (const event of ['tractor', 'cyclist'] as const) {
      for (const seed of triedOnRoad(event).slice(0, 6)) {
        // Up behind the slow one, with the arrow on at once, and the gas as soon as the car is out.
        let tapped = false;
        let wide = 0;
        const taken = watching(
          event,
          (you, { about }) => {
            const slow = must(about[0]);
            const gap = gapTo(you, slow);
            wide = Math.max(wide, you.d);
            if (you.lane.id === 'left')
              return gap < -18 && you.signal === 'straight' ? 'right' : 'gas';
            if (gap < -4) return 'gas';
            if (gap < 40 && !tapped) {
              tapped = true;
              return 'left';
            }
            return keeps(you, Math.min(80, stays(you, slow, 1.7)));
          },
          { seed },
        );
        expect(remarksOnRoad(taken)).toContain('passing: held, miss');
        expect(must(taken.said.find(({ says }) => says === 'heldForMeeting')).tone).toBe('stop');
        expect(taken.drive.ended).toBe('out');
        expect(wide).toBeLessThan(0.1);
      }
    }
  });

  it('waits with its arrow on while somebody drives by, and comes out after them', () => {
    let out = 0;
    for (const seed of triedOnRoad('tractor')) {
      const asked = new Set<string>();
      const taken = watching(
        'tractor',
        (you, { about, others, line: { says } }) => {
          const slow = must(about[0]);
          const gap = gapTo(you, slow);
          if (you.signal === 'left') asked.add(says);
          if (you.lane.id === 'left')
            return gap < -18 && you.signal === 'straight' ? 'right' : 'gas';
          if (gap < -4) return 'gas';
          // The arrow is on just before the last of a few drives by. The next one is far away.
          const come = others.filter(({ lane, s }) => lane.towards === true && s > you.s);
          const [last, next] = come.sort((one, other) => one.s - other.s);
          const isNext =
            last !== undefined &&
            (next === undefined || next.s - last.s > 900) &&
            last.s - you.s < (last.speed + you.speed) * 3.2;
          if (isNext && you.signal === 'straight' && gap < 60) return 'left';
          return keeps(you, Math.min(80, stays(you, slow, 2.2)));
        },
        { seed },
      );
      if (asked.has('waitForMeeting') && taken.remarks[0]?.why === 'free') out += 1;
    }
    expect(out).toBeGreaterThan(0);
  });

  /**
   * Learners who do what the teacher says. `reacts` is how long it takes them
   * to find the arrow, and `gas` when they press the gas, in seconds after the
   * car has begun to go out. The eager one holds it from the tap on.
   */
  const learners = [
    ['quick', { reacts: 0.4, gas: 0 }],
    ['ordinary', { reacts: 0.9, gas: 0.3 }],
    ['slow', { reacts: 1.6, gas: 0.9 }],
    ['eager', { reacts: 0.9, gas: undefined }],
  ] as const;

  it.each(learners)(
    'has time for the look, the arrows and the way back, for a learner who is %s (D-225)',
    (_, { reacts, gas }) => {
      for (const event of ['tractor', 'cyclist'] as const) {
        for (const help of [0, 1, 2] as const) {
          for (const seed of triedOnRoad(event)) {
            const drive = new RoadDrive(event, { seed, help, looksFor: looksRound });
            let hit: string | undefined;
            let [saidFor, says] = [0, ''];
            let [behind, isFree, out] = [Infinity, Infinity, Infinity];
            const taken = finish(
              drive,
              () => {
                const you = mine(drive);
                const slow = must(drive.about[0]);
                const gap = gapTo(you, slow);
                saidFor = drive.line.says === says ? saidFor + 1 / 60 : 0;
                ({ says } = drive.line);
                if (gap < you.speed * 3) behind = Math.min(behind, drive.seconds);
                if (says === 'freeToPass') isFree = Math.min(isFree, drive.seconds);
                if (you.lane.id === 'left') out = Math.min(out, drive.seconds);
                const hears = saidFor > reacts && drive.signal === 'straight';
                if (hears && says === 'freeToPass') does(drive, 'left');
                if (hears && says === 'backRight') does(drive, 'right');
                const goes =
                  gas === undefined ? drive.signal === 'left' : drive.seconds > out + gas;
                const isPast = goes || gap < 0 || drive.seconds > out + (gas ?? 0);
                does(drive, isPast ? 'gas' : keeps(you, Math.min(80, stays(you, slow, 2.3))));
              },
              (now) => {
                hit ??= whoTouch(now);
              },
            );
            const drives = [event, help, seed];
            // Whoever needed the teacher to see that it is free hears that, and nothing else.
            const heard = remarksOnRoad(taken).filter((one) => one !== 'signals: told, help');
            expect([...drives, hit, heard]).toEqual([...drives, undefined, []]);
            expect([...drives, taken.remarks[0]?.why]).toEqual([...drives, 'free']);
            // Nobody has to wait for long behind somebody slow.
            expect(isFree - behind).toBeLessThan(6);
            expect(drive.seconds).toBeLessThan(48);
          }
        }
      }
    },
  );

  it('says that the line is whole when somebody wants over it (3 kap. 11 §)', () => {
    const taken = by('bend', 1, [
      [0.5, 'gas'],
      [5.4, 'left'],
      [6.4, 'brake'],
      [8.6, 'roll'],
    ]);
    expect(must(taken.said.find(({ says }) => says === 'wholeLine'))).toMatchObject({
      tone: 'tip',
      about: 'signal',
    });
    expect(mine(taken.drive).lane.id).toBe('right');
  });

  it('takes the car back before it meets somebody, when the learner forgets to go back', () => {
    let saved = 0;
    for (const seed of triedOnRoad('cyclist')) {
      let hit: string | undefined;
      let tapped = false;
      const drive = new RoadDrive('cyclist', { seed, help: 1 });
      const taken = finish(
        drive,
        () => {
          const you = mine(drive);
          const slow = must(drive.about[0]);
          if (!tapped && drive.line.says === 'freeToPass') {
            tapped = true;
            does(drive, 'left');
          }
          const isOut = you.lane.id === 'left' || gapTo(you, slow) < 0;
          does(drive, isOut ? 'gas' : keeps(you, Math.min(80, stays(you, slow, 2))));
        },
        (now) => {
          hit ??= whoTouch(now);
        },
      );
      const remarks = remarksOnRoad(taken);
      expect([seed, hit, drive.ended]).toEqual([seed, undefined, 'out']);
      expect(remarks.length).toBeGreaterThan(0);
      if (!remarks.includes('passing: saved, miss')) continue;
      saved += 1;
      expect(mine(drive).lane.id).toBe('right');
    }
    expect(saved).toBeGreaterThan(2);
  });

  it('says when it is free, to whoever stays behind', () => {
    // Behind the tractor until it turns off to the farm, and then on.
    const taken = watching('tractor', (you, { about }) => {
      const slow = must(about[0]);
      const isOff = slow.s > sideRoads.farm.at + 5;
      return keeps(you, isOff ? 80 : Math.min(80, stays(you, slow, 2.6)));
    });
    expect(saysOnRoad(taken, 'freeToPass')).toBe(true);
    // To stay behind until the tractor turns off is right too.
    expect(remarksOnRoad(taken)).toEqual([]);
    expect(taken.remarks[0]).toMatchObject({ subject: 'passing', why: 'waited', grade: 'good' });
  });
});
