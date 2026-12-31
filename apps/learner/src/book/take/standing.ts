// The pictures of Stå rätt, inte i vägen, the twelfth moment of chapter 4: what is to stop and
// what is to park, where one may not stand, and what one does before one goes. A script of
// Blender draws each (D-242).
import doorLook from '../../../assets/book/take/door-look.webp';
import doorOpen from '../../../assets/book/take/door-open.webp';
import gearBoth from '../../../assets/book/take/gear-both.webp';
import kerbOff from '../../../assets/book/take/kerb-off.webp';
import kerbOpen from '../../../assets/book/take/kerb-open.webp';
import kerbSide from '../../../assets/book/take/kerb-side.webp';
import kerbWait from '../../../assets/book/take/kerb-wait.webp';
import mainRoad from '../../../assets/book/take/main-road.webp';
import mainSign from '../../../assets/book/take/main-sign.webp';
import standCrest from '../../../assets/book/take/stand-crest.webp';
import standLine from '../../../assets/book/take/stand-line.webp';
import standStop from '../../../assets/book/take/stand-stop.webp';
import standWay from '../../../assets/book/take/stand-way.webp';
import tenCorner from '../../../assets/book/take/ten-corner.webp';
import tenOpen from '../../../assets/book/take/ten-open.webp';
import tenZebra from '../../../assets/book/take/ten-zebra.webp';
import thirtyRails from '../../../assets/book/take/thirty-rails.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const kerb: Frame = [0, 0.36, 1, 0.78];
const ten: Frame = [0, 0.36, 1, 0.78];
const corner: Frame = [0, 0.36, 1, 0.78];
const hill: Frame = [0, 0.36, 1, 0.78];
const line: Frame = [0, 0.36, 1, 0.78];
const country: Frame = [0, 0.36, 1, 0.78];
const rails: Frame = [0, 0.36, 1, 0.78];
const way: Frame = [0, 0.36, 1, 0.78];
const stop: Frame = [0, 0.36, 1, 0.78];
const leave: Frame = [0, 0.36, 1, 0.78];
const gear: Frame = [0, 0.28, 1, 0.8];

export const standing: Take = {
  sets: {
    kerb: place({ open: kerbOpen, off: kerbOff, wait: kerbWait, side: kerbSide }),
    ten: place({ open: tenOpen, zebra: tenZebra }),
    corner: single(tenCorner),
    hill: single(standCrest),
    line: single(standLine),
    country: place({ open: mainRoad, sign: mainSign }),
    rails: single(thirtyRails),
    way: single(standWay),
    stop: single(standStop),
    leave: place({ open: doorOpen, look: doorLook }),
    gear: single(gearBoth),
  },
  scenes: {
    'a-car-at-the-kerb': {
      opens: [inPlace('kerb', 'open', kerb)],
      steps: [
        inPlace('kerb', 'off', kerb),
        inPlace('kerb', 'wait', kerb),
        inPlace('kerb', 'side', kerb),
      ],
    },
    'a-car-before-a-zebra': {
      opens: [inPlace('ten', 'open', ten)],
      steps: [
        inPlace('ten', 'zebra', ten),
        inSingle('corner', corner),
        inSingle('hill', hill),
        inSingle('line', line),
      ],
    },
    'a-main-road-in-the-country': {
      opens: [inPlace('country', 'open', country)],
      steps: [
        inPlace('country', 'sign', country),
        inSingle('rails', rails),
        inSingle('way', way),
        inSingle('stop', stop),
      ],
    },
    'a-parked-car-by-the-kerb': {
      opens: [inPlace('leave', 'open', leave)],
      steps: [inSingle('gear', gear), inPlace('leave', 'look', leave)],
    },
  },
  lamps: {},
};
