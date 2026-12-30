// The pictures of Blå och rund: gör så här, the twenty-first moment of chapter 4: the round
// blue signs and the way that they show, in green. A script of Blender draws each (D-242).
import mustBike from '../../../assets/book/take/must-bike.webp';
import mustBus from '../../../assets/book/take/must-bus.webp';
import mustChoose from '../../../assets/book/take/must-choose.webp';
import mustEnd from '../../../assets/book/take/must-end.webp';
import mustPast from '../../../assets/book/take/must-past.webp';
import mustRight from '../../../assets/book/take/must-right.webp';
import mustRing from '../../../assets/book/take/must-ring.webp';
import mustShare from '../../../assets/book/take/must-share.webp';
import mustSplit from '../../../assets/book/take/must-split.webp';
import mustTwo from '../../../assets/book/take/must-two.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const arrows: Frame = [0, 0.3, 1, 0.72];
const past: Frame = [0, 0.24, 1, 0.66];
const circle: Frame = [0, 0.3, 1, 0.72];
const close: Frame = [0.42, 0.32, 1, 0.68];
const others: Frame = [0, 0.33, 1, 0.75];

export const must: Take = {
  sets: {
    arrows: place({ open: mustRight, two: mustTwo, past: mustPast, both: mustChoose }),
    circle: single(mustRing),
    others: place({
      open: mustBike,
      share: mustShare,
      split: mustSplit,
      end: mustEnd,
      bus: mustBus,
    }),
  },
  scenes: {
    'a-blue-arrow-to-the-right': {
      opens: [inPlace('arrows', 'open', arrows)],
      steps: [
        inPlace('arrows', 'two', arrows),
        inPlace('arrows', 'past', past),
        inPlace('arrows', 'both', past),
      ],
    },
    'the-signs-at-a-roundabout': {
      opens: [inSingle('circle', circle)],
      steps: [inSingle('circle', close)],
    },
    'a-cycle-path-by-the-road': {
      opens: [inPlace('others', 'open', others)],
      steps: [
        inPlace('others', 'share', others),
        inPlace('others', 'split', others),
        inPlace('others', 'end', others),
        inPlace('others', 'bus', others),
      ],
    },
  },
  lamps: {},
};
