import { existsSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { cellsOf, codeOf, codes, packOf, type Answer } from './signs.ts';

const area = { area: 'Test', day: '2026-12-30' };
/** A sign some metres north and east of a place, as Mapillary answers. */
const answer = (
  kind: string,
  [up, right]: readonly [number, number],
  { faces = 180, seen = '2025-08-01' }: { readonly faces?: number; readonly seen?: string } = {},
): Answer => ({
  id: `${kind} ${String(up)} ${String(right)} ${String(faces)} ${seen}`,
  object_value: kind,
  geometry: { coordinates: [11.9 + right / 59_540, 57.66 + up / 111_320] },
  aligned_direction: faces,
  last_seen_at: `${seen}T10:00:00+0000`,
});
/** The signs of a file as their code, when somebody last saw them and which way they face. */
const signsIn = ({ codes: names, signs }: ReturnType<typeof packOf>) => {
  const numbers = signs === '' ? [] : signs.split(' ').map(Number);
  return Array.from({ length: numbers.length / 5 }, (_, i) => {
    const [code = 0, , , faces, seen] = numbers.slice(5 * i, 5 * i + 5);
    return [names[code], seen, faces];
  });
};
const [bump, fifty, sixty] = [
  'warning--road-bump--g1',
  'regulatory--maximum-speed-limit-50--g1',
  'regulatory--maximum-speed-limit-60--g1',
];

describe('TC-CMS-065 the signs of an area', () => {
  it('have the codes of signs that Vägmärken has', () => {
    const own = new Set(Object.values(codes).map((code) => code.replace(/-.*$/u, '')));
    for (const code of own) {
      const sign = new URL(`../../content/se-b/road-signs/se-b-sign-${code}.yaml`, import.meta.url);
      expect([code, existsSync(sign)]).toEqual([code, true]);
    }
  });

  it('are a limit with its number, or nothing where no car heeds them', () => {
    expect(codeOf(fifty)).toBe('c31-50');
    expect(codeOf('regulatory--no-right-turn--g1')).toBe('c25-right');
    expect(codeOf('regulatory--no-parking--g1')).toBeUndefined();
    // On the photographs of Sweden this one was other signs.
    expect(codeOf('information--limited-access-road--g1')).toBeUndefined();
  });

  it('are each there once, as somebody last saw them', () => {
    const pack = packOf(
      [
        answer(fifty, [0, 0], { seen: '2019-07-01' }),
        answer(sixty, [6, 2], { seen: '2025-08-01', faces: 170 }),
        answer(fifty, [3, 1], { seen: '2025-08-01', faces: 0 }),
        answer(fifty, [60, 0], { seen: '2021-03-01' }),
        answer(bump, [6, 3], { seen: '2016-01-01' }),
        answer('regulatory--no-parking--g1', [30, 0]),
      ],
      area,
    );
    expect(pack).toMatchObject({ ...area, credit: 'Mapillary', codes: ['a9', 'c31-50', 'c31-60'] });
    expect(signsIn(pack)).toEqual([
      ['c31-50', 2508, 0],
      ['c31-60', 2508, 170],
      ['a9', 1601, 180],
      ['c31-50', 2103, 180],
    ]);
  });

  it('are left out where nobody knows their place or which way they face', () => {
    const { geometry, ...nowhere } = answer(bump, [0, 0]);
    const { aligned_direction: faces, ...turned } = answer(bump, [0, 0]);
    expect([geometry, faces]).not.toContain(undefined);
    expect(signsIn(packOf([nowhere], area))).toEqual([]);
    expect(signsIn(packOf([turned], area))).toEqual([]);
  });

  it('are asked for in parts that the service answers, which cover all of it', () => {
    const [south, west, north, east] = [57.61, 11.83, 57.77, 12.12] as const;
    const cells = cellsOf([south, west, north, east]);
    for (const [left, bottom, right, top] of cells) {
      expect((right - left) * (top - bottom)).toBeLessThan(0.01);
    }
    expect(Math.min(...cells.map(([left]) => left))).toBeLessThanOrEqual(west);
    expect(Math.min(...cells.map(([, bottom]) => bottom))).toBeLessThanOrEqual(south);
    expect(Math.max(...cells.map(([, , right]) => right))).toBeGreaterThanOrEqual(east);
    expect(Math.max(...cells.map(([, , , top]) => top))).toBeGreaterThanOrEqual(north);
    expect(cells).toHaveLength(4 * 4);
  });
});
