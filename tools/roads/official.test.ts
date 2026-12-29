import { deflateSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { flat, gives, marksOn, stretchesOf, withRegister, type Register } from './official.ts';
import type { OpenMap } from './pack.ts';
import { readPicture, type Raster } from './picture.ts';

const node = (id: number, lat: number, lon: number, tags = {}) =>
  ({ type: 'node', id, lat, lon, tags }) as const;
const way = (id: number, nodes: readonly number[], tags: Record<string, string>) =>
  ({ type: 'way', id, nodes, tags }) as const;

/** A street from west to east, and one from the south that ends on it. */
const open: OpenMap = {
  osm3s: { timestamp_osm_base: '2026-12-29T00:00:00Z' },
  elements: [
    node(1, 57.66, 11.9),
    node(2, 57.66, 11.904),
    node(3, 57.66, 11.908),
    node(4, 57.658, 11.904),
    way(10, [1, 2, 3], { highway: 'tertiary' }),
    way(11, [4, 2], { highway: 'residential' }),
  ],
};
/** The street from west to east is a main road, and the town begins at its middle. */
const has: Register['has'] = (line, [x, y]) =>
  line === 'mainRoad'
    ? Math.abs(y - flat(57.66, 0)[1]) < 10
    : line === 'town' && x > flat(0, 11.904)[0] - 1;
const made = (signs: Register['signs']) => withRegister(open, { has, signs });

describe('TC-CMS-059 the signs of the register in the open map', () => {
  it('makes the street a main road, and not the one that ends on it', () => {
    const { map } = made([]);
    const mainOf = (id: number) => map.elements.find((one) => one.id === id)?.tags?.priority_road;
    expect(mainOf(10)).toBe('designated');
    expect(mainOf(11)).toBeUndefined();
  });

  it('cuts a street where the built-up area begins', () => {
    const { map } = made([]);
    const parts = map.elements.filter(({ tags }) => tags?.highway === 'tertiary');
    expect(parts.map(({ nodes }) => nodes)).toEqual([
      [1, 2],
      [2, 3],
    ]);
    expect(parts.map(({ tags }) => tags?.['register:town'])).toEqual([undefined, 'yes']);
    expect(parts.map(({ tags }) => tags?.priority_road)).toEqual(['designated', 'designated']);
  });

  it('puts a sign on its road, for those who come to the crossing', () => {
    const { map, told } = made([{ sign: 'giveWay', at: flat(57.6599, 11.90402) }]);
    const sign = map.elements.find(({ tags }) => tags?.highway === 'give_way');
    expect(sign?.tags?.direction).toBe('forward');
    expect(sign?.lon).toBeCloseTo(11.904, 6);
    const road = map.elements.find(({ id }) => id === 11);
    expect(road?.nodes).toEqual([4, sign?.id, 2]);
    expect(told).toMatchObject({ giveWay: 1, stop: 0, known: 0, nowhere: 0 });
  });

  it('leaves a sign out where it is not clear who gives way', () => {
    // On the street that goes on, and as near the crossing as that it can be on any road.
    const onStreet = made([{ sign: 'stop', at: flat(57.66001, 11.90375) }]);
    expect(onStreet.told).toMatchObject({ stop: 0, unsure: 1 });
    // The street from the south ends there, so a sign in the middle is its.
    const { map, told } = made([{ sign: 'stop', at: flat(57.66, 11.904) }]);
    expect(told).toMatchObject({ stop: 1, unsure: 0 });
    const sign = map.elements.find(({ tags }) => tags?.highway === 'stop');
    expect(map.elements.find(({ id }) => id === 11)?.nodes).toEqual([4, sign?.id, 2]);
  });

  it('says who can give way at a crossing', () => {
    const arm = (degrees: number, isMain = false, comes = true) => ({
      turn: (degrees * Math.PI) / 180,
      ...{ isMain, comes },
    });
    const [east, west, south] = [arm(0), arm(180), arm(270)];
    const tee = [east, west, south];
    expect(tee.map((one) => gives(one, tee))).toEqual([false, false, true]);
    // The main road can turn in the crossing, and then the one that goes straight on gives way.
    const [mainEast, mainSouth] = [arm(0, true), arm(270, true)];
    const turns = [mainEast, west, mainSouth];
    expect(gives(west, turns)).toBe(true);
    const cross = [mainEast, arm(180, true), arm(90), south];
    expect(cross.map((one) => gives(one, cross))).toEqual([false, false, true, true]);
    expect(gives(arm(270, false, false), tee)).toBe(false);
  });

  it('leaves a sign that stands at no road', () => {
    expect(made([{ sign: 'stop', at: flat(57.655, 11.92) }]).told).toMatchObject({
      stop: 0,
      nowhere: 1,
    });
  });

  it('fills a short gap in a main road, and leaves a short touch of one', () => {
    const of = (...all: readonly (readonly [number, number])[]) =>
      stretchesOf(all.map(([metres, share]) => ({ metres, share })));
    expect(of([200, 1], [12, 0.2], [200, 1])).toEqual([true, true, true]);
    expect(of([200, 0], [12, 1])).toEqual([false, false]);
    expect(of([12, 1])).toEqual([true]);
  });
});

describe('TC-CMS-059 the pictures of the register', () => {
  const [width, height] = [40, 30];
  const picture = (inks: (x: number, y: number) => boolean): Raster => {
    const data = new Uint8Array(width * height * 4);
    for (let i = 0; i < width * height; i += 1)
      if (inks(i % width, Math.floor(i / width))) data.set([0, 0, 255, 255], i * 4);
    return { width, height, data };
  };
  const round = (left: number, top: number) => (x: number, y: number) =>
    Math.hypot(x - left, y - top) < 5;

  it('finds the middle of each sign, also of two that lie over each other', () => {
    expect(marksOn(picture(round(10, 12)))).toEqual([[10, 12]]);
    const [one, other] = [round(12, 12), round(20, 12)];
    const two = marksOn(picture((x, y) => one(x, y) || other(x, y)));
    expect(two).toHaveLength(2);
    expect(two[0]?.[0]).toBeCloseTo(12, 0);
    expect(two[1]?.[0]).toBeCloseTo(20, 0);
  });

  it('reads a PNG with each of its five filters', () => {
    const { data } = picture(round(20, 15));
    const line = width * 4;
    const lines = Array.from({ length: height }, (_, y) => {
      const filter = y % 5;
      const at = (x: number, row: number) => (x < 0 || row < 0 ? 0 : (data[row * line + x] ?? 0));
      const guess = (x: number) => {
        const [left, above, corner] = [at(x - 4, y), at(x, y - 1), at(x - 4, y - 1)];
        const about = left + above - corner;
        const best = [left, above, corner].sort(
          (a, b) => Math.abs(about - a) - Math.abs(about - b),
        )[0];
        return [0, left, above, (left + above) >> 1, best ?? 0][filter] ?? 0;
      };
      return Buffer.from([
        filter,
        ...Array.from({ length: line }, (__, x) => (at(x, y) - guess(x)) & 255),
      ]);
    });
    const part = (name: string, body: Buffer) => {
      const size = Buffer.alloc(4);
      size.writeUInt32BE(body.length);
      return Buffer.concat([size, Buffer.from(name, 'latin1'), body, Buffer.alloc(4)]);
    };
    const head = Buffer.alloc(13);
    head.writeUInt32BE(width, 0);
    head.writeUInt32BE(height, 4);
    head.set([8, 6, 0, 0, 0], 8);
    const file = Buffer.concat([
      Buffer.alloc(8),
      part('IHDR', head),
      part('IDAT', deflateSync(Buffer.concat(lines))),
      part('IEND', Buffer.alloc(0)),
    ]);
    expect(readPicture(file)).toEqual({ width, height, data });
  });
});
