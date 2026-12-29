import { describe, expect, it } from '@jest/globals';
import type { StoredLesson } from '@teoriproffs/local-store';

import preview from '../../dev/preview-release.json';
import { must } from '../../test/must';

import { questionShots, questionTake } from './questions';

const lessons = preview.lessons as unknown as StoredLesson[];
/** The first lesson whose check has the pictures of the book (D-242). The others follow. */
const { check } = must(lessons.find(({ id }) => id === 'se-b-lesson-controls'));

describe('the pictures of the questions of a check (S41, D-242)', () => {
  const shots = must(questionShots(check.map(({ scene }) => scene?.scene)));

  it('gives every question of the check a picture of its own', () => {
    expect(shots).toHaveLength(check.length);
    expect(new Set(shots.map(({ set }) => set)).size).toBe(check.length);
    for (const { set, picture } of shots)
      expect(must(questionTake.sets[set]).pictures[picture]).toBeDefined();
  });

  it('keeps the shot of a question the same, so that the picture glides only when the question changes', () => {
    const again = must(questionShots(check.map(({ scene }) => scene?.scene)));
    again.forEach((shot, i) => {
      expect(shot).toBe(shots[i]);
    });
  });

  it('asks for a part of the picture that is in it', () => {
    for (const { sees } of shots) {
      const [x0, y0, x1, y1] = sees;
      expect(Math.min(x0, y0)).toBeGreaterThanOrEqual(0);
      expect(Math.max(x1, y1)).toBeLessThanOrEqual(1);
      expect(Math.min(x1 - x0, y1 - y0)).toBeGreaterThan(0.2);
    }
  });

  it('gives no shots when a question has no such picture, so that a check never mixes the two', () => {
    expect(questionShots(['brake-lamp-lit', undefined])).toBeUndefined();
    expect(questionShots(['brake-lamp-lit', 'crossroads'])).toBeUndefined();
    expect(questionShots([])).toBeUndefined();
  });
});
