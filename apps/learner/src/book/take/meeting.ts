// The pictures of Visa vad du tänker göra, the second moment of chapter 3: how one shows that
// one gives way and where one is going, the room that somebody who cycles needs, a child and
// an older man in the street, and the places round a lorry where its driver sees nobody. A
// script of Blender draws each (D-242).
import bikeBehind from '../../../assets/book/take/bike-behind.webp';
import bikeGap from '../../../assets/book/take/bike-gap.webp';
import bikeTurn from '../../../assets/book/take/bike-turn.webp';
import childEyes from '../../../assets/book/take/child-eyes.webp';
import childOut from '../../../assets/book/take/child-out.webp';
import lorryMirror from '../../../assets/book/take/lorry-mirror.webp';
import lorryPlain from '../../../assets/book/take/lorry-plain.webp';
import lorrySwing from '../../../assets/book/take/lorry-swing.webp';
import lorryZones from '../../../assets/book/take/lorry-zones.webp';
import oldWait from '../../../assets/book/take/old-wait.webp';
import oldWalks from '../../../assets/book/take/old-walks.webp';
import showBlink from '../../../assets/book/take/show-blink.webp';
import showBus from '../../../assets/book/take/show-bus.webp';
import showEarly from '../../../assets/book/take/show-early.webp';
import showStill from '../../../assets/book/take/show-still.webp';

import { inPlace, inSingle, place, single } from './single';
import type { Frame, Take } from './take';

const cross: Frame = [0, 0.3, 1, 0.7];
const stop: Frame = [0, 0.22, 1, 0.6];
const bike: Frame = [0, 0.34, 1, 0.74];
const turn: Frame = [0, 0.34, 1, 0.74];
const old: Frame = [0, 0.38, 1, 0.76];
const child: Frame = [0, 0.36, 1, 0.76];
const eyes: Frame = [0, 0.36, 1, 0.8];
const lorry: Frame = [0, 0.34, 1, 0.74];
const swing: Frame = [0, 0.34, 1, 0.74];

export const meeting: Take = {
  sets: {
    cross: place({ still: showStill, early: showEarly, blink: showBlink }),
    stop: single(showBus),
    bike: place({ behind: bikeBehind, gap: bikeGap }),
    turn: single(bikeTurn),
    old: place({ walks: oldWalks, wait: oldWait }),
    child: single(childOut),
    eyes: single(childEyes),
    lorry: place({ plain: lorryPlain, zones: lorryZones, mirror: lorryMirror }),
    swing: single(lorrySwing),
  },
  scenes: {
    'showing-what-you-will-do': {
      opens: [inPlace('cross', 'still', cross)],
      steps: [
        inPlace('cross', 'early', cross),
        inPlace('cross', 'blink', cross),
        inSingle('stop', stop),
      ],
    },
    'room-for-the-cyclist': {
      opens: [inPlace('bike', 'behind', bike)],
      steps: [inPlace('bike', 'gap', bike), inSingle('turn', turn)],
    },
    'children-and-older-people': {
      opens: [inPlace('old', 'walks', old)],
      steps: [inSingle('child', child), inSingle('eyes', eyes), inPlace('old', 'wait', old)],
    },
    'around-a-lorry': {
      opens: [inPlace('lorry', 'plain', lorry)],
      steps: [
        inPlace('lorry', 'zones', lorry),
        inPlace('lorry', 'mirror', lorry),
        inSingle('swing', swing),
      ],
    },
  },
  lamps: {},
};
