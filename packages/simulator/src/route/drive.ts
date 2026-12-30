// Everything that the app finds out about a recorded drive (EP-024), in the
// order in which one thing needs the other. To follow the way over the map
// takes the longest and is done once. What the two in the car say later of a
// sign changes only what the drive met and how it went.
import { assess, type Assessed } from './assessment.ts';
import { changesOf, type Change } from './changes.ts';
import { heldOf, type Held } from './held.ts';
import { staysOf, wayOf, type Fix, type Stay, type Way } from './match.ts';
import { asksForSign, noticesOf, type Notice } from './notices.ts';
import type { Roads } from './pack.ts';
import { partsOf, type Part } from './parts.ts';
import { placesOf, type Place, type Signs } from './places.ts';
import type { Felt } from './turning.ts';

/** Where a drive went. */
export interface Followed {
  /** The way that it took, in parts where the phone lost it or the car drove about in a car park. */
  readonly ways: readonly Way[];
  readonly stays: readonly Stay[];
  /** How much of it was in a town, on country roads and on a motorway, in the order they drove. */
  readonly parts: readonly Part[];
  /** Where it changed lanes, or nothing when the phone could not tell although there were lanes to change. */
  readonly changes: readonly Change[] | undefined;
}

export type Ask =
  /** Whether a sign stands where they came too fast for the right-hand rule. */
  | Extract<Notice, { kind: 'couldNotStop' }>
  /** Whether they had to give way where they came in beside the others, or had a lane of their own. */
  | (Pick<Place, 'at' | 'name'> & { readonly kind: 'cameIn'; readonly place: Place });

export interface Drive extends Followed {
  /** What it met. */
  readonly places: readonly Place[];
  /** What held the car back: red lights, somebody to wait for and queues. */
  readonly held: readonly Held[];
  /** What to look at, the most dangerous first. */
  readonly notices: readonly Notice[];
  /** What the map does not say and only the two in the car know, in the order they drove. */
  readonly asks: readonly Ask[];
  /** How it went, area by area. */
  readonly areas: readonly Assessed[];
}

/** What the phone said of its places, and how it felt the car turn. */
export function followDrive(
  roads: Roads,
  fixes: readonly Fix[],
  felt: readonly Felt[] = [],
): Followed {
  const stays = staysOf(roads, fixes);
  const ways = wayOf(roads, fixes, stays);
  return {
    ways,
    stays,
    parts: partsOf(roads, ways, stays),
    changes: changesOf(roads, ways, fixes, felt),
  };
}

export function judgeDrive(roads: Roads, followed: Followed, signs?: Signs): Drive {
  const { ways, stays, changes } = followed;
  const places = placesOf(roads, ways, stays, signs, changes);
  const held = heldOf(roads, ways, places);
  const all = noticesOf(roads, ways, places, held);
  const notices = all.filter((notice) => !asksForSign(notice));
  return {
    ...followed,
    places,
    held,
    notices,
    asks: [...onceAStreet(all.filter(asksForSign)), ...lanesAsked(places)].sort(
      (one, other) => one.at - other.at,
    ),
    areas: assess(roads, ways, places, notices, held),
  };
}

/** One question for each street is enough. */
const onceAStreet = <One extends Notice>(asks: readonly One[]): readonly One[] =>
  asks.filter(({ name }, i) => asks.findIndex((ask) => ask.name === name) === i);

/** Closer to each other than this, in metres, two places of a drive are the same one. */
const samePlace = 20;

/**
 * Where they came in beside the others and the map has neither a sign nor the lanes, each such place once. It asks where
 * they turned, for the page of a drive has the turns and says there who gives way.
 */
function lanesAsked(places: readonly Place[]): readonly Ask[] {
  const those = places.filter(
    (place) =>
      place.kind === 'crossroads' &&
      place.beside &&
      place.rule === 'unknown' &&
      place.turn !== 'straight',
  );
  return those
    .filter(
      ({ x, y }, i) => those.findIndex((one) => Math.hypot(one.x - x, one.y - y) < samePlace) === i,
    )
    .map((place) => ({ kind: 'cameIn', place, at: place.at, name: place.name }));
}

export const readDrive = (roads: Roads, fixes: readonly Fix[], signs?: Signs): Drive =>
  judgeDrive(roads, followDrive(roads, fixes), signs);
