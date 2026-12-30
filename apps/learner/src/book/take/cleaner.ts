// The pictures of Regler för renare luft, the second moment of chapter 2: a car that one looks
// through with its catalyst, the catalyst cut open, three cars on the steps of their classes,
// a street and a railway where the engine is turned off, and the way into a zone with its
// yellow sign. A script of Blender draws each (D-242).
import catClean from '../../../assets/book/take/cat-clean.webp';
import catCold from '../../../assets/book/take/cat-cold.webp';
import catGas from '../../../assets/book/take/cat-gas.webp';
import catHot from '../../../assets/book/take/cat-hot.webp';
import catStill from '../../../assets/book/take/cat-still.webp';
import classCount from '../../../assets/book/take/class-count.webp';
import classNew from '../../../assets/book/take/class-new.webp';
import classReg from '../../../assets/book/take/class-reg.webp';
import classStill from '../../../assets/book/take/class-still.webp';
import idleMinute from '../../../assets/book/take/idle-minute.webp';
import idleQueue from '../../../assets/book/take/idle-queue.webp';
import idleRail from '../../../assets/book/take/idle-rail.webp';
import idleStill from '../../../assets/book/take/idle-still.webp';
import zone1 from '../../../assets/book/take/zone-1.webp';
import zone2 from '../../../assets/book/take/zone-2.webp';
import zone3 from '../../../assets/book/take/zone-3.webp';
import zoneHybrid from '../../../assets/book/take/zone-hybrid.webp';
import zoneStill from '../../../assets/book/take/zone-still.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const under: Frame = [0, 0.28, 1, 0.7];
const can: Frame = [0, 0.28, 1, 0.72];
const stair: Frame = [0.02, 0.2, 1, 0.76];
const count: Frame = [0, 0.34, 1, 0.66];
const reg: Frame = [0.02, 0.3, 0.98, 0.74];
const idle: Frame = [0, 0.24, 1, 0.68];
const rail: Frame = [0, 0.2, 1, 0.72];
const zone: Frame = [0.08, 0.32, 1, 0.72];

export const cleaner: Take = {
  sets: {
    under: place({ still: catStill, gas: catGas, hot: catHot }),
    can: place({ clean: catClean, cold: catCold }),
    stair: place({ still: classStill, new: classNew }),
    count: single(classCount),
    reg: single(classReg),
    idle: place({ still: idleStill, minute: idleMinute, queue: idleQueue }),
    rail: single(idleRail),
    zone: place({ still: zoneStill, one: zone1, two: zone2, three: zone3, hybrid: zoneHybrid }),
  },
  scenes: {
    'catalyst-under-the-car': {
      opens: [inPlace('under', 'still', under)],
      steps: [
        inPlace('can', 'clean', can),
        inPlace('under', 'gas', under),
        inPlace('can', 'cold', can),
        inPlace('under', 'hot', under),
      ],
    },
    'emission-classes': {
      opens: [inPlace('stair', 'still', stair)],
      steps: [inPlace('stair', 'new', stair), inSingle('count', count), inSingle('reg', reg)],
    },
    'engine-at-rest': {
      opens: [inPlace('idle', 'still', idle)],
      steps: [
        inPlace('idle', 'minute', idle),
        inPlace('idle', 'queue', idle),
        inSingle('rail', rail),
      ],
    },
    'low-emission-zone': {
      opens: [inPlace('zone', 'still', zone)],
      steps: [
        {
          ...inPlace('zone', 'still', zone),
          rows: [
            inPlace('zone', 'one', zone),
            inPlace('zone', 'two', zone),
            inPlace('zone', 'three', zone),
          ],
        },
        inPlace('zone', 'hybrid', zone),
      ],
    },
  },
  lamps: {},
};
