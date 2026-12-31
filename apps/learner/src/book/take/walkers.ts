// The pictures of Släpp över den som går, the thirteenth moment of chapter 4: a zebra, the way
// round the corner, the two kinds of crossings for cycles, and the places without any marks. A
// script of Blender draws each (D-242).
import afterLate from '../../../assets/book/take/after-late.webp';
import afterOpen from '../../../assets/book/take/after-open.webp';
import afterYield from '../../../assets/book/take/after-yield.webp';
import alongRoad from '../../../assets/book/take/along-road.webp';
import alongTram from '../../../assets/book/take/along-tram.webp';
import cycleOpen from '../../../assets/book/take/cycle-open.webp';
import cyclePlain from '../../../assets/book/take/cycle-plain.webp';
import cycleSign from '../../../assets/book/take/cycle-sign.webp';
import exitOpen from '../../../assets/book/take/exit-open.webp';
import exitOver from '../../../assets/book/take/exit-over.webp';
import passageBike from '../../../assets/book/take/passage-bike.webp';
import streaksGroup from '../../../assets/book/take/streaks-group.webp';
import streaksOpen from '../../../assets/book/take/streaks-open.webp';
import streaksQueue from '../../../assets/book/take/streaks-queue.webp';
import streaksSlow from '../../../assets/book/take/streaks-slow.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const streaks: Frame = [0, 0.36, 1, 0.78];
const after: Frame = [0, 0.36, 1, 0.78];
const cycle: Frame = [0, 0.36, 1, 0.78];
const out: Frame = [0, 0.33, 1, 0.74];
const pavement: Frame = [0, 0.35, 1, 0.76];
const along: Frame = [0, 0.36, 1, 0.78];
const alight: Frame = [0, 0.36, 1, 0.78];

export const walkers: Take = {
  sets: {
    streaks: place({
      open: streaksOpen,
      slow: streaksSlow,
      group: streaksGroup,
      queue: streaksQueue,
    }),
    after: place({ open: afterOpen, yield: afterYield, late: afterLate }),
    cycle: place({ open: cycleOpen, sign: cycleSign, plain: cyclePlain }),
    out: single(passageBike),
    pavement: place({ open: exitOpen, over: exitOver }),
    along: single(alongRoad),
    alight: single(alongTram),
  },
  scenes: {
    'a-zebra-without-lights': {
      opens: [inPlace('streaks', 'open', streaks)],
      steps: [
        inPlace('streaks', 'slow', streaks),
        inPlace('streaks', 'group', streaks),
        inPlace('streaks', 'queue', streaks),
      ],
    },
    'a-zebra-round-the-corner': {
      opens: [inPlace('after', 'open', after)],
      steps: [inPlace('after', 'yield', after), inPlace('after', 'late', after)],
    },
    'a-cycle-track-over-the-road': {
      opens: [inPlace('cycle', 'open', cycle)],
      steps: [
        inPlace('cycle', 'sign', cycle),
        inPlace('cycle', 'plain', cycle),
        inSingle('out', out),
      ],
    },
    'a-way-over-the-pavement': {
      opens: [inPlace('pavement', 'open', pavement)],
      steps: [
        inPlace('pavement', 'over', pavement),
        inSingle('along', along),
        inSingle('alight', alight),
      ],
    },
  },
  lamps: {},
};
