// The houses, the trees and the green land of the open map become a small file,
// and the phone finds in it what stands near a drive (EP-024).
import { describe, expect, it } from 'vitest';

import { landNear, type Spot } from '@teoriproffs/simulator/route';

import { landOf, type LandMap } from './land.ts';

/** Metres from a corner of the test's land, which lies in Gothenburg. */
const corner = { lat: 57.66, lon: 11.91 };
const long = { north: 111_372.8, east: 59_720.7 };
const at = (east: number, north: number) => ({
  lat: corner.lat + north / long.north,
  lon: corner.lon + east / long.east,
});
const roads = {
  placeOf: (north: number, east: number): Spot => ({
    x: (east - corner.lon) * long.east,
    y: (north - corner.lat) * long.north,
  }),
};
type Corners = readonly (readonly [east: number, north: number])[];

const nothing: LandMap = { elements: [] };
/** A house as the open map has it: its corners as nodes, and the first one again at the end. */
function house(id: number, corners: Corners, tags: Record<string, string>): LandMap['elements'] {
  const nodes = corners.map((_, i) => id * 100 + i);
  return [
    { type: 'way', id, nodes: [...nodes, id * 100], tags },
    ...corners.map(([x, y], i) => ({ type: 'node' as const, id: id * 100 + i, ...at(x, y) })),
  ];
}
const square = (x: number, y: number, side: number): Corners => [
  [x, y],
  [x + side, y],
  [x + side, y + side],
  [x, y + side],
];
const line = (corners: Corners) => corners.map(([x, y]) => at(x, y));
const near = (map: Partial<Parameters<typeof landOf>[0]>, within = 200) =>
  landNear(
    landOf({ houses: nothing, trees: nothing, green: nothing, ...map }),
    roads,
    [{ x: 0, y: 0 }],
    within,
  );
/** The size of a line that closes, above zero when it goes against the clock. */
const sizeOf = (corners: readonly Spot[]) =>
  corners.reduce((sum, { x, y }, i) => {
    const next = corners[(i + 1) % corners.length] ?? { x, y };
    return sum + (x * next.y - next.x * y) / 2;
  }, 0);

describe('TC-CMS-059 the land of an area', () => {
  it('has the houses with their corners, their storeys and their roofs', () => {
    const tags = { building: 'house', 'building:levels': '2', 'roof:shape': 'gabled' };
    const { houses } = near({
      houses: {
        elements: [
          ...house(1, square(20, 30, 10), tags),
          // Drawn with the clock.
          ...house(2, [...square(60, 30, 20)].reverse(), { building: 'apartments' }),
          // Too small to see, and one that is gone.
          ...house(3, square(100, 30, 2), { building: 'yes' }),
          ...house(4, square(120, 30, 10), { building: 'no' }),
        ],
      },
    });
    expect(houses.map(({ use, roof, storeys }) => ({ use, roof, storeys }))).toEqual([
      { use: 'home', roof: 'gabled', storeys: 2 },
      { use: 'flats', roof: 'unknown', storeys: undefined },
    ]);
    expect(houses.map(({ corners }) => Math.round(sizeOf(corners)))).toEqual([100, 400]);
    const [first] = houses[0]?.corners ?? [];
    expect(first?.x).toBeCloseTo(20, 0);
    expect(first?.y).toBeCloseTo(30, 0);
  });

  it('says by the size what a house is when the map does not', () => {
    const uses = near({
      houses: {
        elements: [5, 12, 30].flatMap((side, i) =>
          house(i + 1, square(i * 40, 0, side), { building: 'yes' }),
        ),
      },
    }).houses.map(({ use }) => use);
    expect(uses).toEqual(['shed', 'home', 'other']);
  });

  it('has the trees, also those of other squares', () => {
    const places = [at(-150, -90), at(-20, 14), at(-14, 14), at(150, 90)];
    const { trees } = near({
      trees: { elements: places.map((place, i) => ({ type: 'node', id: i, ...place })) },
    });
    expect(trees).toHaveLength(4);
    for (const [x, y] of [
      [-150, -90],
      [-20, 14],
      [-14, 14],
      [150, 90],
    ] as const) {
      expect(trees.some((tree) => Math.hypot(tree.x - x, tree.y - y) < 0.6)).toBe(true);
    }
  });

  it('puts the pieces of a forest together, and lays the large land under the small', () => {
    const { patches } = near({
      green: {
        elements: [
          {
            type: 'way',
            id: 1,
            geometry: line([...square(0, 0, 30), [0, 0]]),
            tags: { leisure: 'pitch' },
          },
          {
            type: 'relation',
            id: 2,
            tags: { natural: 'wood' },
            members: [
              {
                role: 'outer',
                geometry: line([
                  [-80, -80],
                  [80, -80],
                  [80, 80],
                ]),
              },
              // Drawn from the other end.
              {
                role: 'outer',
                geometry: line([
                  [-80, -80],
                  [-80, 80],
                  [80, 80],
                ]),
              },
              { role: 'inner', geometry: line([...square(0, 0, 10), [0, 0]]) },
            ],
          },
          // Its other half lies outside the map.
          {
            type: 'relation',
            id: 3,
            tags: { natural: 'water' },
            members: [
              {
                role: 'outer',
                geometry: line([
                  [0, 0],
                  [90, 0],
                  [90, 90],
                ]),
              },
            ],
          },
          // Nobody sees a car park under a house.
          {
            type: 'way',
            id: 4,
            geometry: line([...square(0, 0, 40), [0, 0]]),
            tags: { amenity: 'parking', parking: 'underground' },
          },
        ],
      },
    });
    expect(patches.map(({ kind }) => kind)).toEqual(['forest', 'pitch']);
    expect(Math.abs(sizeOf(patches[0]?.corners ?? []))).toBeCloseTo(160 * 160, -3);
  });

  it('gives only what stands near the places of a drive', () => {
    const map = {
      houses: {
        elements: [
          ...house(1, square(20, 0, 10), { building: 'house' }),
          ...house(2, square(900, 0, 10), { building: 'house' }),
        ],
      },
      trees: {
        elements: [
          { type: 'node', id: 1, ...at(10, 10) },
          { type: 'node', id: 2, ...at(10, 700) },
        ],
      },
    } satisfies Partial<Parameters<typeof landOf>[0]>;
    const { houses, trees } = near(map, 100);
    expect([houses.length, trees.length]).toEqual([1, 1]);
  });
});
