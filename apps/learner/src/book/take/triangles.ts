// The pictures of Gul trekant: se upp, the eighteenth moment of chapter 4: each warning sign
// as one sees it from the car, with its danger further on. A script of Blender draws each
// (D-242).
import warnBend from '../../../assets/book/take/warn-bend.webp';
import warnBoth from '../../../assets/book/take/warn-both.webp';
import warnCross from '../../../assets/book/take/warn-cross.webp';
import warnElk from '../../../assets/book/take/warn-elk.webp';
import warnGap from '../../../assets/book/take/warn-gap.webp';
import warnGates from '../../../assets/book/take/warn-gates.webp';
import warnKids from '../../../assets/book/take/warn-kids.webp';
import warnMarks from '../../../assets/book/take/warn-marks.webp';
import warnMeet from '../../../assets/book/take/warn-meet.webp';
import warnMetres from '../../../assets/book/take/warn-metres.webp';
import warnNone from '../../../assets/book/take/warn-none.webp';
import warnOther from '../../../assets/book/take/warn-other.webp';
import warnSlip from '../../../assets/book/take/warn-slip.webp';
import warnStretch from '../../../assets/book/take/warn-stretch.webp';
import warnTrack from '../../../assets/book/take/warn-track.webp';
import warnWork from '../../../assets/book/take/warn-work.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const read: Frame = [0, 0.33, 1, 0.75];
const close: Frame = [0.42, 0.31, 1, 0.66];
const ahead: Frame = [0, 0.3, 1, 0.72];
const plate: Frame = [0.1, 0.32, 1, 0.7];
const six: Frame = [0, 0.33, 1, 0.75];
const train: Frame = [0, 0.32, 1, 0.74];

export const triangles: Take = {
  sets: {
    read: place({ open: warnBend, other: warnOther }),
    ahead: single(warnGap),
    plate: place({ one: warnMetres, two: warnStretch }),
    six: place({
      open: warnKids,
      elk: warnElk,
      work: warnWork,
      cross: warnCross,
      slip: warnSlip,
      meet: warnMeet,
    }),
    train: place({
      open: warnGates,
      both: warnBoth,
      none: warnNone,
      marks: warnMarks,
      cross: warnTrack,
    }),
  },
  scenes: {
    'a-bend-sign': {
      opens: [inPlace('read', 'open', read)],
      steps: [inPlace('read', 'open', close), inPlace('read', 'other', read)],
    },
    'a-sign-before-the-road-work': {
      opens: [inSingle('ahead', ahead)],
      steps: [
        inSingle('ahead', ahead),
        inPlace('plate', 'one', plate),
        inPlace('plate', 'two', plate),
      ],
    },
    'a-sign-for-children': {
      opens: [inPlace('six', 'open', six)],
      steps: [
        inPlace('six', 'elk', six),
        inPlace('six', 'work', six),
        inPlace('six', 'cross', six),
        inPlace('six', 'slip', six),
        inPlace('six', 'meet', six),
      ],
    },
    'a-level-crossing-ahead': {
      opens: [inPlace('train', 'open', train)],
      steps: [
        inPlace('train', 'both', train),
        inPlace('train', 'none', train),
        inPlace('train', 'marks', train),
        inPlace('train', 'cross', train),
      ],
    },
  },
  lamps: {},
};
