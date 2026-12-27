// For how long each step of an introduction stands, so that one can hear it
// and see what it is about (SWR-APP-469), and which situations have one.
import { describe, expect, it } from '@jest/globals';
import { introductions, stepsOf } from '@teoriproffs/simulator';

import { createI18n } from '../i18n/i18n';
import { readAloudSpeeds } from '../readAloud/speed';

import { lastsOf, shotOf, wordsOf } from './introduction';

const { t } = createI18n('sv');
/** Nobody speaks faster than this without being asked to, in letters a second. */
const fastest = 15;

describe.each(introductions)('the time of a step of %s', (introduction) => {
  const words = wordsOf(t, introduction);

  it.each(readAloudSpeeds)(
    'TC-APP-353 is long enough to see something, and for its words at %s times the speed',
    (speed) => {
      lastsOf(introduction, words, speed).forEach((lasts, index) => {
        const { title = '', text = '' } = words[index] ?? {};
        expect(lasts).toBeGreaterThanOrEqual(3.4);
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

  it('TC-APP-353 has time for all that the eyes go to', () => {
    const looks = stepsOf(introduction).map((id) => shotOf(introduction, id).eyes?.length ?? 0);
    for (const speed of readAloudSpeeds) {
      lastsOf(introduction, words, speed).forEach((lasts, index) => {
        expect(lasts).toBeGreaterThan(1.5 * (looks[index] ?? 0));
      });
    }
  });

  it('TC-APP-358 has a title and one short sentence or two for each of its three to five steps', () => {
    expect(words.length).toBeGreaterThanOrEqual(3);
    expect(words.length).toBeLessThanOrEqual(5);
    for (const { title, text, sources } of words) {
      expect(title.length).toBeLessThan(26);
      expect(text.length).toBeLessThan(56);
      expect(sources.length).toBeGreaterThan(0);
    }
  });
});
