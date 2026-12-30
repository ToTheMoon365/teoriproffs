// The pictures of Blåljus och bommar, the second moment of chapter 4: the vehicles with blue
// lights, the tram and the level crossing. A script of Blender draws each (D-242).
import blueAside from '../../../assets/book/take/blue-aside.webp';
import blueBehind from '../../../assets/book/take/blue-behind.webp';
import blueMore from '../../../assets/book/take/blue-more.webp';
import blueRed from '../../../assets/book/take/blue-red.webp';
import blueStop from '../../../assets/book/take/blue-stop.webp';
import railBare from '../../../assets/book/take/rail-bare.webp';
import railClosed from '../../../assets/book/take/rail-closed.webp';
import railOpen from '../../../assets/book/take/rail-open.webp';
import railQueue from '../../../assets/book/take/rail-queue.webp';
import railTrapped from '../../../assets/book/take/rail-trapped.webp';
import tramFar from '../../../assets/book/take/tram-far.webp';
import tramFirst from '../../../assets/book/take/tram-first.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const blue: Frame = [0, 0.34, 1, 0.75];
const aside: Frame = [0, 0.34, 1, 0.71];
const red: Frame = [0, 0.36, 1, 0.77];
const stop: Frame = [0, 0.35, 1, 0.77];
const tram: Frame = [0, 0.29, 1, 0.72];
const rail: Frame = [0, 0.28, 1, 0.71];
const open: Frame = [0, 0.33, 1, 0.77];
const near: Frame = [0.18, 0.33, 1, 0.7];
const bare: Frame = [0, 0.34, 1, 0.74];

export const free: Take = {
  sets: {
    blue: place({
      behind: blueBehind,
      aside: blueAside,
      red: blueRed,
      more: blueMore,
      stop: blueStop,
    }),
    tram: place({ far: tramFar, first: tramFirst }),
    rail: place({
      open: railOpen,
      closed: railClosed,
      queue: railQueue,
      bare: railBare,
      trapped: railTrapped,
    }),
  },
  scenes: {
    'an-ambulance-behind-the-car': {
      opens: [inPlace('blue', 'behind', blue)],
      steps: [
        inPlace('blue', 'aside', aside),
        inPlace('blue', 'red', red),
        inPlace('blue', 'more', red),
        inPlace('blue', 'stop', stop),
      ],
    },
    'a-tram-in-a-crossing': {
      opens: [inPlace('tram', 'far', tram)],
      steps: [inPlace('tram', 'first', tram)],
    },
    'a-level-crossing': {
      opens: [inPlace('rail', 'open', open)],
      steps: [
        inPlace('rail', 'open', near),
        inPlace('rail', 'closed', rail),
        inPlace('rail', 'queue', rail),
        inPlace('rail', 'bare', bare),
        inPlace('rail', 'trapped', rail),
      ],
    },
  },
  lamps: {},
};
