// The pictures of Se allt runt bilen, the twelfth moment of the book: a street from above with
// what the mirrors show and what they miss, the looks before the indicator one by one, the
// mirror over the dash, the car a winter morning, and mist on the windscreen that goes away.
// The fields of the mirrors are the least that Unece's regulation 46 asks for. A script of
// Blender draws each (D-242).
import clean from '../../../assets/book/take/frost-clean.webp';
import hole from '../../../assets/book/take/frost-hole.webp';
import lamps from '../../../assets/book/take/frost-lamps.webp';
import roof from '../../../assets/book/take/frost-roof.webp';
import tint from '../../../assets/book/take/frost-tint.webp';
import moves from '../../../assets/book/take/look-move.webp';
import rear from '../../../assets/book/take/look-rear.webp';
import side from '../../../assets/book/take/look-side.webp';
import signals from '../../../assets/book/take/look-signal.webp';
import spot from '../../../assets/book/take/look-spot.webp';
import still from '../../../assets/book/take/look-still.webp';
import waits from '../../../assets/book/take/look-wait.webp';
import close from '../../../assets/book/take/mirror-close.webp';
import far from '../../../assets/book/take/mirror-far.webp';
import glare from '../../../assets/book/take/mirror-glare.webp';
import dry from '../../../assets/book/take/mist-ac.webp';
import misty from '../../../assets/book/take/mist-all.webp';
import fan from '../../../assets/book/take/mist-fan.webp';
import blind from '../../../assets/book/take/sight-blind.webp';
import mirrors from '../../../assets/book/take/sight-mirrors.webp';
import shoulder from '../../../assets/book/take/sight-shoulder.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const street: Frame = [0, 0.32, 1, 0.72];
const mirror: Frame = [0.1, 0.12, 0.82, 0.4];
const morning: Frame = [0.12, 0.33, 0.98, 0.67];
const screen: Frame = [0, 0.36, 1, 0.74];

export const sight: Take = {
  sets: {
    street: place({ mirrors, blind, shoulder }),
    lanes: place({ still, rear, side, spot, signals, moves, waits }),
    mirror: place({ far, close, glare }),
    morning: place({ clean, hole, roof, lamps, tint }),
    screen: place({ misty, fan, dry }),
  },
  scenes: {
    'blind-spots': {
      opens: [inPlace('street', 'mirrors', street)],
      steps: [
        inPlace('street', 'mirrors', street),
        inPlace('street', 'blind', street),
        inPlace('street', 'shoulder', street),
      ],
    },
    // The mirror, the other mirror, over the shoulder, the indicator, and only then the car moves (D-225).
    'look-before-signal': {
      opens: [inPlace('lanes', 'still', street)],
      steps: [
        {
          ...inPlace('lanes', 'still', street),
          rows: [
            inPlace('lanes', 'rear', street),
            inPlace('lanes', 'side', street),
            inPlace('lanes', 'spot', street),
            inPlace('lanes', 'signals', street),
            inPlace('lanes', 'moves', street),
          ],
        },
        inPlace('lanes', 'waits', street),
      ],
    },
    'mirror-before-braking': {
      opens: [inPlace('mirror', 'far', mirror)],
      steps: [inPlace('mirror', 'close', mirror), inPlace('mirror', 'glare', mirror)],
    },
    'clear-windows': {
      opens: [inPlace('morning', 'clean', morning)],
      steps: [
        inPlace('morning', 'hole', morning),
        inPlace('morning', 'roof', morning),
        inPlace('morning', 'lamps', morning),
        inPlace('morning', 'tint', morning),
      ],
    },
    'fogged-windows': {
      opens: [inPlace('screen', 'misty', screen)],
      steps: [inPlace('screen', 'fan', screen), inPlace('screen', 'dry', screen)],
    },
  },
  lamps: {},
};
