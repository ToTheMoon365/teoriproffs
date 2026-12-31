// The signs that a drive goes past (EP-024): what the photographs know of them,
// what the map says that has to stand there, and which of the two is right.
import { describe, expect, it } from 'vitest';

import {
  followDrive,
  judgeDrive,
  passedOn,
  standingIn,
  type RoadKind,
  type Roads,
  type SignPack,
} from '../src/route/index.ts';

import { earthOf, townOf, tripOf } from './town.ts';

interface Photo {
  readonly code: string;
  readonly at: readonly [x: number, y: number];
  /** Which way its face looks, in degrees with the clock from the north. One who drives east has it before them at 270. */
  readonly faces?: number;
  readonly seen?: number;
}
function packOf(...photos: readonly Photo[]): SignPack {
  const codes = [...new Set(photos.map(({ code }) => code))];
  let last = [0, 0];
  const signs = photos.flatMap(({ code, at, faces = 270, seen = 2508 }) => {
    const here = earthOf(at).map((degrees) => Math.round(degrees * 1e6));
    const step = here.map((one, i) => one - (last[i] ?? 0));
    last = here;
    return [codes.indexOf(code), ...step, faces, seen];
  });
  return { area: 'Test', day: '2026-12-30', credit: 'Nobody', codes, signs: signs.join(' ') };
}

type Piece = readonly [kind: RoadKind, to: number, limit: number, is?: 'town' | 'mainRoad'];
/** A road in pieces, one after another from the west. */
const roadOf = (...pieces: readonly Piece[]) =>
  townOf({
    spots: Object.fromEntries([
      ['start', [0, 0]],
      ...pieces.map(([, to]) => [String(to), [to, 0]] as const),
    ]),
    streets: pieces.map(([kind, to, limit, is], i) => ({
      ...{ name: `Väg ${String(i)}`, kind, limit },
      through: [i === 0 ? 'start' : String(pieces[i - 1]?.[1]), String(to)],
      is: [
        ...(kind === 'motorway' || kind === 'motorwayLink' ? (['oneWay'] as const) : []),
        ...(is === undefined ? [] : [is]),
      ],
    })),
  });

/** What a drive east along it goes past, to the nearest ten metres. */
const drive = (roads: Roads, to: number, ...photos: readonly Photo[]) =>
  driveOn(
    roads,
    [
      [0, 0],
      [to, 0],
    ],
    ...photos,
  );

function driveOn(
  roads: Roads,
  through: readonly (readonly [x: number, y: number])[],
  ...photos: readonly Photo[]
) {
  const fixes = tripOf(through, { kmh: through.length > 2 ? 25 : 60 });
  const standing = standingIn(packOf(...photos), roads);
  const read = judgeDrive(roads, followDrive(roads, fixes, [], standing));
  return {
    ...read,
    ahead: read.signs.map(({ ahead }) => (ahead === undefined ? undefined : Math.round(ahead))),
    signs: read.signs.map(
      ({ code, along, seen }) =>
        `${code} ${String(Math.round(along / 10) * 10)} ${seen === undefined ? 'map' : String(seen)}`,
    ),
  };
}

describe('TC-APP-477 the signs beside a road', () => {
  const road = roadOf(['secondary', 1000, 70]);
  const passed = (...photos: readonly Photo[]) => {
    const { ways } = drive(road, 1000);
    return passedOn(road, ways, standingIn(packOf(...photos), road)).map(({ code, along }) => [
      code,
      Math.round(along / 10) * 10,
    ]);
  };

  it('are those that face the learner, on both sides of the road', () => {
    expect(
      passed(
        { code: 'a9', at: [300, -6] },
        { code: 'a5', at: [500, 7], faces: 285 },
        { code: 'a8', at: [600, 6], faces: 90 },
        { code: 'a10', at: [700, -6], faces: 180 },
        { code: 'a15', at: [800, -60] },
      ),
    ).toEqual([
      ['a9', 300],
      ['a5', 500],
    ]);
  });

  it('are one where it stands on both sides of the road, there where somebody saw it last', () => {
    const both = passed(
      { code: 'a9', at: [300, -6], seen: 1907 },
      { code: 'a9', at: [330, 6], seen: 2508 },
      { code: 'a9', at: [700, -6], seen: 1907 },
    );
    expect(both).toEqual([
      ['a9', 330],
      ['a9', 700],
    ]);
  });

  it('are not those of the road beside it', () => {
    const roads = townOf({
      spots: { a: [0, 0], b: [1000, 0], c: [0, -18], d: [1000, -18] },
      streets: [
        { name: 'Vägen', kind: 'secondary', limit: 70, through: ['a', 'b'] },
        { name: 'Gatan', kind: 'residential', limit: 30, through: ['c', 'd'] },
      ],
    });
    const { ways } = drive(roads, 1000);
    const photos = packOf({ code: 'a9', at: [300, -22] }, { code: 'a15', at: [500, -7] });
    expect(passedOn(roads, ways, standingIn(photos, roads)).map(({ code }) => code)).toEqual([
      'a15',
    ]);
  });
});

describe('TC-APP-477 the signs that a drive goes past', () => {
  const slower = roadOf(['secondary', 500, 70], ['secondary', 1000, 50]);

  it('has the sign of a limit where it begins, or where a photograph shows it', () => {
    expect(drive(slower, 1000).signs).toEqual(['c31-50 500 map']);
    expect(drive(slower, 1000, { code: 'c31-50', at: [430, -6] }).signs).toEqual([
      'c31-50 430 2508',
    ]);
  });

  it('believes the map and not an old photograph of another limit', () => {
    const old = { code: 'c31-60', at: [510, -6], seen: 1405 } as const;
    expect(drive(slower, 1000, old).signs).toEqual(['c31-50 500 map']);
  });

  it('has the signs that say a limit again where they stand, and one on two photographs once', () => {
    const again = [200, 230, 420, 950].map((x) => ({ code: 'c31-70', at: [x, -6] }) as const);
    expect(drive(roadOf(['secondary', 1000, 70]), 1000, ...again).signs).toEqual([
      'c31-70 200 2508',
      'c31-70 420 2508',
      'c31-70 950 2508',
    ]);
  });

  it('has the signs of a town only where somebody photographed them, for no one knows else where they stand', () => {
    const roads = roadOf(['secondary', 400, 70], ['secondary', 1000, 70, 'town']);
    expect(drive(roads, 1000).signs).toEqual([]);
    expect(drive(roads, 1000, { code: 'e5', at: [330, -7] }).signs).toEqual(['e5 330 2508']);
    // The town goes on there today, whatever the old sign says.
    expect(drive(roads, 1000, { code: 'e6', at: [900, -7] }).signs).toEqual([]);
  });

  it('has the sign of a main road where it stands, and none where the road is no main road today', () => {
    const roads = roadOf(['secondary', 400, 70, 'mainRoad'], ['secondary', 1000, 70]);
    const photos = [150, 700].map((x) => ({ code: 'b4', at: [x, -6] }) as const);
    expect(drive(roads, 1000, ...photos, { code: 'b5', at: [390, -6] }).signs).toEqual([
      'b4 150 2508',
      'b5 390 2508',
    ]);
  });

  it('has a sign of a place only where the drive met no such place', () => {
    const roads = townOf({
      spots: { a: [0, 0], b: [400, 0], c: [1000, 0] },
      streets: [{ name: 'Gatan', kind: 'residential', limit: 40, through: ['a', 'b', 'c'] }],
      marks: { b: ['walkers'] },
    });
    const photos = [380, 800].map((x) => ({ code: 'b3', at: [x, -5] }) as const);
    expect(drive(roads, 1000, ...photos).signs).toEqual(['b3 800 2508']);
  });

  it('has the sign that a motorway ends where it stands, and the one that tells of it before', () => {
    const roads = townOf({
      spots: { ...{ start: [0, 0], cross: [1500, 0], on: [2100, 0] }, south: [1500, -200] },
      streets: [
        { name: 'Vägen', kind: 'motorway', limit: 60, through: ['start', 'cross'], is: ['oneWay'] },
        { name: 'Vägen', kind: 'primary', limit: 60, through: ['cross', 'on'] },
        { name: 'Gatan', kind: 'tertiary', limit: 50, through: ['south', 'cross'] },
      ],
    });
    expect(drive(roads, 2100).signs).toEqual(['e2 1440 map']);
    const read = drive(
      ...([roads, 2100] as const),
      { code: 'e2', at: [1200, -7] },
      { code: 'e2', at: [1370, -7], seen: 1905 },
      { code: 'e2', at: [1420, 7] },
    );
    expect(read.signs).toEqual(['e2 1200 2508', 'e2 1420 2508']);
    // The first one has a plate that says how far it is.
    expect(read.ahead).toEqual([220, undefined]);
    const ends = read.places.filter(({ kind }) => kind === 'motorwayEnds');
    expect(ends.map(({ from }) => Math.round(from))).toEqual([1420]);
  });
});

describe('TC-APP-477 the signs after a roundabout and a crossroads', () => {
  /** A roundabout 28 metres wide on a road to the north, whose way on is a main road with another limit, as it itself is on the map. */
  const ring = { south: [0, -14], east: [14, 0], north: [0, 14], west: [-14, 0] } as const;
  const roads = townOf({
    spots: { ...ring, ...{ farSouth: [0, -300], farEast: [400, 0], farNorth: [0, 400] } },
    streets: [
      {
        ...{ name: '', limit: 60, is: ['oneWay', 'ring', 'mainRoad'] },
        through: ['south', 'east', 'north', 'west', 'south'],
      },
      { name: 'Södra vägen', limit: 40, through: ['farSouth', 'south'] },
      { name: 'Norra vägen', limit: 60, is: ['mainRoad'], through: ['north', 'farNorth'] },
      { name: 'Östra vägen', limit: 60, through: ['east', 'farEast'] },
    ],
  });
  const north = [[0, -300], ring.south, ring.east, ring.north, [0, 400]] as const;
  /** Where the car has left it, along the way. */
  const out = 286 + 2 * Math.hypot(14, 14);
  const near = (metres: number) => String(Math.round((out + metres) / 10) * 10);

  it('stand a while after the roundabout, both on one post, and none before it or in it', () => {
    expect(driveOn(roads, north).signs).toEqual([`c31-60 ${near(40)} map`, `b4 ${near(40)} map`]);
  });

  it('stand where a photograph shows them, and one just inside the roundabout is the first after it', () => {
    const photos = [
      { code: 'c31-60', at: [6, 35], faces: 180 },
      { code: 'b4', at: [12, 9], faces: 135 },
    ] as const;
    const { signs } = driveOn(roads, north, ...photos);
    expect(signs).toEqual([`b4 ${near(8)} 2508`, `c31-60 ${near(21)} 2508`]);
  });

  it('are not those at another way out', () => {
    const photo = { code: 'a9', at: [16, -6], faces: 215 } as const;
    expect(driveOn(roads, north, photo).signs.filter((sign) => sign.startsWith('a9'))).toEqual([]);
  });

  it('stand after a turn at a crossroads too, but a limit only where somebody photographed it', () => {
    const cross = townOf({
      spots: { west: [0, 0], cross: [400, 0], east: [800, 0], north: [400, 400] },
      streets: [
        { name: 'Gatan', kind: 'residential', limit: 40, through: ['west', 'cross', 'east'] },
        {
          ...{ name: 'Vägen', kind: 'secondary', limit: 60, is: ['mainRoad'] },
          through: ['cross', 'north'],
        },
      ],
    });
    const left = [
      [0, 0],
      [400, 0],
      [400, 400],
    ] as const;
    expect(driveOn(cross, left).signs).toEqual(['b4 440 map']);
    const photo = { code: 'c31-60', at: [406, 30], faces: 180 } as const;
    expect(driveOn(cross, left, photo).signs).toEqual(['c31-60 430 2508', 'b4 440 map']);
  });
});
