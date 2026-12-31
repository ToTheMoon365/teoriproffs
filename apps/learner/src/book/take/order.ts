// The pictures of Polis, ljus eller skylt?, the first moment of chapter 4: care for each
// other, the order of the officer, the light, the sign and the rule, and the signs of the
// police. A script of Blender draws each (D-242).
import armFront from '../../../assets/book/take/arm-front.webp';
import armOpen from '../../../assets/book/take/arm-open.webp';
import armSide from '../../../assets/book/take/arm-side.webp';
import careExtra from '../../../assets/book/take/care-extra.webp';
import careOpen from '../../../assets/book/take/care-open.webp';
import careStill from '../../../assets/book/take/care-still.webp';
import handHelper from '../../../assets/book/take/hand-helper.webp';
import handPalm from '../../../assets/book/take/hand-palm.webp';
import handSlow from '../../../assets/book/take/hand-slow.webp';
import handWave from '../../../assets/book/take/hand-wave.webp';
import rankAll from '../../../assets/book/take/rank-all.webp';
import rankBlink from '../../../assets/book/take/rank-blink.webp';
import rankGreen from '../../../assets/book/take/rank-green.webp';
import rankLight from '../../../assets/book/take/rank-light.webp';
import rankPolice from '../../../assets/book/take/rank-police.webp';
import rankRule from '../../../assets/book/take/rank-rule.webp';
import rankSign from '../../../assets/book/take/rank-sign.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const care: Frame = [0, 0.36, 1, 0.77];
const extra: Frame = [0, 0.36, 1, 0.77];
const rank: Frame = [0, 0.33, 1, 0.74];
const arm: Frame = [0, 0.24, 1, 0.67];
const over: Frame = [0, 0.36, 1, 0.78];

export const order: Take = {
  sets: {
    care: place({ all: careOpen, extra: careExtra, still: careStill }),
    rank: place({
      all: rankAll,
      police: rankPolice,
      light: rankLight,
      sign: rankSign,
      rule: rankRule,
      green: rankGreen,
      blink: rankBlink,
    }),
    arm: place({ out: armOpen, front: armFront, side: armSide }),
    hand: place({ helper: handHelper, palm: handPalm, wave: handWave, slow: handSlow }),
  },
  scenes: {
    'a-crossing-with-people': {
      opens: [inPlace('care', 'all', care)],
      steps: [inPlace('care', 'extra', extra), inPlace('care', 'still', care)],
    },
    'an-officer-a-light-and-a-sign': {
      opens: [inPlace('rank', 'all', rank)],
      steps: [
        {
          ...inPlace('rank', 'police', rank),
          rows: [
            inPlace('rank', 'police', rank),
            inPlace('rank', 'light', rank),
            inPlace('rank', 'sign', rank),
            inPlace('rank', 'rule', rank),
          ],
        },
        inPlace('rank', 'green', rank),
        inPlace('rank', 'blink', rank),
      ],
    },
    'an-officer-with-an-arm-out': {
      opens: [inPlace('arm', 'out', arm)],
      steps: [inPlace('arm', 'front', over), inPlace('arm', 'side', over)],
    },
    'an-inspector-in-a-vest': {
      opens: [inPlace('hand', 'helper', arm)],
      steps: [
        inPlace('hand', 'palm', arm),
        inPlace('hand', 'wave', arm),
        inPlace('hand', 'slow', arm),
      ],
    },
  },
  lamps: {},
};
