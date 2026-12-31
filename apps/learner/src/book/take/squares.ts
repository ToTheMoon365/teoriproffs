// The pictures of Fyrkantig: så är det här, the twenty-second moment of chapter 4: what holds
// on the road or in the place where the sign stands. A script of Blender draws each (D-242).
import tellsBikes from '../../../assets/book/take/tells-bikes.webp';
import tellsDead from '../../../assets/book/take/tells-dead.webp';
import tellsDisc from '../../../assets/book/take/tells-disc.webp';
import tellsExpress from '../../../assets/book/take/tells-express.webp';
import tellsMotorway from '../../../assets/book/take/tells-motorway.webp';
import tellsPark from '../../../assets/book/take/tells-park.webp';
import tellsPlate from '../../../assets/book/take/tells-plate.webp';
import tellsSide from '../../../assets/book/take/tells-side.webp';
import tellsSlow from '../../../assets/book/take/tells-slow.webp';
import tellsUp from '../../../assets/book/take/tells-up.webp';
import tellsWalk from '../../../assets/book/take/tells-walk.webp';
import tellsZone from '../../../assets/book/take/tells-zone.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const side: Frame = [0, 0.29, 1, 0.71];
const direction: Frame = [0, 0.33, 1, 0.75];
const stay: Frame = [0, 0.33, 1, 0.75];
const things: Frame = [0, 0.28, 1, 0.7];
const big: Frame = [0, 0.33, 1, 0.75];
const people: Frame = [0, 0.33, 1, 0.75];

export const squares: Take = {
  sets: {
    direction: place({ open: tellsSide, up: tellsUp, dead: tellsDead }),
    stay: place({ open: tellsPark, plate: tellsPlate, half: tellsDisc, zone: tellsZone }),
    big: place({ open: tellsMotorway, express: tellsExpress }),
    people: place({ open: tellsWalk, slow: tellsSlow, bikes: tellsBikes }),
  },
  scenes: {
    'a-one-way-street-ahead': {
      opens: [inPlace('direction', 'open', side)],
      steps: [inPlace('direction', 'up', direction), inPlace('direction', 'dead', direction)],
    },
    'a-parking-sign-and-a-free-space': {
      opens: [inPlace('stay', 'open', stay)],
      steps: [
        inPlace('stay', 'plate', stay),
        inPlace('stay', 'half', things),
        inPlace('stay', 'zone', stay),
      ],
    },
    'a-motorway-begins': {
      opens: [inPlace('big', 'open', big)],
      steps: [inPlace('big', 'express', big)],
    },
    'a-street-for-walkers': {
      opens: [inPlace('people', 'open', people)],
      steps: [inPlace('people', 'slow', people), inPlace('people', 'bikes', people)],
    },
  },
  lamps: {},
};
