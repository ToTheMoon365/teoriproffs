// The map becomes a small file for the phone, and the phone finds out by itself
// what a drive held (EP-024). The drives here are made up, on the real streets
// of the example, with the errors of a phone.
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { placesOf, Roads, wayOf, type Place, type RoadPack } from '@teoriproffs/simulator/route';

import { driven, numbers, type Stop } from './drive.ts';
import { tellDrive } from './look.ts';
import { packOf, type OpenMap } from './pack.ts';
import { townOf } from './town.ts';

/** A phone that lies loosely in the car, and is as wrong as a street is wide. */
const phone = { wrong: 5, lasts: 25, shakes: 0.8 };

const day = { timestamp_osm_base: '2026-12-28T09:00:00Z' };
const node = (id: number, lat: number, lon: number, tags = {}) =>
  ({ type: 'node', id, lat, lon, tags }) as const;
const way = (id: number, nodes: readonly number[], tags = {}) =>
  ({ type: 'way', id, nodes, tags }) as const;

describe('TC-CMS-059 the file of an area', () => {
  const map: OpenMap = {
    osm3s: day,
    elements: [
      way(1, [1, 2, 3], { highway: 'residential', name: 'Storgatan', maxspeed: '40' }),
      way(2, [4, 2], { highway: 'secondary', name: 'Skolgatan', oneway: '-1' }),
      way(3, [3, 5], { highway: 'service', service: 'parking_aisle' }),
      way(4, [3, 6], { highway: 'service', service: 'driveway' }),
      way(5, [1, 7], { highway: 'footway' }),
      // A road that leaves the map.
      way(6, [1, 99], { highway: 'primary', name: 'Långgatan' }),
      { type: 'way', id: 8, center: { lat: 57.6612, lon: 11.9102 }, tags: { amenity: 'parking' } },
      node(1, 57.66, 11.91),
      node(2, 57.6605, 11.91, { highway: 'give_way', direction: 'forward' }),
      node(3, 57.661, 11.91, { highway: 'crossing', crossing: 'uncontrolled' }),
      node(4, 57.6605, 11.912),
      node(5, 57.661, 11.9105),
      node(6, 57.661, 11.9095),
      node(7, 57.6601, 11.9101),
      node(9, 57.6603, 11.9099, { highway: 'speed_camera' }),
    ],
  };

  it('has the roads that one drives on, with their limits, names and directions', () => {
    const { roads } = new Roads(packOf(map, 'Test'));
    expect(roads).toEqual([
      expect.objectContaining({
        kind: 'residential',
        name: 'Storgatan',
        limit: 40,
        oneWay: false,
      }),
      expect.objectContaining({ kind: 'secondary', name: 'Skolgatan', oneWay: true }),
      expect.objectContaining({ kind: 'aisle', name: '', limit: undefined }),
    ]);
  });

  it('calls a road without a name by the number on its signs, and not by one that only the authority knows', () => {
    const named = (tags: Readonly<Record<string, string>>) => {
      const road = way(1, [1, 2], { highway: 'primary', ...tags });
      const points = [node(1, 57.66, 11.91), node(2, 57.67, 11.91)];
      const pack = packOf({ osm3s: day, elements: [road, ...points] }, 'Test');
      return new Roads(pack).roads[0]?.name;
    };
    expect(named({ ref: 'E 4;40' })).toBe('E4');
    expect(named({ ref: '40;47' })).toBe('väg 40');
    expect(named({ ref: '40', name: 'Storgatan' })).toBe('Storgatan');
    expect(named({ ref: 'F 846' })).toBe('');
  });

  it('TC-CMS-061 has the lanes of a road that has more than one for a way, each for its own way', () => {
    const wide = {
      ...map,
      elements: map.elements.map((one) =>
        one.id === 2 && one.type === 'way'
          ? { ...one, tags: { ...one.tags, lanes: '2', 'turn:lanes:backward': 'through|right' } }
          : one,
      ),
    };
    const all = new Roads(packOf(wide, 'Test'));
    const laned = all.steps.flatMap(({ road }, step) => {
      const lanes = all.lanesOf(step);
      return lanes === undefined ? [] : [{ road, lanes }];
    });
    expect(laned).toEqual([{ road: 1, lanes: { count: 2, right: 1, left: 0, halves: 2 } }]);
  });

  it.each([
    ['both ways and two lanes', { lanes: '2' }, [1, 1]],
    ['both ways and a lane between them', { lanes: '1' }, [1, 1]],
    ['both ways and a word for lanes', { lanes: 'two' }, [undefined, undefined]],
    ['both ways and three lanes', { lanes: '3', 'lanes:forward': '2' }, [2, undefined]],
    ['one way and one lane', { lanes: '1', oneway: 'yes' }, [1]],
    ['one way and two lanes', { lanes: '2', oneway: 'yes' }, [2]],
    ['no lanes on the map', {}, [undefined, undefined]],
  ])('TC-CMS-061 knows how many lanes a road has with %s', (_, tags, expected) => {
    const road = way(1, [1, 2], { highway: 'secondary', ...tags });
    const points = [node(1, 57.66, 11.91), node(2, 57.67, 11.91)];
    const all = new Roads(packOf({ osm3s: day, elements: [road, ...points] }, 'Test'));
    expect(all.steps.map((_, step) => all.laneCount(step))).toEqual(expected);
  });

  it('turns a street around that is drawn against its own way', () => {
    const all = new Roads(packOf(map, 'Test'));
    const [only] = all.steps.filter(({ road }) => road === 1);
    const { x, y } = all.placeOf(57.6605, 11.912);
    // It leads from the middle of Storgatan out to its end.
    expect(all.spot(only?.to ?? -1).x).toBeCloseTo(x, 0);
    expect(all.spot(only?.to ?? -1).y).toBeCloseTo(y, 0);
  });

  it('keeps the signs, the crossings and the car parks', () => {
    const all = new Roads(packOf(map, 'Test'));
    expect(all.marksAt(1)).toEqual(['giveWayWith']);
    expect(all.marksAt(2)).toEqual(['walkers']);
    expect(all.parks).toHaveLength(1);
  });

  it('knows for which way a light is, also of one that lets the buses go first', () => {
    const lights: readonly (readonly [Record<string, string>, readonly string[]])[] = [
      [{}, ['signals']],
      [{ 'traffic_signals:direction': 'forward' }, ['signalsWith']],
      [{ 'traffic_signals:direction': 'backward' }, ['signalsAgainst']],
      [{ direction: 'backward' }, ['signalsAgainst']],
      [{ crossing: 'traffic_signals' }, ['signals', 'walkersWithSignals']],
      [
        { traffic_signals: 'bus_priority', 'traffic_signals:direction': 'forward' },
        ['signalsWith'],
      ],
    ];
    for (const [tags, marks] of lights) {
      const elements = [
        node(1, 57.66, 11.91),
        node(2, 57.6605, 11.91, { highway: 'traffic_signals', ...tags }),
        node(3, 57.661, 11.91),
        way(4, [1, 2, 3], { highway: 'residential' }),
      ];
      const roads = new Roads(packOf({ osm3s: day, elements }, 'Test'));
      expect(roads.marksAt(1)).toEqual(marks);
    }
  });

  it('has the cameras beside the roads, and where the area ends', () => {
    const pack = packOf(map, 'Test');
    const all = new Roads(pack);
    const { x, y } = all.placeOf(57.6603, 11.9099);
    expect(all.beside).toHaveLength(1);
    expect(all.beside[0]?.kind).toBe('camera');
    expect(all.beside[0]?.x).toBeCloseTo(x);
    expect(all.beside[0]?.y).toBeCloseTo(y);
    expect(pack.bounds).toEqual([57.66, 11.91, 57.661, 11.912]);
  });

  it('knows a town by the houses along the road', () => {
    const elements = Array.from({ length: 14 }, (_, i) => [
      node(100 + i, 57.6602 + i * 0.00004, 11.9103),
      way(200 + i, [100 + i], { building: 'yes' }),
    ]).flat();
    const isTown = townOf({ osm3s: day, elements });
    expect(isTown(57.6605, 11.91)).toBe(true);
    expect(isTown(57.68, 11.91)).toBe(false);
    expect(townOf({ osm3s: day, elements: elements.slice(2) })(57.6605, 11.91)).toBe(false);
    const { roads } = new Roads(packOf(map, 'Test', { isTown }));
    expect(roads.map(({ town }) => town)).toEqual([true, true, true]);
    expect(new Roads(packOf(map, 'Test')).roads.some(({ town }) => town)).toBe(false);
  });

  it('names those who made the map, and can hold only a part of it', () => {
    const pack = packOf(map, 'Test', { keeps: (_, east) => east > 11.9103 });
    expect(pack).toMatchObject({ credit: '© OpenStreetMap contributors', day: '2026-12-28' });
    expect(new Roads(pack).roads.map(({ name }) => name)).toEqual(['Skolgatan', '']);
  });
});

describe('the analysis of a drive', () => {
  const file = new URL('../../apps/learner/src/driving/route/example.json', import.meta.url);
  const { pack } = JSON.parse(readFileSync(file, 'utf8')) as { pack: RoadPack };
  const roads = new Roads(pack);

  /** Whether the phone found the same thing at the same place, with the same rule and the same turn. */
  const isSame = (one: Place, other: Place) => {
    const wordOf = (place: Place) =>
      place.kind === 'crossroads'
        ? `${place.rule} ${place.turn}`
        : place.kind === 'ring'
          ? `${String(place.exit)} ${place.turn}`
          : '';
    return (
      one.kind === other.kind &&
      wordOf(one) === wordOf(other) &&
      Math.hypot(one.x - other.x, one.y - other.y) < 30 &&
      Math.abs(one.at - other.at) <= 45
    );
  };
  const streets = roads.steps.filter(({ road }) => {
    const kind = roads.roads[road]?.kind ?? 'service';
    return kind !== 'service' && kind !== 'aisle' && !kind.endsWith('Link') && kind !== 'trunk';
  });
  const [low, high] = [roads.placeOf(57, 11), roads.placeOf(58, 12)];

  it('reads only the roads near the drive, and finds the same on them', () => {
    const drive = driven(
      roads,
      [
        { north: 57.6586, east: 11.92425, stands: 0 },
        { north: 57.6555, east: 11.9262, stands: 0 },
      ],
      { seed: 3, slips: [], phone },
    );
    if (drive === undefined) throw new Error('The example has no road between the two places.');
    const near = new Roads(pack, drive.fixes);
    expect(near.roads.length).toBeLessThan(roads.roads.length / 2);
    const [some, all] = [near, roads].map((map) =>
      placesOf(map, wayOf(map, drive.fixes)).map(({ kind, at, name }) => ({ kind, at, name })),
    );
    expect(some?.length).toBeGreaterThan(1);
    expect(some).toEqual(all);
  });

  it('tells a drive in words, so that each sign can be held against its street', () => {
    const drive = driven(
      roads,
      [
        { north: 57.6586, east: 11.92425, stands: 0 },
        { north: 57.6555, east: 11.9262, stands: 0 },
      ],
      { seed: 3, slips: [], phone },
    );
    const told = tellDrive(pack, drive?.fixes ?? []);
    expect(told[1]).toMatch(/^\d+:\d\d [a-zA-Z]+/u);
    expect(told).toContain('Changes of lanes:');
    expect(told.at(-1)).toMatch(/^\d+ m .+, (?:no )?main road, /u);
    expect(told.join('\n')).not.toMatch(/57\.6|11\.9/u);
  });

  it('TC-APP-452 finds what was there, although the phone is some metres wrong', () => {
    let [real, right, extra] = [0, 0, 0];
    for (let seed = 1; seed <= 20; seed += 1) {
      const random = numbers(seed);
      const stops = Array.from({ length: 4 }, (): Stop => {
        const step = streets[Math.floor(random() * streets.length)];
        const { x, y } = roads.spot(step?.from ?? 0);
        return {
          north: 57 + (y - low.y) / (high.y - low.y),
          east: 11 + (x - low.x) / (high.x - low.x),
          stands: 0,
        };
      });
      // The streets of the example do not lead from everywhere to everywhere.
      const drive = driven(roads, stops, { seed, slips: [], phone });
      if (drive === undefined) continue;
      const found = [...placesOf(roads, wayOf(roads, drive.fixes))];
      for (const place of placesOf(roads, [drive.way])) {
        real += 1;
        const at = found.findIndex((one) => isSame(place, one));
        if (at < 0) continue;
        right += 1;
        found.splice(at, 1);
      }
      extra += found.length;
    }
    expect(real).toBeGreaterThan(150);
    expect(right / real).toBeGreaterThan(0.97);
    expect(extra / real).toBeLessThan(0.03);
  });
});
