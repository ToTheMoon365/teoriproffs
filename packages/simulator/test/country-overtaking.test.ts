import { describe, expect, it } from 'vitest';

import { RoadDrive, sideRoads, triedOnRoad, type CountryEvent, type Help } from '../src/index.ts';
import { timeout } from './drives.ts';
import { must } from './must.ts';
import {
  by,
  does,
  finish,
  gapTo,
  gas,
  keeps,
  looksRound,
  mine,
  remarksOnRoad,
  saysOnRoad,
  stays,
  watching,
  when,
  whoTouch,
  type OnRoad,
} from './road-drives.ts';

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

  /** The drives in which one comes past somebody, and what went well in each. */
  const wellIn = {
    tractor: 'free',
    cyclist: 'free',
    slowCar: 'free',
    shortGap: 'free',
    wholeLine: 'afterLine',
    passedFirst: 'letFirst',
  } as const;
  type Passed = keyof typeof wellIn;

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
      for (const [event, wentWell] of Object.entries(wellIn)) {
        for (const help of [0, 1, 2] as const) {
          for (const seed of triedOnRoad(event as Passed).slice(0, 6)) {
            const drive = new RoadDrive(event as Passed, { seed, help, looksFor: looksRound });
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
            expect([...drives, taken.remarks[0]?.why]).toEqual([...drives, wentWell]);
            // Nobody has to wait for long behind somebody slow, when it is not for a gap, a line or somebody behind.
            const goesSoon = ['tractor', 'cyclist', 'slowCar'].includes(event);
            expect(isFree - behind).toBeLessThan(goesSoon ? 6 : 24);
            expect(drive.seconds).toBeLessThan(52);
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

describe(
  'TC-APP-421 nobody drives past somebody there and then (3 kap. 11, 32 and 38 §§)',
  { timeout },
  () => {
    /** Somebody who comes up behind the slow one, and does nothing else. */
    const staysBehind = (event: CountryEvent, help: Help, seed = 1): OnRoad =>
      watching(
        event,
        (you, { about }) => keeps(you, Math.min(80, stays(you, must(about[0]), 2.6))),
        {
          seed,
          help,
        },
      );
    const heard = ({ said }: OnRoad): string[] => said.map(({ says }) => says);

    it('says what one waits for behind somebody slow, to whoever wants much help', () => {
      expect(heard(staysBehind('wholeLine', 2))).toEqual(
        expect.arrayContaining(['waitForLine', 'waitOnLine', 'freeToPass']),
      );
      expect(heard(staysBehind('passedFirst', 2))).toEqual(
        expect.arrayContaining(['waitForPasser', 'freeToPass']),
      );
      expect(heard(staysBehind('turnsLeft', 2))).toContain('waitForTurn');
      // Whoever wants little help has to see it on their own.
      for (const event of ['wholeLine', 'passedFirst', 'turnsLeft'] as const) {
        const words = heard(staysBehind(event, 0)).join(' ');
        expect(words).not.toMatch(/waitForLine|waitOnLine|waitForPasser|waitForTurn/u);
      }
    });

    it('holds the car when the line is whole before it is out (3 kap. 11 §)', () => {
      // The arrow is on just before the whole line, and the look round takes a while.
      for (const looksFor of [0, looksRound]) {
        const drive = new RoadDrive('wholeLine', { seed: 1, help: 1, looksFor });
        let wide = 0;
        let tapped = false;
        const taken = finish(
          drive,
          () => {
            const you = mine(drive);
            if (!tapped) does(drive, 'left');
            tapped = true;
            does(drive, keeps(you, Math.min(60, stays(you, must(drive.about[0]), 2.6))));
          },
          () => {
            if (drive.seconds < 15) wide = Math.max(wide, mine(drive).d);
          },
        );
        expect(remarksOnRoad(taken)).toContain('passing: line, miss');
        expect(saysOnRoad(taken, 'heldForLine')).toBe(true);
        expect(wide).toBe(0);
      }
    });

    it('lets somebody drive past, and says when one may speed up again (3 kap. 38 §)', () => {
      for (const seed of triedOnRoad('overtaken')) {
        // Whoever does not touch a pedal rolls on, and then there is nobody to wait for.
        const taken = by('overtaken', 2, [], seed);
        expect([seed, remarksOnRoad(taken)]).toEqual([seed, []]);
        expect(when(taken, 'letPast')).toBeLessThan(when(taken, 'goodLet'));
        expect(when(taken, 'goodLet')).toBeLessThan(when(taken, 'speedAgain'));
        // Whoever holds the gas makes it harder for them.
        const [remark, ...more] = remarksOnRoad(by('overtaken', 1, gas, seed));
        expect([seed, more]).toEqual([seed, []]);
        expect(remark).toMatch(/^passing: spedUp/u);
      }
    });

    it('has nobody in the way of those who come towards, whatever the learner does', () => {
      // The learner drives as fast as they do, so that they never come past.
      for (const seed of triedOnRoad('overtaken')) {
        let hit: string | undefined;
        const drive = new RoadDrive('overtaken', { seed, help: 0 });
        const who = must(drive.about[0]);
        const taken = finish(
          drive,
          () => {
            const you = mine(drive);
            const isOut = who.lane.id === 'left' && who.change === undefined;
            does(drive, isOut && who.s < you.s ? 'gas' : keeps(you, 50));
          },
          (now) => {
            hit ??= whoTouch(now);
          },
        );
        expect([seed, hit, taken.drive.ended]).toEqual([seed, undefined, 'out']);
      }
    });
  },
);
