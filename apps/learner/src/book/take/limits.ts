// The pictures of Så fort får du köra, the sixth moment of chapter 4: where a town begins, a
// bend that a wood hides, a queue behind a slow car, and children by a street. A script of
// Blender draws each (D-242).
import borderLand from '../../../assets/book/take/border-land.webp';
import borderLow from '../../../assets/book/take/border-low.webp';
import borderOpen from '../../../assets/book/take/border-open.webp';
import borderTown from '../../../assets/book/take/border-town.webp';
import crawlFree from '../../../assets/book/take/crawl-free.webp';
import crawlOpen from '../../../assets/book/take/crawl-open.webp';
import crawlStop from '../../../assets/book/take/crawl-stop.webp';
import playBus from '../../../assets/book/take/play-bus.webp';
import playOpen from '../../../assets/book/take/play-open.webp';
import playSlow from '../../../assets/book/take/play-slow.webp';
import woodOpen from '../../../assets/book/take/wood-open.webp';
import woodOver from '../../../assets/book/take/wood-over.webp';
import woodSee from '../../../assets/book/take/wood-see.webp';

import { inPlace, place } from './single';
import type { Frame, Take } from './take';

const border: Frame = [0, 0.34, 1, 0.76];
const wood: Frame = [0, 0.44, 1, 0.92];
const crawl: Frame = [0, 0.33, 1, 0.8];
const play: Frame = [0, 0.36, 1, 0.76];

export const limits: Take = {
  sets: {
    border: place({ open: borderOpen, town: borderTown, country: borderLand, low: borderLow }),
    wood: place({ open: woodOpen, see: woodSee, over: woodOver }),
    crawl: place({ open: crawlOpen, free: crawlFree, stop: crawlStop }),
    play: place({ open: playOpen, slow: playSlow, bus: playBus }),
  },
  scenes: {
    'a-road-into-a-town': {
      opens: [inPlace('border', 'open', border)],
      steps: [
        inPlace('border', 'town', border),
        inPlace('border', 'country', border),
        inPlace('border', 'low', border),
      ],
    },
    'a-bend-behind-a-wood': {
      opens: [inPlace('wood', 'open', wood)],
      steps: [inPlace('wood', 'see', wood), inPlace('wood', 'over', wood)],
    },
    'a-slow-car-in-front': {
      opens: [inPlace('crawl', 'open', crawl)],
      steps: [inPlace('crawl', 'free', crawl), inPlace('crawl', 'stop', crawl)],
    },
    'children-by-a-street': {
      opens: [inPlace('play', 'open', play)],
      steps: [
        inPlace('play', 'open', play),
        inPlace('play', 'bus', play),
        inPlace('play', 'slow', play),
      ],
    },
  },
  lamps: {},
};
