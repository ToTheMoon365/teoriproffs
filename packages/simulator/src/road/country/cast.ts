// Those whom the learner meets in a drive on the country road, and the trains,
// the deer and those on foot that come there.
import type { Between, Cast, Casting } from '../casting.ts';
import { railways, sharpBend, sideRoads, wild } from '../country-road.ts';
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
/** Nobody else comes towards for as long as the drive lasts. */
const nobodyElse = Infinity;
/** Who follows somebody closely would drive faster if they could, so the distance does not grow. */
const close = { wants: 110, keeps: 0.5 } as const;
/**
 * Those in a queue behind the learner would drive faster too, and are so far
 * apart, in metres. So many come towards then, so near each other that nobody
 * can turn between two of them.
 */
const queue = { wants: 90, keeps: 0.55, apart: [15, 19], comes: 20, near: [54, 68] } as const;
/**
 * When the learner is at the middle of the road for a left turn, in seconds
 * from the start, and how fast those drive who come towards just then, in km/h:
 * not so fast that they have to begin in the sharp bend, which slows them down.
 */
const inMiddle = { after: [13.9, 14.5], kmh: 68 } as const;
/** Somebody slow drives so fast, in km/h: slower than anybody has to on this road, and with nothing wrong in it. */
const slowly = 50;
/** Those behind the learner who drives slowly: how far apart they are, how fast the last ones come nearer, in km/h, and how near each other others come towards, in metres. */
const slowQueue = { wants: 79, keeps: 0.9, apart: [13, 16], comes: 52, near: [84, 150] } as const;
/** The barriers have been down for so many seconds when the learner sees them, and whoever sees a light from the start is as far away as this, in metres. */
const down = 9;
const fromStart = 400;
/** Who wants past the learner is in a hurry. */
const inAHurry = { wants: 112, pulls: 3.2 } as const;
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
    const begins = casting.between([92, 104]);
    return {
      deer: { at: wild.at, from, begins, next: casting.between([4.2, 5.2]) },
      towards: casting.between([640, 760]),
    };
  },
  slowCar: (casting) => {
    const about = casting.add({ lane: 'right', ahead: casting.between([84, 94]), kmh: slowly });
    follows(casting, [-82, -66]);
    // One drives by while the learner comes up behind the slow car. Then nobody comes for long.
    casting.add({ lane: 'towards', ahead: casting.between([205, 245]), kmh: 77 });
    return { about: [about], towards: nobodyElse };
  },
  shortGap: (casting) => {
    const about = casting.add({ lane: 'right', ahead: casting.between([78, 88]), kmh: slowly });
    follows(casting, [-82, -66]);
    // Between the ones in front and the ones behind them there is a gap that looks long.
    const first = row(casting, casting.between([95, 120]), 3);
    row(casting, first + casting.between([245, 270]), 2);
    return { about: [about], towards: nobodyElse };
  },
  wholeLine: (casting) => {
    const about = casting.add({ lane: 'right', ahead: casting.between([52, 60]), kmh: slowly });
    follows(casting, [-82, -66]);
    // They come round the bend until the line is broken again.
    const last = casting.between([505, 575]);
    for (
      let ahead = casting.between([190, 220]);
      ahead < last - 90;
      ahead += casting.between(often)
    )
      casting.add({ lane: 'towards', ahead, kmh: casting.between(steady) });
    casting.add({ lane: 'towards', ahead: last, kmh: 77 });
    return { about: [about], towards: nobodyElse };
  },
  overtaken: (casting) => {
    const { start } = casting;
    const who = casting.add({
      lane: 'right',
      ahead: -casting.between([13, 15.5]),
      kmh: start.kmh,
      ...inAHurry,
      keeps: 0.6,
    });
    // It goes out as soon as the line is broken after the bend, or a little later.
    const from = sharpBend.to + casting.between([16, 22]);
    return {
      about: [who],
      passer: { who, from },
      towards: casting.between([900, 1040]),
      apart: seldom,
    };
  },
  passedFirst: (casting) => {
    const slow = casting.add({ lane: 'right', ahead: casting.between([88, 97]), kmh: slowly });
    const who = casting.add({
      lane: 'left',
      ahead: -casting.between([100, 114]),
      kmh: 97,
      hurries: true,
      ...inAHurry,
    });
    follows(casting, [-168, -150]);
    return {
      about: [slow, who],
      passer: { who, from: 0 },
      towards: nobodyElse,
    };
  },
  turnsLeft: (casting) => {
    const about = casting.add({
      lane: 'right',
      ahead: casting.between([62, 70]),
      kmh: 58,
      turnsOff: sideRoads.across,
    });
    follows(casting, [-82, -66]);
    casting.add({ lane: 'towards', ahead: casting.between([40, 110]), kmh: 77 });
    // It has to wait in the middle of the road for those who come just then.
    const last = row(casting, casting.between([545, 580]), 2);
    return { about: [about], towards: last + casting.between([330, 420]) };
  },
  leftFree: (casting) => {
    follows(casting, [-86, -70]);
    // One drives by long before the learner is there. Then nobody comes.
    casting.add({ lane: 'towards', ahead: casting.between([60, 140]), kmh: 77 });
    return { towards: nobodyElse };
  },
  leftClose: (casting) => {
    const about = casting.add({
      lane: 'right',
      ahead: -casting.between([17.5, 19]),
      kmh: casting.start.kmh,
      ...close,
    });
    casting.add({ lane: 'towards', ahead: casting.between([60, 140]), kmh: 77 });
    return { about: [about], towards: nobodyElse };
  },
  leftMeets: (casting) => {
    follows(casting, [-86, -70]);
    const comes = casting.others.length;
    const { kmh } = inMiddle;
    row(casting, thereInMiddle(casting), Math.round(casting.between([1, 3])), { kmh });
    return { about: casting.others.slice(comes), towards: nobodyElse };
  },
  leftQueue: (casting) => {
    let behind = 0;
    const waits = Array.from({ length: 5 }, () => {
      behind += casting.between(queue.apart);
      const { wants, keeps } = queue;
      return casting.add({ lane: 'right', ahead: -behind, kmh: casting.start.kmh, wants, keeps });
    });
    row(casting, casting.between([40, 90]), queue.comes, { apart: queue.near });
    return { about: waits, towards: nobodyElse };
  },
  leftHidden: (casting) => {
    follows(casting, [-86, -70]);
    casting.add({ lane: 'towards', ahead: casting.between([60, 140]), kmh: 77 });
    const { kmh } = inMiddle;
    const first = thereInMiddle(casting);
    const lorry = casting.add({ lane: 'towards', ahead: first, kmh, kind: 'truck' });
    // So near behind the lorry that it hides most of it from the middle of the road.
    const ahead = first + casting.between([29, 35]);
    const hidden = casting.add({ lane: 'towards', ahead, kmh, keeps: 0.7 });
    return { about: [lorry, hidden], towards: nobodyElse };
  },
  leftPassed: (casting) => {
    const who = casting.add({
      lane: 'left',
      ahead: -casting.between([146, 160]),
      kmh: 97,
      hurries: true,
      ...inAHurry,
    });
    follows(casting, [-76, -62]);
    return { about: [who], passer: { who, from: 0 }, towards: nobodyElse };
  },
  outOfVillage: (casting) => {
    follows(casting, [-52, -40]);
    return {};
  },
  redLight: (casting) => {
    follows(casting, [-82, -66]);
    // It blinks when one sees it first, and one has stood at the line for a while before a train is there.
    const since = casting.between([1, 3]);
    const train = { begins: fromStart, since, comes: since + casting.between([19.5, 22.5]) };
    return { rails: { railway: { ...railways.open, lights: true }, train } };
  },
  barriersRise: (casting) => {
    follows(casting, [-82, -66]);
    // The train drives by while the learner comes, and the barriers rise when the car is nearly at the line.
    const train = { begins: fromStart, since: down, comes: down + casting.between([8.6, 9.8]) };
    return { rails: { railway: railways.barriers, train } };
  },
  walker: (casting) => {
    const from = casting.start.s + casting.between([266, 288]);
    // Every other time somebody comes when one is about to go out, and then nobody for long.
    if (casting.between([0, 1]) < 0.5) {
      casting.add({ lane: 'towards', ahead: casting.between([245, 295]), kmh: 77 });
    }
    return {
      onFoot: { from, speed: casting.between([1.25, 1.45]) },
      towards: casting.between(seldom),
      apart: seldom,
    };
  },
  queueBehind: (casting) => {
    const { apart, comes, wants, keeps, near } = slowQueue;
    // Two are behind already, and two more come up to them.
    let behind = 0;
    const waits = [0, 0, 34, 62].map((farther) => {
      behind += casting.between(apart);
      const kmh = farther === 0 ? casting.start.kmh : comes;
      return casting.add({ lane: 'right', ahead: -behind - farther, kmh, wants, keeps });
    });
    return { about: waits, towards: casting.between([50, 120]), apart: near };
  },
};

/** How far ahead somebody begins who comes towards, and is at the side road to the left when the learner is at the middle of the road for it, in metres. */
const thereInMiddle = (casting: Casting): number =>
  sideRoads.across.at - casting.start.s + (casting.between(inMiddle.after) * inMiddle.kmh) / 3.6;

/** Some who come towards the learner near each other, from so many metres ahead. Gives how far ahead the last one is. */
function row(
  casting: Casting,
  first: number,
  count: number,
  { apart = [42, 58], kmh = 77 }: { apart?: Between; kmh?: number } = {},
): number {
  let ahead = first;
  for (let index = 0; index < count; index += 1) {
    if (index > 0) ahead += casting.between(apart);
    casting.add({ lane: 'towards', ahead, kmh });
  }
  return ahead;
}

/** Somebody behind the learner, so far behind as one should be. */
function follows(casting: Casting, ahead: Between): RoadDriver {
  return casting.add({ lane: 'right', ahead: casting.between(ahead), kmh: 78 });
}

/** Everyone in a drive on the country road, with those who come towards. */
export function castOnCountryRoad(casting: Casting, road: Road, event: CountryEvent): Cast {
  const comes = events[event](casting);
  const { about = [], towards = casting.between([60, 160]), apart = often, ...more } = comes;
  const far = apart === seldom ? farthestSeldom : farthest;
  // Whoever has driven already where the drive begins has come from farther away.
  const drove = casting.before * (steady[1] / 3.6);
  const end = Math.min(far, road.line.length - casting.start.s - 20 - drove);
  for (let ahead = towards; ahead < end; ahead += casting.between(apart)) {
    const kind = casting.between([0, 1]) < 0.18 ? 'truck' : 'car';
    casting.add({ lane: 'towards', ahead, kmh: casting.between(steady), kind });
  }
  return { ...more, others: casting.others, about };
}
