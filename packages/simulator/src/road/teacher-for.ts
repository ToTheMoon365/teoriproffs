// The teacher and the driver by the rules who know what a drive is about.
import type { Help } from '../teacher.ts';

import { CountryStandIn } from './country/stand-in.ts';
import type { CountryTeacher } from './country/teacher.ts';
import { DeerTeacher } from './country/animals.ts';
import { AsideTeacher } from './country/aside.ts';
import { isLeftTurn, isOnCountryRoad, type CountryEvent, type RoadEvent } from './events.ts';
import { FollowingTeacher } from './country/following.ts';
import { MotorwayStandIn } from './motorway/stand-in.ts';
import { MotorwayTeacher } from './motorway/teacher.ts';
import { OvertakenTeacher } from './country/overtaken.ts';
import { OvertakingTeacher } from './country/overtaking.ts';
import { RailsTeacher } from './country/rails.ts';
import { AsideStandIn, WalkerStandIn } from './country/slow-stand-in.ts';
import { BendTeacher, OutOfVillageTeacher, VillageTeacher } from './country/slowing.ts';
import { TurningStandIn } from './country/turning-stand-in.ts';
import { TurningTeacher } from './country/turning.ts';
import { WalkerTeacher } from './country/walker.ts';
import type { RoadManner, RoadStandIn } from './stand-in.ts';
import type { Around, RoadTeacher } from './teacher.ts';

function onCountryRoad(around: Around, event: CountryEvent, help: Help): CountryTeacher {
  switch (event) {
    case 'ahead':
    case 'closeBehind':
    case 'turnsLeft':
      return new FollowingTeacher(around, event, help);
    case 'bend':
      return new BendTeacher(around, event, help);
    case 'village':
      return new VillageTeacher(around, event, help);
    case 'outOfVillage':
      return new OutOfVillageTeacher(around, event, help);
    case 'tractor':
    case 'cyclist':
    case 'slowCar':
    case 'shortGap':
    case 'wholeLine':
    case 'passedFirst':
      return new OvertakingTeacher(around, event, help);
    case 'overtaken':
      return new OvertakenTeacher(around, help);
    case 'barriers':
    case 'queueAtRails':
    case 'openRails':
    case 'redLight':
    case 'barriersRise':
      return new RailsTeacher(around, event, help);
    case 'deer':
      return new DeerTeacher(around, help);
    case 'walker':
      return new WalkerTeacher(around, help);
    case 'queueBehind':
      return new AsideTeacher(around, help);
    case 'leftFree':
    case 'leftClose':
    case 'leftMeets':
    case 'leftQueue':
    case 'leftHidden':
    case 'leftPassed':
      return new TurningTeacher(around, event, help);
  }
}

/** The teacher beside the learner in a drive. */
export const teacherFor = (around: Around, event: RoadEvent, help: Help): RoadTeacher =>
  isOnCountryRoad(event)
    ? onCountryRoad(around, event, help)
    : new MotorwayTeacher(around, event, help);

/** Somebody who drives there in the learner's place, by the rules or with a mistake. */
export function standInFor(around: Around, event: RoadEvent, manner: RoadManner): RoadStandIn {
  if (isLeftTurn(event)) return new TurningStandIn(around, event, manner);
  if (event === 'walker') return new WalkerStandIn(around, manner);
  if (event === 'queueBehind') return new AsideStandIn(around, manner);
  return isOnCountryRoad(event)
    ? new CountryStandIn(around, event, manner)
    : new MotorwayStandIn(around, event, manner);
}
