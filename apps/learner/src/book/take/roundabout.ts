// The pictures of Lugnt genom rondellen, the eighth moment of chapter 4: the way in, the
// lanes, when to signal, and who crosses at the way out. A script of Blender draws each
// (D-242).
import doubleAhead from '../../../assets/book/take/double-ahead.webp';
import doubleLeft from '../../../assets/book/take/double-left.webp';
import doubleOpen from '../../../assets/book/take/double-open.webp';
import doubleRight from '../../../assets/book/take/double-right.webp';
import leaveEarly from '../../../assets/book/take/leave-early.webp';
import leaveLate from '../../../assets/book/take/leave-late.webp';
import leaveOpen from '../../../assets/book/take/leave-open.webp';
import passageBike from '../../../assets/book/take/passage-bike.webp';
import passageOpen from '../../../assets/book/take/passage-open.webp';
import passageWalk from '../../../assets/book/take/passage-walk.webp';
import roundLeft from '../../../assets/book/take/round-left.webp';
import roundOpen from '../../../assets/book/take/round-open.webp';
import roundRoll from '../../../assets/book/take/round-roll.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const enter: Frame = [0, 0.35, 1, 0.76];
const double: Frame = [0, 0.35, 1, 0.76];
const leave: Frame = [0, 0.35, 1, 0.76];
const passage: Frame = [0, 0.34, 1, 0.74];

export const roundabout: Take = {
  sets: {
    enter: place({ open: roundOpen, left: roundLeft, roll: roundRoll }),
    double: place({ open: doubleOpen, right: doubleRight, ahead: doubleAhead, left: doubleLeft }),
    leave: place({ open: leaveOpen, early: leaveEarly, late: leaveLate }),
    passage: place({ open: passageOpen, walk: passageWalk, bike: passageBike }),
  },
  scenes: {
    'a-roundabout': {
      opens: [inPlace('enter', 'open', enter)],
      steps: [inPlace('enter', 'left', enter), inPlace('enter', 'roll', enter)],
    },
    'a-roundabout-with-two-lanes': {
      opens: [inPlace('double', 'open', double)],
      steps: [
        inPlace('double', 'right', double),
        inPlace('double', 'ahead', double),
        inPlace('double', 'left', double),
      ],
    },
    'on-the-way-out': {
      opens: [inPlace('leave', 'open', leave)],
      steps: [inPlace('leave', 'early', leave), inPlace('leave', 'late', leave)],
    },
    'a-zebra-at-the-way-out': {
      opens: [inPlace('passage', 'open', passage)],
      steps: [inPlace('passage', 'walk', passage), inPlace('passage', 'bike', passage)],
    },
  },
  lamps: {},
};
