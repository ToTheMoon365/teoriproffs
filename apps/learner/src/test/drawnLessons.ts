// The lessons of the preview whose pictures follow their text (D-242), so that a test holds
// for each new one of them without a word of its own.
import type { StoredLesson } from '@teoriproffs/local-store';

import type { Shot, Take } from '../book/take/take';
import { takeOf } from '../book/take/takes';
import preview from '../dev/preview-release.json';

const lessons = preview.lessons as unknown as StoredLesson[];

export const drawnLessons = lessons.flatMap((lesson) => {
  const take = takeOf(lesson.id);
  return take === undefined ? [] : [{ name: lesson.title.sv, lesson, take }];
});

/** Every shot of a take, in the order that one reads them. */
export const shotsOf = (take: Take): readonly Shot[] =>
  Object.values(take.scenes).flatMap(({ opens, steps }) => [
    ...opens,
    ...steps.flatMap(({ rows, ...shot }) => [shot, ...(rows ?? [])]),
  ]);
