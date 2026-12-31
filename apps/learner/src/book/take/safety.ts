// The pictures of Det som skyddar dig, the seventh moment of the book: the car that is cut open,
// with the belt part by part, a child of each age behind the driver and the airbag, the car whose
// ends give way, and what a new car feels around it. A script of Blender draws each (D-242).
import airbag from '../../../assets/book/take/safe-airbag.webp';
import all from '../../../assets/book/take/safe-all.webp';
import baby from '../../../assets/book/take/safe-baby.webp';
import back from '../../../assets/book/take/safe-back.webp';
import belt from '../../../assets/book/take/safe-belt.webp';
import brake from '../../../assets/book/take/safe-brake.webp';
import chest from '../../../assets/book/take/safe-chest.webp';
import crash from '../../../assets/book/take/safe-crash.webp';
import eleven from '../../../assets/book/take/safe-eleven.webp';
import far from '../../../assets/book/take/safe-far.webp';
import front from '../../../assets/book/take/safe-front.webp';
import head from '../../../assets/book/take/safe-head.webp';
import lane from '../../../assets/book/take/safe-lane.webp';
import lap from '../../../assets/book/take/safe-lap.webp';
import measure from '../../../assets/book/take/safe-measure.webp';
import six from '../../../assets/book/take/safe-six.webp';
import snow from '../../../assets/book/take/safe-snow.webp';
import taxi from '../../../assets/book/take/safe-taxi.webp';
import tight from '../../../assets/book/take/safe-tight.webp';
import tired from '../../../assets/book/take/safe-tired.webp';
import two from '../../../assets/book/take/safe-two.webp';
import zones from '../../../assets/book/take/safe-zones.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const driver: Frame = [0.05, 0.28, 0.9, 0.68];
const lapBelt: Frame = [0.05, 0.3, 0.9, 0.7];
const rear: Frame = [0, 0.29, 0.94, 0.68];
const measured: Frame = [0, 0.29, 0.9, 0.73];
const car: Frame = [0.1, 0.38, 0.9, 0.69];
const road: Frame = [0.02, 0.32, 0.98, 0.76];

export const safety: Take = {
  sets: {
    driver: place({ belt, lap, chest, tight, airbag, far, head }),
    rear: place({ all, baby, two, six, eleven }),
    measure: single(measure),
    front: single(front),
    taxi: single(taxi),
    car: place({ zones, crash }),
    road: place({ brake, lane, snow }),
    back: single(back),
    tired: single(tired),
  },
  scenes: {
    // Everybody has the belt on, and then one sees how the driver wears hers.
    'seat-belt': {
      opens: [inPlace('rear', 'all', rear)],
      steps: [
        inPlace('driver', 'lap', lapBelt),
        inPlace('driver', 'chest', driver),
        inPlace('driver', 'tight', driver),
        inPlace('rear', 'all', rear),
      ],
    },
    // The child grows on the same seat.
    'child-seat': {
      opens: [inSingle('measure', measured)],
      steps: [
        inSingle('measure', measured),
        inPlace('rear', 'baby', rear),
        inPlace('rear', 'two', rear),
        inPlace('rear', 'six', rear),
        inPlace('rear', 'eleven', rear),
        inSingle('front', [0.05, 0.28, 0.95, 0.68]),
        inSingle('taxi', [0.1, 0.34, 0.98, 0.72]),
      ],
    },
    airbag: {
      opens: [inPlace('driver', 'airbag', driver)],
      steps: [
        inPlace('driver', 'airbag', driver),
        inPlace('driver', 'far', driver),
        inPlace('driver', 'head', driver),
      ],
    },
    // The same car, before and after it meets the block.
    'crumple-zones': {
      opens: [inPlace('car', 'zones', car)],
      steps: [inPlace('car', 'crash', car), inPlace('car', 'crash', [0.3, 0.38, 0.8, 0.66])],
    },
    'driver-assistance': {
      opens: [inPlace('road', 'brake', road)],
      steps: [
        inPlace('road', 'brake', road),
        inPlace('road', 'lane', road),
        inSingle('back', [0.15, 0.34, 0.95, 0.72]),
        inSingle('tired', [0.12, 0.26, 0.93, 0.62]),
        inPlace('road', 'snow', road),
      ],
    },
  },
  lamps: {},
};
