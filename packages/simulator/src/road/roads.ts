// The long roads of the simulator: which one a place is, and on which one
// something happens.
import type { RoadPlace } from '../scene.ts';

import { countryRoad } from './country-road.ts';
import { isOnCountryRoad, type RoadEvent } from './events.ts';
import { motorway } from './motorway.ts';
import type { Road } from './road.ts';

/** The road of a place. */
export const roadAt = ({ kind }: RoadPlace): Road =>
  kind === 'countryRoad' ? countryRoad() : motorway();

/** The road where an event happens. */
export const longRoadOf = (event: RoadEvent): Road =>
  isOnCountryRoad(event) ? countryRoad() : motorway();
