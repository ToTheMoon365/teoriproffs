// The pictures of När vädret tar över, the eighth moment of chapter 3: a snowstorm and what
// one takes along, a plough on the road, the lamps in the fog, and a bridge in the wind. A
// script of Blender draws each (D-242).
import fogFront from '../../../assets/book/take/fog-front.webp';
import fogHigh from '../../../assets/book/take/fog-high.webp';
import fogLow from '../../../assets/book/take/fog-low.webp';
import fogRear from '../../../assets/book/take/fog-rear.webp';
import gustPass from '../../../assets/book/take/gust-pass.webp';
import gustPush from '../../../assets/book/take/gust-push.webp';
import gustSign from '../../../assets/book/take/gust-sign.webp';
import marginSnow from '../../../assets/book/take/margin-snow.webp';
import ploughSoft from '../../../assets/book/take/plough-soft.webp';
import ploughWait from '../../../assets/book/take/plough-wait.webp';
import stormDrive from '../../../assets/book/take/storm-drive.webp';
import stormPack from '../../../assets/book/take/storm-pack.webp';
import stormRoads from '../../../assets/book/take/storm-roads.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const storm: Frame = [0, 0.27, 1, 0.67];
const pack: Frame = [0, 0.33, 1, 0.75];
const roads: Frame = [0, 0.27, 1, 0.69];
const snow: Frame = [0, 0.31, 1, 0.73];
const fog: Frame = [0, 0.27, 1, 0.67];
const front: Frame = [0, 0.32, 1, 0.72];
const rear: Frame = [0, 0.34, 1, 0.74];
const bridge: Frame = [0, 0.3, 1, 0.72];
const pass: Frame = [0, 0.27, 1, 0.66];
const sock: Frame = [0, 0.22, 1, 0.64];

export const weather: Take = {
  sets: {
    storm: place({ drive: stormDrive }),
    pack: single(stormPack),
    roads: single(stormRoads),
    snow: place({ room: marginSnow, soft: ploughSoft, wait: ploughWait }),
    fog: place({ low: fogLow, high: fogHigh }),
    front: single(fogFront),
    rear: single(fogRear),
    bridge: place({ push: gustPush, pass: gustPass }),
    sock: single(gustSign),
  },
  scenes: {
    'a-road-in-a-snowstorm': {
      opens: [inPlace('storm', 'drive', storm)],
      steps: [inSingle('pack', pack), inSingle('roads', roads)],
    },
    'a-snowy-road-with-room-ahead': {
      opens: [inPlace('snow', 'room', snow)],
      steps: [inPlace('snow', 'soft', snow), inPlace('snow', 'wait', snow)],
    },
    'a-car-in-the-dusk-fog': {
      opens: [inPlace('fog', 'low', fog)],
      steps: [inPlace('fog', 'high', fog), inSingle('front', front), inSingle('rear', rear)],
    },
    'a-bridge-in-the-wind': {
      opens: [inPlace('bridge', 'push', bridge)],
      steps: [inSingle('sock', sock), inPlace('bridge', 'pass', pass)],
    },
  },
  lamps: {},
};
