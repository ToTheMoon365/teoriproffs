// The pictures of Du kör som du tänker, the seventh moment of chapter 5: what one thinks of a
// rule, speeding as a choice, how life and who one is show in the driving, and a promise to
// oneself. A script of Blender draws each (D-242).
import mindDie from '../../../assets/book/take/mind-die.webp';
import mindFifty from '../../../assets/book/take/mind-fifty.webp';
import mindHelmet from '../../../assets/book/take/mind-helmet.webp';
import mindKing from '../../../assets/book/take/mind-king.webp';
import mindKnot from '../../../assets/book/take/mind-knot.webp';
import mindLet from '../../../assets/book/take/mind-let.webp';
import mindParty from '../../../assets/book/take/mind-party.webp';
import mindPrint from '../../../assets/book/take/mind-print.webp';
import mindPromise from '../../../assets/book/take/mind-promise.webp';
import mindRope from '../../../assets/book/take/mind-rope.webp';
import mindSign from '../../../assets/book/take/mind-sign.webp';
import mindSwitch from '../../../assets/book/take/mind-switch.webp';
import mindTwenty from '../../../assets/book/take/mind-twenty.webp';
import mindWatch from '../../../assets/book/take/mind-watch.webp';
import mindWhy from '../../../assets/book/take/mind-why.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const two: Frame = [0, 0.285, 1, 0.705];
const gapLeft: Frame = [0, 0.36, 1, 0.78];
const hat: Frame = [0, 0.3, 1, 0.72];
const still: Frame = [0, 0.28, 1, 0.7];
const timer: Frame = [0, 0.27, 1, 0.69];
const scales: Frame = [0, 0.285, 1, 0.705];
const hanging: Frame = [0, 0.2, 1, 0.62];
const ropes: Frame = [0, 0.305, 1, 0.725];
const crowned: Frame = [0, 0.3, 1, 0.72];
const wheel: Frame = [0, 0.37, 1, 0.79];

export const mindset: Take = {
  sets: {
    rules: place({ open: mindSign, room: mindLet, helmet: mindHelmet }),
    choice: place({
      open: mindSwitch,
      many: mindTwenty,
      luck: mindDie,
      watch: mindWatch,
      lives: mindFifty,
    }),
    self: place({ open: mindPrint, party: mindParty, thrill: mindRope, king: mindKing }),
    promise: place({ open: mindPromise, knot: mindKnot, why: mindWhy }),
  },
  scenes: {
    'a-sign-and-two-who-think-apart': {
      opens: [inPlace('rules', 'open', two)],
      steps: [inPlace('rules', 'room', gapLeft), inPlace('rules', 'helmet', hat)],
    },
    'a-switch-with-a-snail': {
      opens: [inPlace('choice', 'open', still)],
      steps: [
        inPlace('choice', 'many', hat),
        inPlace('choice', 'luck', hat),
        inPlace('choice', 'watch', timer),
        inPlace('choice', 'lives', hat),
      ],
    },
    'a-fingerprint-of-roads': {
      opens: [inPlace('self', 'open', still)],
      steps: [
        inPlace('self', 'party', hanging),
        inPlace('self', 'thrill', ropes),
        inPlace('self', 'king', crowned),
      ],
    },
    'a-promise-with-a-name-under-it': {
      opens: [inPlace('promise', 'open', hat)],
      steps: [inPlace('promise', 'knot', wheel), inPlace('promise', 'why', scales)],
    },
  },
  lamps: {},
};
