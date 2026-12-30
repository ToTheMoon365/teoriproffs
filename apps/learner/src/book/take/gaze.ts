// The pictures of Låt blicken vandra, the first moment of chapter 3: a street that is sharp
// only where one looks, where the eyes go on a country road, a dark car with its light off and
// on, eye contact at a crossing, and what a glance at the phone costs. A script of Blender
// draws each (D-242).
import gazeFar from '../../../assets/book/take/gaze-far.webp';
import gazeNear from '../../../assets/book/take/gaze-near.webp';
import gazeSides from '../../../assets/book/take/gaze-sides.webp';
import mirrorFar from '../../../assets/book/take/mirror-far.webp';
import phoneBlind from '../../../assets/book/take/phone-blind.webp';
import phoneGaze from '../../../assets/book/take/phone-gaze.webp';
import phoneMap from '../../../assets/book/take/phone-map.webp';
import phoneNews from '../../../assets/book/take/phone-news.webp';
import seenEyes from '../../../assets/book/take/seen-eyes.webp';
import seenOff from '../../../assets/book/take/seen-off.webp';
import seenOn from '../../../assets/book/take/seen-on.webp';
import sightEdge from '../../../assets/book/take/sight-edge.webp';
import sightMoved from '../../../assets/book/take/sight-moved.webp';
import sightStill from '../../../assets/book/take/sight-still.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const sight: Frame = [0, 0.2, 1, 0.6];
const eyes: Frame = [0, 0.24, 1, 0.62];
const mirror: Frame = [0, 0.08, 1, 0.46];
const seen: Frame = [0, 0.28, 1, 0.7];
const contact: Frame = [0, 0.33, 1, 0.72];
const phone: Frame = [0, 0.32, 1, 0.72];
const blind: Frame = [0, 0.3, 1, 0.74];

export const gaze: Take = {
  sets: {
    sight: place({ still: sightStill, edge: sightEdge, moved: sightMoved }),
    eyes: place({ near: gazeNear, far: gazeFar, sides: gazeSides }),
    mirror: single(mirrorFar),
    seen: place({ off: seenOff, on: seenOn }),
    contact: single(seenEyes),
    phone: place({ news: phoneNews, map: phoneMap, gaze: phoneGaze }),
    blind: single(phoneBlind),
  },
  scenes: {
    'what-the-eye-sees': {
      opens: [inPlace('sight', 'still', sight)],
      steps: [inPlace('sight', 'edge', sight), inPlace('sight', 'moved', sight)],
    },
    'where-the-eyes-go': {
      opens: [inPlace('eyes', 'near', eyes)],
      steps: [
        inPlace('eyes', 'far', eyes),
        inPlace('eyes', 'sides', eyes),
        inSingle('mirror', mirror),
      ],
    },
    'seeing-and-being-seen': {
      opens: [inPlace('seen', 'off', seen)],
      steps: [inPlace('seen', 'on', seen), inSingle('contact', contact)],
    },
    'a-message-while-driving': {
      opens: [inPlace('phone', 'news', phone)],
      steps: [
        inSingle('blind', blind),
        inPlace('phone', 'gaze', phone),
        inPlace('phone', 'map', phone),
      ],
    },
  },
  lamps: {},
};
