import { describe, expect, it } from 'vitest';

import { countryEvents, type CountryEvent } from '../src/index.ts';
import { helpOf, timeout } from './drives.ts';
import { handle, whoIsHit, whoTouch, wild } from './road-drives.ts';

/** Drives an event many times without a thought, and gives who was hit and which drives never ended. */
function drives(event: CountryEvent, seeds: number): string[] {
  return Array.from({ length: seeds }, (_, index) => index + 1).flatMap((seed) => {
    let hit: string | undefined;
    const { drive } = handle(event, { seed, help: helpOf(seed), acts: wild(seed) }, (now) => {
      hit ??= whoTouch(now) ?? whoIsHit(now);
    });
    return [
      ...(hit === undefined ? [] : [`${String(seed)}: ${hit}`]),
      ...(drive.ended === undefined ? [`${String(seed)} never ended`] : []),
    ];
  });
}

describe('TC-APP-372 nobody is hit on the country road (SYS-185)', { timeout }, () => {
  it.each(countryEvents)('whatever the learner does: %s', (event) => {
    expect(drives(event, 25)).toEqual([]);
  });
});
