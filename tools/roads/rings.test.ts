import { describe, expect, it } from 'vitest';

import { flat } from './official.ts';
import type { OpenMap } from './pack.ts';
import { piecesOf, widthIn, withRings } from './rings.ts';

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
const nothing = () => undefined;
const lanesIn = ({ elements }: OpenMap) =>
  [100, 101, 102, 103].map((id) => elements.find((one) => one.id === id)?.tags?.lanes);

describe('TC-CMS-064 the lanes of the roundabouts of an area', () => {
  it('asks about the pieces whose lanes the open map lacks, at their middle', () => {
    const pieces = piecesOf(around(20, ['2', undefined, undefined, undefined], undefined));
    expect(pieces.map(({ way }) => way)).toEqual([101, 102, 103]);
    // The second piece goes from the north to the west.
    const there = placed(-20 * Math.SQRT1_2, 20 * Math.SQRT1_2);
    expect(pieces[0]?.lat).toBeCloseTo(there.lat, 5);
    expect(pieces[0]?.lon).toBeCloseTo(there.lon, 5);
  });

  it('lets the width tell where it is that of one lane or of two', () => {
    const open = around(15, [undefined, undefined, undefined, undefined], undefined);
    const widths = new Map([
      [100, 5.5],
      [101, 9.8],
      [102, 8],
    ]);
    const { map, told } = withRings(open, (way) => widths.get(way));
    // Two pieces disagree, so they tell nothing of the other two.
    expect(lanesIn(map)).toEqual(['1', '2', undefined, undefined]);
    expect(told).toEqual({ known: 0, width: 2, others: 0, streets: 0, unsure: 2 });
  });

  it('gives a piece the lanes of the others when they agree', () => {
    const { map, told } = withRings(around(15, ['2', undefined, '2', undefined], '1'), nothing);
    expect(lanesIn(map)).toEqual(['2', '2', '2', '2']);
    expect(told).toEqual({ known: 2, width: 0, others: 2, streets: 0, unsure: 0 });
  });

  it('lets the streets tell of a large roundabout, and of no small one', () => {
    const none = [undefined, undefined, undefined, undefined];
    const lanesOf = (radius: number, streets?: string) =>
      lanesIn(withRings(around(radius, none, streets), nothing).map);
    expect(lanesOf(24, '2')).toEqual(['2', '2', '2', '2']);
    expect(lanesOf(15, '2')).toEqual(none);
    expect(lanesOf(24, '1')).toEqual(none);
    expect(lanesOf(24)).toEqual(none);
  });

  it('changes nothing that the open map says', () => {
    const open = around(24, ['1', '1', '1', '1'], '2');
    const { map, told } = withRings(open, () => 12);
    expect(map).toEqual(open);
    expect(told.known).toBe(4);
  });

  it('takes the width of the line that lies the nearest, and of none further away', () => {
    const [x, y] = flat(middle.lat, middle.lon);
    // The flat map of the register makes a metre longer, the further north the more.
    const unit = 1 / Math.cos((middle.lat * Math.PI) / 180);
    const line = (away: number, Bredd: number, type = 'LineString') => {
      const spots = [
        [x - 30, y + away * unit],
        [x + 30, y + away * unit],
      ];
      return {
        properties: { Bredd },
        geometry: { type, coordinates: type === 'LineString' ? spots : [spots] },
      };
    };
    const answer = { features: [line(3, 6), line(-1, 9.5, 'MultiLineString')] };
    expect(widthIn(answer, middle)).toBe(9.5);
    expect(widthIn({ features: [line(5, 6)] }, middle)).toBeUndefined();
    expect(widthIn({ features: [line(1, 0)] }, middle)).toBeUndefined();
    expect(widthIn({}, middle)).toBeUndefined();
  });
});
