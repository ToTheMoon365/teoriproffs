import { tmpdir } from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { driveIn, isAtHome, isInRepository } from './receive.ts';

describe('TC-CMS-060 the drives that a tester sends', () => {
  it('come only from the home network', () => {
    for (const address of ['127.0.0.1', '::1', '192.168.8.24', '::ffff:10.0.0.7', '172.20.1.1'])
      expect(isAtHome(address)).toBe(true);
    for (const address of [undefined, '8.8.8.8', '172.32.0.1', '2001:db8::1', '192.169.1.1'])
      expect(isAtHome(address)).toBe(false);
  });

  it('never come into the repository', () => {
    const here = import.meta.dirname;
    for (const folder of [here, path.join(here, '../..'), path.join(here, '../../.git')])
      expect(isInRepository(folder)).toBe(true);
    for (const folder of [tmpdir(), path.join(here, '../../..')])
      expect(isInRepository(folder)).toBe(false);
  });

  it('have a number and places', () => {
    expect(driveIn('{"drive":1767000000000,"fixes":[]}')).toBe(1767000000000);
    for (const text of ['', '[]', '{"drive":"../x","fixes":[]}', '{"drive":1}', 'null'])
      expect(driveIn(text)).toBeUndefined();
  });
});
