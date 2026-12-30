// What the app says of a whole drive (EP-024): how much of it was in a town, how
// fast they drove, and how it went area by area. The roads are drawn by hand,
// so that the right answer is known.
import { describe, expect, it } from 'vitest';

import { paceOf, readDrive, type Fix, type Roads, type Signs } from '../src/route/index.ts';

import { must } from './must.ts';
import { townOf, tripOf } from './town.ts';

const metres = (lengths: readonly { readonly length: number }[]) =>
  Math.round(lengths.reduce((sum, { length }) => sum + length, 0));
const areasOf = (roads: Roads, fixes: readonly Fix[], signs?: Signs) =>
  readDrive(roads, fixes, signs).areas.map(({ area, all, well }) => [
    area,
    Math.round(well),
    Math.round(all),
  ]);

/** The two in the car have seen that no sign stands at any crossroads. */
const noSign: Signs = () => false;

/** Slows down calmly to a speed at a place of the way, and keeps it for a while. */
const slows = (kmh: number, to: number, at: number) => (along: number) => {
  if (along < at - 70 || along > at + 40) return kmh;
  return Math.max(to, kmh - ((along - at + 70) / 70) * (kmh - to));
};

describe('TC-APP-451 where a drive went', () => {
  const roads = townOf({
    spots: {
      home: [0, 0],
      edge: [1200, 0],
      sign: [1500, 0],
      ramp: [3700, 0],
      joins: [3900, 0],
      leaves: [6900, 0],
      out: [7100, 0],
      bare: [7800, 0],
      end: [9000, 0],
    },
    streets: [
      { name: 'Storgatan', through: ['home', 'edge'], limit: 50, is: ['town'] },
      // The town ends where its limit does, although the last houses stand further in.
      { name: 'Storgatan', through: ['edge', 'sign'], limit: 50 },
      { name: 'Landsvägen', through: ['sign', 'ramp'], limit: 80, kind: 'secondary' },
      { name: '', through: ['ramp', 'joins'], limit: 80, kind: 'motorwayLink', is: ['oneWay'] },
      { name: '', through: ['joins', 'leaves'], limit: 110, kind: 'motorway', is: ['oneWay'] },
      { name: '', through: ['leaves', 'out'], limit: 60, kind: 'motorwayLink', is: ['oneWay'] },
      // A great street of the town without a house beside it.
      { name: 'Ringvägen', through: ['out', 'bare'], limit: 60, kind: 'primary' },
      { name: 'Ringvägen', through: ['bare', 'end'], limit: 50, kind: 'primary', is: ['town'] },
    ],
  });
  const fixes = tripOf(
    [
      [0, 0],
      [9000, 0],
    ],
    { kmh: 50 },
  );

  it('is in a town, on country roads and on a motorway, in the order they drove', () => {
    const { parts } = readDrive(roads, fixes);
    expect(parts.map(({ ground }) => ground)).toEqual(['town', 'country', 'motorway', 'town']);
    const lengths = parts.map(({ length }) => Math.round(length / 100));
    expect(lengths).toEqual([15, 22, 34, 19]);
    // Nothing of the drive is lost between two parts.
    expect(metres(parts) / 9000).toBeCloseTo(1, 1);
    expect(parts.reduce((sum, { lasted }) => sum + lasted, 0)).toBe(must(fixes.at(-1)).at);
  });

  it('is on a country road outside the built-up areas of the register, whatever the limit', () => {
    const on = (limit: number, isTown: boolean) =>
      readDrive(
        townOf({
          spots: { from: [0, 0], to: [3000, 0] },
          streets: [
            {
              ...{ name: 'Storgatan', through: ['from', 'to'], limit, kind: 'primary' },
              is: isTown ? ['town', 'mainRoad'] : ['mainRoad'],
            },
          ],
          knowsTowns: true,
        }),
        tripOf(
          [
            [0, 0],
            [3000, 0],
          ],
          { kmh: 50 },
        ),
      ).parts.map(({ ground }) => ground);
    expect([on(50, false), on(70, false)]).toEqual([['country'], ['country']]);
    expect([on(50, true), on(70, true)]).toEqual([['town'], ['town']]);
  });

  it('has the speed next to the limit, and nothing where the phone was silent', () => {
    const { ways } = readDrive(
      roads,
      fixes.filter(({ at }) => at < 100 || at > 200),
    );
    const lasted = must(fixes.at(-1)).at;
    const slices = paceOf(roads, ways, { from: 0, lasted }, 20);
    expect(slices).toHaveLength(20);
    expect(must(slices[0])).toMatchObject({ limit: 50, over: false, way: 0 });
    expect(must(slices[0]).speed).toBeCloseTo(50);
    expect(slices[4]).toBeUndefined();
    expect(must(slices[12]).limit).toBe(110);
  });
});

describe('TC-APP-451 a car park', () => {
  const roads = townOf({
    spots: { a: [0, 0], b: [400, 0], c: [800, 0], up: [400, 300], down: [400, -300] },
    streets: [
      { name: 'Storgatan', through: ['a', 'b', 'c'] },
      { name: 'Skolgatan', through: ['down', 'b', 'up'] },
    ],
    parks: [[430, 40]],
  });
  /** To the car park, some laps between its cars, and on along the same street. */
  const drive = (laps: number): readonly Fix[] => {
    const lap = [
      [450, 25],
      [410, 25],
      [410, 55],
      [450, 55],
    ] as const;
    const parts = [
      tripOf(
        [
          [0, 0],
          [440, 0],
        ],
        { kmh: 30 },
      ),
      tripOf(Array.from({ length: laps }, () => lap).flat(), { kmh: 9 }),
      tripOf(
        [
          [450, 0],
          [800, 0],
        ],
        { kmh: 30 },
      ),
    ];
    return parts.flat().map((fix, at) => ({ ...fix, at }));
  };

  it('is one visit, and the streets beside it are not met again and again', () => {
    const { places, parts, stays } = readDrive(roads, drive(6));
    expect(stays).toHaveLength(1);
    expect(places.map((place) => place.kind)).toEqual(['crossroads', 'park']);
    expect(must(places[1])).toMatchObject({ kind: 'park', way: 0 });
    expect(parts.map(({ ground }) => ground)).toEqual(['town', 'yard', 'town']);
    // Six laps of 140 metres.
    expect(must(parts[1]).length).toBeGreaterThan(650);
  });

  it('is nothing that a car in a queue drives about in', () => {
    const queue = tripOf(
      [
        [0, 0],
        [300, 0],
      ],
      { kmh: 8, waits: { 40: 20, 90: 25, 140: 20, 200: 30 } },
    );
    expect(readDrive(roads, queue).stays).toEqual([]);
  });
});

describe('TC-APP-450 how it went', () => {
  const roads = townOf({
    spots: {
      a: [0, 0],
      first: [300, 0],
      second: [700, 0],
      b: [1100, 0],
      right1: [300, -200],
      right2: [700, -200],
    },
    streets: [
      { name: 'Storgatan', through: ['a', 'first', 'second', 'b'], limit: 40 },
      { name: 'Skolgatan', through: ['right1', 'first'] },
      { name: 'Bygatan', through: ['right2', 'second'] },
    ],
  });
  const way = [
    [0, 0],
    [1100, 0],
  ] as const;

  it('counts what went well, and has a notice for each that did not', () => {
    // Slowly to the first street from the right, and at full speed past the second.
    const fixes = tripOf(way, { kmh: slows(38, 22, 280) });
    expect(areasOf(roads, fixes, noSign)).toEqual([
      ['speed', 108, 108],
      ['rightHand', 1, 2],
      ['braking', 1, 1],
    ]);
    const [, rightHand] = readDrive(roads, fixes, noSign).areas;
    expect(must(rightHand).notices).toEqual([
      expect.objectContaining({ kind: 'couldNotStop', name: 'Storgatan', speed: 38 }),
    ]);
  });

  it('asks about a sign that the map lacks, and claims nothing before the answer', () => {
    const fixes = tripOf(way, { kmh: slows(38, 22, 280) });
    const drive = readDrive(roads, fixes);
    expect(drive.notices).toEqual([]);
    expect(drive.areas.map(({ area }) => area)).toEqual(['speed', 'braking']);
    const [asked, ...others] = drive.asks;
    expect(others).toEqual([]);
    expect(asked).toMatchObject({ kind: 'couldNotStop', speed: 38, place: { rule: 'noSign' } });
    // They saw a sign at the second street, and have not said anything of the first.
    const second = must(asked);
    const saw: Signs = ({ x, y }) =>
      Math.hypot(x - second.place.x, y - second.place.y) < 60 ? true : undefined;
    const { asks, notices, places } = readDrive(roads, fixes, saw);
    expect([asks, notices]).toEqual([[], []]);
    expect(places.flatMap((place) => (place.kind === 'crossroads' ? [place.rule] : []))).toEqual([
      'noSign',
      'signed',
    ]);
  });

  it('counts the seconds over the limit, and not the time at a red light', () => {
    const fast = (along: number) => (along > 400 && along < 700 ? 52 : 38);
    const drive = tripOf(way, { kmh: fast, waits: { 250: 60 } });
    const [speed] = readDrive(roads, drive).areas;
    const { all, well } = must(speed);
    expect(all).toBeLessThan(105);
    expect(all - well).toBeGreaterThan(17);
    expect(all - well).toBeLessThan(23);
  });

  it('takes a speed that jumps for a second for an error of the phone, and no hard brake', () => {
    const drive = tripOf(way, { kmh: 38 }).map((fix) =>
      fix.at === 30 ? { ...fix, speed: 0.4 } : fix,
    );
    const { areas, notices } = readDrive(roads, drive, noSign);
    expect(notices.map(({ kind }) => kind)).toEqual(['couldNotStop', 'couldNotStop']);
    expect(areas.map(({ area }) => area)).toEqual(['speed', 'rightHand']);
  });

  it('has the speed on to a motorway, and says when it was far under that of the others', () => {
    const fast = townOf({
      spots: { a: [0, 0], ramp: [300, -20], joins: [600, 0], from: [0, 40], b: [2000, 0] },
      streets: [
        {
          name: '',
          through: ['a', 'ramp', 'joins'],
          kind: 'motorwayLink',
          limit: 80,
          is: ['oneWay'],
        },
        { name: '', through: ['from', 'joins', 'b'], kind: 'motorway', limit: 110, is: ['oneWay'] },
      ],
    });
    /** Joins at a speed, and drives on at another 300 metres later. */
    const joins = (kmh: number, later = kmh) =>
      readDrive(
        fast,
        tripOf(
          [
            [0, 0],
            [300, -20],
            [600, 0],
            [2000, 0],
          ],
          { kmh: (along) => Math.min(50 + along / 20, along < 900 ? kmh : later) },
        ),
      );
    expect(joins(100).notices).toEqual([]);
    expect(joins(100).areas.map(({ area, well }) => [area, Math.round(well)])).toContainEqual([
      'joins',
      1,
    ]);
    expect(joins(62, 105).notices).toEqual([
      expect.objectContaining({ kind: 'joinedSlowly', speed: 62, limit: 110 }),
    ]);
    // Whoever stays so slow may have a slow car ahead, so the app says nothing.
    expect(joins(62)).toMatchObject({ notices: [] });
  });
});

describe('TC-APP-450 a roundabout', () => {
  const ring = { south: [0, -14], east: [14, 0], north: [0, 14] } as const;
  const roads = townOf({
    spots: { ...ring, west: [-14, 0], farSouth: [0, -400], farNorth: [0, 400] },
    streets: [
      { name: '', through: ['south', 'east', 'north', 'west', 'south'], is: ['oneWay', 'ring'] },
      { name: 'Storgatan', through: ['farSouth', 'south'], limit: 60 },
      { name: 'Storgatan', through: ['farNorth', 'north'], limit: 60 },
    ],
  });
  const way = [[0, -400], ring.south, ring.east, ring.north, [0, 400]] as const;

  it('needs a speed from which the car can stop for somebody in it', () => {
    /** Comes to the edge of it, 386 metres away, at a speed, and drives around at 24 km/h. */
    const comes = (kmh: number) => (along: number) =>
      along > 392 && along < 460 ? 24 : slows(58, kmh, 370)(along);
    const { notices } = readDrive(roads, tripOf(way, { kmh: comes(48) }));
    expect(notices).toContainEqual(
      expect.objectContaining({ kind: 'couldNotStop', name: 'Storgatan' }),
    );
    expect(readDrive(roads, tripOf(way, { kmh: comes(30) })).notices).toEqual([]);
  });

  it('is not where the car was when nobody can drive around it so fast', () => {
    // The phone is some metres wrong, and the car went over it or beside it.
    const { notices, places } = readDrive(roads, tripOf(way, { kmh: 58 }));
    expect(notices).toEqual([]);
    expect(places.filter(({ kind }) => kind === 'ring')).toEqual([]);
  });

  it('may be a point on the map, with the exits counted from its arms', () => {
    const small = townOf({
      spots: {
        middle: [0, 0],
        south: [0, -300],
        east: [300, 0],
        north: [0, 300],
        west: [-300, 0],
      },
      streets: [
        { name: 'Storgatan', through: ['south', 'middle', 'north'] },
        { name: 'Skolgatan', through: ['west', 'middle', 'east'] },
      ],
      marks: { middle: ['smallRing'] },
    });
    const exits = (to: readonly [number, number]) =>
      readDrive(small, tripOf([[0, -300], [0, 0], to], { kmh: 20 })).places.map((place) =>
        place.kind === 'ring' ? place.exit : place.kind,
      );
    expect([exits([300, 0]), exits([0, 300]), exits([-300, 0])]).toEqual([[1], [2], [3]]);
  });
});

describe('TC-APP-449 what stands along the road', () => {
  it('is a hump, and a bus stop only on the side of the learner', () => {
    const roads = townOf({
      spots: { a: [0, 0], hump: [200, 0], mine: [400, 0], theirs: [600, 0], b: [800, 0] },
      streets: [{ name: 'Storgatan', through: ['a', 'hump', 'mine', 'theirs', 'b'] }],
      marks: { hump: ['hump'], mine: ['busStopWith'], theirs: ['busStopAgainst'] },
    });
    const { places } = readDrive(
      roads,
      tripOf([
        [0, 0],
        [800, 0],
      ]),
    );
    expect(places.map(({ kind, from }) => [kind, Math.round(from)])).toEqual([
      ['hump', 200],
      ['busStop', 400],
    ]);
  });
});
