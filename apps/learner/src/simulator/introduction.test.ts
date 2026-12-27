// For how long each step of an introduction stands, so that one can hear it
// and see what it is about (SWR-APP-469).
import { describe, expect, it } from '@jest/globals';
import { stepsOf } from '@teoriproffs/simulator';

import sv from '../i18n/texts/sv.json';
import { readAloudSpeeds } from '../readAloud/speed';

import { lastsOf, type StepWords } from './introduction';

const introduction = 'joinMotorway';
const { steps } = sv.simulator.introduction[introduction];
const words: readonly StepWords[] = stepsOf(introduction).map((id) => ({ id, ...steps[id] }));
/** Nobody speaks faster than this without being asked to, in letters a second. */
const fastest = 15;

describe('the time of a step', () => {
  it.each(readAloudSpeeds)(
    'TC-APP-353 is at least 4 seconds, and enough for its words at %s times the speed',
    (speed) => {
      lastsOf(introduction, words, speed).forEach((lasts, index) => {
        const { title = '', text = '' } = words[index] ?? {};
        expect(lasts).toBeGreaterThanOrEqual(4);
        expect(lasts).toBeGreaterThan((title.length + text.length) / (fastest * speed));
      });
    },
  );

  it('TC-APP-353 is longer when the voice speaks more slowly', () => {
    const at = readAloudSpeeds.map((speed) =>
      lastsOf(introduction, words, speed).reduce((sum, one) => sum + one, 0),
    );
    expect(at).toEqual([...at].sort((a, b) => b - a));
    expect(at[0]).toBeGreaterThan(at.at(-1) ?? 0);
  });

  it('TC-APP-353 has time for three places to look at over the shoulder', () => {
    const over = stepsOf(introduction).indexOf('shoulder');
    for (const speed of readAloudSpeeds) {
      expect(lastsOf(introduction, words, speed)[over]).toBeGreaterThan(6);
    }
  });
});
