// The places of a take that are drawn as wholes (D-242): one with a single picture, and one
// that is drawn several times with only what the text speaks of changed.
import type { ImageSourcePropType } from 'react-native';

import type { Frame, Shot, TakeSet } from './take';

export const single = (source: ImageSourcePropType): TakeSet => ({
  base: 'all',
  night: false,
  pictures: { all: { source } },
});

/** What must be in sight in such a place. */
export const inSingle = (set: string, sees: Frame): Shot => ({ set, picture: 'all', sees });

/** A place that is drawn once for each thing that changes in it. The first picture lies under the others. */
export const place = (pictures: Readonly<Record<string, ImageSourcePropType>>): TakeSet => ({
  base: Object.keys(pictures)[0] ?? '',
  night: false,
  pictures: Object.fromEntries(
    Object.entries(pictures).map(([name, source]) => [name, { source }]),
  ),
});

/** One of its pictures. The camera stands still when each of them has the same part in sight. */
export const inPlace = (set: string, picture: string, sees: Frame): Shot => ({
  set,
  picture,
  sees,
});
