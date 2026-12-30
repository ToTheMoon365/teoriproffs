// The pictures of Svängen börjar i tid, the ninth moment of chapter 4: the place before a
// turn, the car that meets us, the cyclist beside us, and turning round. A script of Blender
// draws each (D-242).
import againstGo from '../../../assets/book/take/against-go.webp';
import againstOpen from '../../../assets/book/take/against-open.webp';
import againstWait from '../../../assets/book/take/against-wait.webp';
import besideOpen from '../../../assets/book/take/beside-open.webp';
import besideSpot from '../../../assets/book/take/beside-spot.webp';
import besideWait from '../../../assets/book/take/beside-wait.webp';
import cornerLeft from '../../../assets/book/take/corner-left.webp';
import cornerOneway from '../../../assets/book/take/corner-oneway.webp';
import cornerOpen from '../../../assets/book/take/corner-open.webp';
import cornerRight from '../../../assets/book/take/corner-right.webp';
import cornerTwo from '../../../assets/book/take/corner-two.webp';
import uturnBack from '../../../assets/book/take/uturn-back.webp';
import uturnMotorway from '../../../assets/book/take/uturn-motorway.webp';
import uturnOpen from '../../../assets/book/take/uturn-open.webp';
import uturnTurn from '../../../assets/book/take/uturn-turn.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const corner: Frame = [0, 0.33, 1, 0.76];
const lanes: Frame = [0, 0.42, 1, 0.88];
const against: Frame = [0, 0.33, 1, 0.74];
const beside: Frame = [0, 0.33, 1, 0.74];
const round: Frame = [0, 0.33, 1, 0.74];
const motorway: Frame = [0, 0.33, 1, 0.74];

export const turning: Take = {
  sets: {
    corner: place({
      open: cornerOpen,
      right: cornerRight,
      left: cornerLeft,
      oneway: cornerOneway,
      two: cornerTwo,
    }),
    against: place({ open: againstOpen, wait: againstWait, go: againstGo }),
    beside: place({ open: besideOpen, spot: besideSpot, wait: besideWait }),
    round: place({ open: uturnOpen, turn: uturnTurn, back: uturnBack }),
    motorway: single(uturnMotorway),
  },
  scenes: {
    'a-car-before-a-crossing': {
      opens: [inPlace('corner', 'open', corner)],
      steps: [
        inPlace('corner', 'right', corner),
        inPlace('corner', 'left', corner),
        inPlace('corner', 'oneway', corner),
        inPlace('corner', 'two', lanes),
      ],
    },
    'a-left-turn': {
      opens: [inPlace('against', 'open', against)],
      steps: [inPlace('against', 'wait', against), inPlace('against', 'go', against)],
    },
    'a-right-turn-beside-a-cyclist': {
      opens: [inPlace('beside', 'open', beside)],
      steps: [inPlace('beside', 'spot', beside), inPlace('beside', 'wait', beside)],
    },
    'a-street-to-turn-in': {
      opens: [inPlace('round', 'open', round)],
      steps: [
        inPlace('round', 'turn', round),
        inPlace('round', 'back', round),
        inSingle('motorway', motorway),
      ],
    },
  },
  lamps: {},
};
