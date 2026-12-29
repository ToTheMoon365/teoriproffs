// The pictures of the questions of a check that are drawn as those of the lesson (D-242),
// and for each what must be in sight. A check of which a picture is not here yet shows
// its pictures in a frame, as before.
import { bookPictures } from '../bookPictures';

import type { Frame, Shot, Take, TakeSet } from './take';

const sights: Readonly<Record<string, Frame>> = {
  // What the driver sees: the hands at the wheel, the instrument and the road.
  'brake-lamp-lit': [0.04, 0.25, 0.96, 0.7],
  'blue-lamp-lit': [0.04, 0.27, 0.96, 0.66],
  // The man gives the woman the key to the car behind them.
  'borrowing-a-car': [0.04, 0.17, 0.96, 0.57],
  // The driver walks from a car on a hill, whose wheels are turned to the kerb.
  'leaving-the-car': [0.05, 0.31, 0.97, 0.63],
  'automatic-gear-lever': [0.1, 0.3, 0.95, 0.72],
};

const sets = Object.fromEntries(
  Object.keys(sights).flatMap((scene): [string, TakeSet][] => {
    const source = bookPictures[scene];
    return source === undefined
      ? []
      : [[scene, { base: 'all', night: false, pictures: { all: { source } } }]];
  }),
);

const shots: Readonly<Record<string, Shot>> = Object.fromEntries(
  Object.entries(sights).flatMap(([scene, sees]) =>
    scene in sets ? [[scene, { set: scene, picture: 'all', sees }]] : [],
  ),
);

/** Every question has a place of its own, with one picture. */
export const questionTake: Take = { sets, scenes: {}, lamps: {} };

/** The shot of each question of a check, or nothing when one of them has none. */
export function questionShots(
  scenes: readonly (string | undefined)[],
): readonly Shot[] | undefined {
  const all = scenes.flatMap((scene) => (scene === undefined ? [] : [shots[scene] ?? []])).flat();
  return all.length > 0 && all.length === scenes.length ? all : undefined;
}
