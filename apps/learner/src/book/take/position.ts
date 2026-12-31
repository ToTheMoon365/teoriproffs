// The pictures of Din plats på vägen, the fourth moment of chapter 4: the lanes, the island,
// the hard shoulder and the distance. A script of Blender draws each (D-242).
import gapBehind from '../../../assets/book/take/gap-behind.webp';
import gapCount from '../../../assets/book/take/gap-count.webp';
import gapOpen from '../../../assets/book/take/gap-open.webp';
import gapRoom from '../../../assets/book/take/gap-room.webp';
import islandChoose from '../../../assets/book/take/island-choose.webp';
import islandOpen from '../../../assets/book/take/island-open.webp';
import islandRight from '../../../assets/book/take/island-right.webp';
import lanesFour from '../../../assets/book/take/lanes-four.webp';
import lanesFourNo from '../../../assets/book/take/lanes-four-no.webp';
import lanesThreeNo from '../../../assets/book/take/lanes-three-no.webp';
import vergeIn from '../../../assets/book/take/verge-in.webp';
import vergeOpen from '../../../assets/book/take/verge-open.webp';
import vergeOut from '../../../assets/book/take/verge-out.webp';
import vergeSolid from '../../../assets/book/take/verge-solid.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const lanes: Frame = [0, 0.21, 1, 0.64];
const island: Frame = [0, 0.37, 1, 0.81];
const verge: Frame = [0, 0.33, 1, 0.74];
const gap: Frame = [0, 0.33, 1, 0.74];

export const position: Take = {
  sets: {
    lanes: place({ four: lanesFour, fourNo: lanesFourNo, threeNo: lanesThreeNo }),
    island: place({ open: islandOpen, right: islandRight, choose: islandChoose }),
    verge: place({ open: vergeOpen, out: vergeOut, solid: vergeSolid, in: vergeIn }),
    gap: place({ open: gapOpen, count: gapCount, room: gapRoom, behind: gapBehind }),
  },
  scenes: {
    'a-road-with-four-lanes': {
      opens: [inPlace('lanes', 'four', lanes)],
      steps: [inPlace('lanes', 'fourNo', lanes), inPlace('lanes', 'threeNo', lanes)],
    },
    'an-island-in-a-street': {
      opens: [inPlace('island', 'open', island)],
      steps: [inPlace('island', 'right', island), inPlace('island', 'choose', island)],
    },
    'a-hard-shoulder': {
      opens: [inPlace('verge', 'open', verge)],
      steps: [
        inPlace('verge', 'out', verge),
        inPlace('verge', 'solid', verge),
        inPlace('verge', 'in', verge),
      ],
    },
    'a-gap-on-a-country-road': {
      opens: [inPlace('gap', 'open', gap)],
      steps: [
        inPlace('gap', 'count', gap),
        inPlace('gap', 'room', gap),
        inPlace('gap', 'behind', gap),
      ],
    },
  },
  lamps: {},
};
