// The pages of Simulator show each situation as a picture of its place
// (SWR-APP-389, SWR-APP-391). The pictures are taken in the app's own 3D world,
// and here it is seen that none is missing or shows an older scene.
import { readFileSync, statSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  facesOfCarB,
  fileOf,
  lists,
  onSign,
  pictures,
  printOf,
  situationsOfCarB,
  taken,
  worldFileOf,
  worldGrown,
  worldsFolder,
} from './situations.ts';

const situations = situationsOfCarB();
const faces = facesOfCarB();

/** How large a picture is, in points, and whether one sees through it, from the head of its WebP file. */
function shapeOf(file: string) {
  const head = readFileSync(file).subarray(0, 30);
  expect(head.toString('latin1', 12, 16)).toBe('VP8X');
  const seesThrough = ((head[20] ?? 0) & 0x10) !== 0;
  return { wide: head.readUIntLE(24, 3) + 1, high: head.readUIntLE(27, 3) + 1, seesThrough };
}

describe('the pictures of the situations', () => {
  it('TC-APP-305: every situation of car B has a picture of its own scene, and no picture is left over', () => {
    expect(situations.length).toBeGreaterThan(0);
    // A situation that is missing here needs `pnpm world:pictures`.
    expect(pictures().sort()).toEqual(situations.map(({ id }) => id).sort());
    expect(taken()).toEqual(Object.fromEntries(situations.map((it) => [it.id, printOf(it)])));
    for (const { file, text } of lists(situations, faces)) {
      expect(readFileSync(file, 'utf8')).toBe(text);
    }
  });

  it('TC-APP-305: every exercise has a larger picture of the situation that stands for it, and no other has one', () => {
    const exercises = new Set(situations.map(({ exercise }) => exercise));
    expect(new Set(faces.map(({ exercise }) => exercise))).toEqual(exercises);
    expect(faces).toHaveLength(exercises.size);
    expect(pictures(worldsFolder).sort()).toEqual(faces.map(({ id }) => id).sort());
  });

  it('TC-APP-305: are round worlds of one size, with nothing round them (D-224)', () => {
    // As SituationPicture.tsx draws them. A picture from before D-224 fills its frame.
    const world = { wide: 720, high: 640, seesThrough: true };
    for (const { id } of situations) {
      expect({ id, ...shapeOf(fileOf(id)) }).toEqual({ id, ...world });
    }
    const { grown } = onSign.shows;
    for (const [file, by] of [
      ...faces.map(({ id }) => [worldFileOf(id), worldGrown] as const),
      [onSign.file, grown] as const,
    ]) {
      const shape = { wide: world.wide * by, high: world.high * by, seesThrough: true };
      expect({ file, ...shapeOf(file) }).toEqual({ file, ...shape });
    }
  });

  it('are small enough for a phone, about 40 kB each', () => {
    const sizes = situations.map(({ id }) => statSync(fileOf(id)).size);
    expect(Math.max(...sizes)).toBeLessThan(90_000);
    expect(sizes.reduce((sum, size) => sum + size, 0) / sizes.length).toBeLessThan(50_000);
    const large = faces.map(({ id }) => statSync(worldFileOf(id)).size);
    expect(Math.max(...large)).toBeLessThan(150_000);
  });
});
