// Those who walk in the learner's own drives through a roundabout: they come in
// good time, whoever lets them pass hears that it was right, whoever does not
// hears why, and nobody is hit (3 kap. 61 §).
import { describe, expect, it } from 'vitest';

import { Drive, traffics, tried, walkedWays, type WalkedWay } from '../src/index.ts';
import type { Manner } from '../src/stand-in.ts';
import type { Help, Judged } from '../src/teacher.ts';
import { exits, helpOf, remarksOf, take, timeout, type Setting, type Taken } from './drives.ts';
import { must } from './must.ts';
import { roomTo } from './room-to.ts';

type Walked = Setting & { readonly walks: WalkedWay; readonly help: Help };

/** Drives in which somebody walks over the road there, to each road out and with each amount of help by turns. */
const drivesWith = (
  walks: WalkedWay,
  traffic: Setting['traffic'] = 'none',
  help?: Help,
): Walked[] =>
  tried[traffic].map((seed, index) => ({
    walks,
    traffic,
    seed,
    to: must(exits[(index + Math.floor(index / 4)) % 4]),
    help: help ?? helpOf(index),
  }));
const nameOf = ({ walks, traffic, to, seed, help }: Walked): string =>
  `${walks}, ${traffic}, ${to}, seed ${String(seed)}, help ${String(help)}`;

/** The least room that those who walk have now to somebody who drives, in metres. */
function roomIn(drive: Drive, over: boolean): number {
  const { moments, way, walkers } = drive.now();
  const cars = drive.movers.flatMap(({ size, way: own }, index) => {
    const moment = must(moments[index]);
    return moment.gone ? [] : [{ moment, mover: { size, way: index === 0 ? way : own } }];
  });
  const rooms = walkers
    .filter((_, index) => (must(drive.walkers[index]).over !== undefined) === over)
    .flatMap((walker) => cars.map(({ mover, moment }) => roomTo(walker, mover, moment)));
  return Math.min(...rooms);
}

/** Ten times a second is enough to see somebody who walks. */
const isTenth = ({ seconds }: Drive): boolean => Math.round(seconds * 60) % 6 === 0;

/** Takes a drive to its end, and sees how near somebody came to those who walk over the road and to the others. */
function meet(setting: Walked, manner?: Manner): Taken & { over: number; beside: number } {
  let [over, beside] = [Infinity, Infinity];
  const taken = take(setting, manner, (drive) => {
    if (!isTenth(drive)) return;
    over = Math.min(over, roomIn(drive, true));
    beside = Math.min(beside, roomIn(drive, false));
  });
  return { ...taken, over, beside };
}

const walkersIn = (remarks: readonly Judged[]): Judged | undefined =>
  remarks.find(({ subject }) => subject === 'walkers');
const says = ({ said }: Pick<Taken, 'said'>, line: string): boolean =>
  said.some(({ says: now }) => now === line);

/**
 * A learner who holds the pedal and shows to the right when the teacher asks for it. When `sees` says that
 * they have seen somebody who walks over the road they let go of the pedal so many seconds after that, until
 * nobody does any more.
 */
function react(setting: Walked, sees: (drive: Drive) => boolean, after: number) {
  const { to, traffic, walks, seed, help } = setting;
  const drive = new Drive({ place: { turned: 0 }, to, traffic, walks }, { seed, help });
  let room = Infinity;
  let since: number | undefined;
  while (drive.ended === undefined && drive.seconds < 90) {
    if (drive.walksOver === undefined) since = undefined;
    else if (since !== undefined || sees(drive)) since = (since ?? 0) + 1 / 60;
    drive.press(since === undefined || since <= after);
    if (drive.line.about === 'signal' && drive.signal !== 'right') drive.tap('right');
    drive.step(1 / 60);
    if (isTenth(drive)) room = Math.min(room, roomIn(drive, true));
  }
  return { drive, room, walkers: walkersIn(drive.judge()) };
}

describe.each(walkedWays)(
  'somebody walks over the road in a drive through a roundabout: %s',
  { timeout },
  (walks) => {
    it.each(['none', 'busy'] as const)(
      'TC-APP-389 lets them pass by the rules without a remark, and hears that it was right, with the traffic %s',
      (traffic) => {
        for (const setting of drivesWith(walks, traffic)) {
          const which = nameOf(setting);
          const taken = meet(setting);
          expect(taken.drive.ended, which).toBe('out');
          expect(remarksOf(taken), which).toEqual([]);
          expect(walkersIn(taken.remarks), which).toMatchObject({ why: 'let', grade: 'good' });
          expect(says(taken, 'letWell'), which).toBe(true);
          // The word comes to whoever needs it: with most help always, and else not when one brakes by oneself.
          expect(says(taken, 'letWalk'), which).toBe(setting.help === 2);
          expect(taken.over, which).toBeGreaterThan(1);
          expect(taken.beside, which).toBeGreaterThan(1.5);
        }
      },
    );

    it('TC-APP-389 comes in good time for whoever needs a moment to see them', () => {
      for (const setting of drivesWith(walks, 'none', 0)) {
        const which = nameOf(setting);
        const { drive, room, walkers } = react(setting, () => true, 1.1);
        expect(drive.ended, which).toBe('out');
        expect(walkers?.grade, which).not.toBe('miss');
        expect(room, which).toBeGreaterThan(0.8);
      }
    });

    it('TC-APP-390 is told in time by the teacher, and hears afterwards that it was a reminder', () => {
      for (const setting of drivesWith(walks, 'none', 1)) {
        const which = nameOf(setting);
        const { drive, room, walkers } = react(setting, ({ line }) => line.says === 'letWalk', 0.4);
        expect(drive.ended, which).toBe('out');
        expect(walkers, which).toMatchObject({ why: 'told', grade: 'help' });
        expect(room, which).toBeGreaterThan(0.8);
      }
    });

    it('TC-APP-391 is stopped, or hears that one has to let them pass, when one drives on before them', () => {
      for (const setting of drivesWith(walks)) {
        const which = nameOf(setting);
        const taken = meet(setting, { hurries: true });
        const { drive, remarks, said, over } = taken;
        const walker = must(walkersIn(remarks));
        expect(remarksOf(taken), which).toEqual([`walkers: ${walker.why}, miss`]);
        expect(walker.why, which).toBe(drive.ended === 'stopped' ? 'stopped' : 'first');
        // The remark has its moment, and whom it is about.
        expect(walker.at).toBeGreaterThan(1);
        const about = must(drive.walkers.find(({ id }) => id === walker.who));
        expect(about.over, which).toBeDefined();
        if (drive.ended === 'stopped') {
          expect(said.at(-1)?.says, which).toBe('stop');
          expect(drive.marks, which).toBe(walker.who);
        }
        expect(over, which).toBeGreaterThan(0.8);
      }
    });
  },
);

describe('what the teacher says about those who walk', { timeout }, () => {
  it('TC-APP-390 says it sooner with more help', () => {
    for (const walks of walkedWays) {
      for (const { seed, to } of drivesWith(walks).slice(0, 2)) {
        const [quiet, reminds, guides] = ([0, 1, 2] as const).map((help) => {
          const { said } = take({ walks, traffic: 'none', to, seed, help }, { hurries: true });
          return must(said.find((line) => line.says === 'letWalk')).at;
        }) as [number, number, number];
        expect(guides).toBeLessThan(reminds);
        expect(reminds).toBeLessThanOrEqual(quiet);
      }
    }
  });
});

describe('those who only walk along the pavements', { timeout }, () => {
  it('TC-APP-392 are there in every drive, and nobody has to mind them', () => {
    for (const traffic of traffics) {
      for (const [index, seed] of tried[traffic].slice(0, 4).entries()) {
        const setting = { traffic, to: must(exits[index % 4]), seed, help: helpOf(index) };
        const which = `${traffic}, ${setting.to}, seed ${String(seed)}`;
        let room = Infinity;
        const { drive, remarks } = take(setting, {}, (now) => {
          if (!isTenth(now)) return;
          room = Math.min(room, roomIn(now, false));
          for (const { speed } of now.now().walkers) expect(speed, which).toBeGreaterThan(1);
        });
        expect(
          drive.walkers.map(({ over }) => over),
          which,
        ).toEqual([undefined, undefined]);
        expect(room, which).toBeGreaterThan(1.5);
        expect(walkersIn(remarks), which).toBeUndefined();
      }
    }
  });

  it('TC-APP-392 are the same for the same drive, and others the next time', () => {
    const at = (seed: number): readonly number[] =>
      new Drive({ place: { turned: 0 }, to: 'north', traffic: 'none' }, { seed, help: 1 })
        .now()
        .walkers.flatMap(({ x, y }) => [x, y]);
    expect(at(3)).toEqual(at(3));
    expect(new Set(tried.none.map((seed) => at(seed).join(' '))).size).toBe(tried.none.length);
  });
});
