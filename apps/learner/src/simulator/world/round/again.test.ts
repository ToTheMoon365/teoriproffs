// Driving a place of the round again (EP-024), with learners who brake as
// people do: until what the car needs ends before the crossroads, or never.
import { describe, expect, test } from '@jest/globals';

import type { FilmStop } from '../../../driving/film/scene';

import { Again, needs, type AgainStop } from './again';
import { Track } from './track';

/** A straight road of 400 metres. The crossroads and the roundabout are 200 metres along it. */
const straight = Array.from({ length: 41 }, (_, i) => i * 10);
const track = new Track([
  {
    line: straight.flatMap((x) => [x, 0]),
    aside: straight.map(() => 1.5),
    from: 0,
    moments: [0, 0, 12, 33, 400, 12],
  },
]);
const place = { name: 'Storgatan', way: 0 } as const;
const crossing: Extract<FilmStop, { kind: 'couldNotStop' }> = {
  ...place,
  kind: 'couldNotStop',
  along: 185,
  speed: 46,
  needs: 27,
  waits: 'rightHand',
  sees: 16,
  from: 200,
  to: 200,
  calm: { speed: 20, needs: 8 },
  comes: [],
  on: [],
};
const ring: AgainStop = { ...crossing, along: 178, speed: 52, waits: 'ring', sees: 23, to: 230 };
const street: AgainStop = {
  ...place,
  kind: 'fast',
  along: 200,
  speed: 40,
  limit: 30,
  needs: 22,
  calm: { speed: 30, needs: 14 },
  still: 32,
};
const stopSign: AgainStop = { ...place, kind: 'rolled', along: 195, speed: 12, line: 200 };
const other = { meets: 42, long: 80 };

type Foot = (drive: Again) => boolean;
const never: Foot = () => false;
/** Brakes for as long as the car needs more than what is free, for somebody who drives first, and for the ball. */
const inTime: Foot = (drive) =>
  needs(drive.speed) > drive.free ||
  drive.state().now === 'waits' ||
  (drive.other !== undefined && drive.state().now === 'sees' && drive.speed < 4.5) ||
  (drive.ball !== undefined && drive.ball.seconds > 0.7);

function drives(
  stop: AgainStop,
  foot: Foot,
  { tries = 1, luck = 0.5 }: { tries?: number; luck?: number } = {},
) {
  const drive = new Again(stop, track, { tries, luck }, stop === stopSign ? undefined : other);
  const heard = new Set<string>();
  for (let at = 0; at < 40 && drive.state().end === undefined; at += 1 / 60) {
    drive.step(1 / 60, foot(drive));
    heard.add(drive.state().now);
  }
  return { end: drive.state().end, heard: [...heard], drive };
}

describe('TC-APP-442 a crossroads that the learner drives to again', () => {
  test('comes as fast as they did, and shows when what the car needs reaches into it', () => {
    const drive = new Again(crossing, track, { tries: 1, luck: 0 }, other);
    expect(Math.round(drive.speed * 3.6)).toBe(46);
    expect(needs(drive.speed)).toBeLessThan(drive.free);
    for (let at = 0; at < 4.4; at += 1 / 60) drive.step(1 / 60, false);
    expect(needs(drive.speed)).toBeGreaterThan(drive.free);
  });

  test.each([
    ['from the right', crossing],
    ['in a roundabout', ring],
  ])('lets whoever comes %s drive first when the car could stop', (_, stop) => {
    const { end, heard } = drives(stop, inTime);
    expect(end).toMatchObject({ kind: 'waited' });
    expect(heard).toEqual(['comes', 'sees', 'waits', 'free', 'over']);
  });

  test('stands still before whoever comes when nobody has braked, and never drives into them', () => {
    const { end, drive } = drives(crossing, never);
    expect(end).toEqual({ kind: 'late', speed: 46, needs: 27, room: 11 });
    const { car, other: theirs } = drive;
    for (let at = 0; at < 2; at += 1 / 60) drive.step(1 / 60, false);
    expect([drive.car, drive.other]).toEqual([car, theirs]);
  });

  test('says that it went well only because nobody came', () => {
    const nobody = { tries: 2, luck: 0.9 };
    expect(drives(crossing, never, nobody).end).toMatchObject({ kind: 'lucky', speed: 46 });
    expect(drives(crossing, inTime, nobody).end).toMatchObject({ kind: 'calm' });
  });

  test('has somebody there the first time, and then not every time', () => {
    const comes = [0.1, 0.5, 0.9].map((luck) =>
      [1, 2].map((tries) => {
        const { drive } = drives(crossing, inTime, { tries, luck });
        return drive.other !== undefined;
      }),
    );
    expect(comes).toEqual([
      [true, true],
      [true, true],
      [true, false],
    ]);
  });
});

describe('TC-APP-442 a street that was too fast', () => {
  test('lets the car stop before the ball at the limit, and says how soon the foot came', () => {
    const { end } = drives(street, inTime);
    expect(end).toMatchObject({ kind: 'stopped', reacted: 0.7 });
    expect(end).toHaveProperty('room', expect.any(Number));
  });

  test('does not at the speed that they had', () => {
    const late: Foot = ({ ball }) => ball !== undefined && ball.seconds > 0.7;
    expect(drives(street, late).end).toMatchObject({ kind: 'hit', speed: 40 });
  });

  test('has the ball at another place each time', () => {
    const places = [0, 0.5, 1].map((luck) => drives(street, never, { luck }).drive.ball?.at);
    expect(new Set(places).size).toBe(3);
  });
});

describe('TC-APP-442 a stop sign', () => {
  test('asks for wheels that stand still at the line', () => {
    const toLine: Foot = (drive) => {
      const away = drive.sign - 0.8 - drive.front;
      return drive.state().now !== 'free' && drive.speed ** 2 / 9 > away - 1.5;
    };
    expect(drives(stopSign, toLine)).toMatchObject({
      end: { kind: 'stood' },
      heard: ['comes', 'free', 'over'],
    });
    const rolls: Foot = ({ speed }) => speed > 2;
    expect(drives(stopSign, rolls).end).toMatchObject({ kind: 'rolled' });
  });
});
