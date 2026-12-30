// The pictures of Hela du ska må bra, the eighth moment of chapter 5 and the last of the book:
// how well one has to see, illness, growing older, and falling ill at the wheel. A script of
// Blender draws each (D-242).
import fitAside from '../../../assets/book/take/fit-aside.webp';
import fitBlur from '../../../assets/book/take/fit-blur.webp';
import fitBoard from '../../../assets/book/take/fit-board.webp';
import fitCake from '../../../assets/book/take/fit-cake.webp';
import fitCode from '../../../assets/book/take/fit-code.webp';
import fitCross from '../../../assets/book/take/fit-cross.webp';
import fitDoctor from '../../../assets/book/take/fit-doctor.webp';
import fitDrift from '../../../assets/book/take/fit-drift.webp';
import fitFever from '../../../assets/book/take/fit-fever.webp';
import fitHalf from '../../../assets/book/take/fit-half.webp';
import fitHalfYear from '../../../assets/book/take/fit-half-year.webp';
import fitHeart from '../../../assets/book/take/fit-heart.webp';
import fitIll from '../../../assets/book/take/fit-ill.webp';
import fitLamps from '../../../assets/book/take/fit-lamps.webp';
import fitPaper from '../../../assets/book/take/fit-paper.webp';
import fitSugar from '../../../assets/book/take/fit-sugar.webp';
import fitThree from '../../../assets/book/take/fit-three.webp';
import fitTime from '../../../assets/book/take/fit-time.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const road: Frame = [0, 0.29, 1, 0.71];
const still: Frame = [0, 0.28, 1, 0.7];
const chart: Frame = [0, 0.27, 1, 0.69];
const people: Frame = [0, 0.3, 1, 0.72];
const signs: Frame = [0, 0.27, 1, 0.69];
const talk: Frame = [0, 0.24, 1, 0.66];
const crossing: Frame = [0, 0.31, 1, 0.73];
const seat: Frame = [0, 0.27, 1, 0.69];
const verge: Frame = [0, 0.24, 1, 0.66];
const wheel: Frame = [0, 0.33, 1, 0.75];

export const fit: Take = {
  sets: {
    eyes: place({ open: fitBoard, half: fitHalf, code: fitCode, blur: fitBlur }),
    body: place({
      open: fitHeart,
      fever: fitFever,
      paper: fitPaper,
      pause: fitHalfYear,
      doctor: fitDoctor,
    }),
    older: place({
      open: fitCake,
      light: fitLamps,
      cross: fitCross,
      space: fitTime,
      drift: fitDrift,
    }),
    sudden: place({ open: fitIll, aside: fitAside, sugar: fitSugar, three: fitThree }),
  },
  scenes: {
    'a-chart-of-letters-by-the-road': {
      opens: [inPlace('eyes', 'open', road)],
      steps: [
        inPlace('eyes', 'half', chart),
        inPlace('eyes', 'code', still),
        inPlace('eyes', 'blur', signs),
      ],
    },
    'a-heart-that-is-listened-to': {
      opens: [inPlace('body', 'open', still)],
      steps: [
        inPlace('body', 'fever', still),
        inPlace('body', 'paper', still),
        inPlace('body', 'pause', still),
        inPlace('body', 'doctor', talk),
      ],
    },
    'a-cake-with-eighty': {
      opens: [inPlace('older', 'open', people)],
      steps: [
        inPlace('older', 'light', people),
        inPlace('older', 'cross', crossing),
        inPlace('older', 'space', road),
        inPlace('older', 'drift', road),
      ],
    },
    'a-driver-with-a-hand-on-the-chest': {
      opens: [inPlace('sudden', 'open', seat)],
      steps: [
        inPlace('sudden', 'aside', verge),
        inPlace('sudden', 'sugar', still),
        inPlace('sudden', 'three', wheel),
      ],
    },
  },
  lamps: {},
};
