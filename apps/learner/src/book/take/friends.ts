// The pictures of Det är du som kör, the fifth moment of chapter 5: what group pressure is,
// who sits beside the driver, how to resist, and how to speak up as a passenger. A script of
// Blender draws each (D-242).
import drinkKey from '../../../assets/book/take/drink-key.webp';
import peerAlly from '../../../assets/book/take/peer-ally.webp';
import peerBefore from '../../../assets/book/take/peer-before.webp';
import peerCrash from '../../../assets/book/take/peer-crash.webp';
import peerFine from '../../../assets/book/take/peer-fine.webp';
import peerLaugh from '../../../assets/book/take/peer-laugh.webp';
import peerMate from '../../../assets/book/take/peer-mate.webp';
import peerMen from '../../../assets/book/take/peer-men.webp';
import peerParent from '../../../assets/book/take/peer-parent.webp';
import peerSilent from '../../../assets/book/take/peer-silent.webp';
import peerSlower from '../../../assets/book/take/peer-slower.webp';
import peerSpeak from '../../../assets/book/take/peer-speak.webp';
import peerStairs from '../../../assets/book/take/peer-stairs.webp';
import peerStrong from '../../../assets/book/take/peer-strong.webp';
import peerThird from '../../../assets/book/take/peer-third.webp';
import peerUnsure from '../../../assets/book/take/peer-unsure.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const seat: Frame = [0, 0.085, 1, 0.505];
const cabin: Frame = [0, 0.17, 1, 0.59];
const said: Frame = [0, 0.258, 1, 0.678];
const steps: Frame = [0, 0.277, 1, 0.697];
const people: Frame = [0, 0.31, 1, 0.73];
const high: Frame = [0, 0.292, 1, 0.712];
const cars: Frame = [0, 0.295, 1, 0.715];
const road: Frame = [0, 0.29, 1, 0.71];

export const friends: Take = {
  sets: {
    urge: place({ open: peerMate, stairs: peerStairs, unsure: peerUnsure, key: drinkKey }),
    beside: place({ open: peerCrash, parent: peerParent, men: peerMen }),
    resist: place({
      open: peerThird,
      laugh: peerLaugh,
      fine: peerFine,
      ally: peerAlly,
      before: peerBefore,
    }),
    ride: place({ open: peerSilent, speak: peerSpeak, strong: peerStrong, slower: peerSlower }),
  },
  scenes: {
    'a-friend-who-says-faster': {
      opens: [inPlace('urge', 'open', seat)],
      steps: [
        inPlace('urge', 'stairs', steps),
        inPlace('urge', 'unsure', said),
        inPlace('urge', 'key', people),
      ],
    },
    'one-alone-and-two-together': {
      opens: [inPlace('beside', 'open', steps)],
      steps: [inPlace('beside', 'parent', cabin), inPlace('beside', 'men', people)],
    },
    'three-cars-and-one-that-obeys': {
      opens: [inPlace('resist', 'open', cars)],
      steps: [
        inPlace('resist', 'laugh', people),
        inPlace('resist', 'fine', people),
        inPlace('resist', 'ally', said),
        inPlace('resist', 'before', said),
      ],
    },
    'one-of-three-says-nothing': {
      opens: [inPlace('ride', 'open', said)],
      steps: [
        inPlace('ride', 'speak', seat),
        inPlace('ride', 'strong', high),
        inPlace('ride', 'slower', road),
      ],
    },
  },
  lamps: {},
};
