// The pictures of Vem väntar? Läs skylten, the nineteenth moment of chapter 4: each sign as
// one sees it from the car, with the one who waits. A script of Blender draws each (D-242).
import waitBike from '../../../assets/book/take/wait-bike.webp';
import waitBlue from '../../../assets/book/take/wait-blue.webp';
import waitEnd from '../../../assets/book/take/wait-end.webp';
import waitGive from '../../../assets/book/take/wait-give.webp';
import waitMain from '../../../assets/book/take/wait-main.webp';
import waitPark from '../../../assets/book/take/wait-park.webp';
import waitPlate from '../../../assets/book/take/wait-plate.webp';
import waitRed from '../../../assets/book/take/wait-red.webp';
import waitSnow from '../../../assets/book/take/wait-snow.webp';
import waitStop from '../../../assets/book/take/wait-stop.webp';
import waitWalk from '../../../assets/book/take/wait-walk.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const yields: Frame = [0, 0.33, 1, 0.75];
const through: Frame = [0, 0.33, 1, 0.75];
const bridge: Frame = [0, 0.33, 1, 0.75];
const over: Frame = [0, 0.33, 1, 0.75];

export const waits: Take = {
  sets: {
    yields: place({ open: waitGive, stop: waitStop, plate: waitPlate, snow: waitSnow }),
    through: place({ open: waitMain, park: waitPark, end: waitEnd }),
    bridge: place({ open: waitRed, blue: waitBlue }),
    over: place({ open: waitWalk, bike: waitBike }),
  },
  scenes: {
    'a-give-way-sign': {
      opens: [inPlace('yields', 'open', yields)],
      steps: [
        inPlace('yields', 'stop', yields),
        inPlace('yields', 'plate', yields),
        inPlace('yields', 'snow', yields),
      ],
    },
    'a-main-road-sign': {
      opens: [inPlace('through', 'open', through)],
      steps: [inPlace('through', 'park', through), inPlace('through', 'end', through)],
    },
    'a-narrow-bridge': {
      opens: [inPlace('bridge', 'open', bridge)],
      steps: [inPlace('bridge', 'blue', bridge)],
    },
    'a-pedestrian-crossing-sign': {
      opens: [inPlace('over', 'open', over)],
      steps: [inPlace('over', 'bike', over)],
    },
  },
  lamps: {},
};
