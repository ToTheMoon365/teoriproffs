// Those whom the learner meets in a drive on the motorway. A seed gives the same
// traffic each time, and another seed another one, so that a drive is never the
// same twice and every one of them can be tested.
import { random } from '../random.ts';
import { colours, type RoadUserKind } from '../scene.ts';

import { driverIn, type RoadDriver } from './driver.ts';
import { startIn, type MotorwayEvent, type Start } from './events.ts';
import { exit, exitLimit } from './motorway.ts';
import { laneAt, type LaneId, type Road } from './road.ts';
import type { Shadow } from './traffic.ts';

/**
 * The seeds of the traffic that a learner can meet. Each was tried (TC-APP-331,
 * TC-APP-332): a driver who keeps to the rules gets no remark, and each mistake
 * from the list gets one. Most seeds do. With a row there also has to be
 * somebody whom one hinders by coming over without a look.
 */
const tried: Readonly<Partial<Record<MotorwayEvent, readonly number[]>>> = {
  onInRow: [4, 14, 20, 35, 56, 57, 61, 83, 86, 93, 98, 101],
};
const twelve: readonly number[] = Array.from({ length: 12 }, (_, index) => index + 1);
export const triedOnRoad = (event: MotorwayEvent): readonly number[] => tried[event] ?? twelve;

/** The seed for a drive by its number in a row of drives, in which 12 in a row all have different traffic. */
export function seedOnRoad(event: MotorwayEvent, number: number): number {
  const seeds = triedOnRoad(event);
  return seeds[number % seeds.length]!;
}

/** Everyone in a drive but the learner. */
export interface Cast {
  readonly others: readonly RoadDriver[];
  readonly shadow?: Shadow;
  /** Those whom the drive is about, such as the lorry to drive past, from the nearest. */
  readonly about: readonly RoadDriver[];
}

type Between = readonly [least: number, most: number];

/** Someone to put on the road: how far ahead of the learner's car, below zero behind it, and how fast, in km/h. */
interface Comer {
  readonly lane: LaneId;
  readonly ahead: number;
  readonly kmh: number;
  /** The speed that it wants, when it has another one from the start. */
  readonly wants?: number;
  /** How far behind others it stays, in seconds, when that is not what most do. */
  readonly keeps?: number;
  readonly kind?: RoadUserKind;
}

/** Who follows somebody closely would drive faster if they could, so the distance does not grow. */
const close = { wants: 128, keeps: 0.8 } as const;

class Casting {
  readonly others: RoadDriver[] = [];
  readonly start: Start;
  private readonly road: Road;
  private readonly seed: number;
  private readonly chance: () => number;

  constructor(road: Road, event: MotorwayEvent, seed: number) {
    this.road = road;
    this.seed = seed;
    this.chance = random(seed * 7919);
    this.start = startIn(event);
  }

  between([least, most]: Between): number {
    return least + this.chance() * (most - least);
  }

  add({ lane, ahead, kmh, wants, keeps, kind = 'car' }: Comer): RoadDriver {
    const { road, others, seed } = this;
    const s = this.start.s + ahead;
    const colour = kind === 'car' ? colours[(others.length + seed) % colours.length] : undefined;
    const driver = driverIn({ line: road.line, back: road.line.back() }, laneAt(road, lane, s)!, {
      id: `${colour ?? kind}-${String(others.length)}`,
      kind,
      colour,
      s,
      speed: kmh / 3.6,
      keeps,
      ...(wants !== undefined && { wants: wants / 3.6 }),
    });
    others.push(driver);
    return driver;
  }

  /** Those on the other side, who come towards the learner. */
  towards(): void {
    const farthest = Math.min(1250, this.road.line.length - this.start.s - 20);
    for (let ahead = this.between([20, 90]); ahead < farthest; ahead += this.between([85, 210])) {
      const left = this.chance() < 0.25;
      const kind = !left && this.chance() < 0.25 ? 'truck' : 'car';
      this.add({
        lane: left ? 'towardsLeft' : 'towards',
        ahead,
        kmh: kind === 'truck' ? 86 : left ? 112 : 104,
        kind,
      });
    }
  }
}

/** The lorry holds the speed that a heavy one may have, and a little less (4 kap. 20 §), in km/h. */
const lorry: Between = [82, 86];

/** Who comes in each event. Gives those whom it is about, and whoever stays beside the learner. */
const events: Readonly<
  Record<MotorwayEvent, (casting: Casting) => { about?: RoadDriver[]; shadow?: Shadow }>
> = {
  on: (casting) => {
    casting.add({ lane: 'right', ahead: casting.between([150, 200]), kmh: 108 });
    casting.add({ lane: 'left', ahead: casting.between([-30, 20]), kmh: 112 });
    casting.add({ lane: 'right', ahead: casting.between([-215, -190]), kmh: 104 });
    return {};
  },
  onInRow: (casting) => {
    // One gap is long enough. The others are too short to come in between them.
    const spaced: Between = [0.82, 0.96];
    const row = { ...close, keeps: 0.6 };
    const kmh = casting.between([98, 103]);
    const metres = kmh / 3.6;
    const gap = casting.between([3.5, 4]) * metres;
    const middle = casting.between([-72, 34]);
    let front = middle + gap / 2;
    for (const [place, kind] of (['car', 'taxi', 'car'] as const).entries()) {
      // The first of them all drives as fast as it wants to, and the others follow it.
      casting.add({ lane: 'right', ahead: front, kmh, kind, ...(place < 2 && row) });
      front += casting.between(spaced) * metres + 4.6;
    }
    let back = middle - gap / 2;
    const about: RoadDriver[] = [];
    for (let count = 0; count < 4; count += 1) {
      // Whoever is behind the gap does not close it, and those behind them follow closely.
      about.push(casting.add({ lane: 'right', ahead: back, kmh, ...(count > 0 && row) }));
      back -= casting.between(spaced) * metres + 4.6;
    }
    return { about };
  },
  onByLorry: (casting) => {
    const kmh = casting.between(lorry);
    // It is beside the learner where the lane of the slip road begins.
    const ahead = casting.between([-14, 2]);
    const about = casting.add({ lane: 'right', ahead, kmh, kind: 'truck' });
    casting.add({ lane: 'left', ahead: ahead - casting.between([60, 80]), kmh: 108 });
    casting.add({ lane: 'right', ahead: ahead - casting.between([150, 175]), kmh, wants: 98 });
    return { about: [about] };
  },
  onShort: (casting) => {
    casting.add({ lane: 'right', ahead: casting.between([120, 160]), kmh: 108 });
    casting.add({ lane: 'left', ahead: casting.between([-60, -20]), kmh: 112 });
    casting.add({ lane: 'right', ahead: casting.between([-200, -170]), kmh: 104 });
    return {};
  },
  off: (casting) => {
    casting.add({ lane: 'right', ahead: casting.between([115, 150]), kmh: 108 });
    casting.add({ lane: 'left', ahead: casting.between([-50, -10]), kmh: 112 });
    casting.add({ lane: 'right', ahead: casting.between([-75, -62]), kmh: 108 });
    return {};
  },
  offByLorry: (casting) => {
    const about = casting.add({
      lane: 'right',
      ahead: casting.between([92, 120]),
      kmh: casting.between(lorry),
      kind: 'truck',
    });
    casting.add({ lane: 'left', ahead: casting.between([-150, -120]), kmh: 110 });
    casting.add({ lane: 'right', ahead: casting.between([-95, -80]), kmh: 108 });
    return { about: [about] };
  },
  offQueue: (casting) => {
    const { start } = casting;
    const about: RoadDriver[] = [];
    // The last of them stands where the exit has its lower speed.
    let ahead = exitLimit.from + casting.between([24, 34]) - start.s;
    for (const kind of ['car', 'truck', 'car', 'car'] as const) {
      const long = kind === 'truck' ? 2.4 : 0;
      about.push(casting.add({ lane: 'off', ahead: ahead + long, kmh: 0, kind }));
      ahead += 6.8 + 2 * long;
      if (start.s + ahead > exit.to - 16) break;
    }
    casting.add({ lane: 'left', ahead: casting.between([-60, -20]), kmh: 112 });
    casting.add({ lane: 'right', ahead: casting.between([-95, -80]), kmh: 106 });
    return { about };
  },
  pass: (casting) => {
    const about = casting.add({
      lane: 'right',
      ahead: casting.between([112, 124]),
      kmh: casting.between(lorry),
      kind: 'truck',
    });
    casting.add({ lane: 'left', ahead: casting.between([170, 220]), kmh: 112 });
    casting.add({ lane: 'right', ahead: casting.between([-110, -90]), kmh: 100 });
    return { about: [about] };
  },
  passTwo: (casting) => {
    const kmh = casting.between(lorry);
    const ahead = casting.between([14, 24]);
    const first = casting.add({ lane: 'right', ahead, kmh, kind: 'truck' });
    const next = ahead + casting.between([68, 84]);
    const second = casting.add({ lane: 'right', ahead: next, kmh, kind: 'truck' });
    casting.add({ lane: 'left', ahead: casting.between([150, 190]), kmh: 112 });
    casting.add({ lane: 'right', ahead: casting.between([-120, -100]), kmh: 98 });
    return { about: [first, second] };
  },
  fastBehind: (casting) => {
    const kmh = casting.between([83, 85]);
    casting.add({ lane: 'right', ahead: casting.between([66, 78]), kmh, kind: 'truck' });
    let ahead = -casting.between([40, 50]);
    const about = [casting.add({ lane: 'left', ahead, kmh: 118 })];
    if (casting.between([0, 1]) < 0.5) {
      ahead -= casting.between([1.3, 1.7]) * 31;
      about.push(casting.add({ lane: 'left', ahead, kmh: 115 }));
    }
    casting.add({ lane: 'right', ahead: casting.between([-80, -62]), kmh });
    return { about };
  },
  blindSpot: (casting) => {
    const kmh = casting.between([83, 85]);
    casting.add({ lane: 'right', ahead: casting.between([66, 78]), kmh, kind: 'truck' });
    const who = casting.add({ lane: 'left', ahead: -4.5, kmh, wants: 118 });
    casting.add({ lane: 'right', ahead: casting.between([-80, -62]), kmh });
    const shadow = { who, behind: casting.between([3.6, 5]), until: casting.between([4, 6.5]) };
    return { about: [who], shadow };
  },
  letIn: (casting) => ({ about: [joins(casting)] }),
  letInFull: (casting) => {
    const about = joins(casting);
    // Those in the left lane drive as fast as the learner, close behind each other.
    let ahead = casting.between([40, 52]);
    for (let count = 0; count < 5; count += 1) {
      casting.add({ lane: 'left', ahead, kmh: 109, ...(count > 0 && close) });
      ahead -= casting.between([1.1, 1.35]) * 30.3 + 4.6;
    }
    return { about: [about] };
  },
};

/** Someone on the slip road who is beside the learner's car where the two roads run together. */
function joins(casting: Casting): RoadDriver {
  casting.add({ lane: 'right', ahead: casting.between([135, 170]), kmh: 108 });
  // Two follow the learner so closely that nobody gets in between them.
  casting.add({ lane: 'right', ahead: casting.between([-42, -37]), kmh: 108, ...close });
  casting.add({ lane: 'right', ahead: casting.between([-86, -78]), kmh: 108, ...close });
  return casting.add({
    lane: 'on',
    ahead: casting.between([24, 34]),
    kmh: 92,
    wants: 103,
  });
}

export function castOf(road: Road, event: MotorwayEvent, seed: number): Cast {
  const casting = new Casting(road, event, seed);
  const { about = [], shadow } = events[event](casting);
  casting.towards();
  return { others: casting.others, about, ...(shadow !== undefined && { shadow }) };
}
