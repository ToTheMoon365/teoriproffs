// The pictures of Motorväg: in, fram, ut, the seventeenth moment of chapter 4: who may drive
// there, the way in, the way out, and where one may stop. A script of Blender draws each
// (D-242).
import eyesExit from '../../../assets/book/take/eyes-exit.webp';
import offInto from '../../../assets/book/take/off-into.webp';
import offMissed from '../../../assets/book/take/off-missed.webp';
import offOpen from '../../../assets/book/take/off-open.webp';
import rampGap from '../../../assets/book/take/ramp-gap.webp';
import rampGo from '../../../assets/book/take/ramp-go.webp';
import rampOpen from '../../../assets/book/take/ramp-open.webp';
import rampSpeed from '../../../assets/book/take/ramp-speed.webp';
import rampYield from '../../../assets/book/take/ramp-yield.webp';
import restBroken from '../../../assets/book/take/rest-broken.webp';
import restMeet from '../../../assets/book/take/rest-meet.webp';
import restNo from '../../../assets/book/take/rest-no.webp';
import restOpen from '../../../assets/book/take/rest-open.webp';
import wayLimit from '../../../assets/book/take/way-limit.webp';
import wayNot from '../../../assets/book/take/way-not.webp';
import wayOpen from '../../../assets/book/take/way-open.webp';
import wayRight from '../../../assets/book/take/way-right.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const way: Frame = [0, 0.34, 1, 0.76];
const ramp: Frame = [0, 0.34, 1, 0.76];
const slip: Frame = [0, 0.42, 1, 0.84];
const leave: Frame = [0, 0.34, 1, 0.76];
const dial: Frame = [0, 0.3, 1, 0.72];
const rest: Frame = [0, 0.32, 1, 0.74];

export const freeway: Take = {
  sets: {
    way: place({ open: wayOpen, not: wayNot, limit: wayLimit, right: wayRight }),
    ramp: place({ open: rampOpen, speed: rampSpeed, gap: rampGap, go: rampGo, yield: rampYield }),
    leave: place({ open: offOpen, into: offInto, missed: offMissed }),
    dial: single(eyesExit),
    rest: place({ open: restOpen, no: restNo, broken: restBroken, meet: restMeet }),
  },
  scenes: {
    'a-motorway': {
      opens: [inPlace('way', 'open', way)],
      steps: [
        inPlace('way', 'not', way),
        inPlace('way', 'limit', way),
        inPlace('way', 'right', way),
      ],
    },
    'a-car-on-its-way-in': {
      opens: [inPlace('ramp', 'open', slip)],
      steps: [
        inPlace('ramp', 'speed', ramp),
        inPlace('ramp', 'gap', ramp),
        inPlace('ramp', 'go', ramp),
        inPlace('ramp', 'yield', slip),
      ],
    },
    'a-car-before-its-exit': {
      opens: [inPlace('leave', 'open', leave)],
      steps: [
        inPlace('leave', 'into', leave),
        inSingle('dial', dial),
        inPlace('leave', 'missed', leave),
      ],
    },
    'a-rest-area': {
      opens: [inPlace('rest', 'open', rest)],
      steps: [
        inPlace('rest', 'no', rest),
        inPlace('rest', 'broken', rest),
        inPlace('rest', 'meet', rest),
      ],
    },
  },
  lamps: {},
};
