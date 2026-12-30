// Everything that the app finds out about a recorded drive (EP-024), in the
// order in which one thing needs the other. To follow the way over the map
// takes the longest and is done once. What the two in the car say later of a
// sign changes only what the drive met and how it went.
import { assess, type Assessed } from './assessment.ts';
import { changesOf, turningOn, type Change } from './changes.ts';
import { heldOf, type Held } from './held.ts';
import { staysOf, wayOf, type Fix, type Stay, type Way } from './match.ts';
import { asksForSign, noticesOf, type Notice } from './notices.ts';
import type { Roads } from './pack.ts';
import { partsOf, type Part } from './parts.ts';
import {
  isSlip,
  placesOf,
  ringsOn,
  slipsOn,
  type Place,
  type Ring,
  type SaidCount,
  type SaidLane,
  type Signs,
  type Slip,
  type Took,
} from './places.ts';
import { ringLanesOf, type RingLanes } from './ringLanes.ts';
import { roadSignsOf, type RoadSign } from './roadSigns.ts';
import { slipLanesOf, type SlipLaneAt } from './slipLanes.ts';
import { passedOn, type Passed, type Standing } from './standing.ts';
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
  /** How it went through each roundabout if that has two lanes, in the inner one and in the outer one, and how likely each of them is. */
  readonly ringLanes: readonly RingLanes[];
  /** The lanes by which it came on to a great road and left it, and where it went over between the two. */
  readonly slipLanes: readonly SlipLaneAt[];
  /** The signs that somebody has photographed beside the roads near it, and those of them that it went past. */
  readonly standing: readonly Standing[];
  readonly passed: readonly Passed[];
}

export type Ask =
  /** Whether a sign stands where they came too fast for the right-hand rule. */
  | Extract<Notice, { kind: 'couldNotStop' }>
  /** Whether they had to give way where they came in beside the others, or had a lane of their own. */
  | (Pick<Place, 'at' | 'name'> & { readonly kind: 'cameIn'; readonly place: Place });

/** What the two in the car say of a drive. Each of them answers nothing while they have not said it. */
export interface Said {
  readonly signs?: Signs;
  readonly ringCount?: SaidCount;
  readonly ringLane?: SaidLane;
}

export interface Drive extends Followed {
  /** What it met. */
  readonly places: readonly Place[];
  /** The signs that it went past, in the order of its ways. */
  readonly signs: readonly RoadSign[];
  /** What held the car back: red lights, somebody to wait for and queues. */
  readonly held: readonly Held[];
  /** What to look at, the most dangerous first. */
  readonly notices: readonly Notice[];
  /** What the map does not say and only the two in the car know, in the order they drove. */
  readonly asks: readonly Ask[];
  /** How it went, area by area. */
  readonly areas: readonly Assessed[];
}

/** What the phone said of its places, how it felt the car turn, and which signs somebody has photographed there. */
export function followDrive(
  roads: Roads,
  fixes: readonly Fix[],
  felt: readonly Felt[] = [],
  standing: readonly Standing[] = [],
): Followed {
  const stays = staysOf(roads, fixes);
  const ways = wayOf(roads, fixes, stays);
  const turning = turningOn(roads, ways, fixes, felt);
  return {
    ways,
    stays,
    parts: partsOf(roads, ways, stays),
    changes: changesOf(roads, ways, fixes, turning),
    ringLanes: ringLanesOf(roads, ways, fixes, turning, ringsOn(roads, ways)),
    slipLanes: slipLanesOf(roads, ways, fixes, turning, slipsOn(roads, ways)),
    ...{ standing, passed: passedOn(roads, ways, standing) },
  };
}

/** What a drive met and how it went. What the two in the car say goes before the map and the phone. */
export function judgeDrive(roads: Roads, followed: Followed, said: Said = {}): Drive {
  const { ways, stays, changes, ringLanes, slipLanes } = followed;
  const places = placesOf(
    ...([roads, ways, stays, said.signs, changes] as const),
    (ring) => ringAsSaid(ring, ringLanes, said),
    followed,
  ).map((place) => (isSlip(place) ? withLane(place, slipLanes) : place));
  const held = heldOf(roads, ways, places);
  const all = noticesOf(roads, ways, places, held);
  const notices = all.filter((notice) => !asksForSign(notice));
  return {
    ...followed,
    places,
    signs: roadSignsOf(roads, ways, places, followed.passed),
    held,
    notices,
    asks: [...onceAStreet(all.filter(asksForSign)), ...lanesAsked(places)].sort(
      (one, other) => one.at - other.at,
    ),
    areas: assess(roads, ways, places, notices, held),
  };
}

/** A roundabout with as many lanes as they say, and with the lane that they took where it has two. */
function ringAsSaid(
  ring: Ring,
  ringLanes: readonly RingLanes[],
  { ringCount, ringLane }: Said,
): Ring {
  if (ring.size === 'small') return ring;
  const count = ringCount?.(ring.middle);
  const counted: Ring =
    count === undefined
      ? ring
      : {
          ...ring,
          ...{ size: count === 2 ? 'twoLanes' : 'oneLane', knownBy: 'them', outerEnds: undefined },
        };
  const both = ringLanes.find(({ way, from }) => way === ring.way && from === ring.from);
  if (counted.size !== 'twoLanes' || both === undefined) return counted;
  return { ...counted, took: tookOf(both, ringLane?.(ring), counted.outerEnds !== undefined) };
}

/** A slip road with the lane beside the great road, where one knows of it. */
function withLane(slip: Slip, slipLanes: readonly SlipLaneAt[]): Slip {
  const there = slipLanes.find(({ way, from }) => way === slip.way && from === slip.from);
  return there === undefined ? slip : { ...slip, lane: there.lane };
}

/** How sure the phone has to be of a lane in a roundabout, or the app says that it guesses. */
const sure = 0.9;

function tookOf(
  { inner, outer }: RingLanes,
  said: Took['lane'] | undefined,
  outerEnds: boolean,
): Took {
  const lane = said ?? (inner.share > outer.share ? 'inner' : 'outer');
  const { share, ...way } = lane === 'inner' ? inner : outer;
  if (said !== undefined) return { lane, ...way, by: 'them' };
  if (share < sure) return { lane, ...way, by: 'habit' };
  return { lane, ...way, by: outerEnds && lane === 'inner' ? 'map' : 'phone' };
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
  judgeDrive(roads, followDrive(roads, fixes), signs === undefined ? {} : { signs });
