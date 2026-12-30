// The pictures of the questions of a check that are drawn as those of the lesson (D-242),
// and for each what must be in sight. A check of which a picture is not here yet shows
// its pictures in a frame, as before. The end of the check has a picture too.
import type { StoredLesson } from '@teoriproffs/local-store';

import drivesOff from '../../../assets/book/take/drives-off.webp';
import { bookPictures } from '../bookPictures';

import { inSingle, single } from './single';
import type { Frame, Shot, Take, TakeSet } from './take';
import { takeOf } from './takes';

const sights: Readonly<Record<string, Frame>> = {
  // What the driver sees: the hands at the wheel, the instrument and the road.
  'brake-lamp-lit': [0.04, 0.25, 0.96, 0.7],
  'blue-lamp-lit': [0.04, 0.27, 0.96, 0.66],
  // The man gives the woman the key to the car behind them.
  'borrowing-a-car': [0.1, 0.34, 0.94, 0.675],
  // The driver walks from a car on a hill, whose wheels are turned to the kerb.
  'leaving-the-car': [0.05, 0.31, 0.97, 0.63],
  'automatic-gear-lever': [0.1, 0.3, 0.95, 0.72],
  // Of the brake lights only the left one shines.
  'one-brake-lamp-out': [0.18, 0.35, 0.86, 0.68],
  'coolant-below-min': [0.1, 0.25, 0.95, 0.78],
  'missed-date': [0.1, 0.27, 0.97, 0.73],
  'snowy-number-plate': [0.04, 0.24, 0.92, 0.72],
  'tyre-in-snow': [0.12, 0.29, 0.82, 0.7],
  'frost-on-the-road': [0.08, 0.29, 0.88, 0.71],
  'studded-tyre-in-spring': [0.12, 0.29, 0.88, 0.73],
  'pressure-gauge': [0.2, 0.31, 0.8, 0.69],
  'four-tyres': [0.08, 0.32, 0.92, 0.7],
  'car-against-a-post': [0.2, 0.21, 0.92, 0.69],
  'new-car': [0.03, 0.34, 0.97, 0.76],
  'selling-a-car': [0.06, 0.33, 0.94, 0.68],
  'unpaid-bill': [0.08, 0.25, 0.9, 0.7],
  'white-van': [0.1, 0.29, 0.94, 0.7],
  'slow-triangle': [0.12, 0.28, 1, 0.74],
  'motorcycle-parked': [0.05, 0.32, 0.91, 0.68],
  'lorry-ahead': [0.02, 0.25, 1, 0.74],
  'box-on-the-shelf': [0.1, 0.38, 0.91, 0.69],
  'long-planks': [0.16, 0.31, 0.88, 0.64],
  'car-and-caravan': [0, 0.32, 1, 0.68],
  'trailer-on-the-motorway': [0.02, 0.32, 1, 0.7],
  'no-belt-yet': [0.05, 0.28, 0.9, 0.68],
  'girl-without-a-belt': [0, 0.29, 0.94, 0.68],
  'child-seat-in-front': [0.05, 0.28, 0.95, 0.68],
  'heavy-snow': [0.02, 0.33, 0.98, 0.74],
  'car-leaving-the-bend': [0, 0.3, 1, 0.68],
  'electric-car-on-snow': [0.05, 0.3, 1, 0.76],
  'suv-on-ice': [0.1, 0.22, 1, 0.74],
  'wheel-on-ice': [0, 0.18, 1, 0.7],
  'limit-80': [0, 0.3, 1, 0.7],
  'ball-on-the-road': [0, 0.31, 1, 0.71],
  'phone-in-the-car': [0, 0.29, 1, 0.69],
  'icy-bend': [0, 0.3, 1, 0.7],
  'foot-on-the-brake': [0.1, 0.22, 0.9, 0.62],
  'deer-on-the-road': [0, 0.3, 1, 0.71],
  'long-downhill': [0, 0.3, 1, 0.71],
  'electric-car-ahead': [0, 0.31, 1, 0.71],
  'car-in-heavy-rain': [0, 0.31, 1, 0.71],
  'zero-degrees': [0, 0.31, 1, 0.71],
  'gravel-bend': [0, 0.3, 1, 0.7],
  'car-skidding': [0, 0.3, 1, 0.68],
  'empty-mirror': [0.26, 0.36, 0.92, 0.68],
  'red-light-ahead': [0, 0.23, 1, 0.64],
  'car-covered-in-ice': [0.12, 0.33, 0.84, 0.66],
  'misty-windscreen': [0, 0.31, 1, 0.71],
  'steep-street': [0, 0.28, 1, 0.68],
  'backing-out': [0, 0.26, 1, 0.66],
  'children-at-the-drive': [0.12, 0.34, 0.98, 0.76],
  'just-before-a-crest': [0, 0.27, 1, 0.68],
  'planet-and-car': [0, 0.22, 1, 0.66],
  'garage-door-shut': [0, 0.24, 1, 0.72],
  'city-street-in-spring': [0, 0.2, 1, 0.66],
  'car-to-be-washed': [0.1, 0.3, 0.98, 0.72],
  'car-with-a-catalyst': [0, 0.28, 1, 0.7],
  'long-goods-train': [0, 0.2, 1, 0.72],
  'zone-three': [0.08, 0.26, 1, 0.7],
  'fuel-pump': [0, 0.26, 1, 0.72],
  'only-e5-by-the-cap': [0.1, 0.32, 0.9, 0.66],
  'electric-car-in-the-cold': [0, 0.28, 1, 0.7],
  'electric-car-at-home': [0.02, 0.32, 1, 0.68],
  'plug-in-hybrid': [0, 0.33, 1, 0.67],
  'red-light-far-ahead': [0.02, 0.32, 0.98, 0.72],
  'gear-lever-from-above': [0.1, 0.2, 0.9, 0.62],
  'road-with-ninety': [0, 0.28, 1, 0.74],
  'car-with-a-roof-box': [0.04, 0.36, 0.96, 0.68],
  'car-in-the-snow-with-a-post': [0.02, 0.33, 0.98, 0.64],
  'kiosk-two-kilometres-away': [0, 0.32, 1, 0.7],
  'train-bus-and-plane': [0.02, 0.36, 0.98, 0.67],
  'two-ways-on-a-map': [0, 0.34, 1, 0.68],
  'map-with-three-places': [0, 0.36, 1, 0.67],
  'eyes-on-the-speedometer': [0, 0.34, 1, 0.74],
  'road-through-a-village': [0, 0.24, 1, 0.62],
  'woman-who-looks-away': [0, 0.33, 1, 0.72],
  'two-seconds-at-ninety': [0, 0.3, 1, 0.74],
  'alex-is-calling': [0, 0.3, 1, 0.7],
  'a-give-way-line-ahead': [0, 0.2, 1, 0.6],
  'a-cyclist-and-an-oncoming-car': [0, 0.22, 1, 0.62],
  'a-ball-rolls-out': [0, 0.24, 1, 0.64],
  'an-older-man-crosses': [0, 0.24, 1, 0.64],
  'a-lorry-that-moves-out': [0, 0.16, 1, 0.58],
  'a-boy-seventeen-metres-ahead': [0, 0.32, 1, 0.72],
  'a-motorway-at-one-hundred-and-ten': [0, 0.32, 1, 0.72],
  'a-car-on-the-slip-road': [0, 0.34, 1, 0.72],
  'fog-and-a-sign-with-eighty': [0, 0.24, 1, 0.66],
  'a-town-and-a-country-road': [0, 0.36, 1, 0.72],
  'a-tree-beside-the-car-ahead': [0, 0.22, 1, 0.64],
  'a-red-car-far-ahead': [0, 0.32, 1, 0.72],
  'a-car-that-fills-the-mirror': [0, 0.2, 1, 0.62],
  'brake-lamps-in-a-queue': [0, 0.28, 1, 0.68],
  'a-car-ahead-on-the-ice': [0, 0.28, 1, 0.68],
  'a-parked-car-that-indicates': [0, 0.28, 1, 0.68],
  'a-green-light-far-ahead': [0, 0.28, 1, 0.68],
  'a-tractor-by-a-field-road': [0, 0.27, 1, 0.67],
  'a-road-over-a-crest': [0, 0.3, 1, 0.7],
  'a-bus-at-its-stop': [0, 0.24, 1, 0.66],
  'a-car-that-has-run-off-the-road': [0, 0.27, 1, 0.67],
  'a-triangle-on-the-road': [0, 0.35, 1, 0.74],
  'a-man-who-breathes': [0, 0.28, 1, 0.7],
  'a-woman-who-does-not-breathe': [0, 0.28, 1, 0.7],
  'a-first-aid-kit': [0, 0.3, 1, 0.72],
  'lamps-that-come-closer': [0, 0.27, 1, 0.67],
  'a-spark-in-the-dark': [0.17, 0.3, 0.93, 0.62],
  'a-meeting-far-away': [0, 0.27, 1, 0.67],
  'somebody-at-the-roadside': [0.17, 0.3, 0.93, 0.62],
  'an-evening-in-town': [0, 0.24, 1, 0.64],
  'a-plough-ahead': [0, 0.31, 1, 0.73],
  'a-road-in-the-dusk-fog': [0, 0.27, 1, 0.67],
  'a-car-from-behind-with-its-lamps-on': [0, 0.34, 1, 0.74],
  'a-sign-with-a-windsock': [0, 0.25, 1, 0.65],
  'a-queue-in-the-snow': [0, 0.31, 1, 0.73],
  'three-that-come-towards-you': [0, 0.28, 1, 0.7],
  'two-lanes-and-a-sign': [0, 0.28, 1, 0.7],
  'a-car-about-to-turn-left': [0, 0.3, 1, 0.71],
  'a-sign-with-an-elk': [0, 0.27, 1, 0.67],
  'a-deer-runs-into-the-wood': [0, 0.32, 1, 0.73],
  'an-officer-and-a-green-light': [0, 0.33, 1, 0.74],
  'a-green-light-and-a-sign': [0, 0.33, 1, 0.74],
  'a-light-that-blinks': [0, 0.33, 1, 0.74],
  'an-officer-from-the-side': [0, 0.36, 1, 0.78],
  'an-arm-up-and-down': [0, 0.24, 1, 0.67],
  'an-ambulance-behind-you': [0, 0.34, 1, 0.75],
  'a-fire-engine-at-a-red-light': [0, 0.36, 1, 0.79],
  'a-tram-from-the-left': [0, 0.29, 1, 0.72],
  'a-queue-over-the-track': [0, 0.28, 1, 0.71],
  'caught-between-the-barriers': [0, 0.28, 1, 0.71],
  'a-crash-from-behind': [0, 0.34, 1, 0.73],
  'a-bump-into-a-parked-car': [0, 0.3, 1, 0.69],
  'two-cars-after-a-hard-crash': [0, 0.32, 1, 0.74],
  'a-car-that-drives-away': [0, 0.34, 1, 0.73],
  'a-road-by-a-wood': [0, 0.34, 1, 0.73],
  'four-lanes-with-numbers': [0, 0.21, 1, 0.64],
  'two-ways-past-an-island': [0, 0.37, 1, 0.81],
  'a-car-that-wants-to-pass': [0, 0.33, 1, 0.74],
  'a-car-on-the-hard-shoulder': [0, 0.33, 1, 0.74],
  'a-car-close-behind': [0, 0.33, 1, 0.74],
  'two-lanes-in-a-town': [0, 0.35, 1, 0.76],
  'a-solid-line-between-lanes': [0, 0.31, 1, 0.73],
  'a-lane-for-buses': [0, 0.29, 1, 0.71],
  'a-car-in-the-next-lane': [0, 0.32, 1, 0.75],
  'two-lanes-that-meet': [0, 0.3, 1, 0.72],
  'a-town-without-a-speed-sign': [0, 0.34, 1, 0.76],
  'a-country-road-without-a-sign': [0, 0.33, 1, 0.76],
  'a-bend-and-a-sign-with-eighty': [0, 0.44, 1, 0.92],
  'two-cars-behind-you': [0, 0.33, 1, 0.8],
  'children-with-a-ball': [0, 0.36, 1, 0.76],
  'two-cars-at-a-crossing': [0, 0.39, 1, 0.83],
  'a-stop-sign-and-a-line': [0, 0.46, 1, 0.92],
  'two-cars-on-the-street': [0, 0.33, 1, 0.76],
  'a-green-light-and-a-queue': [0, 0.38, 1, 0.84],
  'a-bus-that-comes-out': [0, 0.33, 1, 0.74],
  'two-cars-in-a-roundabout': [0, 0.35, 1, 0.76],
  'two-ways-round': [0, 0.35, 1, 0.76],
  'two-lanes-into-a-roundabout': [0, 0.35, 1, 0.76],
  'three-ways-out': [0, 0.35, 1, 0.76],
  'a-woman-at-the-way-out': [0, 0.34, 1, 0.74],
  'two-places-before-a-crossing': [0, 0.33, 1, 0.76],
  'two-lanes-before-a-crossing': [0, 0.42, 1, 0.88],
  'a-yellow-car-that-meets-you': [0, 0.33, 1, 0.74],
  'a-cyclist-on-your-right': [0, 0.33, 1, 0.74],
  'a-way-in-behind-you': [0, 0.45, 1, 0.95],
  'a-van-on-your-side': [0, 0.36, 1, 0.78],
  'a-yellow-car-beside-you': [0, 0.36, 1, 0.78],
  'a-tractor-and-a-car-behind': [0, 0.36, 1, 0.78],
  'a-yellow-car-that-turns-left': [0, 0.36, 1, 0.78],
  'a-car-that-is-past': [0, 0.36, 1, 0.78],
  'a-yellow-car-before-a-crossing': [0, 0.36, 1, 0.78],
  'a-white-tram-in-front': [0, 0.36, 1, 0.78],
  'a-crossing-without-gates': [0, 0.36, 1, 0.78],
  'a-van-close-to-a-zebra': [0, 0.36, 1, 0.78],
  'a-crest-ahead': [0, 0.36, 1, 0.78],
  'a-car-close-to-a-zebra': [0, 0.36, 1, 0.78],
  'a-car-that-waits': [0, 0.36, 1, 0.78],
  'a-yellow-sign-by-the-road': [0, 0.36, 1, 0.78],
  'a-level-crossing-ahead': [0, 0.36, 1, 0.78],
  'a-cyclist-behind-a-parked-car': [0, 0.36, 1, 0.78],
  'a-woman-who-is-about-to-go': [0, 0.36, 1, 0.78],
  'a-queue-after-a-zebra': [0, 0.36, 1, 0.78],
  'a-man-round-the-corner': [0, 0.36, 1, 0.78],
  'a-cyclist-and-a-blue-sign': [0, 0.36, 1, 0.78],
  'a-man-along-the-road': [0, 0.36, 1, 0.78],
  'two-lanes-and-a-car-behind': [0, 0.36, 1, 0.78],
  'a-car-beside-that-blinks': [0, 0.36, 1, 0.78],
  'a-car-behind-on-the-road': [0, 0.36, 1, 0.78],
  'a-car-that-comes-out': [0, 0.36, 1, 0.78],
  'a-car-that-stands-still': [0, 0.36, 1, 0.78],
  'a-car-in-the-rain': [0, 0.34, 1, 0.76],
  'a-cyclist-in-the-high-beam': [0, 0.28, 1, 0.74],
  'a-car-in-thick-fog': [0, 0.34, 1, 0.76],
  'a-car-in-a-light-drizzle': [0, 0.34, 1, 0.76],
  'a-car-at-the-edge-in-the-dark': [0, 0.34, 1, 0.76],
  'six-people-and-a-car': [0.02, 0.33, 0.98, 0.75],
  'a-man-without-a-belt': [0.1, 0.27, 0.98, 0.67],
  'a-girl-by-a-measure': [0.1, 0.2, 0.9, 0.74],
  'a-child-who-has-grown': [0.16, 0.27, 0.98, 0.67],
  'a-phone-in-the-hand': [0.02, 0.14, 0.98, 0.6],
  'three-at-the-slip-road': [0, 0.34, 1, 0.76],
  'a-car-in-the-acceleration-lane': [0, 0.34, 1, 0.76],
  'a-car-past-its-exit': [0, 0.34, 1, 0.76],
  'a-car-by-a-wide-shoulder': [0, 0.34, 1, 0.76],
  'an-expressway': [0, 0.34, 1, 0.76],
  'a-sign-with-a-stroke': [0, 0.33, 1, 0.75],
  'a-sign-on-a-fast-road': [0, 0.33, 1, 0.75],
  'an-elk-sign-with-a-plate': [0, 0.33, 1, 0.75],
  'a-sign-with-a-cross': [0, 0.33, 1, 0.75],
  'a-mark-before-the-railway': [0, 0.33, 1, 0.75],
  'a-give-way-sign-with-a-plate': [0, 0.33, 1, 0.75],
  'a-car-on-its-way-to-the-bridge': [0, 0.33, 1, 0.75],
  'a-yellow-square-by-the-road': [0, 0.33, 1, 0.75],
  'the-end-of-a-main-road': [0, 0.33, 1, 0.75],
  'a-cyclist-from-the-left': [0, 0.33, 1, 0.75],
  'a-car-and-a-motorcycle-in-a-ring': [0, 0.33, 1, 0.75],
  'a-seventy-sign-before-a-crossing': [0, 0.33, 1, 0.75],
  'a-red-cross-on-blue': [0, 0.33, 1, 0.75],
  'a-no-parking-sign-with-times': [0, 0.33, 1, 0.75],
  'a-sign-with-black-stripes': [0, 0.33, 1, 0.75],
};

const sets = Object.fromEntries(
  Object.keys(sights).flatMap((scene): [string, TakeSet][] => {
    const source = bookPictures[scene];
    return source === undefined ? [] : [[scene, single(source)]];
  }),
);

const shots: Readonly<Record<string, Shot>> = Object.fromEntries(
  Object.entries(sights).flatMap(([scene, sees]) =>
    scene in sets ? [[scene, inSingle(scene, sees)]] : [],
  ),
);

/** The car drives off on a road through the forest, with the driver of the lesson. */
const away: Shot = inSingle('drives-off', [0.05, 0.38, 0.97, 0.75]);

/** Every question has a place of its own, with one picture, and so has the end. */
export const questionTake: Take = {
  sets: {
    ...sets,
    [away.set]: single(drivesOff),
  },
  scenes: {},
  lamps: {},
};

/** The shot of each question of a check, or nothing when one of them has none. */
export function questionShots(
  scenes: readonly (string | undefined)[],
): readonly Shot[] | undefined {
  const all = scenes.flatMap((scene) => (scene === undefined ? [] : [shots[scene] ?? []])).flat();
  return all.length > 0 && all.length === scenes.length ? all : undefined;
}

/**
 * The picture of the end of a check: the car drives off once the learner has understood the
 * moment. Until then it stands still, as on the cover of the lesson that one goes back to.
 */
export function endPicture(
  lesson: StoredLesson,
  isUnderstood: boolean,
): { take: Take; shot: Shot } | undefined {
  if (isUnderstood) return { take: questionTake, shot: away };
  const own = takeOf(lesson.id);
  const scene = lesson.blocks.find((block) => block.type === 'scene');
  const cover = scene === undefined ? undefined : own?.scenes[scene.scene]?.opens[0];
  return own === undefined || cover === undefined
    ? undefined
    : { take: { ...questionTake, sets: { ...questionTake.sets, ...own.sets } }, shot: cover };
}
