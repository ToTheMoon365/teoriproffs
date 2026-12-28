// Where a driver has to decide something in each drive, for the list (SYS-182).
import { layBy, sharpBend, sideRoads, village } from './country-road.ts';
import { gapTo, noseOf } from './driver.ts';
import { startIn, type RoadEvent } from './events.ts';
import { exit } from './motorway.ts';
import { noseOfTowards } from './passing.ts';
import type { Around } from './teacher.ts';

/** So far before the side road one decides how to turn off to it, in metres. */
const turnsIn = 176;

/** Whether a drive has come so far that its driver has to decide something, after so many seconds. */
export function decidesIn(event: RoadEvent, around: Around, seconds: number): boolean {
  const { car, about, crossing, deer, onFoot, traffic } = around;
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
    case 'turnsLeft':
      return first !== undefined && first.signal !== 'straight';
    case 'closeBehind':
      return seconds > 2.2;
    case 'bend':
      return s > sharpBend.sign + 16;
    case 'village':
      return s > village.from - 132;
    case 'tractor':
    case 'cyclist':
    case 'wholeLine':
      return first !== undefined && gapTo(driver, first) < 58;
    case 'passedFirst':
      return first !== undefined && gapTo(driver, first) < 80;
    case 'slowCar':
    case 'shortGap': {
      // Those who come first have driven by.
      const next = traffic.nextTowards();
      const free = next === undefined ? Infinity : noseOfTowards(next) - noseOf(driver);
      const isBehind = first !== undefined && gapTo(driver, first) < 80;
      return isBehind && free > (event === 'slowCar' ? 400 : 160);
    }
    case 'overtaken':
      return traffic.passer?.hasBegun === true;
    case 'barriers':
      return crossing?.isClosed === true;
    case 'queueAtRails':
      return crossing !== undefined && noseOf(driver) > crossing.line - 88;
    case 'openRails':
    case 'redLight':
      return crossing !== undefined && noseOf(driver) > crossing.line - 128;
    case 'barriersRise':
      return crossing !== undefined && crossing.comesIn === undefined && crossing.now.down < 0.99;
    case 'deer':
      return deer?.began !== undefined;
    case 'outOfVillage':
      return s > village.to - 112;
    case 'walker':
      return onFoot !== undefined && onFoot.s - noseOf(driver) < 168;
    case 'queueBehind':
      return s > layBy.from - 78;
    case 'leftFree':
    case 'leftClose':
    case 'leftMeets':
    case 'leftQueue':
    case 'leftHidden':
    case 'leftPassed':
      return s > sideRoads.across.at - turnsIn;
  }
}
