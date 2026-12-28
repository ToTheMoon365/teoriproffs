// How the films of the introductions to the country road are driven. Each step
// takes as long as it does on a real road.
import type { CountryIntroduction } from '../../introductions.ts';
import { railsPlaces, railways, sharpBend, sideRoads, village } from '../country-road.ts';
import { looksAt, train } from '../level-crossing.ts';
import { distanceTo, roomFor, type FilmRoom, type Happens, type Script } from '../script.ts';

/** How softly the car brakes before a bend, a sign and a railway, in m/s², so that everyone has time to see it. */
const soft = 1.1;

/** Where one brakes: a piece of the learner's lane that lies still. */
const brakes = (from: number, to: number, until: number): FilmRoom => ({
  from: 0,
  until,
  at: () => ({ from, to }),
  aside: () => 0,
});

/** For how long somebody looks round before they drive past somebody, and for how long in the mirrors before they come back, in seconds. */
const looks = { round: 8.3, back: 4.2 };
/** The camera comes into the car so long before the looks in the mirrors begin, in seconds. */
const comesIn = 0.6;

/** Past somebody slow: wait behind them, look round, drive past, look in the mirrors and come back. */
const past = (
  event: 'tractor' | 'cyclist' | 'shortGap',
  start: Pick<Script, 'seed' | 'begins'>,
): Script => ({
  event,
  ...start,
  looks: looks.round,
  looksBack: looks.back,
  times: ({ arrows, over }) => {
    const [out, back] = arrows as [number, number];
    return [out - looks.round, out, back - looks.back - comesIn, back, over[1]! + 0.4];
  },
  rooms: (drive, { past: gone, over }) => [roomFor(drive, 0, 'right', [gone, over[1]! - 1])],
});

/** When the lights of a railway turn red and when they are dark again, and when the train is on the road and has left it, in seconds. */
function trainIn({ first }: Happens): { red: number; dark: number; comes: number; gone: number } {
  const red = first(({ rails }) => rails?.red === true);
  return {
    red,
    dark: first(({ rails }) => rails?.red === false, red),
    comes: first(({ rails }) => (rails?.train ?? -1) >= 0, red),
    gone: first(({ rails }) => (rails?.train ?? 0) > train.long + 5, red),
  };
}

export const countryScripts: Readonly<Record<CountryIntroduction, Script>> = {
  // The one ahead shows to the right, brakes and leaves the road.
  keepDistance: {
    event: 'ahead',
    seed: 1,
    before: 2,
    follows: 3.6,
    begins: 190,
    goesOn: 4,
    times: ({ first }) => {
      const arrow = first(({ moments }) => moments[1]!.signal === 'right');
      const gone = first(({ moments }) => moments[1]!.signal === 'straight', arrow + 1);
      return [arrow, arrow + 4, arrow + 8, gone + 0.4, gone + 5];
    },
    rooms: (drive, { first }) => [
      distanceTo(drive, 1, [0, first(({ moments }) => moments[1]!.signal === 'right')]),
    ],
  },
  slowForBend: {
    event: 'bend',
    seed: 1,
    eases: soft,
    goesOn: 3,
    times: ({ at }) => {
      const [bend, out] = [at(sharpBend.from - 20), at(sharpBend.to - 17)];
      return [4.2, bend, bend + 5.1, out, out + 4.8];
    },
    rooms: (_, { at }) => [brakes(sharpBend.sign + 14, sharpBend.from, at(sharpBend.from - 20))],
  },
  intoVillage: {
    event: 'village',
    seed: 1,
    begins: 2690,
    eases: soft,
    goesOn: 7,
    times: ({ at }) => {
      const sign = at(village.from);
      return [sign - 5.4, sign, sign + 6, sign + 10.6];
    },
    rooms: (_, { at }) => [brakes(village.from - 150, village.from, at(village.from))],
  },
  // The lights turn red, the barriers fall, the train comes, and then all is clear again.
  stopForTrain: {
    event: 'barriers',
    seed: 1,
    eases: soft,
    times: (when) => {
      const { red, dark, comes, gone } = trainIn(when);
      return [red, comes - 4.4, gone, dark + 0.3, when.at(railways.barriers.at + 15)];
    },
    rooms: () => [],
  },
  lookForTrain: {
    event: 'openRails',
    seed: 1,
    before: 2.6,
    eases: soft,
    goesOn: 2,
    times: ({ at }) => {
      const line = railways.open.at - railsPlaces.line;
      const looks = at(line - 4) - 7.2;
      return [looks - 5, looks, at(line - 4), at(line - 4) + 4.6];
    },
    rooms: (_, { at }) => {
      const to = railways.open.at - railsPlaces.line - looksAt.before;
      return [brakes(to - 130, to, at(to))];
    },
  },
  // One runs, and another one after it.
  brakeForDeer: {
    event: 'deer',
    seed: 1,
    before: 1.4,
    deerAt: 98,
    eases: soft,
    goesOn: 2.5,
    times: ({ first }) => {
      const runs = first(({ animals }) => (animals?.[0]?.speed ?? 0) > 0);
      const next = first(({ animals }) => (animals?.[1]?.speed ?? 0) > 0);
      return [runs, next - 0.3, next + 4.2, next + 8.6];
    },
    rooms: () => [],
  },
  passTractor: past('tractor', { seed: 1, begins: 1000 }),
  passCyclist: past('cyclist', { seed: 1, begins: 1022 }),
  passCar: past('shortGap', { seed: 1 }),
  // Somebody behind shows that they drive past, does it, and comes in ahead.
  letPast: {
    event: 'overtaken',
    seed: 1,
    follows: 3.2,
    before: 2.9,
    goesOn: 6,
    times: ({ first, past: passed, theirs }) => {
      const arrow = first(({ moments }) => moments[1]!.signal === 'left');
      return [arrow + 1, passed + 0.4, theirs.over, theirs.over + 4.8];
    },
    rooms: (drive, { theirs }) => [distanceTo(drive, 1, [theirs.over - 0.6, Infinity])],
    // As far to the right as one can, until the other one is ahead (3 kap. 38 §).
    keepsRight: ({ first, theirs }) => [
      first(({ moments }) => moments[1]!.signal === 'left') + 0.6,
      theirs.over,
    ],
  },
  // Three come towards. The car waits near the middle of the road until the last of them is past, and turns.
  turnOffLeft: {
    event: 'leftMeets',
    seed: 4,
    before: 4.1,
    looks: 9,
    times: ({ arrows, first }) => {
      const [arrow] = arrows as [number];
      const stands = first(({ moments }) => moments[0]!.speed < 0.2, arrow);
      const goes = first(({ moments }) => moments[0]!.speed > 0.4, stands + 0.5);
      // The eyes are back on the road, and it is free, before the car goes.
      return [arrow, stands - 7.1, goes - 6, goes - 0.6, goes + 5.4];
    },
    rooms: (_, { at }) => {
      const to = sideRoads.across.at - 14;
      return [brakes(to - 104, to, at(to))];
    },
  },
  // Many come towards, and the car drives on past the side road with its queue.
  driveOnWithQueue: {
    event: 'leftQueue',
    seed: 1,
    before: 5,
    goesOn: 1,
    times: ({ at }) => {
      const beside = at(sideRoads.across.at);
      return [beside - 11.5, beside - 6.4, beside - 1.2, beside + 3.8];
    },
    rooms: () => [],
  },
};
