// Where a driver has to decide something in each drive, for the list (SYS-182).
import { sharpBend, village } from './country-road.ts';
import { gapTo, noseOf } from './driver.ts';
import { startIn, type RoadEvent } from './events.ts';
import { exit } from './motorway.ts';
import type { Around } from './teacher.ts';

/** Whether a drive has come so far that its driver has to decide something, after so many seconds. */
export function decidesIn(event: RoadEvent, around: Around, seconds: number): boolean {
  const { car, about, crossing, deer } = around;
  const { driver } = car;
  const { s } = driver;
  const [first] = about;
  switch (event) {
    case 'on':
    case 'onInRow':
    case 'onByLorry':
    case 'onShort':
      return s > startIn(event).s + 36;
    case 'off':
    case 'offQueue':
      return s > exit.opens - 170;
    case 'offByLorry':
      return s > exit.opens - 270;
    case 'pass':
      return first !== undefined && gapTo(driver, first) < 97;
    case 'passTwo':
      // Beside two there is something to decide when the first of them is behind.
      return first !== undefined && first.s < s - 4;
    case 'fastBehind':
    case 'blindSpot':
      return seconds > 1.6;
    case 'letIn':
    case 'letInFull':
      return s > startIn(event).s + 92;
    case 'ahead':
      return first !== undefined && first.signal !== 'straight';
    case 'closeBehind':
      return seconds > 2.2;
    case 'bend':
      return s > sharpBend.sign + 16;
    case 'village':
      return s > village.from - 132;
    case 'tractor':
    case 'cyclist':
      return first !== undefined && gapTo(driver, first) < 58;
    case 'barriers':
      return crossing?.isClosed === true;
    case 'queueAtRails':
      return crossing !== undefined && noseOf(driver) > crossing.line - 88;
    case 'openRails':
      return crossing !== undefined && noseOf(driver) > crossing.line - 128;
    case 'deer':
      return deer?.began !== undefined;
  }
}
