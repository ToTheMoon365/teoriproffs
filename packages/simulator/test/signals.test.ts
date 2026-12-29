// Where the car of the film shows its turn signal (EP-024), in towns drawn by
// hand. The law says "in good time", and no longer than it takes (3 kap. 65 §).
import { describe, expect, it } from 'vitest';

import {
  placesOf,
  signalsOf,
  wayOf,
  type Place,
  type Roads,
  type Signal,
} from '../src/route/index.ts';
import { townOf, tripOf } from './town.ts';

type Spots = Parameters<typeof tripOf>[0];

function drives(roads: Roads, through: Spots, kmh = 30) {
  const ways = wayOf(roads, tripOf(through, { kmh }));
  const places = placesOf(roads, ways);
  return { ways, places, signals: signalsOf(roads, ways, places) };
}
const shown = (signals: readonly Signal[]) =>
  signals.map(({ from, to, side }) => [side, Math.round(from), Math.round(to)]);

describe('TC-APP-459 the turn signal at a crossroads', () => {
  const roads = townOf({
    spots: {
      below: [0, -300],
      near: [0, -30],
      nearLeft: [-200, -30],
      cross: [0, 0],
      above: [0, 300],
      left: [-300, 0],
      right: [300, 0],
    },
    streets: [
      { name: 'Storgatan', through: ['below', 'near', 'cross', 'above'] },
      { name: 'Skolgatan', through: ['left', 'cross', 'right'] },
    ],
  });
  const own: Spots = [
    [0, -300],
    [0, 0],
  ];

  it('is on in good time before a turn, to the side of the turn, and until it is over', () => {
    const { signals } = drives(roads, [...own, [300, 0]]);
    expect(shown(signals)).toEqual([['right', 255, 312]]);
    expect(shown(drives(roads, [...own, [-300, 0]]).signals)).toEqual([['left', 255, 312]]);
  });

  it('is not on for whoever drives straight on', () => {
    const { places, signals } = drives(roads, [...own, [0, 300]]);
    expect(places.map(({ kind }) => kind)).toContain('crossroads');
    expect(signals).toEqual([]);
  });

  it('comes on only when the crossroads before is behind the car', () => {
    const { places, signals } = drives(
      townOf({
        spots: {
          below: [0, -300],
          first: [0, -35],
          firstRight: [300, -35],
          cross: [0, 0],
          right: [300, 0],
          above: [0, 300],
        },
        streets: [
          { name: 'Storgatan', through: ['below', 'first', 'cross', 'above'] },
          { name: 'Kyrkogatan', through: ['first', 'firstRight'] },
          { name: 'Skolgatan', through: ['cross', 'right'] },
        ],
      }),
      [...own, [300, 0]],
    );
    expect(places.map(({ from }) => Math.round(from))).toEqual([265, 300]);
    expect(shown(signals)).toEqual([['right', 269, 312]]);
  });

  it('is not on where a street only bends and another one meets it', () => {
    const spots = { below: [0, -300], bend: [0, 0], right: [300, 0], left: [-300, 0] } as const;
    const bends = (names: readonly [string, string]) =>
      townOf({
        spots,
        streets: [
          { name: names[0], through: ['below', 'bend'] },
          { name: names[1], through: ['bend', 'right'] },
          { name: 'Skolgatan', through: ['left', 'bend'] },
        ],
      });
    const through: Spots = [...own, [300, 0]];
    expect(drives(bends(['Storgatan', 'Storgatan']), through).signals).toEqual([]);
    expect(shown(drives(bends(['Storgatan', 'Kyrkogatan']), through).signals)).toEqual([
      ['right', 255, 312],
    ]);
  });
});

describe('TC-APP-459 the turn signal at a roundabout', () => {
  const ring = { south: [0, -20], east: [20, 0], north: [0, 20], west: [-20, 0] } as const;
  const roads = townOf({
    spots: {
      ...ring,
      farSouth: [0, -300],
      farEast: [300, 0],
      farNorth: [0, 300],
      farWest: [-300, 0],
    },
    streets: [
      { name: '', through: ['south', 'east', 'north', 'west', 'south'], is: ['oneWay', 'ring'] },
      { name: 'Södra vägen', through: ['farSouth', 'south'] },
      { name: 'Östra vägen', through: ['farEast', 'east'] },
      { name: 'Norra vägen', through: ['farNorth', 'north'] },
      { name: 'Västra vägen', through: ['farWest', 'west'] },
    ],
  });
  const around = [ring.south, ring.east, ring.north, ring.west];
  /** From one road of the ring to the next. */
  const side = Math.hypot(20, 20);

  it('is on before the roundabout for whoever leaves it at the first road', () => {
    const { signals } = drives(roads, [[0, -300], ...around.slice(0, 2), [300, 0]], 22);
    expect(shown(signals)).toEqual([['right', 235, Math.round(280 + side + 10)]]);
  });

  it.each([
    [2, [0, 300]],
    [3, [-300, 0]],
  ] as const)('comes on when the road before the %s:th is behind the car', (exit, end) => {
    const { signals } = drives(roads, [[0, -300], ...around.slice(0, exit + 1), end], 22);
    const passed = 280 + (exit - 1) * side + 4;
    expect(shown(signals)).toEqual([
      ['right', Math.round(passed), Math.round(280 + exit * side + 10)],
    ]);
  });

  it('comes on in the middle of a small one, whose roads the map does not have', () => {
    const small = townOf({
      spots: { middle: [0, 0], south: [0, -300], east: [300, 0], north: [0, 300] },
      streets: [
        { name: 'Storgatan', through: ['south', 'middle', 'north'] },
        { name: 'Skolgatan', through: ['middle', 'east'] },
      ],
      marks: { middle: ['smallRing'] },
    });
    const { signals } = drives(
      small,
      [
        [0, -300],
        [0, 300],
      ],
      20,
    );
    expect(shown(signals)).toEqual([['right', 300, 317]]);
  });
});

describe('TC-APP-459 the turn signal on a fast road', () => {
  const roads = townOf({
    spots: { a: [0, 0], b: [3000, 0] },
    streets: [{ name: 'E4', through: ['a', 'b'], kind: 'motorway', is: ['oneWay'], limit: 110 }],
  });
  const { ways } = drives(
    roads,
    [
      [0, 0],
      [3000, 0],
    ],
    100,
  );
  const at = { way: 0, at: 0, x: 0, y: 0, name: 'E4' };
  const lanes = { count: 2, right: 0, left: 0, halves: 2 };
  const changes = (from: number, to: number, side: 'left' | 'right'): Place => {
    const [left, took] = side === 'left' ? [1, 2] : [2, 1];
    return { ...at, kind: 'changesLane', from, to, side, left, took, lanes, lasted: 5, speed: 100 };
  };
  const slip = (kind: 'joins' | 'leaves', from: number): Place => ({
    ...at,
    ...{ kind, from, to: from, isMotorway: true },
  });
  const given = (...places: readonly Place[]) => shown(signalsOf(roads, ways, places));

  it('is on before a change of lanes, and goes out when the car is in its lane', () => {
    expect(given(changes(1000, 1130, 'left'))).toEqual([['left', 930, 1130]]);
    expect(given(changes(1000, 1130, 'right'))).toEqual([['right', 930, 1130]]);
  });

  it('goes out between two changes, also where the second one comes soon', () => {
    expect(given(changes(1000, 1130, 'left'), changes(1160, 1290, 'right'))).toEqual([
      ['left', 930, 1130],
      ['right', 1134, 1290],
    ]);
    // The places may come in any order, and the second change at once after the first.
    expect(given(changes(1131, 1260, 'left'), changes(1000, 1130, 'left'))).toEqual([
      ['left', 930, 1130],
      ['left', 1131, 1260],
    ]);
  });

  it('is on to the left from the slip road, and to the right before the way out', () => {
    expect(given(slip('joins', 500), slip('leaves', 2000))).toEqual([
      ['left', 430, 535],
      ['right', 1930, 2035],
    ]);
  });

  it('is about nothing else that the car met, and only about its own way', () => {
    const bridge: Place = { ...at, kind: 'fastRoad', isMotorway: true, from: 0, to: 3000 };
    expect(given(bridge)).toEqual([]);
    const second = { ...changes(1000, 1130, 'left'), way: 1 };
    expect(given(second)).toEqual([]);
  });
});
