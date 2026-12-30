// The pictures of Ligg ett steg före, the fifth moment of chapter 3: what gives away a parked
// car, a child and a cyclist, what comes to oneself from far ahead, and what may happen by a
// field road and behind a crest. A script of Blender draws each (D-242).
import clueAhead from '../../../assets/book/take/clue-ahead.webp';
import clueBus from '../../../assets/book/take/clue-bus.webp';
import clueFriend from '../../../assets/book/take/clue-friend.webp';
import clueGreen from '../../../assets/book/take/clue-green.webp';
import clueLamps from '../../../assets/book/take/clue-lamps.webp';
import clueRider from '../../../assets/book/take/clue-rider.webp';
import clueStreet from '../../../assets/book/take/clue-street.webp';
import clueWheels from '../../../assets/book/take/clue-wheels.webp';
import crestBehind from '../../../assets/book/take/crest-behind.webp';
import farmStill from '../../../assets/book/take/farm-still.webp';
import farmTurn from '../../../assets/book/take/farm-turn.webp';
import roomAround from '../../../assets/book/take/room-around.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const street: Frame = [0, 0.27, 1, 0.67];
const far: Frame = [0, 0.26, 1, 0.66];
const bus: Frame = [0, 0.2, 1, 0.62];
const farm: Frame = [0, 0.32, 1, 0.74];
const crest: Frame = [0, 0.34, 1, 0.66];
const room: Frame = [0, 0.36, 1, 0.74];

export const clues: Take = {
  sets: {
    street: place({ plain: clueStreet, wheels: clueWheels, friend: clueFriend, rider: clueRider }),
    far: place({ plain: clueAhead, lamps: clueLamps, green: clueGreen }),
    bus: single(clueBus),
    farm: place({ still: farmStill, turn: farmTurn }),
    crest: single(crestBehind),
    room: single(roomAround),
  },
  scenes: {
    'clues-in-a-street': {
      opens: [inPlace('street', 'plain', street)],
      steps: [
        inPlace('street', 'wheels', street),
        inPlace('street', 'friend', street),
        inPlace('street', 'rider', street),
      ],
    },
    'clues-far-ahead': {
      opens: [inPlace('far', 'plain', far)],
      steps: [inPlace('far', 'lamps', far), inPlace('far', 'green', far), inSingle('bus', bus)],
    },
    'what-if': {
      opens: [inPlace('farm', 'still', farm)],
      steps: [inPlace('farm', 'turn', farm), inSingle('crest', crest), inSingle('room', room)],
    },
  },
  lamps: {},
};
