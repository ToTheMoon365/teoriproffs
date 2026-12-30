// The pictures of Spara kicken till banan, the sixth moment of chapter 5: what a thrill does
// to the brain, driving on impulse, the car as a toy, and thrills without a crash. A script of
// Blender draws each (D-242).
import kickBehind from '../../../assets/book/take/kick-behind.webp';
import kickBowl from '../../../assets/book/take/kick-bowl.webp';
import kickBrain from '../../../assets/book/take/kick-brain.webp';
import kickCoaster from '../../../assets/book/take/kick-coaster.webp';
import kickCount from '../../../assets/book/take/kick-count.webp';
import kickKey from '../../../assets/book/take/kick-key.webp';
import kickOther from '../../../assets/book/take/kick-other.webp';
import kickRace from '../../../assets/book/take/kick-race.webp';
import kickRings from '../../../assets/book/take/kick-rings.webp';
import kickScale from '../../../assets/book/take/kick-scale.webp';
import kickStorm from '../../../assets/book/take/kick-storm.webp';
import kickSwerve from '../../../assets/book/take/kick-swerve.webp';
import kickTrack from '../../../assets/book/take/kick-track.webp';
import marginClose from '../../../assets/book/take/margin-close.webp';
import oldWait from '../../../assets/book/take/old-wait.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const coaster: Frame = [0, 0.275, 1, 0.695];
const brain: Frame = [0, 0.3, 1, 0.72];
const scale: Frame = [0, 0.29, 1, 0.71];
const leaves: Frame = [0, 0.33, 1, 0.75];
const gap: Frame = [0, 0.35, 1, 0.77];
const three: Frame = [0, 0.32, 1, 0.74];
const wound: Frame = [0, 0.305, 1, 0.725];
const fromBehind: Frame = [0, 0.3, 1, 0.72];
const circuit: Frame = [0, 0.31, 1, 0.73];
const still: Frame = [0, 0.28, 1, 0.7];
const dish: Frame = [0, 0.32, 1, 0.74];
const waits: Frame = [0, 0.38, 1, 0.76];

export const thrills: Take = {
  sets: {
    rush: place({ open: kickCoaster, brain: kickBrain, heart: kickScale }),
    impulse: place({ open: kickSwerve, behind: kickBehind, count: kickCount }),
    toy: place({
      open: kickKey,
      close: marginClose,
      storm: kickStorm,
      race: kickRace,
      rings: kickRings,
    }),
    instead: place({ open: oldWait, track: kickTrack, other: kickOther, bowl: kickBowl }),
  },
  scenes: {
    'a-small-roller-coaster': {
      opens: [inPlace('rush', 'open', coaster)],
      steps: [inPlace('rush', 'brain', brain), inPlace('rush', 'heart', scale)],
    },
    'a-car-that-leaves-too-late': {
      opens: [inPlace('impulse', 'open', leaves)],
      steps: [inPlace('impulse', 'behind', gap), inPlace('impulse', 'count', three)],
    },
    'a-car-with-a-wind-up-key': {
      opens: [inPlace('toy', 'open', wound)],
      steps: [
        inPlace('toy', 'close', fromBehind),
        inPlace('toy', 'storm', scale),
        inPlace('toy', 'race', three),
        inPlace('toy', 'rings', scale),
      ],
    },
    'a-car-that-lets-somebody-cross': {
      opens: [inPlace('instead', 'open', waits)],
      steps: [
        inPlace('instead', 'track', circuit),
        inPlace('instead', 'other', still),
        inPlace('instead', 'bowl', dish),
      ],
    },
  },
  lamps: {},
};
