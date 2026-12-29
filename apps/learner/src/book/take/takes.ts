// The lessons that one sees as a take (D-242). The words come from the release, and a
// lesson whose steps are others than these, as in a newer release, shows as a page to read.
import { controls } from './controls';
import type { Take } from './take';

const takes: Readonly<Record<string, Take>> = {
  'se-b-lesson-controls': controls,
};

/** The take of a lesson, when there is one that has as many steps as the lesson. */
export function takeOf(lesson: string, steps: number): Take | undefined {
  const take = takes[lesson];
  return take?.shots.length === steps ? take : undefined;
}
