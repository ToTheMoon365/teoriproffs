import { describe, expect, test } from 'vitest';

import { mapFileOf, sourcesOf } from './shipped.ts';

describe('the source map of a bundle', () => {
  test('a bundle of the app has it beside it', () => {
    expect(mapFileOf('entry-1234.hbc', '\u0000\u0001')).toBe('entry-1234.hbc.map');
  });

  test('a bundle of a web view names it in its last lines', () => {
    const end = '__r(2576);\n//# sourceMappingURL=e0da.map\n//# debugId=3e58';
    expect(mapFileOf('4b96.js', end)).toBe('e0da.map');
  });

  test('its sources, in one list or in parts', () => {
    const [react, three] = ['/node_modules/react/index.js', '/node_modules/three/build/three.js'];
    expect(sourcesOf({ sources: [react, null] })).toEqual([react]);
    expect(
      sourcesOf({ sections: [{ map: { sources: [react] } }, { map: { sources: [three] } }] }),
    ).toEqual([react, three]);
    expect(sourcesOf({ mappings: '' })).toEqual([]);
  });
});
