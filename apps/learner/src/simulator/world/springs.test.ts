// The movement is the same on every phone, whatever pictures it draws (SWR-APP-357).
import { describe, expect, test } from '@jest/globals';

import { Glide, Spring } from './springs';

/** Goes on for so many seconds with so many pictures in each. */
const goes = (seconds: number, pictures: number, step: (seconds: number) => void): void => {
  for (let count = 0; count < seconds * pictures; count += 1) step(1 / pictures);
};

describe('what a spring pulls', () => {
  test.each([1, 0.89, 0.36])(
    'is at the same place after 30 and after 120 pictures (%s)',
    (damped) => {
      const [few, many] = [new Spring(8, damped), new Spring(8, damped)];
      goes(0.5, 30, (seconds) => few.step(seconds, 2));
      goes(0.5, 120, (seconds) => many.step(seconds, 2));
      expect(few.at).toBeCloseTo(many.at, 9);
      expect(few.speed).toBeCloseTo(many.speed, 9);
    },
  );

  test('comes to rest there, and goes too far on its way only when it is not damped', () => {
    const [soft, stiff] = [new Spring(8, 0.36), new Spring(8)];
    let [softMost, stiffMost] = [0, 0];
    goes(3, 60, (seconds) => {
      softMost = Math.max(softMost, soft.step(seconds, 1));
      stiffMost = Math.max(stiffMost, stiff.step(seconds, 1));
    });
    expect(softMost).toBeGreaterThan(1.2);
    expect(stiffMost).toBeLessThanOrEqual(1);
    expect(soft.at).toBeCloseTo(1, 3);
    expect(stiff.at).toBeCloseTo(1, 3);
  });
});

describe('what follows a place that moves', () => {
  const pace = 20;
  /** How far behind it is after two seconds with so many pictures in each. */
  const behind = (pictures: number): number => {
    const spring = new Spring(12);
    let time = 0;
    goes(2, pictures, (seconds) => {
      time += seconds;
      spring.follow(seconds, pace * time);
    });
    return pace * time - spring.at;
  };

  test('comes as far behind after 30 pictures in a second as after 120', () => {
    expect(behind(30)).toBeCloseTo(behind(120), 6);
    expect(behind(60)).toBeCloseTo((2 * pace) / 12, 6);
  });

  test('does not jerk when the phone leaves a picture out', () => {
    const spring = new Spring(12);
    let time = 0;
    const moved = [1, 1, 1, 1, 1, 1, 2, 1, 1, 3, 1].map((pictures, index) => {
      const seconds = index === 0 ? 2 : pictures / 60;
      const before = spring.at;
      time += seconds;
      spring.follow(seconds, pace * time);
      return (spring.at - before) / seconds;
    });
    for (const speed of moved.slice(1)) expect(speed).toBeCloseTo(pace, 6);
  });
});

describe('what is left of a flight', () => {
  const flight = (left = 30): Glide => {
    const way = new Glide();
    way.turn(left, 0);
    return way;
  };

  test('is the same after 30 and after 120 pictures', () => {
    const [few, many] = [flight(), flight()];
    goes(0.6, 30, (seconds) => few.step(seconds));
    goes(0.6, 120, (seconds) => many.step(seconds));
    expect(few.left).toBeCloseTo(many.left, 9);
    expect(few.speed).toBeCloseTo(many.speed, 8);
  });

  test('gets shorter all the time, half of it in half a second and nearly all in a second and a half', () => {
    const way = flight();
    let before = way.left;
    goes(1.5, 60, (seconds) => {
      const now = way.step(seconds);
      expect(now).toBeLessThan(before);
      before = now;
    });
    expect(way.left).toBeLessThan(30 * 0.01);
    const half = flight();
    goes(0.525, 40, (seconds) => half.step(seconds));
    expect(half.left / 30).toBeCloseTo(0.5, 1);
  });

  test('keeps its speed when the place changes halfway', () => {
    const way = flight();
    goes(0.4, 60, (seconds) => way.step(seconds));
    const { speed } = way;
    way.turn(way.left - 50, speed);
    way.step(1 / 1000);
    expect(way.speed).toBeCloseTo(speed, 0);
    goes(3, 60, (seconds) => way.step(seconds));
    expect(way.left).toBeCloseTo(0, 3);
  });
});
