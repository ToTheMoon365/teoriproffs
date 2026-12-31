// The pictures of Först på plats, the sixth moment of chapter 3: an accident that is made
// safe, the call to 112, the four letters of L-ABC, the recovery position and resuscitation. A
// script of Blender draws each (D-242).
import aidAir from '../../../assets/book/take/aid-air.webp';
import aidBlood from '../../../assets/book/take/aid-blood.webp';
import aidCheck from '../../../assets/book/take/aid-check.webp';
import aidDanger from '../../../assets/book/take/aid-danger.webp';
import aidFree from '../../../assets/book/take/aid-free.webp';
import aidPress from '../../../assets/book/take/aid-press.webp';
import aidShock from '../../../assets/book/take/aid-shock.webp';
import aidSide from '../../../assets/book/take/aid-side.webp';
import callRing from '../../../assets/book/take/call-ring.webp';
import callWhere from '../../../assets/book/take/call-where.webp';
import crashLeave from '../../../assets/book/take/crash-leave.webp';
import crashStop from '../../../assets/book/take/crash-stop.webp';
import crashTriangle from '../../../assets/book/take/crash-triangle.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const crash: Frame = [0, 0.3, 1, 0.72];
const triangle: Frame = [0, 0.35, 1, 0.74];
const call: Frame = [0, 0.28, 1, 0.7];
const aid: Frame = [0, 0.26, 1, 0.68];

export const rescue: Take = {
  sets: {
    crash: place({ stop: crashStop, leave: crashLeave }),
    triangle: single(crashTriangle),
    call: place({ ring: callRing, where: callWhere }),
    aid: place({
      free: aidFree,
      check: aidCheck,
      danger: aidDanger,
      air: aidAir,
      blood: aidBlood,
      shock: aidShock,
      side: aidSide,
      press: aidPress,
    }),
  },
  scenes: {
    'a-crash-ahead': {
      opens: [inPlace('crash', 'stop', crash)],
      steps: [inSingle('triangle', triangle), inPlace('crash', 'leave', crash)],
    },
    'calling-112': {
      opens: [inPlace('call', 'ring', call)],
      steps: [inPlace('call', 'where', call), inPlace('aid', 'free', aid)],
    },
    'the-order-of-first-aid': {
      opens: [inPlace('aid', 'check', aid)],
      steps: [
        {
          ...inPlace('aid', 'air', aid),
          rows: [
            inPlace('aid', 'danger', aid),
            inPlace('aid', 'air', aid),
            inPlace('aid', 'blood', aid),
            inPlace('aid', 'shock', aid),
          ],
        },
        inPlace('aid', 'side', aid),
        inPlace('aid', 'press', aid),
      ],
    },
  },
  lamps: {},
};
