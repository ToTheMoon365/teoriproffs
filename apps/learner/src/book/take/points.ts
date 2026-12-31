// The pictures of Färgen visar vägen, the twenty-third moment of chapter 4: where each sign
// leads, and what sort of road goes there. A script of Blender draws each (D-242).
import pointsBlue from '../../../assets/book/take/points-blue.webp';
import pointsBrown from '../../../assets/book/take/points-brown.webp';
import pointsDashed from '../../../assets/book/take/points-dashed.webp';
import pointsE4 from '../../../assets/book/take/points-e4.webp';
import pointsGreen from '../../../assets/book/take/points-green.webp';
import pointsHospital from '../../../assets/book/take/points-hospital.webp';
import pointsOrange from '../../../assets/book/take/points-orange.webp';
import pointsRest from '../../../assets/book/take/points-rest.webp';
import pointsThree from '../../../assets/book/take/points-three.webp';
import pointsWhite from '../../../assets/book/take/points-white.webp';
import pointsYellow from '../../../assets/book/take/points-yellow.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const junction: Frame = [0, 0.29, 1, 0.71];
const street: Frame = [0, 0.33, 1, 0.75];
const low: Frame = [0, 0.3, 1, 0.72];

export const points: Take = {
  sets: {
    roads: place({ open: pointsBlue, green: pointsGreen, yellow: pointsYellow }),
    goals: place({ open: pointsWhite, brown: pointsBrown, orange: pointsOrange }),
    numbers: place({ open: pointsE4, dashed: pointsDashed }),
    services: place({ open: pointsThree, rest: pointsRest, hospital: pointsHospital }),
  },
  scenes: {
    'a-blue-sign-to-the-town': {
      opens: [inPlace('roads', 'open', junction)],
      steps: [inPlace('roads', 'green', junction), inPlace('roads', 'yellow', junction)],
    },
    'a-white-sign-in-the-town': {
      opens: [inPlace('goals', 'open', street)],
      steps: [inPlace('goals', 'brown', junction), inPlace('goals', 'orange', junction)],
    },
    'e4-on-a-green-sign': {
      opens: [inPlace('numbers', 'open', street)],
      steps: [inPlace('numbers', 'dashed', low)],
    },
    'signs-for-fuel-food-and-a-bed': {
      opens: [inPlace('services', 'open', street)],
      steps: [inPlace('services', 'rest', low), inPlace('services', 'hospital', street)],
    },
  },
  lamps: {},
};
