// The simulator draws the signs over its scene and in its list from texts of
// its own, because its world has no files of the content. They are the official
// pictures of the content, not drawings of our own (SWR-APP-379).
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, test } from 'vitest';

import faces from '../../apps/learner/src/driving/route/signFaces.json' with { type: 'json' };

import { boards, townBoards } from './boards.ts';

const root = path.join(import.meta.dirname, '../..');
const read = (file: string): string => readFileSync(path.join(root, file), 'utf8');

/** Whether the text of a file in the app has the picture of the content for a sign. `toContain` would print both files. */
const hasPicture = (where: string, sign: string, file: string): boolean => {
  const picture = read(`content/se-b/media/sign-${file}.svg`).trim();
  return read(`apps/learner/src/simulator/${where}.ts`).includes(`  ${sign}: \`${picture}\`,\n`);
};

describe('TC-APP-299 the signs of the simulator', () => {
  test.each([
    ['B1', 'b1-1'],
    ['B2', 'b2-1'],
    ['B4', 'b4-1'],
    ['B3', 'b3-1'],
    ['D3', 'd3-1'],
    ['X1', 'x1'],
    ['C31', 'c31-3'],
  ])('%s is the picture of the content', (sign, file) => {
    expect(hasPicture('signPictures', sign, file)).toBe(true);
  });
});

describe('TC-APP-405 the names in the town of the simulator', () => {
  test.each(Object.entries(townBoards))(
    '%s is made of the pictures of the content',
    (sign, board) => {
      const signs = read('apps/learner/src/simulator/townSigns.ts');
      expect(signs.includes(`  '${sign}': \`${board}\`,\n`)).toBe(true);
    },
  );

  test('are in the letters and the size of their official pictures', () => {
    const shapeOf = (picture: string): string =>
      /viewBox="0 0 [\d.]+ ([\d.]+)"/.exec(picture)?.[1] ?? '';
    const official = (sign: string): string => read(`content/se-b/media/sign-${sign}-1.svg`);
    for (const [sign, board] of Object.entries(townBoards)) {
      const own = official(sign.startsWith('F5') ? 'f5' : 'f11');
      expect(shapeOf(board)).toBe(shapeOf(own));
    }
    // The one name that is the same is the official picture as it is.
    expect(townBoards['F11 Hemvägen']).toBe(official('f11').trim());
  });
});

describe('TC-APP-401 the signs beside the roads of the simulator', () => {
  test.each([
    ['A1', 'a1-1'],
    ['A19', 'a19-1'],
    ['A35', 'a35-1'],
    ['A36', 'a36-1'],
    ['A38', 'a38-1'],
    ['A39', 'a39-1'],
    ['E5', 'e5-1'],
    ['E6', 'e6-1'],
    ['E11', 'e11-1'],
  ])('%s beside the country road is the picture of the content', (sign, file) => {
    expect(hasPicture('countrySigns', sign, file)).toBe(true);
  });

  test.each([
    ['E1', 'e1-1'],
    ['E2', 'e2-1'],
    ['F19', 'f19-1'],
  ])('%s beside the motorway is the picture of the content', (sign, file) => {
    expect(hasPicture('motorwaySigns', sign, file)).toBe(true);
  });

  test.each(Object.entries(boards))('%s is made of the pictures of the content', (sign, board) => {
    const signs = read('apps/learner/src/simulator/motorwaySigns.ts');
    const name = sign.includes(' ') ? `'${sign}'` : sign;
    expect(signs.includes(`  ${name}: \`${board}\`,\n`)).toBe(true);
  });
});

describe('TC-APP-477 the signs along the way of a drive', () => {
  test.each(Object.entries(faces))('%s is the picture of the content', (sign, face) => {
    expect(face === read(`content/se-b/media/sign-${sign}-1.svg`).trim()).toBe(true);
  });
});
