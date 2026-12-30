import { describe, expect, it } from 'vitest';

import type { OpenMap } from './pack.ts';
import { withRings } from './rings.ts';

type Element = OpenMap['elements'][number];
const middle = { lat: 57.66, lon: 11.9 };
/** A place so many metres to the east and to the north of the middle. */
const placed = (east: number, north: number) => ({
  lat: middle.lat + north / 111_320,
  lon: middle.lon + east / (111_320 * Math.cos((middle.lat * Math.PI) / 180)),
});

/** A roundabout of four pieces, and two streets, one that leads in and one that leads out. */
function around(
  radius: number,
  lanes: readonly (string | undefined)[],
  streets: string | undefined,
): OpenMap {
  const corners = 24;
  const nodes = Array.from({ length: corners }, (_, i) => {
    const turn = (2 * Math.PI * i) / corners;
    const place = placed(radius * Math.cos(turn), radius * Math.sin(turn));
    return { type: 'node', id: i + 1, ...place } as const;
  });
  const street = streets === undefined ? {} : { lanes: streets };
  const pieces = [0, 1, 2, 3].map((k): Element => {
    const ids = Array.from({ length: 7 }, (_, i) => ((6 * k + i) % corners) + 1);
    const has = lanes[k] === undefined ? {} : { lanes: lanes[k] };
    const tags = { highway: 'tertiary', junction: 'roundabout', oneway: 'yes', ...has };
    return { type: 'way', id: 100 + k, nodes: ids, tags };
  });
  return {
    osm3s: { timestamp_osm_base: '2026-12-30T00:00:00Z' },
    elements: [
      ...nodes,
      { type: 'node', id: 50, ...placed(radius + 80, 0) },
      { type: 'node', id: 51, ...placed(-radius - 80, 0) },
      ...pieces,
      {
        type: 'way',
        id: 200,
        nodes: [50, 1],
        tags: { highway: 'tertiary', oneway: 'yes', ...street },
      },
      {
        type: 'way',
        id: 201,
        nodes: [13, 51],
        tags: { highway: 'tertiary', oneway: 'yes', ...street },
      },
    ],
  };
}
const lanesIn = ({ elements }: OpenMap) =>
  [100, 101, 102, 103].map((id) => elements.find((one) => one.id === id)?.tags?.lanes);
const none = [undefined, undefined, undefined, undefined];

describe('TC-CMS-064 the lanes of the roundabouts of an area', () => {
  it('gives a piece the lanes of the others when they agree', () => {
    const { map, told } = withRings(around(15, ['2', undefined, '2', undefined], '1'));
    expect(lanesIn(map)).toEqual(['2', '2', '2', '2']);
    expect(told).toEqual({ said: 0, known: 2, others: 2, streets: 0, unsure: 0 });
  });

  it('says nothing of a piece whose others do not agree', () => {
    const { map, told } = withRings(around(24, ['2', undefined, '1', undefined], '2'));
    expect(lanesIn(map)).toEqual(['2', undefined, '1', undefined]);
    expect(told).toEqual({ said: 0, known: 2, others: 0, streets: 0, unsure: 2 });
  });

  it('lets the streets tell of a large roundabout, and of no small one', () => {
    const lanesOf = (radius: number, streets?: string) =>
      lanesIn(withRings(around(radius, none, streets)).map);
    expect(lanesOf(24, '2')).toEqual(['2', '2', '2', '2']);
    expect(lanesOf(15, '2')).toEqual(none);
    expect(lanesOf(24, '1')).toEqual(none);
    expect(lanesOf(24)).toEqual(none);
  });

  it('changes nothing that the open map says', () => {
    const open = around(24, ['1', '1', '1', '1'], '2');
    const { map, told } = withRings(open);
    expect(map).toEqual(open);
    expect(told.known).toBe(4);
  });

  it('believes somebody who was there before everything else', () => {
    const said = (way: number) => (way === 100 ? 2 : undefined);
    const { map, told } = withRings(around(15, ['1', undefined, undefined, undefined], '1'), said);
    expect(lanesIn(map)).toEqual(['2', '2', '2', '2']);
    expect(told).toEqual({ said: 1, known: 0, others: 3, streets: 0, unsure: 0 });
  });
});
