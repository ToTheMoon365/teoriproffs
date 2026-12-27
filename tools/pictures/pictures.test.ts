// The pages of Simulator show each situation as a picture of its place
// (SWR-APP-389, SWR-APP-391). The pictures are taken in the app's own 3D world,
// and here it is seen that none is missing or shows an older scene.
import { readFileSync, statSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { fileOf, lists, pictures, printOf, situationsOfCarB, taken } from './situations.ts';

const situations = situationsOfCarB();

describe('the pictures of the situations', () => {
  it('TC-APP-305: every situation of car B has a picture of its own scene, and no picture is left over', () => {
    expect(situations.length).toBeGreaterThan(0);
    // A situation that is missing here needs `pnpm world:pictures`.
    expect(pictures().sort()).toEqual(situations.map(({ id }) => id).sort());
    expect(taken()).toEqual(Object.fromEntries(situations.map((it) => [it.id, printOf(it)])));
    for (const { file, text } of lists(situations)) expect(readFileSync(file, 'utf8')).toBe(text);
  });

  it('are small enough for a phone, about 40 kB each', () => {
    const sizes = situations.map(({ id }) => statSync(fileOf(id)).size);
    expect(Math.max(...sizes)).toBeLessThan(90_000);
    expect(sizes.reduce((sum, size) => sum + size, 0) / sizes.length).toBeLessThan(50_000);
  });
});
