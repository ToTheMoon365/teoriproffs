// The app says only what it is sure of (EP-024). Whoever waits at a red light,
// creeps along in a queue or is a little over the limit for a second drives as
// everybody does, and hears nothing of it.
import { describe, expect, it } from 'vitest';

import { readDrive, type Place, type Roads } from '../src/route/index.ts';

import { must } from './must.ts';
import { townOf, tripOf } from './town.ts';

type Spot = readonly [x: number, y: number];
type Kmh = number | ((along: number) => number);

const street = (limit = 50) =>
  townOf({
    spots: { a: [0, 0], b: [900, 0] },
    streets: [{ name: 'Storgatan', through: ['a', 'b'], limit }],
  });
const drive = (roads: Roads, through: readonly Spot[], kmh: Kmh, waits = {}) =>
  readDrive(roads, tripOf(through, { kmh, waits }));
const ahead: readonly Spot[] = [
  [0, 0],
  [900, 0],
];
/** A speed that goes evenly from one place of the way to the next, as a foot does it: metres and km/h. */
const evenly =
  (...marks: readonly (readonly [along: number, kmh: number])[]) =>
  (along: number) => {
    const next = marks.findIndex(([at]) => at >= along);
    const [to, from] = [marks[next] ?? must(marks.at(-1)), marks[next - 1]];
    if (from === undefined || next < 0) return to[1];
    return from[1] + ((along - from[0]) / (to[0] - from[0])) * (to[1] - from[1]);
  };
const only = <Kind extends Place['kind']>(places: readonly Place[], kind: Kind) =>
  places.filter((place): place is Extract<Place, { kind: Kind }> => place.kind === kind);

describe('TC-APP-450 the speed', () => {
  it('may be over the limit for less than 15 seconds, and a little over it for longer', () => {
    const roads = street();
    const forMetres = (metres: number, kmh: number) => (along: number) =>
      along > 300 && along < 300 + metres ? kmh : 48;
    const drives = (metres: number, kmh: number) => drive(roads, ahead, forMetres(metres, kmh));
    for (const { notices, areas } of [drives(18, 62), drives(210, 63), drives(400, 54)]) {
      expect(notices).toEqual([]);
      // What the app leaves alone does not count in the figure either.
      const speed = must(areas.find(({ area }) => area === 'speed'));
      expect(speed.well).toBe(speed.all);
    }
    const [notice] = drives(400, 63).notices;
    expect(notice).toMatchObject({ kind: 'fast', speed: 63, limit: 50 });
    expect(notice?.kind === 'fast' && notice.lasted).toBeGreaterThan(20);
    expect(notice?.kind === 'fast' && notice.lasted).toBeLessThan(26);
  });

  it('is judged one time after another, and two short ones are not a long one', () => {
    const roads = street();
    const twice = (along: number) =>
      (along > 150 && along < 330) || (along > 450 && along < 630) ? 62 : 47;
    expect(drive(roads, ahead, twice).notices).toEqual([]);
  });

  it('is not judged near a new limit, because nobody slows down in a second', () => {
    const roads = townOf({
      spots: { a: [0, 0], sign: [450, 0], b: [900, 0] },
      streets: [
        { name: 'Landsvägen', through: ['a', 'sign'], limit: 70 },
        { name: 'Storgatan', through: ['sign', 'b'], limit: 40 },
      ],
    });
    const slowsDown = evenly([450, 68], [530, 39]);
    expect(drive(roads, ahead, slowsDown).notices).toEqual([]);
  });

  it('may be that of a faster road close beside, because a phone cannot tell the two apart', () => {
    const beside = (metres: number) =>
      townOf({
        spots: { a: [0, 0], b: [900, 0], c: [0, metres], d: [900, metres] },
        streets: [
          { name: 'Lokalgatan', through: ['a', 'b'], limit: 50 },
          { name: 'Stora vägen', through: ['c', 'd'], limit: 80 },
        ],
      });
    expect(drive(beside(12), ahead, 76).notices).toEqual([]);
    expect(drive(beside(40), ahead, 76).notices).toEqual([
      expect.objectContaining({ kind: 'fast', name: 'Lokalgatan' }),
    ]);
  });
});

describe('TC-APP-450 what held the car back', () => {
  it('is a red light, and it is no mistake', () => {
    const roads = townOf({
      spots: { a: [0, 0], light: [400, 0], cross: [415, 0], b: [900, 0], up: [415, 200] },
      streets: [
        { name: 'Storgatan', through: ['a', 'light', 'cross', 'b'], limit: 50 },
        { name: 'Skolgatan', through: ['cross', 'up'] },
      ],
      marks: { light: ['signals'] },
    });
    // The car stands some way before the light, behind the others.
    const stops = evenly([290, 45], [359, 5], [370, 12], [430, 45]);
    const { held, notices } = drive(roads, ahead, stops, { 360: 32 });
    expect(notices).toEqual([]);
    expect(held).toEqual([expect.objectContaining({ by: 'lights', name: 'Storgatan' })]);
    expect(must(held[0]).lasted).toBeGreaterThan(28);
  });

  it('is a queue, along which the car creeps', () => {
    const creeps = evenly([230, 45], [300, 9], [420, 9], [500, 45]);
    const { held, notices } = drive(street(), ahead, creeps);
    expect(notices).toEqual([]);
    expect(held).toEqual([expect.objectContaining({ by: 'traffic', name: 'Storgatan' })]);
  });
});

describe('TC-APP-450 a slip road', () => {
  const roads = townOf({
    spots: {
      before: [-700, 0],
      joins: [0, 0],
      leaves: [1500, 0],
      after: [2300, 0],
      start: [-320, -60],
      slip: [-90, -10],
      off: [1590, -12],
      end: [1800, -70],
    },
    streets: [
      {
        name: 'Europavägen',
        through: ['before', 'joins', 'leaves', 'after'],
        kind: 'motorway',
        limit: 110,
        is: ['oneWay'],
      },
      {
        name: '',
        through: ['start', 'slip', 'joins'],
        kind: 'motorwayLink',
        limit: 70,
        is: ['oneWay'],
      },
      {
        name: '',
        through: ['leaves', 'off', 'end'],
        kind: 'motorwayLink',
        limit: 70,
        is: ['oneWay'],
      },
    ],
  });
  const through: readonly Spot[] = [
    [-320, -60],
    [-90, -10],
    [0, 0],
    [1500, 0],
    [1590, -12],
    [1800, -70],
  ];
  const slow = evenly([600, 55], [770, 105], [1600, 105], [1800, 65]);

  it('is a place of its own, on to the motorway and off it', () => {
    const { places } = drive(roads, through, evenly([1650, 85], [1750, 65]));
    expect(places.map(({ kind }) => kind)).toEqual(['joins', 'fastRoad', 'leaves']);
    expect(only(places, 'joins')).toEqual([
      expect.objectContaining({ isMotorway: true, name: 'Europavägen' }),
    ]);
  });

  it('asks for speed only where the road was free', () => {
    const joins = (kmh: Kmh) => {
      const { areas, notices } = drive(roads, through, kmh);
      return { area: areas.find(({ area }) => area === 'joins'), notices };
    };
    expect(joins(slow).notices).toEqual([
      expect.objectContaining({ kind: 'joinedSlowly', speed: 55, limit: 110 }),
    ]);
    // In a queue, and behind somebody who drives slowly all the way, there is nothing to say.
    expect(joins(24)).toEqual({ area: undefined, notices: [] });
    expect(joins(66).notices).toEqual([]);
    expect(joins(evenly([1650, 85], [1750, 65])).area).toMatchObject({ all: 1, well: 1 });
  });
});

describe('TC-APP-450 who gives way', () => {
  const meet = (is: Partial<Record<'own' | 'other', readonly ['mainRoad']>>) =>
    townOf({
      spots: { below: [0, -300], cross: [0, 0], above: [0, 300], left: [-300, 0], right: [300, 0] },
      streets: [
        { name: 'Storgatan', through: ['below', 'cross', 'above'], limit: 50, is: is.own ?? [] },
        { name: 'Stora vägen', through: ['left', 'cross', 'right'], limit: 50, is: is.other ?? [] },
      ],
    });
  const up: readonly Spot[] = [
    [0, -300],
    [0, 300],
  ];

  it('are the others where the learner drives on a main road', () => {
    const { places, notices, asks } = drive(meet({ own: ['mainRoad'] }), up, 46);
    expect(only(places, 'mainRoad')).toEqual([expect.objectContaining({ name: 'Storgatan' })]);
    expect([...notices, ...asks]).toEqual([]);
  });

  it('is the learner where the other road is a main road, also without a sign on the map', () => {
    const { places, notices } = drive(meet({ other: ['mainRoad'] }), up, 46);
    expect(only(places, 'crossroads')).toEqual([expect.objectContaining({ rule: 'giveWay' })]);
    expect(notices).toEqual([expect.objectContaining({ kind: 'couldNotStop' })]);
  });

  it('is asked once for a street with many crossings where the map shows no sign', () => {
    const roads = townOf({
      spots: {
        a: [0, 0],
        one: [250, 0],
        two: [500, 0],
        b: [900, 0],
        oneDown: [250, -200],
        twoDown: [500, -200],
      },
      streets: [
        { name: 'Parkgatan', through: ['a', 'one', 'two', 'b'], limit: 50 },
        { name: 'Ekvägen', through: ['oneDown', 'one'] },
        { name: 'Björkvägen', through: ['twoDown', 'two'] },
      ],
    });
    const { asks, notices } = drive(roads, ahead, 46);
    expect(notices).toEqual([]);
    expect(asks).toEqual([expect.objectContaining({ name: 'Parkgatan' })]);
  });
});

describe('TC-APP-450 a roundabout', () => {
  /** A roundabout with a radius in metres. */
  const ringed = (lanes: readonly 'twoLanes'[] = [], radius = 14) =>
    townOf({
      spots: {
        south: [0, -radius],
        east: [radius, 0],
        north: [0, radius],
        west: [-radius, 0],
        path: [0, -40],
        farSouth: [0, -300],
        farNorth: [0, 300],
        farEast: [300, 0],
      },
      streets: [
        {
          name: '',
          through: ['south', 'east', 'north', 'west', 'south'],
          is: ['oneWay', 'ring', ...lanes],
        },
        { name: 'Södra vägen', through: ['farSouth', 'path', 'south'] },
        { name: 'Norra vägen', through: ['farNorth', 'north'] },
        { name: 'Östra vägen', through: ['farEast', 'east'] },
      ],
      marks: { path: ['cyclists'] },
    });
  const around: readonly Spot[] = [
    [0, -300],
    [0, -14],
    [14, 0],
    [0, 14],
    [0, 300],
  ];

  it('has one lane or two, and a cycle way may cross the road before it', () => {
    const { places } = drive(ringed(), around, 22);
    expect(places.map(({ kind }) => kind)).toEqual(['cyclists', 'ring']);
    expect(only(places, 'ring')).toEqual([expect.objectContaining({ size: 'oneLane' })]);
    const wide = drive(ringed(['twoLanes']), around, 22);
    expect(only(wide.places, 'ring')).toEqual([expect.objectContaining({ size: 'twoLanes' })]);
  });

  it('is none for a car whose line has another form, such as on a road over it', () => {
    const over: readonly Spot[] = [
      [0, -300],
      [0, 300],
    ];
    const { places } = drive(ringed([], 26), over, 30);
    expect(only(places, 'ring')).toEqual([]);
  });

  it('is none for a car that goes there as fast as nobody drives round one', () => {
    const { places, notices } = drive(ringed(), around, 65);
    expect(only(places, 'ring')).toEqual([]);
    expect(notices.filter(({ kind }) => kind === 'couldNotStop')).toEqual([]);
  });
});
