// The pictures of Farten avgör, the ninth moment of the book: the blocks of energy that cars
// carry, one road that is measured again and again, four roads beside each other, and the bend in
// the summer with the grip that pulls the car in. A script of Blender draws each (D-242).
import double from '../../../assets/book/take/bend-double.webp';
import pull from '../../../assets/book/take/bend-pull.webp';
import straight from '../../../assets/book/take/bend-straight.webp';
import all from '../../../assets/book/take/speed-blocks.webp';
import sixty from '../../../assets/book/take/speed-blocks-60.webp';
import ninety from '../../../assets/book/take/speed-blocks-90.webp';
import fall from '../../../assets/book/take/speed-fall.webp';
import both from '../../../assets/book/take/stop-both.webp';
import brake from '../../../assets/book/take/stop-brake.webp';
import grounds from '../../../assets/book/take/stop-grounds.webp';
import late from '../../../assets/book/take/stop-late.webp';
import react from '../../../assets/book/take/stop-react.webp';
import speeds from '../../../assets/book/take/stop-speeds.webp';
import square from '../../../assets/book/take/stop-square.webp';
import sum from '../../../assets/book/take/stop-sum.webp';
import three from '../../../assets/book/take/stop-x3.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const blocks: Frame = [0.1, 0.28, 0.9, 0.68];
const measured: Frame = [0, 0.38, 1, 0.68];
const roads: Frame = [0.02, 0.36, 1, 0.7];
const bend: Frame = [0, 0.28, 1, 0.68];

export const speed: Take = {
  sets: {
    blocks: place({ all, sixty, ninety }),
    fall: single(fall),
    road: place({ react, brake, both, three, square, sum, late }),
    roads: place({ speeds, grounds }),
    bend: place({ pull, double, straight }),
  },
  scenes: {
    'kinetic-energy': {
      opens: [inPlace('blocks', 'all', blocks)],
      steps: [
        inPlace('blocks', 'sixty', blocks),
        inPlace('blocks', 'ninety', blocks),
        inSingle('fall', [0, 0.3, 1, 0.72]),
      ],
    },
    // The same road and the same ball: what is green is what the step speaks of.
    'stopping-distance': {
      opens: [inPlace('road', 'both', measured)],
      steps: [
        inPlace('road', 'react', measured),
        inPlace('road', 'brake', measured),
        inPlace('roads', 'speeds', roads),
      ],
    },
    'count-it': {
      opens: [inPlace('road', 'three', measured)],
      steps: [
        inPlace('road', 'three', measured),
        inPlace('road', 'square', measured),
        inPlace('road', 'sum', measured),
      ],
    },
    // One second more, and the car does not stop before the ball.
    'late-reaction': {
      opens: [inPlace('road', 'late', measured)],
      steps: [inPlace('road', 'late', measured), inPlace('road', 'late', measured)],
    },
    'braking-on-surfaces': {
      opens: [inPlace('roads', 'grounds', roads)],
      steps: [inPlace('roads', 'grounds', roads)],
    },
    'forces-in-a-bend': {
      opens: [inPlace('bend', 'pull', bend)],
      steps: [
        inPlace('bend', 'pull', bend),
        inPlace('bend', 'double', bend),
        inPlace('bend', 'straight', bend),
      ],
    },
  },
  lamps: {},
};
