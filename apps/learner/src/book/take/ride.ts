// The pictures of Alla ombord, alla säkra, the sixteenth moment of chapter 4: those who want
// to go along, who answers for the belt, what a child needs, and the phone. A script of
// Blender draws each (D-242).
import aboardOpen from '../../../assets/book/take/aboard-open.webp';
import aboardSeats from '../../../assets/book/take/aboard-seats.webp';
import aboardSix from '../../../assets/book/take/aboard-six.webp';
import beltOwn from '../../../assets/book/take/belt-own.webp';
import beltTurned from '../../../assets/book/take/belt-turned.webp';
import childGrown from '../../../assets/book/take/child-grown.webp';
import childLabel from '../../../assets/book/take/child-label.webp';
import childShort from '../../../assets/book/take/child-short.webp';
import phoneHand from '../../../assets/book/take/phone-hand.webp';
import phoneMap from '../../../assets/book/take/phone-map.webp';
import phoneNews from '../../../assets/book/take/phone-news.webp';
import phoneSet from '../../../assets/book/take/phone-set.webp';
import safeAll from '../../../assets/book/take/safe-all.webp';
import safeEleven from '../../../assets/book/take/safe-eleven.webp';
import safeFront from '../../../assets/book/take/safe-front.webp';
import safeMeasure from '../../../assets/book/take/safe-measure.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const crowd: Frame = [0.02, 0.33, 0.98, 0.75];
const row: Frame = [0, 0.27, 0.96, 0.67];
const girl: Frame = [0, 0.29, 0.9, 0.73];
const back: Frame = [0.16, 0.27, 0.98, 0.67];
const tag: Frame = [0.08, 0.2, 0.92, 0.8];
const pillow: Frame = [0.05, 0.28, 0.95, 0.68];
const call: Frame = [0, 0.32, 1, 0.72];
const near: Frame = [0.3, 0.38, 1, 0.7];
const held: Frame = [0.02, 0.14, 0.98, 0.6];

export const ride: Take = {
  sets: {
    crowd: place({ open: aboardOpen, six: aboardSix, seats: aboardSeats }),
    row: place({ open: safeAll, young: safeEleven, own: beltOwn, turned: beltTurned }),
    girl: single(safeMeasure),
    back: place({ grown: childGrown, short: childShort }),
    tag: single(childLabel),
    pillow: single(safeFront),
    call: place({ open: phoneNews, map: phoneMap, set: phoneSet }),
    held: single(phoneHand),
  },
  scenes: {
    'five-people-and-a-car': {
      opens: [inPlace('crowd', 'open', crowd)],
      steps: [inPlace('crowd', 'six', crowd), inPlace('crowd', 'seats', crowd)],
    },
    'everybody-with-a-belt': {
      opens: [inPlace('row', 'open', row)],
      steps: [
        inPlace('row', 'young', row),
        inPlace('row', 'own', row),
        inPlace('row', 'turned', row),
      ],
    },
    'a-girl-by-a-measure-and-three-seats': {
      opens: [inSingle('girl', girl)],
      steps: [
        inPlace('back', 'grown', back),
        inSingle('tag', tag),
        inSingle('pillow', pillow),
        inPlace('back', 'short', back),
      ],
    },
    'a-phone-in-its-holder': {
      opens: [inPlace('call', 'open', call)],
      steps: [inSingle('held', held), inPlace('call', 'map', near), inPlace('call', 'set', call)],
    },
  },
  lamps: {},
};
