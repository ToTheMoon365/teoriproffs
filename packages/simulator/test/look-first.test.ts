// The learner's own drive on a motorway: a tap on an arrow is a wish to come
// over. They look round first, then the arrow comes on, and then the car goes
// (SWR-APP-481, D-225).
import { describe, expect, it } from 'vitest';

import { motorwayEvents, RoadDrive, triedOnRoad, type Help } from '../src/index.ts';
import { must } from './must.ts';

const looksFor = 2.6;
/** A step of the engine, in seconds. */
const step = 1 / 60;

/** A drive on to a motorway with the foot on the gas. */
function drivesOn(looks = looksFor) {
  const drive = new RoadDrive('on', { seed: must(triedOnRoad('on')[0]), help: 1, looksFor: looks });
  drive.press(true);
  /** Whether the lamps blink, which everyone sees. */
  const arrow = () => must(drive.now().moments[0]).signal;
  return { drive, arrow };
}

describe('the look before the arrow', () => {
  it('TC-APP-368 comes between the tap and the arrow, and the car comes over after that', () => {
    const { drive, arrow } = drivesOn();
    const own = must(drive.movers[0]);
    drive.tap('left');
    // The button shows at once where the learner wants to go.
    expect(drive.signal).toBe('left');
    let last = 0;
    let looked = 0;
    while (drive.looks !== undefined) {
      const { side, part } = drive.looks;
      expect(side).toBe('left');
      expect(part).toBeGreaterThanOrEqual(last);
      expect(own.signal).toBe('straight');
      last = part;
      drive.step(step);
      looked += step;
    }
    expect(looked).toBeCloseTo(looksFor, 1);
    expect(last).toBeGreaterThan(0.95);
    drive.step(step);
    expect(arrow()).toBe('left');
    expect(drive.signal).toBe('left');
    let shown = 0;
    while (own.change === undefined && shown < 20) {
      drive.step(step);
      shown += step;
    }
    expect(shown).toBeGreaterThan(1.1);
    expect(shown).toBeLessThan(20);
  });

  it('TC-APP-368 ends without an arrow when the learner taps the same one once more', () => {
    const { drive, arrow } = drivesOn();
    drive.tap('left');
    drive.step(1);
    drive.tap('left');
    expect(drive.signal).toBe('straight');
    expect(drive.looks).toBeUndefined();
    drive.step(3);
    expect(arrow()).toBe('straight');
    // The other one begins from the start.
    drive.tap('left');
    drive.step(1);
    drive.tap('right');
    expect(must(drive.looks)).toMatchObject({ side: 'right', part: 0 });
  });

  it('TC-APP-422 does not come when the learner sees the car from outside', () => {
    const { drive, arrow } = drivesOn();
    drive.tap('left', true);
    expect(drive.looks).toBeUndefined();
    drive.step(step);
    drive.step(step);
    expect(arrow()).toBe('left');
    // The same arrow once more turns it off there too.
    drive.tap('left', true);
    drive.step(step);
    drive.step(step);
    expect(arrow()).toBe('straight');
    expect(drive.signal).toBe('straight');
  });

  it('TC-APP-422 knows who is in the blind spot on the side of the arrow, and of nobody else', () => {
    let [there, elsewhere] = [0, 0];
    for (const event of motorwayEvents) {
      for (const seed of triedOnRoad(event).slice(0, 4)) {
        const drive = new RoadDrive(event, { seed, help: 0 });
        const [own, ...others] = drive.movers;
        const { s, d, size } = must(own);
        expect(drive.unseen).toBeUndefined();
        drive.tap('left', true);
        const near = others.filter((other) => {
          const nose = other.s + other.size.front;
          return other.d - d > 2 && other.d - d < 5.2 && nose < s && nose > s - size.rear - 4;
        });
        expect(drive.unseen).toBe(near[0]?.id);
        if (near.length > 0) there += 1;
        else elsewhere += 1;
      }
    }
    expect(there).toBeGreaterThan(0);
    expect(elsewhere).toBeGreaterThan(0);
  });

  it('TC-APP-368 is not there where nobody looks round, as in the list', () => {
    const { drive, arrow } = drivesOn(0);
    drive.tap('left');
    drive.step(step);
    drive.step(step);
    expect(drive.looks).toBeUndefined();
    expect(arrow()).toBe('left');
  });

  it.each(motorwayEvents)('TC-APP-368 gives a good driver no remark in %s', (event) => {
    for (const seed of triedOnRoad(event)) {
      const drive = new RoadDrive(event, { seed, help: 1, looksFor });
      drive.letDrive({});
      while (drive.ended === undefined && drive.seconds < 60) drive.step(step);
      expect(drive.ended).toBe('out');
      expect(drive.judge().filter(({ grade }) => grade !== 'good')).toEqual([]);
    }
  });

  it.each([1, 2] as const)(
    'TC-APP-368 lets the teacher with help %s say it so early that there is time for it',
    (help: Help) => {
      const sides = { signalLeft: 'left', signalRight: 'right', backRight: 'right' } as const;
      for (const event of ['on', 'off', 'pass'] as const) {
        const drive = new RoadDrive(event, { seed: must(triedOnRoad(event)[0]), help, looksFor });
        // Somebody has the foot on the pedals, and taps half a second after the teacher has asked.
        drive.letDrive({ keepsLane: true });
        let since = 0;
        while (drive.ended === undefined && drive.seconds < 60) {
          drive.step(step);
          const { says } = drive.line;
          const side = says in sides ? sides[says as keyof typeof sides] : undefined;
          since = side !== undefined && drive.signal === 'straight' ? since + step : 0;
          if (side !== undefined && since > 0.5) drive.tap(side);
        }
        expect(drive.ended).toBe('out');
        expect(drive.judge().filter(({ grade }) => grade === 'miss')).toEqual([]);
      }
    },
  );
});
