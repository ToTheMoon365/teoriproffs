// The pictures of Lugn väg, snabba faror, the ninth moment of chapter 3: a road with three
// lanes and a barrier, a left turn and who comes, a lorry that one passes, and the animals. A
// script of Blender draws each (D-242).
import lanesBoth from '../../../assets/book/take/lanes-both.webp';
import lanesFewer from '../../../assets/book/take/lanes-fewer.webp';
import lanesMore from '../../../assets/book/take/lanes-more.webp';
import lanesSafe from '../../../assets/book/take/lanes-safe.webp';
import offBehind from '../../../assets/book/take/off-behind.webp';
import offDot from '../../../assets/book/take/off-dot.webp';
import offLeft from '../../../assets/book/take/off-left.webp';
import offNinety from '../../../assets/book/take/off-ninety.webp';
import pastFree from '../../../assets/book/take/past-free.webp';
import pastGap from '../../../assets/book/take/past-gap.webp';
import pastGuess from '../../../assets/book/take/past-guess.webp';
import wildCalf from '../../../assets/book/take/wild-calf.webp';
import wildDusk from '../../../assets/book/take/wild-dusk.webp';
import wildMark from '../../../assets/book/take/wild-mark.webp';
import wildRound from '../../../assets/book/take/wild-round.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const lanes: Frame = [0, 0.28, 1, 0.7];
const off: Frame = [0, 0.3, 1, 0.71];
const close: Frame = [0, 0.48, 1, 0.89];
const seat: Frame = [0, 0.27, 1, 0.67];
const out: Frame = [0, 0.37, 1, 0.79];
const past: Frame = [0, 0.27, 1, 0.69];
const wild: Frame = [0, 0.27, 1, 0.67];
const round: Frame = [0, 0.36, 1, 0.79];
const mark: Frame = [0, 0.34, 1, 0.75];

export const country: Take = {
  sets: {
    lanes: place({ both: lanesBoth, safe: lanesSafe, more: lanesMore, fewer: lanesFewer }),
    off: place({ left: offLeft, behind: offBehind, dot: offDot, ninety: offNinety }),
    past: place({ free: pastFree, gap: pastGap, guess: pastGuess }),
    wild: place({ dusk: wildDusk, calf: wildCalf, round: wildRound, mark: wildMark }),
  },
  scenes: {
    'a-road-with-three-lanes': {
      opens: [inPlace('lanes', 'both', lanes)],
      steps: [
        inPlace('lanes', 'safe', lanes),
        inPlace('lanes', 'more', lanes),
        inPlace('lanes', 'fewer', lanes),
      ],
    },
    'a-left-turn-on-a-country-road': {
      opens: [inPlace('off', 'left', off)],
      steps: [
        inPlace('off', 'behind', close),
        inPlace('off', 'dot', seat),
        inPlace('off', 'ninety', out),
      ],
    },
    'past-a-lorry': {
      opens: [inPlace('past', 'free', past)],
      steps: [inPlace('past', 'gap', past), inPlace('past', 'guess', seat)],
    },
    'deer-at-dusk': {
      opens: [inPlace('wild', 'dusk', wild)],
      steps: [
        inPlace('wild', 'calf', wild),
        inPlace('wild', 'round', round),
        inPlace('wild', 'mark', mark),
      ],
    },
  },
  lamps: {},
};
