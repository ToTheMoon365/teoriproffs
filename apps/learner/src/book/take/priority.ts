// The pictures of Vem kör först?, the seventh moment of chapter 4: a crossing without signs, a
// road that meets a main road, out from a car park, and a queue beyond a green light. A script
// of Blender draws each (D-242).
import busLet from '../../../assets/book/take/bus-let.webp';
import crossBike from '../../../assets/book/take/cross-bike.webp';
import crossLeft from '../../../assets/book/take/cross-left.webp';
import crossOpen from '../../../assets/book/take/cross-open.webp';
import crossRight from '../../../assets/book/take/cross-right.webp';
import crossShow from '../../../assets/book/take/cross-show.webp';
import exitBoth from '../../../assets/book/take/exit-both.webp';
import exitOpen from '../../../assets/book/take/exit-open.webp';
import exitOver from '../../../assets/book/take/exit-over.webp';
import fullOpen from '../../../assets/book/take/full-open.webp';
import fullWait from '../../../assets/book/take/full-wait.webp';
import mainGive from '../../../assets/book/take/main-give.webp';
import mainOpen from '../../../assets/book/take/main-open.webp';
import mainStop from '../../../assets/book/take/main-stop.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const cross: Frame = [0, 0.39, 1, 0.83];
const main: Frame = [0, 0.39, 1, 0.8];
const exit: Frame = [0, 0.35, 1, 0.76];
const full: Frame = [0, 0.38, 1, 0.84];
const stop: Frame = [0, 0.33, 1, 0.74];

export const priority: Take = {
  sets: {
    cross: place({
      open: crossOpen,
      right: crossRight,
      left: crossLeft,
      bike: crossBike,
      show: crossShow,
    }),
    main: place({ open: mainOpen, give: mainGive, stop: mainStop }),
    exit: place({ open: exitOpen, both: exitBoth, over: exitOver }),
    full: place({ open: fullOpen, wait: fullWait }),
    stop: single(busLet),
  },
  scenes: {
    'a-crossing-without-signs': {
      opens: [inPlace('cross', 'open', cross)],
      steps: [
        inPlace('cross', 'right', cross),
        inPlace('cross', 'left', cross),
        inPlace('cross', 'bike', cross),
        inPlace('cross', 'show', cross),
      ],
    },
    'a-road-that-meets-a-main-road': {
      opens: [inPlace('main', 'open', main)],
      steps: [inPlace('main', 'give', main), inPlace('main', 'stop', main)],
    },
    'out-from-a-car-park': {
      opens: [inPlace('exit', 'open', exit)],
      steps: [inPlace('exit', 'both', exit), inPlace('exit', 'over', exit)],
    },
    'a-queue-beyond-a-crossing': {
      opens: [inPlace('full', 'open', full)],
      steps: [inPlace('full', 'wait', full), inSingle('stop', stop)],
    },
  },
  lamps: {},
};
