// The map becomes a small file for the phone, and the phone finds out by itself
// what a drive held (EP-024). The drives here are made up, on the real streets
// of the example, with the errors of a phone.
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { placesOf, Roads, wayOf, type Place, type RoadPack } from '@teoriproffs/simulator/route';

import { driven, numbers, type Stop } from './drive.ts';
import { packOf, type OpenMap } from './pack.ts';

const day = { timestamp_osm_base: '2026-12-28T09:00:00Z' };
const node = (id: number, lat: number, lon: number, tags = {}) =>
  ({ type: 'node', id, lat, lon, tags }) as const;
const way = (id: number, nodes: readonly number[], tags = {}) =>
  ({ type: 'way', id, nodes, tags }) as const;

describe('the file of an area', () => {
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

  it('names those who made the map, and can hold only a part of it', () => {
    const pack = packOf(map, 'Test', (_, east) => east > 11.9103);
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

  it('finds what was there, although the phone is some metres wrong', () => {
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
      const drive = driven(roads, stops, { seed, slips: [], wrong: 5 });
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
