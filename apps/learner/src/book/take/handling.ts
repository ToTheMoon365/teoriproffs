// The pictures of När bilen inte lyder, the eighth moment of the book: one bend in the winter with
// the same car in it, which follows the road, goes straight on, slides with its tail and is helped,
// and the car that one looks through, with the wheels that drive it and those that brake it lit.
// The load that lies low and the gauge come from earlier moments. A script of Blender draws each
// (D-242).
import gauge from '../../../assets/book/take/air-gauge.webp';
import grip from '../../../assets/book/take/bend-grip.webp';
import ice from '../../../assets/book/take/bend-ice.webp';
import noseHeld from '../../../assets/book/take/bend-nose-held.webp';
import over from '../../../assets/book/take/bend-over.webp';
import save from '../../../assets/book/take/bend-save.webp';
import tailHeld from '../../../assets/book/take/bend-tail-held.webp';
import under from '../../../assets/book/take/bend-under.webp';
import brake from '../../../assets/book/take/drive-brake.webp';
import four from '../../../assets/book/take/drive-four.webp';
import front from '../../../assets/book/take/drive-front.webp';
import heavyTail from '../../../assets/book/take/drive-heavy-tail.webp';
import rear from '../../../assets/book/take/drive-rear.webp';
import low from '../../../assets/book/take/load-low.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const bend: Frame = [0, 0.26, 1, 0.66];
const near: Frame = [0, 0.26, 1, 0.68];
const car: Frame = [0.14, 0.3, 0.86, 0.7];
const beside: Frame = [0.08, 0.36, 0.94, 0.66];

export const handling: Take = {
  sets: {
    bend: place({ grip, under, over, save }),
    tailHeld: single(tailHeld),
    held: place({ noseHeld, ice }),
    car: place({ front, rear, four, brake }),
    loaded: place({ heavyTail, low }),
    gauge: single(gauge),
  },
  scenes: {
    // The same bend each time: green is where one wants to go, and red is where the car goes.
    'understeer-oversteer': {
      opens: [inPlace('bend', 'grip', bend)],
      steps: [
        inPlace('bend', 'under', bend),
        inPlace('bend', 'over', bend),
        inPlace('bend', 'save', bend),
        inPlace('bend', 'grip', bend),
      ],
    },
    'driven-wheels': {
      opens: [inPlace('car', 'front', car)],
      steps: [
        inPlace('car', 'front', car),
        inPlace('car', 'rear', car),
        inPlace('car', 'four', car),
        inPlace('car', 'brake', car),
      ],
    },
    // The wheel that brakes is lit, and the arrow shows how the car turns back.
    'stability-control': {
      opens: [inSingle('tailHeld', near)],
      steps: [
        inSingle('tailHeld', near),
        inPlace('held', 'noseHeld', near),
        inPlace('held', 'ice', near),
      ],
    },
    'load-and-air': {
      opens: [inPlace('loaded', 'heavyTail', beside)],
      steps: [
        inPlace('loaded', 'heavyTail', beside),
        inPlace('loaded', 'low', beside),
        inSingle('gauge', [0.02, 0.36, 0.94, 0.78]),
      ],
    },
  },
  lamps: {},
};
