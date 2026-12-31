// The pictures of Linjerna säger vad du får, the twenty-fourth moment of chapter 4: the same
// road with other lines on it, where one waits, and the arrows. A script of Blender draws each
// (D-242).
import lineAhead from '../../../assets/book/take/line-ahead.webp';
import lineArrow from '../../../assets/book/take/line-arrow.webp';
import lineBend from '../../../assets/book/take/line-bend.webp';
import lineHatch from '../../../assets/book/take/line-hatch.webp';
import lineLong from '../../../assets/book/take/line-long.webp';
import lineMust from '../../../assets/book/take/line-must.webp';
import lineShort from '../../../assets/book/take/line-short.webp';
import lineSolid from '../../../assets/book/take/line-solid.webp';
import lineStop from '../../../assets/book/take/line-stop.webp';
import lineTeeth from '../../../assets/book/take/line-teeth.webp';
import lineTwo from '../../../assets/book/take/line-two.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const road: Frame = [0, 0.27, 1, 0.69];
const crossing: Frame = [0, 0.22, 1, 0.64];
const along: Frame = [0, 0.32, 1, 0.74];
const fields: Frame = [0, 0.24, 1, 0.66];
const island: Frame = [0, 0.26, 1, 0.68];

export const painted: Take = {
  sets: {
    middle: place({ open: lineShort, long: lineLong, solid: lineSolid, two: lineTwo }),
    waiting: place({ open: lineTeeth, stop: lineStop, soon: lineAhead }),
    arrows: place({ open: lineArrow, must: lineMust, bend: lineBend, hatch: lineHatch }),
  },
  scenes: {
    'a-road-with-short-lines': {
      opens: [inPlace('middle', 'open', road)],
      steps: [
        inPlace('middle', 'long', road),
        inPlace('middle', 'solid', road),
        inPlace('middle', 'two', road),
      ],
    },
    'a-row-of-white-triangles': {
      opens: [inPlace('waiting', 'open', crossing)],
      steps: [inPlace('waiting', 'stop', crossing), inPlace('waiting', 'soon', along)],
    },
    'lanes-with-white-arrows': {
      opens: [inPlace('arrows', 'open', fields)],
      steps: [
        inPlace('arrows', 'must', along),
        inPlace('arrows', 'bend', along),
        inPlace('arrows', 'hatch', island),
      ],
    },
  },
  lamps: {},
};
