// What the scene shows of a drive on a long road besides the cars: the speed and
// its limit, who comes from behind outside the picture, where the learner looks
// from the driver's seat (SWR-APP-448, SWR-APP-450 to SWR-APP-452), and how the
// picture goes with a car that turns off to a side road (SWR-APP-538).
import { describe, expect, it, jest } from '@jest/globals';
import {
  leftTurns,
  poseOf,
  roadAt,
  sideRoads,
  triedOnRoad,
  type MotorwayEvent,
  type RoadDrive,
  type RoadEvent,
} from '@teoriproffs/simulator';

import type { RideOrders } from '../ride';

import type { DriveParts } from './drive';
import { RoadAct } from './road-drive';
import type { DriveOrders, StageProps } from './stage';

const words = {
  you: '',
  names: {},
  first: {
    rightHand: '',
    leftTurn: '',
    giveWay: '',
    stop: '',
    roundabout: '',
    walker: '',
    cyclist: '',
  },
  youWait: '',
  waits: '',
  blind: 'Döda vinkeln',
};

/** A drive in the scene, and what the test does with it. */
function drive(
  event: RoadEvent,
  seed: number,
  says: Partial<RideOrders> = {},
  kind: 'motorway' | 'countryRoad' = 'motorway',
) {
  const place = { kind };
  let orders: DriveOrders = {
    run: 1,
    task: { place, event },
    seed,
    help: 1,
    pressed: true,
    brakes: false,
    taps: [],
    list: false,
    sounds: false,
    ...says,
  };
  let props: StageProps = {
    scene: { place, light: 'day', weather: 'dry', roadUsers: [] },
    light: 'day',
    weather: 'dry',
    view: 'above',
    phase: 'ask',
    order: [],
    run: 0,
    covered: 0,
    floor: 0,
    bar: { side: 'right', wide: 60, from: 0, to: 0 },
    words,
    holds: false,
    still: false,
    sleeps: false,
  };
  const parts = { sound: { horn: jest.fn(), tick: jest.fn() }, tell: jest.fn(), onEnd: jest.fn() };
  const act = new RoadAct(props, orders, parts as unknown as DriveParts);
  const says_ = (more: Partial<RideOrders>, view = props.view) => {
    orders = { ...orders, ...more };
    props = { ...props, view, drive: orders };
    act.follow(props);
  };
  /** Lets the drive go on in pictures as on a phone. */
  const goOn = (seconds: number, each?: () => void) => {
    for (let left = seconds; left > 0; left -= 1 / 60) {
      act.play(1 / 60);
      each?.();
    }
  };
  return { act, says: says_, goOn };
}

describe('what the scene shows of a drive on a motorway', () => {
  it('TC-APP-341 has the speed of the car beside the highest that is allowed there', () => {
    const { act, says, goOn } = drive('off', triedOnRoad('off')[0] ?? 0);
    goOn(3);
    expect(act.speed?.most).toBe(110);
    const speed = act.speed?.now ?? 0;
    expect(speed).toBeCloseTo((act.now[0]?.speed ?? 0) * 3.6, 5);
    says({ pressed: false, brakes: true });
    goOn(2);
    expect(act.speed?.now ?? 0).toBeLessThan(speed - 15);
    // From the driver's seat the car itself shows it.
    says({}, 'seat');
    expect(act.speed).toBeUndefined();
    says({}, 'behind');
    expect(act.speed?.most).toBe(110);
  });

  it('TC-APP-341 has the limit of the exit where the sign stands', () => {
    // The learner goes off the motorway by the rules, as the list lets it.
    const { act, says, goOn } = drive('off', triedOnRoad('off')[0] ?? 0, { list: true });
    while (act.works()) act.play(0);
    says({ chosen: 'brakeInExit' });
    const limits = new Set<number>();
    while (act.works()) {
      act.play(0);
      limits.add(act.speed?.most ?? 0);
    }
    goOn(0.1, () => limits.add(act.speed?.most ?? 0));
    expect([...limits]).toEqual([110, 60]);
  });

  it('TC-APP-342 tells of the nearest one in each lane who comes from behind', () => {
    let told = 0;
    for (const seed of triedOnRoad('fastBehind')) {
      const { act, goOn } = drive('fastBehind', seed);
      goOn(12, () => {
        const { comes, now, cast } = act;
        const tail = (now[0]?.at ?? 0) - (cast[0]?.size.rear ?? 0);
        // Everyone behind, with how far their front is from the learner's car.
        const behind = cast.flatMap(({ size }, index) => {
          const moment = now[index];
          if (index === 0 || moment === undefined || moment.gone) return [];
          const metres = tail - moment.at - size.front;
          return metres >= 0 && metres <= 120 ? [{ aside: moment.aside ?? 0, metres }] : [];
        });
        const nearest = [...new Set(behind.map(({ aside }) => Math.round(aside)))].map((lane) =>
          Math.min(
            ...behind.filter(({ aside }) => Math.round(aside) === lane).map(({ metres }) => metres),
          ),
        );
        // Nobody changes lanes in this drive but the learner.
        expect(comes.map(({ metres }) => metres).sort((a, b) => a - b)).toEqual(
          nearest.sort((a, b) => a - b),
        );
        told += comes.length;
      });
    }
    expect(told).toBeGreaterThan(0);
  });

  it('TC-APP-342 tells of nobody from the seat, where the mirrors are', () => {
    const { act, says, goOn } = drive('fastBehind', triedOnRoad('fastBehind')[0] ?? 0);
    goOn(2);
    expect(act.comes.length).toBeGreaterThan(0);
    says({}, 'seat');
    expect(act.comes).toEqual([]);
    expect(act.looksBack).toBe(true);
  });

  it('TC-APP-342 looks back over the shoulder before the arrow comes on, and then at the road', () => {
    const { act, says, goOn } = drive('on', triedOnRoad('on')[0] ?? 0);
    expect(act.glance()).toBe(0);
    says({ taps: ['left'] }, 'seat');
    const turns: number[] = [];
    let [arrow, over] = [0, 0];
    let time = 0;
    goOn(22, () => {
      time += 1 / 60;
      const [own] = act.now;
      const glance = act.glance();
      if (glance !== turns.at(-1)) turns.push(glance);
      // Where neither mirror reaches has its name while the learner looks there.
      const named = act.labels().flatMap(({ text }) => text ?? []);
      expect(named).toEqual(glance > 2 ? ['Döda vinkeln'] : []);
      if (own?.signal === 'left' && arrow === 0) arrow = time;
      if (arrow === 0) return;
      // The eyes are on the road again from then on.
      expect(glance).toBe(0);
      if ((own?.aside ?? 0) > -3.5 && over === 0) over = time;
    });
    // The mirror over the road, the one on that side, over the shoulder, and the road.
    const [mirror, side, blind, road, ...more] = turns;
    expect([mirror, road, ...more]).toEqual([0, 0]);
    expect(side).toBeGreaterThan(0.6);
    expect(blind).toBeGreaterThan(Math.PI / 2 + 0.6);
    expect(arrow).toBeGreaterThan(2);
    expect(arrow).toBeLessThan(3);
    // The arrow shows for a while before the car comes over.
    expect(over - arrow).toBeGreaterThan(1.1);
    expect(act.now[0]?.signal).toBe('straight');
  });

  it.each(['above', 'behind'] as const)(
    'TC-APP-422 has the arrow at once %s, and the blind spot has its name only while somebody is there',
    (view) => {
      const named = (event: MotorwayEvent) => {
        const { act, says, goOn } = drive(event, triedOnRoad(event)[0] ?? 0);
        const over: string[] = [];
        let signals = '';
        says({}, view);
        goOn(0.5);
        says({ taps: ['left'] }, view);
        goOn(6, () => {
          expect(act.glance()).toBe(0);
          signals ||= act.now[0]?.signal === 'left' ? 'left' : 'late';
          for (const { of, text } of act.labels()) {
            if (text === 'Döda vinkeln') over.push(String(of));
          }
        });
        expect(signals).toBe('left');
        return new Set(over);
      };
      // Nobody is beside the slip road, and in the other drive somebody is.
      expect(named('on')).toEqual(new Set());
      expect(named('blindSpot').size).toBe(1);
      expect(named('blindSpot')).not.toContain('you');
    },
  );

  it('TC-APP-342 has the arrow in the list at once, where nobody waits for a look', () => {
    const { act, says } = drive('on', triedOnRoad('on')[0] ?? 0, { list: true });
    while (act.works()) act.play(0);
    says({ chosen: 'withSpeed' });
    while (act.works()) {
      act.play(0);
      expect(act.glance()).toBe(0);
    }
  });
});

/** A drive on the country road that goes by the rules, picture by picture, with what the driver by the rules does. */
function onCountryRoad(event: RoadEvent, seed: number, view: StageProps['view'] = 'above') {
  const { act, says } = drive(event, seed, {}, 'countryRoad');
  says({}, view);
  const own = (act as unknown as { readonly drive: RoadDrive }).drive;
  own.letDrive({});
  /** Goes on for so long at most, or until something is so. */
  const goOn = (each: () => unknown, seconds = 60): void => {
    for (let left = seconds; left > 0 && own.ended === undefined; left -= 1 / 60) {
      act.play(1 / 60);
      if (each() === true) return;
    }
  };
  return { act, own, says, goOn };
}

describe('TC-APP-424 a left turn off the country road in the scene (SWR-APP-538)', () => {
  const [across] = [sideRoads.across];

  it('has the car in the middle of the picture from above when it is out on the side road', () => {
    const { act, own, goOn } = onCountryRoad('leftFree', 1);
    const road = roadAt({ kind: 'countryRoad' });
    let far = 0;
    let last: readonly [number, number] | undefined;
    goOn(() => {
      const { middle } = act.part;
      const [car, moment] = [own.movers[0]!, act.now[0]!];
      const { x, y } = poseOf(car, moment.at, moment);
      far = Math.max(far, Math.hypot(x - middle[0], y - middle[1]));
      // The picture never jumps on its way there.
      if (last !== undefined) {
        const [dx, dy] = [middle[0] - last[0], middle[1] - last[1]];
        expect(Math.hypot(dx, dy)).toBeLessThan(0.9);
      }
      last = middle;
    });
    expect(far).toBeLessThan(22);
    const [car, moment] = [own.movers[0]!, act.now[0]!];
    const { x, y } = poseOf(car, moment.at, moment);
    const crossing = road.line.at(across.at);
    // It has driven out on the side road, and the picture with it.
    expect(Math.hypot(x - crossing.x, y - crossing.y)).toBeGreaterThan(15);
    expect(Math.hypot(x - act.part.middle[0], y - act.part.middle[1])).toBeLessThan(7);
  });

  it('turns the front wheels as the way of the car does round the corner, and as the road does before it', () => {
    const { act, own, goOn } = onCountryRoad('leftFree', 1);
    const ways = new Set<string>();
    goOn(() => {
      const { turnsOff, s, size } = own.movers[0]!;
      const isInCorner = turnsOff !== undefined && s + size.axles[0] > turnsOff.from + 0.5;
      const says = act.steer();
      if (isInCorner) expect(says).toBeUndefined();
      ways.add(typeof says);
    });
    expect(ways).toEqual(new Set(['number', 'undefined']));
  });

  it('tells of nobody on the road that the car has left, where the base speed holds', () => {
    const { act, goOn } = onCountryRoad('leftHidden', 3);
    const told = { behind: 0, ahead: 0 };
    const limits: number[] = [];
    let turned = false;
    goOn(() => {
      const { most = 0 } = act.speed ?? {};
      if (limits.at(-1) !== most) limits.push(most);
      turned ||= most === 70;
      if (turned) {
        expect(act.comes).toEqual([]);
        expect(act.farAhead).toEqual([]);
        return;
      }
      told.behind += act.comes.length;
      told.ahead += act.farAhead.length;
    });
    expect(turned).toBe(true);
    expect(limits).toEqual([80, 70]);
    expect(told.behind).toBeGreaterThan(0);
    expect(told.ahead).toBeGreaterThan(0);
  });

  it('keeps the view forward while the car waits for those who come towards', () => {
    const { act, goOn } = onCountryRoad('leftMeets', 4);
    let waits = 0;
    goOn(() => {
      const { speed, signal } = act.now[0]!;
      if (speed > 3 || signal !== 'left') return;
      waits += 1;
      expect(act.part.road?.lean ?? 0).toBeGreaterThan(0.8);
    });
    expect(waits).toBeGreaterThan(60);
  });

  it.each(leftTurns)('looks round to the left before the arrow from the seat: %s', (event) => {
    const { act, says, goOn } = drive(event, triedOnRoad(event)[0] ?? 0, {}, 'countryRoad');
    says({ taps: ['left'] }, 'seat');
    const turns: number[] = [];
    goOn(4, () => {
      const glance = act.glance();
      if (glance !== turns.at(-1)) turns.push(glance);
    });
    const [mirror, side, blind, road, ...more] = turns;
    expect([mirror, road, ...more]).toEqual([0, 0]);
    expect(side).toBeGreaterThan(0.6);
    expect(blind).toBeGreaterThan(Math.PI / 2 + 0.6);
  });
});

describe('TC-APP-425 the way back past somebody on a country road (SWR-APP-539)', () => {
  it('has the learner look in the two mirrors only, and over the shoulder on the way out', () => {
    const { act, says, goOn } = drive('slowCar', 1, {}, 'countryRoad');
    const own = (act as unknown as { readonly drive: RoadDrive }).drive;
    /** Taps an arrow as the learner does, and gives where the eyes go before it comes on, and for how long. */
    const looks = (taps: RideOrders['taps']) => {
      const sides: number[] = [];
      const named = new Set<string>();
      let lasts = 0;
      says({ taps }, 'seat');
      while (own.looks !== undefined) {
        goOn(1 / 60, () => {
          const glance = act.glance();
          if (glance !== 0 && glance !== sides.at(-1)) sides.push(glance);
          for (const { text } of act.labels()) if (text !== undefined) named.add(text);
          lasts += 1 / 60;
        });
      }
      return { sides, named: [...named], lasts };
    };
    const out = looks(['left']);
    expect(out.sides).toHaveLength(2);
    expect(out.named).toEqual(['Döda vinkeln']);
    goOn(12);
    expect(own.movers[0]?.lane.id).toBe('left');
    const back = looks(['left', 'right']);
    // The side mirror on the right, and nothing behind the shoulder.
    expect(back.sides).toHaveLength(1);
    expect(back.sides[0]).toBeLessThan(0);
    expect(Math.abs(back.sides[0] ?? 9)).toBeLessThan(Math.PI / 2);
    expect(back.named).toEqual([]);
    expect(back.lasts).toBeLessThan(out.lasts * 0.6);
    goOn(0.2);
    expect(act.now[0]?.signal).toBe('right');
  });
});
