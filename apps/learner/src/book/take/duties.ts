// The pictures of Krock? Stanna kvar, the third moment of chapter 4: what the law asks of who
// has been in an accident. A script of Blender draws each (D-242).
import crashFlee from '../../../assets/book/take/crash-flee.webp';
import crashHelp from '../../../assets/book/take/crash-help.webp';
import crashHurt from '../../../assets/book/take/crash-hurt.webp';
import crashNames from '../../../assets/book/take/crash-names.webp';
import crashOpen from '../../../assets/book/take/crash-open.webp';
import deerAway from '../../../assets/book/take/deer-away.webp';
import deerOpen from '../../../assets/book/take/deer-open.webp';
import deerWhich from '../../../assets/book/take/deer-which.webp';
import moveAside from '../../../assets/book/take/move-aside.webp';
import moveBlock from '../../../assets/book/take/move-block.webp';
import moveStay from '../../../assets/book/take/move-stay.webp';
import parkedCall from '../../../assets/book/take/parked-call.webp';
import parkedOpen from '../../../assets/book/take/parked-open.webp';
import signDown from '../../../assets/book/take/sign-down.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const crash: Frame = [0, 0.34, 1, 0.73];
const names: Frame = [0, 0.345, 1, 0.765];
const parked: Frame = [0, 0.3, 1, 0.69];
const low: Frame = [0, 0.36, 1, 0.77];
const stay: Frame = [0, 0.32, 1, 0.74];

export const duties: Take = {
  sets: {
    crash: place({
      open: crashOpen,
      help: crashHelp,
      names: crashNames,
      flee: crashFlee,
      hurt: crashHurt,
    }),
    parked: place({ open: parkedOpen, call: parkedCall }),
    sign: place({ down: signDown }),
    move: place({ block: moveBlock, aside: moveAside, stay: moveStay }),
    deer: place({ open: deerOpen, which: deerWhich, away: deerAway }),
  },
  scenes: {
    'a-crash-in-a-street': {
      opens: [inPlace('crash', 'open', crash)],
      steps: [
        inPlace('crash', 'help', crash),
        inPlace('crash', 'names', names),
        inPlace('crash', 'flee', crash),
      ],
    },
    'a-bump-in-a-row-of-cars': {
      opens: [inPlace('parked', 'open', parked)],
      steps: [
        inPlace('parked', 'call', parked),
        inPlace('sign', 'down', crash),
        inPlace('crash', 'hurt', crash),
      ],
    },
    'two-cars-in-the-lane': {
      opens: [inPlace('move', 'block', crash)],
      steps: [inPlace('move', 'aside', low), inPlace('move', 'stay', stay)],
    },
    'a-deer-on-the-road': {
      opens: [inPlace('deer', 'open', crash)],
      steps: [inPlace('deer', 'which', crash), inPlace('deer', 'away', low)],
    },
  },
  lamps: {},
};
