import { describe, expect, it } from 'vitest';

import { motorway, showsBrakes, type RoadDriver } from '../src/index.ts';
import { RoadCar } from '../src/road/car.ts';
import { driverIn } from '../src/road/driver.ts';
import { must } from './must.ts';

const road = motorway();
const right = must(road.lanes.right?.[0]);
const left = must(road.lanes.left?.[0]);
const nobody = {
  isClose: () => undefined,
  endangers: () => undefined,
  bars: () => undefined,
  meets: () => undefined,
};

/** A car in the right lane, at a speed in km/h. */
const carAt = (kmh: number, s = 1000): RoadCar =>
  new RoadCar(road, { lane: 'right', s, speed: kmh / 3.6 });

/** Lets time pass for the car alone, in seconds, or until something is so. Gives how long it took. */
function drive(
  car: RoadCar,
  seconds: number,
  { until, others = [] }: { until?: () => boolean; others?: readonly RoadDriver[] } = {},
): number {
  let time = 0;
  for (; time < seconds && until?.() !== true; time += 1 / 60) car.step(1 / 60, others, nobody);
  return time;
}

const kmhOf = ({ driver }: RoadCar): number => driver.speed * 3.6;

/** Somebody in the left lane, so many metres ahead of the car. */
const beside = ({ driver }: RoadCar, ahead: number): RoadDriver =>
  driverIn({ line: road.line, back: road.line }, left, {
    id: 'white-1',
    kind: 'car',
    s: driver.s + ahead,
    speed: driver.speed,
  });

describe('TC-APP-334 the pedals and the arrows (SWR-APP-441, SWR-APP-442)', () => {
  it('drives faster with the gas, and holds the speed at the limit', () => {
    const car = carAt(70);
    car.gas = true;
    const seconds = drive(car, 60, { until: () => kmhOf(car) > 108 });
    expect(seconds).toBeGreaterThan(4);
    expect(seconds).toBeLessThan(8);
    drive(car, 10);
    expect(kmhOf(car)).toBeGreaterThan(109);
    expect(kmhOf(car)).toBeLessThanOrEqual(110);
  });

  it('rolls on when no pedal is held, and slows down softly', () => {
    const car = carAt(110);
    drive(car, 4);
    expect(kmhOf(car)).toBeGreaterThan(90);
    expect(kmhOf(car)).toBeLessThan(100);
  });

  it('shows its brake lights when the brake is held, and not when it rolls', () => {
    for (const kmh of [30, 50, 80, 110]) {
      const car = carAt(kmh);
      drive(car, 1);
      expect([kmh, showsBrakes(car.driver)]).toEqual([kmh, false]);
      car.brake = true;
      drive(car, 0.3);
      expect([kmh, showsBrakes(car.driver)]).toEqual([kmh, true]);
      drive(car, 12);
      // It stands, with the foot on the brake.
      expect([kmh, showsBrakes(car.driver)]).toEqual([kmh, true]);
    }
  });

  it('brakes harder the longer the brake is held, and stands still', () => {
    const car = carAt(110);
    car.brake = true;
    drive(car, 0.3);
    const soft = car.driver.pull;
    drive(car, 1.2);
    expect(soft).toBeGreaterThan(-4);
    expect(car.driver.pull).toBeLessThan(-6);
    drive(car, 10);
    expect(car.driver.speed).toBe(0);
  });

  it('takes the brake before the gas, and rolls down to a lower limit without braking', () => {
    const both = carAt(110);
    [both.gas, both.brake] = [true, true];
    drive(both, 1);
    expect(both.driver.pull).toBeLessThan(-3);
    const fast = new RoadCar(road, { lane: 'off', s: 1970, speed: 90 / 3.6 });
    fast.gas = true;
    drive(fast, 1);
    expect(kmhOf(fast)).toBeLessThan(90);
    expect(fast.driver.pull).toBeGreaterThan(-1.5);
  });

  it('shows the arrow first, comes over in about three seconds and puts it out', () => {
    const car = carAt(100);
    car.tap('left', []);
    expect(car.driver.signal).toBe('left');
    drive(car, 1.1);
    expect(car.driver.d).toBe(0);
    const seconds = 1.1 + drive(car, 10, { until: () => car.driver.signal === 'straight' });
    expect(seconds).toBeGreaterThan(4);
    expect(seconds).toBeLessThan(5);
    expect(car.driver.lane).toBe(left);
    expect(car.driver.d).toBeCloseTo(left.middle(car.driver.s), 6);
  });

  it('stays in its lane when the same arrow is tapped again', () => {
    const car = carAt(100);
    car.tap('left', []);
    drive(car, 0.8);
    car.tap('left', []);
    drive(car, 3);
    expect(car.driver).toMatchObject({ lane: right, signal: 'straight', d: 0 });
  });

  it('turns back when it has only just begun to come over', () => {
    const car = carAt(100);
    car.tap('left', []);
    drive(car, 1.6);
    expect(car.driver.lane).toBe(left);
    car.tap('left', []);
    drive(car, 4);
    expect(car.driver.lane).toBe(right);
    expect(car.driver.d).toBeCloseTo(0, 6);
  });

  it('waits with the arrow on while somebody is beside it', () => {
    const car = carAt(100);
    const other = beside(car, 2);
    car.tap('left', [other]);
    drive(car, 2, { others: [other] });
    // The other one stands still in the test, so the car has passed it by now.
    expect(car.driver.lane).toBe(left);
    const slow = carAt(0);
    const stays = beside(slow, 2);
    slow.tap('left', [stays]);
    drive(slow, 5, { others: [stays] });
    expect(slow.waitsFor).toBe(stays);
    expect(slow.driver).toMatchObject({ lane: right, signal: 'left' });
  });

  it('puts out an arrow where no lane comes on that side', () => {
    const car = carAt(100, 700);
    car.tap('right', []);
    drive(car, 3);
    expect(car.driver.signal).toBe('right');
    drive(car, 2);
    expect(car.driver.signal).toBe('straight');
  });

  it('keeps the arrow on until the exit comes, and takes it as soon as there is a lane', () => {
    const car = carAt(100, 1500);
    car.tap('right', []);
    car.gas = true;
    drive(car, 20, { until: () => car.driver.lane !== right });
    expect(car.driver.lane.id).toBe('off');
    expect(car.driver.s).toBeLessThan(1730);
  });
});
