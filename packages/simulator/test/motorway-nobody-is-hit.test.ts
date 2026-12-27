import { describe, expect, it } from 'vitest';

import { motorwayEvents, type MotorwayEvent } from '../src/index.ts';
import { random } from '../src/random.ts';
import { helpOf, timeout } from './drives.ts';
import { handle, whoTouch, type Act } from './road-drives.ts';

/** What a learner does who presses and taps without a thought: something new every now and then. */
function wild(seed: number): (readonly [number, Act])[] {
  const chance = random(seed * 31 + 7);
  const brakes = seed % 2 === 0 ? 0.3 : 0.15;
  const acts: (readonly [number, Act])[] = [];
  for (let at = 0; at < 90; at += 0.2 + chance() * 3.5) {
    const what = chance();
    acts.push([at, what < 0.6 ? 'gas' : what < 1 - brakes ? 'roll' : 'brake']);
    if (chance() < 0.45) acts.push([at, chance() < 0.55 ? 'left' : 'right']);
  }
  return acts;
}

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
