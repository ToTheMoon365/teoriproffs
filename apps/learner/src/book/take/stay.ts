// The pictures of Här kör du inte om, the eleventh moment of chapter 4: a crossing, a tram and
// a level crossing, a zebra, and a crest and a bend where one cannot see. A script of Blender
// draws each (D-242).
import aheadBike from '../../../assets/book/take/ahead-bike.webp';
import aheadMay from '../../../assets/book/take/ahead-may.webp';
import aheadNo from '../../../assets/book/take/ahead-no.webp';
import aheadOpen from '../../../assets/book/take/ahead-open.webp';
import bendHidden from '../../../assets/book/take/bend-hidden.webp';
import crestHidden from '../../../assets/book/take/crest-hidden.webp';
import crestOpen from '../../../assets/book/take/crest-open.webp';
import crestTwo from '../../../assets/book/take/crest-two.webp';
import trackGates from '../../../assets/book/take/track-gates.webp';
import trackRight from '../../../assets/book/take/track-right.webp';
import trackTram from '../../../assets/book/take/track-tram.webp';
import zebraNo from '../../../assets/book/take/zebra-no.webp';
import zebraOpen from '../../../assets/book/take/zebra-open.webp';
import zebraSlow from '../../../assets/book/take/zebra-slow.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const ahead: Frame = [0, 0.36, 1, 0.78];
const track: Frame = [0, 0.36, 1, 0.78];
const gates: Frame = [0, 0.36, 1, 0.78];
const zebra: Frame = [0, 0.36, 1, 0.78];
const crest: Frame = [0, 0.36, 1, 0.78];
const bend: Frame = [0, 0.36, 1, 0.78];

export const stay: Take = {
  sets: {
    ahead: place({ open: aheadOpen, no: aheadNo, may: aheadMay, bike: aheadBike }),
    track: place({ open: trackTram, right: trackRight }),
    gates: single(trackGates),
    zebra: place({ open: zebraOpen, no: zebraNo, slow: zebraSlow }),
    crest: place({ open: crestOpen, hidden: crestHidden, two: crestTwo }),
    bend: single(bendHidden),
  },
  scenes: {
    'a-car-in-front-at-a-crossing': {
      opens: [inPlace('ahead', 'open', ahead)],
      steps: [
        inPlace('ahead', 'no', ahead),
        inPlace('ahead', 'may', ahead),
        inPlace('ahead', 'bike', ahead),
      ],
    },
    'a-tram-in-front': {
      opens: [inPlace('track', 'open', track)],
      steps: [inPlace('track', 'right', track), inSingle('gates', gates)],
    },
    'a-van-before-a-zebra': {
      opens: [inPlace('zebra', 'open', zebra)],
      steps: [inPlace('zebra', 'no', zebra), inPlace('zebra', 'slow', zebra)],
    },
    'a-tractor-before-a-crest': {
      opens: [inPlace('crest', 'open', crest)],
      steps: [
        inPlace('crest', 'hidden', crest),
        inSingle('bend', bend),
        inPlace('crest', 'two', crest),
      ],
    },
  },
  lamps: {},
};
