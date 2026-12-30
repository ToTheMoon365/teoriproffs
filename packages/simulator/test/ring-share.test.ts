// How often the engine is right about the lane in a roundabout (EP-024), over
// many made-up drives, each with a driver who does not hold the middle of the
// lane and a phone that is as wrong as a real one (tools/roads/README.md).
import { describe, expect, it } from 'vitest';

import { followDrive, judgeDrive } from '../src/route/index.ts';
import { must } from './must.ts';
import { passOf, ringTown, type Lanes, type Turn } from './ring-passes.ts';
import { numbers } from './town.ts';

/** How many of a hundred take the left lane before it, by where they are going, as a share. */
const takesLeft: Readonly<Record<Turn, number>> = {
  ...{ right: 0.03, straight: 0.25, left: 0.85, back: 0.95 },
};

/** Somebody who drives through it in the lanes that most people take, but not always. */
function driven(seed: number) {
  const random = numbers(seed);
  const between = (low: number, high: number) => low + random() * (high - low);
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const left = (share: number) => (random() < share ? 2 : 1);
  const turn = must((['right', 'straight', 'left', 'back'] as const)[Math.floor(random() * 3.4)]);
  const near = left(takesLeft[turn]);
  const ring = left(near === 2 ? 0.96 : 0.05);
  const lanes: Lanes = {
    ...{ near, ring },
    far: left(near === 2 ? 0.4 : 0.07),
    out: left(ring === 2 ? 0.65 : 0.07),
  };
  // The error of the phone to each side: where it begins, what walks slowly, and what soon passes.
  const errors = [0, 1].map(() => {
    let [slow, soon] = [2 * normal(), 0];
    return Array.from({ length: 200 }, () => {
      slow += 0.18 * normal();
      soon = 0.9 * soon + 0.12 * normal();
      return slow + soon + 0.11 * normal();
    });
  });
  const [east, north] = [must(errors[0]), must(errors[1])];
  const pass = passOf(
    turn,
    lanes,
    {
      drives: {
        ...{ far: 0.35 * normal(), near: 0.35 * normal() },
        ...{ ring: 0.4 * normal(), out: 0.35 * normal() },
      },
      place: (at) => [must(east[at]), must(north[at])],
      speed: () => 0.15 * normal(),
      heading: normal,
      late: between(0.1, 0.9),
      zero: random() < 0.5 ? between(-0.03, 0.03) : undefined,
    },
    {
      ...{ kmh: between(36, 52), around: between(17, 27) },
      waits: random() < 0.4 ? between(1, 9) : 0,
    },
  );
  return { lanes, pass };
}

describe('TC-APP-470 the share of the lanes in a roundabout that are right', () => {
  it('is at least 9 of 10 of those that the phone settles, and it settles most of them', () => {
    let [all, sure, right, overs, wrongOvers] = [0, 0, 0, 0, 0];
    for (let seed = 1; seed <= 200; seed += 1) {
      const { lanes, pass } = driven(seed);
      const { places } = judgeDrive(ringTown, followDrive(ringTown, pass.fixes, pass.felt));
      const ring = places.find(({ kind }) => kind === 'ring');
      const took = must(ring?.kind === 'ring' ? ring.took : undefined);
      all += 1;
      if (took.over !== undefined) {
        overs += 1;
        if (lanes.far === lanes.near) wrongOvers += 1;
      }
      if (took.by !== 'phone') continue;
      sure += 1;
      if (took.lane === (lanes.ring === 2 ? 'inner' : 'outer')) right += 1;
    }
    expect(sure / all).toBeGreaterThan(0.7);
    expect(right / sure).toBeGreaterThanOrEqual(0.9);
    // Where it says that they changed lanes before it, they did.
    expect(overs).toBeGreaterThan(20);
    expect(wrongOvers / overs).toBeLessThanOrEqual(0.05);
  });
});
