// The pictures of Ljuset bestämmer farten, the seventh moment of chapter 3: how far the lamps
// reach, when they must be low, a car that dazzles, and a lit street where not everybody is
// seen. A script of Blender draws each (D-242).
import lampsBehind from '../../../assets/book/take/lamps-behind.webp';
import lampsHigh from '../../../assets/book/take/lamps-high.webp';
import lampsLow from '../../../assets/book/take/lamps-low.webp';
import lampsMeet from '../../../assets/book/take/lamps-meet.webp';
import nightBeam from '../../../assets/book/take/night-beam.webp';
import nightDark from '../../../assets/book/take/night-dark.webp';
import nightEdge from '../../../assets/book/take/night-edge.webp';
import nightGlare from '../../../assets/book/take/night-glare.webp';
import nightReflex from '../../../assets/book/take/night-reflex.webp';
import nightSlow from '../../../assets/book/take/night-slow.webp';
import nightTown from '../../../assets/book/take/night-town.webp';
import nightTownRing from '../../../assets/book/take/night-town-ring.webp';
import nightTownWet from '../../../assets/book/take/night-town-wet.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const road: Frame = [0, 0.27, 1, 0.67];
const near: Frame = [0.17, 0.3, 0.93, 0.62];
const walker: Frame = [0.22, 0.25, 1, 0.57];
const lamps: Frame = [0, 0.33, 1, 0.75];
const glare: Frame = [0, 0.29, 1, 0.69];
const town: Frame = [0, 0.24, 1, 0.64];

export const night: Take = {
  sets: {
    road: place({ beam: nightBeam, dark: nightDark, reflex: nightReflex }),
    lamps: place({ low: lampsLow, high: lampsHigh, meet: lampsMeet, behind: lampsBehind }),
    glare: place({ on: nightGlare, edge: nightEdge, slow: nightSlow }),
    town: place({ lit: nightTown, ring: nightTownRing, wet: nightTownWet }),
  },
  scenes: {
    'a-dark-road': {
      opens: [inPlace('road', 'beam', road)],
      steps: [inPlace('road', 'dark', near), inPlace('road', 'reflex', near)],
    },
    'lamps-on-a-dark-road': {
      opens: [inPlace('lamps', 'low', lamps)],
      steps: [
        inPlace('lamps', 'high', lamps),
        inPlace('lamps', 'meet', lamps),
        inPlace('lamps', 'behind', lamps),
      ],
    },
    'dazzled-by-a-car': {
      opens: [inPlace('glare', 'on', glare)],
      steps: [inPlace('glare', 'edge', glare), inPlace('glare', 'slow', glare)],
    },
    'a-lit-street-at-night': {
      opens: [inPlace('town', 'lit', town)],
      steps: [inPlace('town', 'ring', walker), inPlace('town', 'wet', town)],
    },
  },
  lamps: {},
};
