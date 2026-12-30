// The pictures of Röd ring: förbjudet, the twentieth moment of chapter 4: what each sign
// forbids is red, and what one may do is green. A script of Blender draws each (D-242).
import forbidAll from '../../../assets/book/take/forbid-all.webp';
import forbidArrow from '../../../assets/book/take/forbid-arrow.webp';
import forbidDates from '../../../assets/book/take/forbid-dates.webp';
import forbidEnter from '../../../assets/book/take/forbid-enter.webp';
import forbidLorry from '../../../assets/book/take/forbid-lorry.webp';
import forbidMotor from '../../../assets/book/take/forbid-motor.webp';
import forbidPark from '../../../assets/book/take/forbid-park.webp';
import forbidReach from '../../../assets/book/take/forbid-reach.webp';
import forbidSpeed from '../../../assets/book/take/forbid-speed.webp';
import forbidStop from '../../../assets/book/take/forbid-stop.webp';
import forbidStripes from '../../../assets/book/take/forbid-stripes.webp';
import forbidTimes from '../../../assets/book/take/forbid-times.webp';
import forbidWhom from '../../../assets/book/take/forbid-whom.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const enter: Frame = [0, 0.33, 1, 0.75];
const above: Frame = [0, 0.25, 1, 0.67];
const reach: Frame = [0, 0.33, 1, 0.75];
const stand: Frame = [0, 0.33, 1, 0.75];
const under: Frame = [0, 0.33, 1, 0.75];
const close: Frame = [0.4, 0.27, 1, 0.58];

export const forbids: Take = {
  sets: {
    enter: place({ open: forbidEnter, all: forbidAll, motor: forbidMotor, lorry: forbidLorry }),
    reach: place({ open: forbidReach, speed: forbidSpeed, stripes: forbidStripes }),
    stand: place({ open: forbidPark, stop: forbidStop, dates: forbidDates }),
    under: place({ times: forbidTimes, arrow: forbidArrow, whom: forbidWhom }),
  },
  scenes: {
    'a-no-entry-sign': {
      opens: [inPlace('enter', 'open', enter)],
      steps: [
        inPlace('enter', 'all', enter),
        inPlace('enter', 'motor', enter),
        inPlace('enter', 'lorry', enter),
      ],
    },
    'a-prohibition-until-the-crossing': {
      opens: [inPlace('reach', 'open', above)],
      steps: [inPlace('reach', 'speed', above), inPlace('reach', 'stripes', reach)],
    },
    'a-no-parking-sign': {
      opens: [inPlace('stand', 'open', stand)],
      steps: [inPlace('stand', 'stop', stand), inPlace('stand', 'dates', stand)],
    },
    'a-plate-under-the-sign': {
      opens: [inPlace('under', 'times', under)],
      steps: [
        inPlace('under', 'times', close),
        inPlace('under', 'arrow', under),
        inPlace('under', 'whom', under),
      ],
    },
  },
  lamps: {},
};
