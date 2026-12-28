// Who comes in a drive on a road, by its event and its seed.
import { castOnCountryRoad } from './country/cast.ts';
import { Casting, type Cast } from './casting.ts';
import { isOnCountryRoad, type RoadEvent } from './events.ts';
import { castOnMotorway } from './motorway/cast.ts';
import type { Road } from './road.ts';

/**
 * The seeds of the traffic that a learner can meet. Each was tried (TC-APP-331,
 * TC-APP-332): a driver who keeps to the rules gets no remark, and each mistake
 * from the list gets one. Most seeds do. With a row there also has to be
 * somebody whom one hinders by coming over without a look.
 */
const tried: Readonly<Partial<Record<RoadEvent, readonly number[]>>> = {
  onInRow: [4, 6, 14, 18, 19, 24, 40, 44, 48, 49, 55, 56],
  // Every other time a train comes, and the first time it does.
  openRails: [5, 1, 7, 2, 8, 3, 9, 4, 11, 6, 12, 10],
};
const twelve: readonly number[] = Array.from({ length: 12 }, (_, index) => index + 1);
export const triedOnRoad = (event: RoadEvent): readonly number[] => tried[event] ?? twelve;

/** The seed for a drive by its number in a row of drives, in which 12 in a row all have different traffic. */
export function seedOnRoad(event: RoadEvent, number: number): number {
  const seeds = triedOnRoad(event);
  return seeds[number % seeds.length]!;
}

/**
 * Everyone in a drive but the learner, and what else comes there.
 *
 * @param before For how long everyone has driven already where the drive of a learner begins, in seconds.
 */
export function castOf(road: Road, event: RoadEvent, seed: number, before = 0): Cast {
  const casting = new Casting(road, event, seed, before);
  return isOnCountryRoad(event)
    ? castOnCountryRoad(casting, road, event)
    : castOnMotorway(casting, road, event);
}
