// The pictures of Alla kan inte vara bäst, the second moment of chapter 5: how many think they
// are better than most, the test on the ice, how a mature driver thinks, and what one learns
// from mistakes. A script of Blender draws each (D-242).
import pastGuess from '../../../assets/book/take/past-guess.webp';
import selfBelt from '../../../assets/book/take/self-belt.webp';
import selfBus from '../../../assets/book/take/self-bus.webp';
import selfFast from '../../../assets/book/take/self-fast.webp';
import selfHalf from '../../../assets/book/take/self-half.webp';
import selfHard from '../../../assets/book/take/self-hard.webp';
import selfIce from '../../../assets/book/take/self-ice.webp';
import selfMind from '../../../assets/book/take/self-mind.webp';
import selfMost from '../../../assets/book/take/self-most.webp';
import selfNear from '../../../assets/book/take/self-near.webp';
import selfPodium from '../../../assets/book/take/self-podium.webp';
import selfRoom from '../../../assets/book/take/self-room.webp';
import selfSame from '../../../assets/book/take/self-same.webp';
import selfTalk from '../../../assets/book/take/self-talk.webp';
import selfThink from '../../../assets/book/take/self-think.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const toys: Frame = [0, 0.27, 1, 0.69];
const people: Frame = [0, 0.3, 1, 0.72];
const ice: Frame = [0, 0.22, 1, 0.64];
const steps: Frame = [0, 0.3, 1, 0.72];
const land: Frame = [0, 0.3, 1, 0.72];
const street: Frame = [0, 0.3, 1, 0.72];
const limit: Frame = [0, 0.34, 1, 0.76];
const eye: Frame = [0, 0.24, 1, 0.66];
const seat: Frame = [0, 0.26, 1, 0.68];
const above: Frame = [0, 0.32, 1, 0.74];

export const humble: Take = {
  sets: {
    most: place({ open: selfMost, half: selfHalf, podium: selfPodium }),
    track: place({ open: selfIce, think: selfThink, same: selfSame }),
    mature: place({ open: selfMind, room: selfRoom, bus: selfBus }),
    faults: place({
      open: selfHard,
      guess: pastGuess,
      belt: selfBelt,
      fast: selfFast,
      near: selfNear,
      talk: selfTalk,
    }),
  },
  scenes: {
    'a-hundred-cars-and-77-green': {
      opens: [inPlace('most', 'open', toys)],
      steps: [inPlace('most', 'half', toys), inPlace('most', 'podium', people)],
    },
    'two-cars-on-an-icy-track': {
      opens: [inPlace('track', 'open', ice)],
      steps: [inPlace('track', 'think', steps), inPlace('track', 'same', steps)],
    },
    'two-ways-to-think-after-a-mistake': {
      opens: [inPlace('mature', 'open', people)],
      steps: [inPlace('mature', 'room', land), inPlace('mature', 'bus', street)],
    },
    'a-cyclist-seen-too-late': {
      opens: [inPlace('faults', 'open', above)],
      steps: [
        {
          ...inPlace('faults', 'guess', eye),
          rows: [
            inPlace('faults', 'guess', eye),
            inPlace('faults', 'belt', seat),
            inPlace('faults', 'fast', limit),
          ],
        },
        inPlace('faults', 'near', above),
        inPlace('faults', 'talk', people),
      ],
    },
  },
  lamps: {},
};
