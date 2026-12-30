// The pictures of Byt körfält säkert, the fifth moment of chapter 4: which lane, what the line
// says, the five steps to the left, and two lanes that become one. A script of Blender draws
// each (D-242).
import changeMove from '../../../assets/book/take/change-move.webp';
import changeOpen from '../../../assets/book/take/change-open.webp';
import changeRear from '../../../assets/book/take/change-rear.webp';
import changeSide from '../../../assets/book/take/change-side.webp';
import changeSignal from '../../../assets/book/take/change-signal.webp';
import changeSpot from '../../../assets/book/take/change-spot.webp';
import chooseOpen from '../../../assets/book/take/choose-open.webp';
import choosePick from '../../../assets/book/take/choose-pick.webp';
import chooseWeave from '../../../assets/book/take/choose-weave.webp';
import jam from '../../../assets/book/take/jam.webp';
import linesBus from '../../../assets/book/take/lines-bus.webp';
import linesDash from '../../../assets/book/take/lines-dash.webp';
import linesOpen from '../../../assets/book/take/lines-open.webp';
import linesSolid from '../../../assets/book/take/lines-solid.webp';
import mergeLet from '../../../assets/book/take/merge-let.webp';
import mergeOpen from '../../../assets/book/take/merge-open.webp';
import mergeZip from '../../../assets/book/take/merge-zip.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const choose: Frame = [0, 0.35, 1, 0.76];
const lines: Frame = [0, 0.31, 1, 0.73];
const change: Frame = [0, 0.32, 1, 0.75];
const merge: Frame = [0, 0.3, 1, 0.72];
const queue: Frame = [0, 0.31, 1, 0.76];

export const changing: Take = {
  sets: {
    choose: place({ open: chooseOpen, pick: choosePick, weave: chooseWeave }),
    lines: place({ open: linesOpen, dash: linesDash, solid: linesSolid, bus: linesBus }),
    change: place({
      open: changeOpen,
      rear: changeRear,
      side: changeSide,
      spot: changeSpot,
      signal: changeSignal,
      move: changeMove,
    }),
    merge: place({ open: mergeOpen, zip: mergeZip, let: mergeLet }),
    queue: single(jam),
  },
  scenes: {
    'two-lanes-with-arrows': {
      opens: [inPlace('choose', 'open', choose)],
      steps: [inPlace('choose', 'pick', choose), inPlace('choose', 'weave', choose)],
    },
    'a-line-between-two-lanes': {
      opens: [inPlace('lines', 'open', lines)],
      steps: [
        inPlace('lines', 'dash', lines),
        inPlace('lines', 'solid', lines),
        inPlace('lines', 'bus', lines),
      ],
    },
    'a-car-about-to-change-lane': {
      opens: [inPlace('change', 'open', change)],
      steps: [
        {
          ...inPlace('change', 'open', change),
          rows: [
            inPlace('change', 'rear', change),
            inPlace('change', 'side', change),
            inPlace('change', 'spot', change),
            inPlace('change', 'signal', change),
            inPlace('change', 'move', change),
          ],
        },
      ],
    },
    'two-lanes-become-one': {
      opens: [inPlace('merge', 'open', merge)],
      steps: [
        inPlace('merge', 'zip', merge),
        inPlace('merge', 'let', merge),
        inSingle('queue', queue),
      ],
    },
  },
  lamps: {},
};
