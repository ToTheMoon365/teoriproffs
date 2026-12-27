// How people walk: a foot stands still on the ground while the body goes over it
// (SWR-APP-486), and nobody's leg is longer than it is.
import { describe, expect, it } from '@jest/globals';
import type { Vector3 } from 'three';

import { footAt, Gait, stride } from './gait';

/** The legs of a grown-up of 1.70 m, as the kit makes them, in metres. */
const leg = 0.8207;
const [hip, middle] = [0.086, 0.905];

/** The spot under the tips of the toes, and the one under the heel, from the ankle. */
const spots = ({ ahead, high, heel, toes }: ReturnType<typeof footAt>) => {
  const [c, s] = [Math.cos(heel), Math.sin(heel)];
  const ball = { ahead: ahead + 0.105 * c - 0.065 * s, high: high - 0.105 * s - 0.065 * c };
  return {
    heel: { ahead: ahead - 0.055 * c - 0.085 * s, high: high + 0.055 * s - 0.085 * c },
    ball,
    tips: { ahead: ball.ahead + 0.07 * Math.cos(toes), high: ball.high - 0.07 * Math.sin(toes) },
  };
};
const parts = Array.from({ length: 200 }, (_, index) => index / 200);

describe('TC-APP-387 the steps of those who walk', () => {
  it('keeps a foot still on the ground from its heel to its toes', () => {
    for (const part of parts.filter((one) => one < 0.6)) {
      const { heel, ball, tips } = spots(footAt(part));
      const [on, from] = part < 0.08 ? [heel, -0.055] : [tips, 0.175];
      // Where that spot is on the ground, when the body has come so far.
      expect(on.ahead + stride * part).toBeCloseTo(0.325 + from, 5);
      expect(on.high).toBeCloseTo(part < 0.08 ? 0 : 0.02, 5);
      expect(Math.min(heel.high, ball.high - 0.02, tips.high - 0.02)).toBeGreaterThan(-1e-6);
    }
  });

  it('takes the foot ahead through the air without a jerk, over the ground', () => {
    for (const part of parts.filter((one) => one >= 0.6)) {
      const { heel, ball, tips } = spots(footAt(part));
      const clear = part > 0.66 && part < 0.93 ? 0.008 : 0;
      for (const { high } of [heel, ball, tips]) expect(high).toBeGreaterThan(clear);
    }
    parts.forEach((part, index) => {
      const [now, next] = [footAt(part), footAt(parts[(index + 1) % parts.length]!)];
      expect(Math.abs(next.ahead - now.ahead)).toBeLessThan(0.03);
      expect(Math.abs(next.high - now.high)).toBeLessThan(0.02);
      expect(Math.abs(next.heel - now.heel)).toBeLessThan(0.11);
    });
  });

  it('never needs a leg that is longer than it is, and bends the knee as people do', () => {
    const gait = new Gait({ k: 1 });
    /** How much the left knee is bent, in degrees. */
    const knee = (at: number, speed: number): number => {
      const { hips, pelvis, feet } = gait.set({ at, speed, head: 0 });
      const joint = {
        x: hips.x - hip * Math.sin(pelvis[0]),
        y: hips.y + hip,
        z: hips.z + hip * Math.sin(pelvis[2]),
      };
      const foot: Vector3 = feet[0];
      const far = Math.hypot(foot.x - joint.x, foot.y - joint.y, foot.z - joint.z);
      expect(far).toBeLessThan(leg * 1.002);
      return (2 * Math.acos(Math.min(1, far / leg)) * 180) / Math.PI;
    };
    const bends = parts.map((part) => knee((part - 0.1) * stride, 1.4));
    const most = Math.max(...bends);
    expect(most).toBeGreaterThan(50);
    expect(most).toBeLessThan(75);
    // It is most bent while the foot is in the air, and nearly straight when the heel lands.
    expect(parts[bends.indexOf(most)]).toBeGreaterThan(0.62);
    expect(parts[bends.indexOf(most)]).toBeLessThan(0.85);
    expect(bends[0]).toBeLessThan(20);
    expect(middle).toBeGreaterThan(leg);
  });

  it('swings each arm with the leg of the other side, and stands at rest without a swing', () => {
    const gait = new Gait({ k: 1 });
    const swing = (at: number, speed: number, side: 0 | 1): number => {
      const arm = gait.set({ at, speed, head: 0 }).arms[side];
      return 'swing' in arm ? arm.swing : NaN;
    };
    // The heel of the left foot lands: the left arm is behind, and the right one ahead.
    expect(swing(-0.1 * stride, 1.4, 0)).toBeLessThan(-0.2);
    expect(swing(-0.1 * stride, 1.4, 1)).toBeGreaterThan(0.1);
    expect(swing(0.4 * stride, 1.4, 0)).toBeGreaterThan(0.1);
    for (const side of [0, 1] as const) expect(Math.abs(swing(0.7, 0, side))).toBeLessThan(0.05);
  });

  it('stands with both feet flat, on one leg more than on the other', () => {
    const { feet, heels, toes, hips } = new Gait({ k: 0.7, rests: -1 }).set({
      at: 3,
      speed: 0,
      head: 0.4,
    });
    expect([...heels, ...toes].map(Math.abs)).toEqual([0, 0, 0, 0]);
    for (const foot of feet) expect(foot.z).toBeCloseTo(0.085 * 0.7, 6);
    expect(hips.y).toBeLessThan(0);
  });
});
