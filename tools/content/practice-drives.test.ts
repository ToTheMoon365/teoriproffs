// What the learner reads at each kind of place of a practice drive (EP-024)
// rests on provisions whose wording the package has, and names signs that it has
// (D-230).
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const content = path.join(import.meta.dirname, '../../content/se-b');
const knowHow = new URL('../../apps/learner/src/driving/route/knowHow.ts', import.meta.url);
const { stepsAt, signsAt } = (await import(knowHow.href)) as {
  stepsAt: Readonly<Record<string, readonly { law: 'traffic' | 'signs'; sections: string[] }[]>>;
  signsAt: Readonly<Record<string, readonly string[]>>;
};
const numbers = { traffic: '1998:1276', signs: '2007:90' };

const provisions = readdirSync(path.join(content, 'provisions')).map((file) => {
  const text = readFileSync(path.join(content, 'provisions', file), 'utf8');
  const field = (name: string) => new RegExp(`^${name}: '?(.+?)'?\\r?$`, 'mu').exec(text)?.[1];
  return `${field('number') ?? ''} ${field('section') ?? ''}`;
});
const signs = readdirSync(path.join(content, 'road-signs'));

describe('TC-APP-436 the steps at each kind of place of a practice drive', () => {
  it.each(Object.entries(stepsAt))('rest on provisions of the package: %s', (_kind, steps) => {
    for (const { law, sections } of steps) {
      for (const section of sections) expect(provisions).toContain(`${numbers[law]} ${section}`);
    }
  });

  it.each(Object.entries(signsAt))('name signs of the package: %s', (_kind, codes) => {
    for (const code of codes) expect(signs).toContain(`se-b-sign-${code}.yaml`);
  });
});
