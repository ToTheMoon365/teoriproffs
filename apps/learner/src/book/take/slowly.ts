// The pictures of Backa, vänd och parkera, the thirteenth moment of the book: a start on a hill
// with the feet in both kinds of car, a drive with a small child behind the car, a car park, a
// turn in three steps, and a gap between two parked cars. Each picture of a manoeuvre shows the
// car where the step begins, and the way it takes. A script of Blender draws each (D-242).
import soft from '../../../assets/book/take/feet-soft.webp';
import start from '../../../assets/book/take/feet-start.webp';
import child from '../../../assets/book/take/home-child.webp';
import look from '../../../assets/book/take/home-look.webp';
import loop from '../../../assets/book/take/home-loop.webp';
import swing from '../../../assets/book/take/home-swing.webp';
import many from '../../../assets/book/take/lot-44.webp';
import noseOut from '../../../assets/book/take/lot-in.webp';
import tailOut from '../../../assets/book/take/lot-out.webp';
import beside from '../../../assets/book/take/park-1.webp';
import into from '../../../assets/book/take/park-2.webp';
import straight from '../../../assets/book/take/park-3.webp';
import gap from '../../../assets/book/take/park-gap.webp';
import side from '../../../assets/book/take/park-side.webp';
import street from '../../../assets/book/take/park-still.webp';
import hold from '../../../assets/book/take/slope-hold.webp';
import roll from '../../../assets/book/take/slope-roll.webp';
import first from '../../../assets/book/take/turn-1.webp';
import second from '../../../assets/book/take/turn-2.webp';
import third from '../../../assets/book/take/turn-3.webp';
import exit from '../../../assets/book/take/turn-exit.webp';
import roundabout from '../../../assets/book/take/turn-round.webp';
import road from '../../../assets/book/take/turn-still.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const slope: Frame = [0, 0.29, 1, 0.67];
const pedals: Frame = [0.1, 0.2, 0.9, 0.6];
const drive: Frame = [0.12, 0.38, 0.92, 0.74];
const lot: Frame = [0, 0.3, 1, 0.7];
const narrow: Frame = [0, 0.28, 1, 0.68];
const kerb: Frame = [0, 0.29, 1, 0.67];

export const slowly: Take = {
  sets: {
    slope: place({ roll, hold }),
    pedals: place({ start, soft }),
    drive: place({ child, loop, look }),
    swing: single(swing),
    lot: place({ many, tailOut, noseOut }),
    narrow: place({ road, first, second, third }),
    roundabout: single(roundabout),
    exit: single(exit),
    kerb: place({ street, gap, beside, into, straight, side }),
  },
  scenes: {
    'hill-start': {
      opens: [inPlace('slope', 'roll', slope)],
      steps: [
        inPlace('slope', 'hold', slope),
        inPlace('pedals', 'start', pedals),
        inPlace('pedals', 'soft', pedals),
      ],
    },
    'reversing-with-children': {
      opens: [inPlace('drive', 'child', drive)],
      steps: [
        inPlace('drive', 'child', drive),
        inPlace('drive', 'loop', drive),
        inPlace('drive', 'look', drive),
        inSingle('swing', [0.08, 0.25, 0.98, 0.62]),
      ],
    },
    'parking-bay': {
      opens: [inPlace('lot', 'many', lot)],
      steps: [inPlace('lot', 'tailOut', lot), inPlace('lot', 'noseOut', lot)],
    },
    'three-point-turn': {
      opens: [inPlace('narrow', 'road', narrow)],
      steps: [
        {
          ...inPlace('narrow', 'road', narrow),
          rows: [
            inPlace('narrow', 'first', narrow),
            inPlace('narrow', 'second', narrow),
            inPlace('narrow', 'third', narrow),
          ],
        },
        inSingle('roundabout', [0, 0.29, 1, 0.69]),
        inSingle('exit', [0, 0.29, 1, 0.67]),
      ],
    },
    'parallel-parking': {
      opens: [inPlace('kerb', 'street', kerb)],
      steps: [
        inPlace('kerb', 'gap', kerb),
        {
          ...inPlace('kerb', 'street', kerb),
          rows: [
            inPlace('kerb', 'beside', kerb),
            inPlace('kerb', 'into', kerb),
            inPlace('kerb', 'straight', kerb),
          ],
        },
        inPlace('kerb', 'side', kerb),
      ],
    },
  },
  lamps: {},
};
