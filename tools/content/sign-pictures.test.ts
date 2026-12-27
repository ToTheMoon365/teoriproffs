// The simulator draws the signs over its scene and in its list from texts of
// its own, because its world has no files of the content. They are the official
// pictures of the content, not drawings of our own (SWR-APP-379).
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, test } from 'vitest';

const root = path.join(import.meta.dirname, '../..');
const read = (file: string): string => readFileSync(path.join(root, file), 'utf8');

describe('TC-APP-299 the signs of the simulator', () => {
  test.each([
    ['B1', 'b1-1'],
    ['B2', 'b2-1'],
    ['B4', 'b4-1'],
    ['B3', 'b3-1'],
    ['D3', 'd3-1'],
    ['X1', 'x1'],
    ['E1', 'e1-1'],
    ['C31', 'c31-3'],
    ['F7', 'f7-1'],
  ])('%s is the picture of the content', (sign, file) => {
    const picture = read(`content/se-b/media/sign-${file}.svg`).trim();
    // `toContain` would print both files.
    const has = read('apps/learner/src/simulator/signPictures.ts').includes(
      `  ${sign}: \`${picture}\`,\n`,
    );
    expect(has).toBe(true);
  });
});
