// The pictures of Läs ljusen rätt, the twenty-fifth moment of chapter 4: the same light at the
// same crossing, and what it says when another lamp burns. A script of Blender draws each
// (D-242).
import lightAmber from '../../../assets/book/take/light-amber.webp';
import lightArrow from '../../../assets/book/take/light-arrow.webp';
import lightBlink from '../../../assets/book/take/light-blink.webp';
import lightBoth from '../../../assets/book/take/light-both.webp';
import lightBus from '../../../assets/book/take/light-bus.webp';
import lightContour from '../../../assets/book/take/light-contour.webp';
import lightGreen from '../../../assets/book/take/light-green.webp';
import lightRed from '../../../assets/book/take/light-red.webp';
import lightS from '../../../assets/book/take/light-s.webp';
import lightSign from '../../../assets/book/take/light-sign.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const signal: Frame = [0, 0.25, 1, 0.67];
const pair: Frame = [0, 0.2, 1, 0.62];

export const shines: Take = {
  sets: {
    lamps: place({ open: lightRed, both: lightBoth, green: lightGreen, amber: lightAmber }),
    pointing: place({ open: lightArrow, left: lightContour }),
    flashing: place({ open: lightBlink, sign: lightSign }),
    buses: place({ open: lightS, bus: lightBus }),
  },
  scenes: {
    'a-red-light-in-town': {
      opens: [inPlace('lamps', 'open', signal)],
      steps: [
        inPlace('lamps', 'both', signal),
        inPlace('lamps', 'green', signal),
        inPlace('lamps', 'amber', signal),
      ],
    },
    'a-green-arrow-beside-a-red-light': {
      opens: [inPlace('pointing', 'open', signal)],
      steps: [inPlace('pointing', 'left', pair)],
    },
    'an-amber-light-that-flashes': {
      opens: [inPlace('flashing', 'open', signal)],
      steps: [inPlace('flashing', 'sign', signal)],
    },
    'white-signals-for-the-bus': {
      opens: [inPlace('buses', 'open', signal)],
      steps: [inPlace('buses', 'bus', signal)],
    },
  },
  lamps: {},
};
