// The pictures of Last och släp, the sixth moment of the book: how one packs a car that one
// looks through, what sticks out by day and by night, which weight the licence counts, where the
// heavy thing stands on a trailer, and the coupling from near. A script of Blender draws each (D-242).
import balance from '../../../assets/book/take/load-balance.webp';
import ball from '../../../assets/book/take/load-ball.webp';
import brake from '../../../assets/book/take/load-brake.webp';
import certificate from '../../../assets/book/take/load-certificate.webp';
import eighty from '../../../assets/book/take/load-80.webp';
import heavyNose from '../../../assets/book/take/load-nose-heavy.webp';
import heavyTail from '../../../assets/book/take/load-tail-heavy.webp';
import hitch from '../../../assets/book/take/load-hitch.webp';
import low from '../../../assets/book/take/load-low.webp';
import night from '../../../assets/book/take/load-night.webp';
import packed from '../../../assets/book/take/load-packed.webp';
import pennant from '../../../assets/book/take/load-pennant.webp';
import plug from '../../../assets/book/take/load-plug.webp';
import roof from '../../../assets/book/take/load-roof.webp';
import shelf from '../../../assets/book/take/load-shelf.webp';
import sides from '../../../assets/book/take/load-sides.webp';
import sight from '../../../assets/book/take/load-sight.webp';
import trailer3500 from '../../../assets/book/take/load-be.webp';
import trailer750 from '../../../assets/book/take/load-750.webp';
import together3500 from '../../../assets/book/take/load-3500.webp';
import together4250 from '../../../assets/book/take/load-4250.webp';
import wire from '../../../assets/book/take/load-wire.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const car: Frame = [0.1, 0.34, 0.91, 0.69];
const planks: Frame = [0.12, 0.31, 0.88, 0.69];
const weights: Frame = [0, 0.3, 0.97, 0.64];
const beside: Frame = [0.05, 0.37, 0.94, 0.58];
const near: Frame = [0, 0.3, 1, 0.68];

export const load: Take = {
  sets: {
    packed: single(packed),
    car: place({ low, shelf, sight, roof }),
    planks: place({ pennant, night }),
    sides: single(sides),
    weights: place({ trailer750, together3500, together4250, trailer3500 }),
    certificate: single(certificate),
    balance: place({ balance, heavyTail, heavyNose }),
    hitch: place({ hitch, ball, wire, plug, brake }),
    eighty: single(eighty),
  },
  scenes: {
    // The car is packed for a long drive, and then one looks into it.
    'load-in-the-car': {
      opens: [inSingle('packed', [0.1, 0.38, 1, 0.71])],
      steps: [
        inPlace('car', 'low', car),
        inPlace('car', 'shelf', car),
        inPlace('car', 'sight', car),
        inPlace('car', 'roof', car),
      ],
    },
    // By day a cloth is enough, and in the dark it is not.
    'load-sticking-out': {
      opens: [inPlace('planks', 'pennant', planks)],
      steps: [
        inPlace('planks', 'pennant', planks),
        inPlace('planks', 'night', planks),
        inSingle('sides', [0.1, 0.32, 0.85, 0.74]),
      ],
    },
    // Green on the ground is what one weighs: the trailer alone, or both together.
    'trailer-weights': {
      opens: [inPlace('weights', 'trailer750', weights)],
      steps: [
        inPlace('weights', 'trailer750', weights),
        inPlace('weights', 'together3500', weights),
        inPlace('weights', 'together4250', weights),
        inPlace('weights', 'trailer3500', weights),
        inSingle('certificate', [0.22, 0.27, 0.88, 0.71]),
      ],
    },
    // One box, in three places.
    'trailer-load': {
      opens: [inPlace('balance', 'balance', beside)],
      steps: [
        inPlace('balance', 'balance', beside),
        inPlace('balance', 'heavyTail', beside),
        inPlace('balance', 'heavyNose', beside),
      ],
    },
    // The coupling, with the part that the row speaks of lit.
    'trailer-coupling': {
      opens: [inPlace('hitch', 'hitch', near)],
      steps: [
        {
          ...inPlace('hitch', 'hitch', near),
          rows: [
            inPlace('hitch', 'ball', near),
            inPlace('hitch', 'wire', near),
            inPlace('hitch', 'plug', near),
            inPlace('hitch', 'brake', near),
          ],
        },
        inSingle('eighty', [0.08, 0.35, 1, 0.74]),
      ],
    },
  },
  lamps: {},
};
