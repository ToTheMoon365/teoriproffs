// The lessons whose pictures follow the text (D-242). The words come from the release, so
// a newer one can have more steps than its take has pictures, and then the last one stays.
import { controls } from './controls';
import type { Take } from './take';

const takes: Readonly<Record<string, Take>> = {
  'se-b-lesson-controls': controls,
};

export const takeOf = (lesson: string): Take | undefined => takes[lesson];
