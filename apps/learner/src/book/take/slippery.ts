// The pictures of När vägen blir hal, the eleventh moment of the book: a wheel on a wet road, a
// cold morning with the three places where the ice comes first, a bend with leaves, frost and
// gravel, a glass of water on the dash, and a long way to the car ahead. The bend in the winter
// and the feet come from earlier moments. A script of Blender draws each (D-242).
import grip from '../../../assets/book/take/bend-grip.webp';
import over from '../../../assets/book/take/bend-over.webp';
import save from '../../../assets/book/take/bend-save.webp';
import bridge from '../../../assets/book/take/cold-bridge.webp';
import river from '../../../assets/book/take/cold-lake.webp';
import morning from '../../../assets/book/take/cold-morning.webp';
import shade from '../../../assets/book/take/cold-shade.webp';
import frost from '../../../assets/book/take/fall-frost.webp';
import gravel from '../../../assets/book/take/fall-gravel.webp';
import leaves from '../../../assets/book/take/fall-leaves.webp';
import clutch from '../../../assets/book/take/feet-clutch.webp';
import gap from '../../../assets/book/take/soft-gap.webp';
import glass from '../../../assets/book/take/soft-glass.webp';
import floats from '../../../assets/book/take/wet-float.webp';
import reaches from '../../../assets/book/take/wet-grip.webp';
import ruts from '../../../assets/book/take/wet-ruts.webp';
import straight from '../../../assets/book/take/wet-straight.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const wheel: Frame = [0, 0.32, 1, 0.7];
const lane: Frame = [0, 0.33, 1, 0.73];
const country: Frame = [0, 0.29, 1, 0.65];
const wood: Frame = [0, 0.28, 1, 0.68];
const bend: Frame = [0, 0.26, 1, 0.66];

export const slippery: Take = {
  sets: {
    wheel: place({ reaches, floats }),
    lane: place({ straight, ruts }),
    country: place({ morning, bridge, shade, river }),
    wood: place({ leaves, frost, gravel }),
    glass: single(glass),
    gap: single(gap),
    bend: place({ over, save, grip }),
    clutch: single(clutch),
  },
  scenes: {
    aquaplaning: {
      opens: [inPlace('wheel', 'reaches', wheel)],
      steps: [
        inPlace('wheel', 'reaches', wheel),
        inPlace('wheel', 'floats', wheel),
        inPlace('lane', 'straight', lane),
        inPlace('lane', 'ruts', lane),
      ],
    },
    // The same morning, in which the camera goes from one icy place to the next.
    'black-ice': {
      opens: [inPlace('country', 'morning', country)],
      steps: [
        inPlace('country', 'bridge', [0, 0.36, 0.6, 0.62]),
        inPlace('country', 'shade', [0.2, 0.3, 0.8, 0.56]),
        inPlace('country', 'river', [0.45, 0.4, 1, 0.64]),
      ],
    },
    'gravel-road': {
      opens: [inPlace('wood', 'leaves', wood)],
      steps: [
        inPlace('wood', 'leaves', wood),
        inPlace('wood', 'frost', wood),
        inPlace('wood', 'gravel', wood),
      ],
    },
    'drive-softly': {
      opens: [inSingle('glass', [0, 0.36, 1, 0.76])],
      steps: [inSingle('glass', [0.04, 0.41, 0.9, 0.77]), inSingle('gap', [0, 0.32, 1, 0.66])],
    },
    skid: {
      opens: [inPlace('bend', 'over', bend)],
      steps: [
        inSingle('clutch', [0.1, 0.2, 0.9, 0.6]),
        inPlace('bend', 'save', bend),
        inPlace('bend', 'grip', bend),
      ],
    },
  },
  lamps: {},
};
