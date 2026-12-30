// The pictures of Kör om, eller låt bli, the tenth moment of chapter 4: a narrow street,
// somebody who overtakes us, when we may overtake, and the five steps past a tractor. A script
// of Blender draws each (D-242).
import narrowOpen from '../../../assets/book/take/narrow-open.webp';
import narrowOther from '../../../assets/book/take/narrow-other.webp';
import narrowWait from '../../../assets/book/take/narrow-wait.webp';
import passedHold from '../../../assets/book/take/passed-hold.webp';
import passedOpen from '../../../assets/book/take/passed-open.webp';
import passedSlow from '../../../assets/book/take/passed-slow.webp';
import tractorAround from '../../../assets/book/take/tractor-around.webp';
import tractorBack from '../../../assets/book/take/tractor-back.webp';
import tractorBehind from '../../../assets/book/take/tractor-behind.webp';
import tractorBeside from '../../../assets/book/take/tractor-beside.webp';
import tractorFree from '../../../assets/book/take/tractor-free.webp';
import tractorHome from '../../../assets/book/take/tractor-home.webp';
import tractorLook from '../../../assets/book/take/tractor-look.webp';
import tractorOpen from '../../../assets/book/take/tractor-open.webp';
import tractorReady from '../../../assets/book/take/tractor-ready.webp';
import tractorSignal from '../../../assets/book/take/tractor-signal.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const narrow: Frame = [0, 0.36, 1, 0.78];
const passed: Frame = [0, 0.36, 1, 0.78];
const past: Frame = [0, 0.36, 1, 0.78];
const around: Frame = [0, 0.36, 1, 0.78];

export const overtaking: Take = {
  sets: {
    narrow: place({ open: narrowOpen, wait: narrowWait, other: narrowOther }),
    passed: place({ open: passedOpen, hold: passedHold, slow: passedSlow }),
    past: place({
      open: tractorOpen,
      free: tractorFree,
      back: tractorBack,
      behind: tractorBehind,
      look: tractorLook,
      signal: tractorSignal,
      beside: tractorBeside,
      ready: tractorReady,
      home: tractorHome,
    }),
    around: single(tractorAround),
  },
  scenes: {
    'a-van-on-a-narrow-street': {
      opens: [inPlace('narrow', 'open', narrow)],
      steps: [inPlace('narrow', 'wait', narrow), inPlace('narrow', 'other', narrow)],
    },
    'a-car-that-comes-past': {
      opens: [inPlace('passed', 'open', passed)],
      steps: [inPlace('passed', 'hold', passed), inPlace('passed', 'slow', passed)],
    },
    'a-tractor-in-front-of-you': {
      opens: [inPlace('past', 'open', past)],
      steps: [
        inPlace('past', 'free', past),
        inPlace('past', 'back', past),
        inPlace('past', 'behind', past),
        inSingle('around', around),
      ],
    },
    'five-steps-past-a-tractor': {
      opens: [inPlace('past', 'open', past)],
      steps: [
        {
          ...inPlace('past', 'look', past),
          rows: [
            inPlace('past', 'look', past),
            inPlace('past', 'signal', past),
            inPlace('past', 'beside', past),
            inPlace('past', 'ready', past),
            inPlace('past', 'home', past),
          ],
        },
      ],
    },
  },
  lamps: {},
};
