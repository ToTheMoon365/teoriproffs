import { describe, expect, it } from 'vitest';

import { motorwayEvents, type MotorwayEvent } from '../src/index.ts';
import { helpOf, timeout } from './drives.ts';
import { handle, whoTouch, wild } from './road-drives.ts';

/** Drives an event many times without a thought, and gives who touched somebody and which drives never ended. */
function drives(event: MotorwayEvent, seeds: number): string[] {
  return Array.from({ length: seeds }, (_, index) => index + 1).flatMap((seed) => {
    let touched: string | undefined;
    const { drive } = handle(event, { seed, help: helpOf(seed), acts: wild(seed) }, (now) => {
      touched ??= whoTouch(now);
    });
    return [
      ...(touched === undefined ? [] : [`${String(seed)}: ${touched}`]),
      ...(drive.ended === undefined ? [`${String(seed)} never ended`] : []),
    ];
  });
}

describe('TC-APP-333 nobody is hit on the motorway (SWR-APP-445, SYS-185)', { timeout }, () => {
  it.each(motorwayEvents)('whatever the learner does: %s', (event) => {
    expect(drives(event, 25)).toEqual([]);
  });
});
