// What the scene shows of a drive on the country road besides the cars: the
// signs that warn beside the speed, who is ahead outside the picture, and the
// look to both sides before the rails.
import { describe, expect, it, jest } from '@jest/globals';
import {
  countryRoad,
  railsPlaces,
  railways,
  triedOnRoad,
  type CountryEvent,
} from '@teoriproffs/simulator';

import type { RideOrders } from '../../ride';
import type { DriveParts } from '../drive';
import { RoadAct } from '../road-drive';
import type { DriveOrders, StageProps } from '../stage';
import { toldIn, type Ahead, type Frame } from '../upper-edge';

/** A drive on the country road in the scene, in which nobody touches the gas or the brake at first. */
function drive(event: CountryEvent, seed: number) {
  const place = { kind: 'countryRoad' } as const;
  let orders: DriveOrders = {
    run: 1,
    task: { place, event },
    seed,
    help: 0,
    pressed: true,
    brakes: false,
    taps: [],
    list: false,
    sounds: false,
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
    words: {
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
    },
    holds: false,
    still: false,
    sleeps: false,
  };
  const parts = { sound: { horn: jest.fn(), tick: jest.fn() }, tell: jest.fn(), onEnd: jest.fn() };
  const act = new RoadAct(props, orders, parts as unknown as DriveParts);
  return {
    act,
    says: (more: Partial<Pick<RideOrders, 'pressed' | 'brakes'>>, view = props.view): void => {
      orders = { ...orders, ...more };
      props = { ...props, view, drive: orders };
      act.follow(props);
    },
    /** Lets the drive go on in pictures as on a phone, until something is true. */
    goOn: (seconds: number, isThere?: () => boolean): boolean => {
      for (let left = seconds; left > 0; left -= 1 / 60) {
        act.play(1 / 60);
        if (isThere?.() === true) return true;
      }
      return false;
    },
    /** How far ahead somebody of a kind is told of. */
    told: (lane: string) => act.farAhead.find((one) => one.lane === lane)?.metres,
  };
}
const seedOf = (event: CountryEvent, index = 0): number => triedOnRoad(event)[index] ?? 0;

describe('what the scene shows of a drive on the country road', () => {
  it('TC-APP-381 has the signs that warn beside the speed until what they warn of is past', () => {
    const bend = drive('bend', seedOf('bend'));
    expect(bend.act.speed?.signs).toEqual(['A1', 'E11 50']);
    const village = drive('village', seedOf('village'));
    expect(village.act.speed?.signs).toBeUndefined();
    expect(village.goOn(20, () => village.act.speed?.signs !== undefined)).toBe(true);
    expect(village.act.speed).toMatchObject({ signs: ['E5', 'C31 50'], most: 80 });
    // From the sign on, the new limit is the one that stands beside the speed.
    expect(village.goOn(20, () => village.act.speed?.signs === undefined)).toBe(true);
    expect(village.act.speed?.most).toBe(50);
    village.says({}, 'seat');
    expect(village.act.speed).toBeUndefined();
  });

  it('TC-APP-381 counts down to a railway with its boards, and shows its red lights', () => {
    const { act, goOn } = drive('barriers', seedOf('barriers'));
    const seen = new Set<string>();
    expect(act.speed).toMatchObject({ signs: ['A35', 'A38-3'], red: false });
    goOn(16, () => {
      for (const sign of act.speed?.signs ?? []) seen.add(sign);
      return act.speed?.red === true;
    });
    expect(act.speed?.red).toBe(true);
    expect([...seen]).toEqual(expect.arrayContaining(['A35', 'A38-3']));
  });

  it('TC-APP-381 tells who comes towards before they are in the picture, as far as one has to know it', () => {
    const { act, says, goOn, told } = drive('tractor', seedOf('tractor'));
    goOn(0.1);
    expect(told('along')).toBeGreaterThan(100);
    expect(told('towards')).toBeGreaterThan(0);
    const [nearest] = act.farAhead;
    expect(nearest?.metres).toBeLessThanOrEqual(told('towards') ?? 0);
    // Each one ends where they are, or where the picture has ended long before.
    for (const { metres, along } of act.farAhead) {
      expect(metres).toBeLessThan(600);
      expect(along.length).toBeGreaterThan(8);
    }
    // One sees along the road from behind the car, and from the seat.
    says({}, 'behind');
    expect(act.farAhead).toEqual([]);
    says({}, 'seat');
    expect(act.farAhead).toEqual([]);
  });

  it('TC-APP-381 tells of a deer when it runs, and not before', () => {
    const { goOn, told } = drive('deer', seedOf('deer'));
    goOn(0.5);
    expect(told('animal')).toBeUndefined();
    expect(goOn(12, () => told('animal') !== undefined)).toBe(true);
    expect(told('animal')).toBeGreaterThan(90);
    // It is told of until it is out of the way.
    expect(goOn(12, () => told('animal') === undefined)).toBe(true);
  });

  it('TC-APP-381 has a pill with an animal far away in the picture, and else with those outside it', () => {
    const frame: Frame = { left: 16, right: 317, top: 100, bottom: 700 };
    /** A picture in which a metre is 5 dp, with the car low in it. */
    const project = ({ x, y }: { x: number; y: number }) => [160 + 5 * x, 600 - 5 * y] as const;
    const along = (x: number, y: number) =>
      [0, 0.25, 0.5, 0.75, 1].map((part) => ({ x: x * part, y: y * part }));
    const one = (who: Ahead['who'], lane: string, x: number, y: number): Ahead => ({
      who,
      lane,
      metres: Math.hypot(x, y),
      along: along(x, y),
    });
    const car = { colour: '#26527a' };
    const all = [
      one('animal', 'animal', 4, 60),
      one(car, 'along', 0, 80),
      one(car, 'towards', -3, 150),
      one(car, 'towards', -3, 200),
    ];
    const [deer, other, ...more] = toldIn(all, project, frame);
    expect(more).toEqual([]);
    expect(deer).toMatchObject({ lane: 'animal', isIn: true, at: project({ x: 4, y: 60 }) });
    // Only the nearest one of those who come towards is told of, where they come into the picture.
    expect(other).toMatchObject({ lane: 'towards', isIn: false, metres: Math.hypot(3, 150) });
    expect(other?.at[1]).toBeCloseTo(frame.top, -1);
    // A car that is as high in the picture as the pills has its own until one sees it under them.
    const [behindIt] = toldIn([one(car, 'towards', -3, 96), all[3]!], project, frame);
    expect(behindIt).toMatchObject({ isIn: false, metres: Math.hypot(3, 96) });
    expect(behindIt?.at).toEqual(project({ x: -3, y: 96 }));
    const [behindNobody] = toldIn([one(car, 'towards', -3, 90), all[3]!], project, frame);
    expect(behindNobody).toMatchObject({ isIn: false, metres: Math.hypot(3, 200) });
    // Close to the car one sees the animal itself.
    expect(toldIn([one('animal', 'animal', 2, 30)], project, frame)).toEqual([]);
    // Somebody who walks is as small as an animal (TC-APP-410).
    const [walker] = toldIn([one('walker', 'walker', 2, 60)], project, frame);
    expect(walker).toMatchObject({ lane: 'walker', isIn: true, at: project({ x: 2, y: 60 }) });
    expect(toldIn([one('walker', 'walker', 2, 30)], project, frame)).toEqual([]);
    expect(toldIn([one('train', 'train', -90, 30)], project, frame)[0]?.at[0]).toBe(frame.left);
  });

  it('TC-APP-381 tells of a train at the side, also from behind the car', () => {
    const { act, says, goOn, told } = drive('barriers', seedOf('barriers'));
    says({}, 'behind');
    expect(goOn(20, () => told('train') !== undefined)).toBe(true);
    const [train] = act.farAhead;
    expect(train?.who).toBe('train');
    expect(train?.metres).toBeLessThanOrEqual(280);
    // The way to it goes along the rails, to the left of the road.
    const { line } = countryRoad();
    const first = train?.along.at(0);
    const last = train?.along.at(-1);
    const there = line.at(1880, 0);
    expect(Math.hypot((first?.x ?? 0) - there.x, (first?.y ?? 0) - there.y)).toBeLessThan(1);
    expect((last?.x ?? 0) < (first?.x ?? 0)).toBe(true);
  });

  it('TC-APP-381 looks to both sides before rails without lights, when the car is slow enough', () => {
    const slow = drive('openRails', seedOf('openRails'));
    const turns: number[] = [];
    slow.goOn(40, () => {
      const { at, speed } = slow.act.now[0]!;
      slow.says({ brakes: speed > 40 / 3.6 && at > 2420, pressed: speed < 38 / 3.6 }, 'seat');
      const glance = slow.act.glance();
      if (glance !== turns.at(-1)) turns.push(glance);
      return at > 2575;
    });
    // First to the left, then to the right, and then at the road again.
    expect(turns.map(Math.sign)).toEqual([0, 1, -1, 0]);
  });

  it('TC-APP-410 tells of somebody who walks along the road in good time, until the car is past them', () => {
    const { says, goOn, told } = drive('walker', seedOf('walker'));
    says({ pressed: true });
    expect(told('walker')).toBeUndefined();
    expect(goOn(12, () => told('walker') !== undefined)).toBe(true);
    expect(told('walker')).toBeGreaterThan(190);
    expect(goOn(20, () => told('walker') === undefined)).toBe(true);
  });

  it('TC-APP-410 looks at the red lights that have no barriers while it waits at the line', () => {
    const { act, says, goOn } = drive('redLight', seedOf('redLight'));
    const line = railways.open.at - railsPlaces.line;
    const turns: number[] = [];
    goOn(45, () => {
      const { at, speed } = act.now[0]!;
      const left = line - at - 3;
      const brakes = act.speed?.red !== false && speed ** 2 > 2 * 2.5 * Math.max(left, 0);
      says({ brakes, pressed: !brakes }, 'seat');
      const glance = act.glance();
      if (glance !== turns.at(-1)) turns.push(glance);
      return at > railways.open.at;
    });
    // To both sides on the way there, as before any rails, and at the line to the lights on the right until they go out.
    expect(turns.map(Math.sign)).toEqual([0, 1, -1, 0, -1, 0]);
  });

  it('TC-APP-381 does not look when the car comes too fast', () => {
    const fast = drive('openRails', seedOf('openRails'));
    const turns = new Set<number>();
    fast.goOn(14, () => {
      turns.add(fast.act.glance());
      return (fast.act.now[0]?.speed ?? 0) < 52 / 3.6;
    });
    expect([...turns]).toEqual([0]);
  });
});
