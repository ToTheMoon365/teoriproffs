// The pictures of Varje km/h räknas, the third moment of chapter 3: a child seventeen metres
// ahead at three speeds, where people die in traffic, a fall from the tenth floor, what the
// eyes lose at a high speed, and a speed that fits the road. A script of Blender draws each
// (D-242).
import eyesExit from '../../../assets/book/take/eyes-exit.webp';
import eyesQuick from '../../../assets/book/take/eyes-quick.webp';
import eyesSlow from '../../../assets/book/take/eyes-slow.webp';
import fallTower from '../../../assets/book/take/fall-tower.webp';
import fitBend from '../../../assets/book/take/fit-bend.webp';
import fitLow from '../../../assets/book/take/fit-low.webp';
import fitSign from '../../../assets/book/take/fit-sign.webp';
import kid30 from '../../../assets/book/take/kid-30.webp';
import kid50 from '../../../assets/book/take/kid-50.webp';
import kid60 from '../../../assets/book/take/kid-60.webp';
import kidAsk from '../../../assets/book/take/kid-ask.webp';
import wherePins from '../../../assets/book/take/where-pins.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const kid: Frame = [0, 0.31, 1, 0.71];
const pins: Frame = [0, 0.36, 1, 0.72];
const tower: Frame = [0, 0.26, 1, 0.74];
const eyes: Frame = [0, 0.3, 1, 0.7];
const sign: Frame = [0, 0.3, 1, 0.7];
const bend: Frame = [0, 0.3, 1, 0.74];
const low: Frame = [0, 0.36, 1, 0.72];

export const pace: Take = {
  sets: {
    kid: place({ ask: kidAsk, thirty: kid30, fifty: kid50, sixty: kid60 }),
    pins: single(wherePins),
    tower: single(fallTower),
    eyes: place({ slow: eyesSlow, quick: eyesQuick, exit: eyesExit }),
    sign: single(fitSign),
    bend: single(fitBend),
    low: single(fitLow),
  },
  scenes: {
    'a-child-seventeen-metres-ahead': {
      opens: [inPlace('kid', 'ask', kid)],
      steps: [
        inPlace('kid', 'thirty', kid),
        inPlace('kid', 'fifty', kid),
        inPlace('kid', 'sixty', kid),
      ],
    },
    'where-people-die-in-traffic': {
      opens: [inSingle('pins', pins)],
      steps: [inSingle('tower', tower)],
    },
    'how-speed-fools-the-eyes': {
      opens: [inPlace('eyes', 'slow', eyes)],
      steps: [inPlace('eyes', 'quick', eyes), inPlace('eyes', 'exit', eyes)],
    },
    'a-speed-that-fits': {
      opens: [inSingle('sign', sign)],
      steps: [inSingle('bend', bend), inSingle('low', low)],
    },
  },
  lamps: {},
};
