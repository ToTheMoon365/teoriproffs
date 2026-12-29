// A place of which there is one picture: the whole of it, by day (D-242).
import type { ImageSourcePropType } from 'react-native';

import type { Frame, Shot, TakeSet } from './take';

export const single = (source: ImageSourcePropType): TakeSet => ({
  base: 'all',
  night: false,
  pictures: { all: { source } },
});

/** What must be in sight in such a place. */
export const inSingle = (set: string, sees: Frame): Shot => ({ set, picture: 'all', sees });
