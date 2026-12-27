// The list in place of the pedal: where a drive stops for the learner to
// decide, and what the teacher says of each choice (SYS-182).
import { describe, expect, it } from 'vitest';

import {
  Drive,
  calledOf,
  choicesIn,
  decidesIn,
  exitsFrom,
  traffics,
  tried,
  walkedWays,
  type Choice,
  type Choosable,
  type TrafficKind,
} from '../src/index.ts';
import { exits, remarksOf, timeout, type Setting } from './drives.ts';
import { must } from './must.ts';

/** Lets somebody drive up to where the learner has to decide. */
function upToTheDecision({ traffic, to, seed, help = 2, walks }: Setting): Drive {
  const drive = new Drive({ place: { turned: 0 }, to, traffic, walks }, { seed, help });
  drive.letDrive(walks === undefined ? { dreams: Infinity } : {});
  while (drive.decision === undefined && drive.seconds < 30) drive.step(1 / 60);
  return drive;
}

/** What the teacher remarks on when somebody drives on from there as the learner chose. */
function remarksAfter(setting: Setting, { manner }: Choosable): string[] {
  const drive = upToTheDecision(setting);
  drive.letDrive(manner);
  while (drive.ended === undefined && drive.seconds < 90) drive.step(1 / 60);
  return remarksOf({ remarks: drive.judge() });
}

/** The remark that belongs to each choice, or none for the right one. */
const belongs: Readonly<Record<Choice, RegExp>> = {
  before: /^yielding: (braked|stopped|touched), miss$/u,
  gap: /^$/u,
  now: /^$/u,
  wait: /^flow: room, help$/u,
  stop: /^flow: stood, miss$/u,
  signalBefore: /^(exit: other, help)?$/u,
  signalAfter: /^(exit: other, help)?$/u,
  noSignal: /^signals: forgot, help$/u,
  letWalk: /^$/u,
  walkFirst: /^walkers: (first|stopped), miss$/u,
  horn: /^walkers: (first|stopped), miss$/u,
};

describe('the list of a drive', () => {
  it('TC-APP-328 stops where one has to decide, and says who it is about', () => {
    for (const traffic of traffics) {
      for (const [index, seed] of tried[traffic].entries()) {
        const to = must(exits[index % exits.length]);
        const drive = upToTheDecision({ traffic, to, seed });
        const { decides, who } = must(drive.decision);
        expect(drive.ended, `${traffic} ${String(seed)}`).toBeUndefined();
        expect(decides).toBe(decidesIn({ to, traffic }));
        expect(who === undefined, `${traffic} ${String(seed)}`).toBe(
          decides === 'none' || decides === 'signal',
        );
        // The learner has not come so far that there is nothing to decide any more.
        expect(drive.toLine).toBeGreaterThan(0);
      }
    }
  });

  it.each(traffics)(
    'TC-APP-328 leads each choice to its own remark, with the traffic %s',
    (traffic: TrafficKind) => {
      const wrong: string[] = [];
      for (const [index, seed] of tried[traffic].entries()) {
        const to = must(exits[index % exits.length]);
        for (const choosable of choicesIn({ to, traffic })) {
          const said = remarksAfter({ traffic, to, seed }, choosable).join(' and ');
          if (!belongs[choosable.choice].test(said)) {
            wrong.push(`${to} ${String(seed)} ${choosable.choice}: ${said}`);
          }
        }
      }
      expect(wrong).toEqual([]);
    },
    timeout,
  );

  it.each(walkedWays)(
    'TC-APP-393 stops before those who walk, and leads each choice to its own remark: %s',
    (walks) => {
      const wrong: string[] = [];
      for (const traffic of ['none', 'busy'] as const) {
        for (const [index, seed] of tried[traffic].slice(0, 6).entries()) {
          const setting = { traffic, to: must(exits[index % exits.length]), seed, walks };
          const which = `${traffic} ${setting.to} ${String(seed)}`;
          const drive = upToTheDecision(setting);
          const { decides, who } = must(drive.decision);
          expect(decides, which).toBe('walks');
          const walker = must(drive.walkers.find(({ id }) => id === who));
          expect(must(walker.over).road, which).toBe(walks === 'out' ? setting.to : 'south');
          for (const choosable of choicesIn(setting)) {
            const said = remarksAfter(setting, choosable).join(' and ');
            if (!belongs[choosable.choice].test(said)) {
              wrong.push(`${which} ${choosable.choice}: ${said}`);
            }
          }
        }
      }
      expect(wrong).toEqual([]);
    },
    timeout,
  );

  it('TC-APP-328 has three choices, one of them right, and not always in the same place', () => {
    const asked = [undefined, ...walkedWays].flatMap((walks) =>
      traffics.map((traffic) => ({ walks, traffic })),
    );
    const places = asked.flatMap(({ walks, traffic }) =>
      exits.map((to) => {
        const choices = choicesIn({ to, traffic, walks });
        expect(choices).toHaveLength(3);
        const right = choices.filter(({ manner }) => Object.keys(manner).length === 0);
        expect(right).toHaveLength(1);
        return choices.indexOf(must(right[0]));
      }),
    );
    expect(new Set(places)).toEqual(new Set([0, 1]));
  });

  it('names the others by their colour or their kind, and the roads out as they come', () => {
    expect(['red-0', 'taxi-12', 'bus-3'].map(calledOf)).toEqual(['red', 'taxi', 'bus']);
    expect(exitsFrom('south')).toEqual(exits);
    expect(exitsFrom('west')).toEqual(['south', 'east', 'north', 'west']);
  });
});
