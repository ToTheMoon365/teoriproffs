// What the scene shows of a drive on a motorway besides the cars: the speed and
// its limit, who comes from behind outside the picture, and where the learner
// looks from the driver's seat (SWR-APP-448, SWR-APP-450 to SWR-APP-452).
import { describe, expect, it, jest } from '@jest/globals';
import { triedOnRoad, type MotorwayEvent } from '@teoriproffs/simulator';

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
function drive(event: MotorwayEvent, seed: number, says: Partial<RideOrders> = {}) {
  const place = { kind: 'motorway' } as const;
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
