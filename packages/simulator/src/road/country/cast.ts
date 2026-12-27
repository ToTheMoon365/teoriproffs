// Those whom the learner meets in a drive on the country road, and the trains
// and the deer that come there.
import type { Between, Cast, Casting } from '../casting.ts';
import { railways, sideRoads, wild } from '../country-road.ts';
import { sizeOf, type RoadDriver } from '../driver.ts';
import type { CountryEvent } from '../events.ts';
import type { Road } from '../road.ts';

/**
 * What those drive who keep to the limit of the road, in km/h, and how far
 * apart those are who come towards, in metres. Between two who come seldom
 * there is time to look round, to drive past somebody slow, and to go back.
 */
const steady: Between = [75, 79];
const often: Between = [110, 230];
const seldom: Between = [1040, 1180];
/** Who follows somebody closely would drive faster if they could, so the distance does not grow. */
const close = { wants: 110, keeps: 0.5 } as const;
/** So far ahead there is always somebody who comes towards, in metres. */
const farthest = 1350;
const farthestSeldom = 2300;

/** Who comes in each event, by those whom it is about, from where on others come towards, and what else comes. */
interface Comes extends Partial<Omit<Cast, 'others'>> {
  /** How far ahead the first one is who comes towards, and how far apart the rest are who follow it, in metres. */
  readonly towards?: number;
  readonly apart?: Between;
}

const events: Readonly<Record<CountryEvent, (casting: Casting) => Comes>> = {
  ahead: (casting) => {
    const about = casting.add({
      lane: 'right',
      ahead: casting.between([52, 62]),
      kmh: 78,
      turnsOff: sideRoads.first,
    });
    follows(casting, [-62, -50]);
    return { about: [about] };
  },
  closeBehind: (casting) => {
    const next = casting.add({
      lane: 'right',
      ahead: casting.between([60, 68]),
      kmh: 70,
      turnsOff: sideRoads.first,
    });
    const about = casting.add({
      lane: 'right',
      ahead: -casting.between([17.5, 19]),
      kmh: 70,
      ...close,
    });
    return { about: [about, next] };
  },
  bend: (casting) => {
    follows(casting, [-70, -54]);
    return {};
  },
  village: (casting) => {
    follows(casting, [-70, -54]);
    return {};
  },
  tractor: (casting) => {
    const about = casting.add({
      lane: 'edge',
      ahead: casting.between([138, 156]),
      kmh: 30,
      kind: 'truck',
      form: 'tractor',
      turnsOff: sideRoads.farm,
    });
    follows(casting, [-82, -66]);
    // The last one of a few drives by while the learner is behind the tractor. Then the lane is free for long.
    const last = casting.between([525, 590]);
    for (
      let ahead = casting.between([40, 90]);
      ahead < last - 175;
      ahead += casting.between(often)
    ) {
      casting.add({ lane: 'towards', ahead, kmh: casting.between(steady) });
    }
    casting.add({ lane: 'towards', ahead: last, kmh: 77 });
    return { about: [about], towards: last + casting.between(seldom), apart: seldom };
  },
  cyclist: (casting) => {
    const about = casting.add({
      lane: 'edge',
      ahead: casting.between([132, 146]),
      kmh: 20,
      kind: 'bike',
    });
    follows(casting, [-82, -66]);
    // Somebody comes there just when the learner is behind the cyclist, and sometimes one more.
    let last = casting.between([455, 490]);
    casting.add({ lane: 'towards', ahead: last, kmh: 77 });
    if (casting.between([0, 1]) < 0.5) {
      last += casting.between([44, 60]);
      casting.add({ lane: 'towards', ahead: last, kmh: 77 });
    }
    return { about: [about], towards: last + casting.between(seldom), apart: seldom };
  },
  barriers: (casting) => {
    follows(casting, [-82, -66]);
    const train = { begins: casting.between([135, 165]), comes: casting.between([11, 14]) };
    return { rails: { railway: railways.barriers, train } };
  },
  queueAtRails: (casting) => {
    const { start } = casting;
    // The first of them waits to turn left, and the last one stands just behind the rails. One is a lorry.
    const turns = sideRoads.station.at - 7.7 - start.s;
    const lorry = Math.round(casting.between([1, 3]));
    let ahead = turns;
    const queue = Array.from({ length: 5 }, (_, index) => {
      const kind = index === lorry ? 'truck' : 'car';
      const { front, rear } = sizeOf(kind);
      if (index > 0) ahead -= front + casting.between([2, 2.15]);
      const one = { lane: 'right', ahead, kmh: 0, wants: 76, kind } as const;
      ahead -= rear;
      return casting.add(index === 0 ? { ...one, turnsOff: sideRoads.station } : one);
    });
    follows(casting, [-82, -66]);
    // It waits for so many seconds, for a row of those who come towards.
    const last = turns + casting.between([17, 20]) * 21.4;
    for (let comes = turns + 20; comes < last; comes += casting.between([58, 72])) {
      casting.add({ lane: 'towards', ahead: comes, kmh: 77 });
    }
    return { about: queue.reverse(), rails: { railway: railways.barriers }, towards: last + 420 };
  },
  openRails: (casting) => {
    follows(casting, [-82, -66]);
    const train = { begins: casting.between([96, 110]), comes: casting.between([8.2, 9.6]) };
    const comes = casting.between([0, 1]) < 0.5;
    return { rails: { railway: railways.open, ...(comes && { train }) } };
  },
  deer: (casting) => {
    follows(casting, [-86, -70]);
    // One drives by before the deer come, and nobody is near them until they are gone.
    casting.add({ lane: 'towards', ahead: casting.between([50, 110]), kmh: 77 });
    const from = casting.between([0, 1]) < 0.5 ? 1 : -1;
    const begins = casting.between([120, 138]);
    return {
      deer: { at: wild.at, from, begins, next: casting.between([4.2, 5.2]) },
      towards: casting.between([640, 760]),
    };
  },
};

/** Somebody behind the learner, so far behind as one should be. */
function follows(casting: Casting, ahead: Between): RoadDriver {
  return casting.add({ lane: 'right', ahead: casting.between(ahead), kmh: 78 });
}

/** Everyone in a drive on the country road, with those who come towards. */
export function castOnCountryRoad(casting: Casting, road: Road, event: CountryEvent): Cast {
  const comes = events[event](casting);
  const { about = [], towards = casting.between([60, 160]), apart = often, ...more } = comes;
  const far = apart === seldom ? farthestSeldom : farthest;
  const end = Math.min(far, road.line.length - casting.start.s - 20);
  for (let ahead = towards; ahead < end; ahead += casting.between(apart)) {
    const kind = casting.between([0, 1]) < 0.18 ? 'truck' : 'car';
    casting.add({ lane: 'towards', ahead, kmh: casting.between(steady), kind });
  }
  return { ...more, others: casting.others, about };
}
