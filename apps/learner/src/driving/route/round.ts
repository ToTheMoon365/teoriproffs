// A recorded drive and what the app found on it (EP-024). The phone itself
// works it out, from its own map of the area. Before the first drive the page
// shows a round that nobody drove, on real streets of Gothenburg with the
// errors of a phone, which tools/roads/example.ts makes.
import {
  followDrive,
  judgeDrive,
  numbersIn,
  paceOf,
  Roads,
  standingIn,
  type Drive,
  type Felt,
  type Fix,
  type Followed,
  type LandPack,
  type Notice,
  type RoadPack,
  type SignPack,
  type Slice,
  type Spot,
} from '@teoriproffs/simulator/route';

import { isSameRing, samePlace, type Answers } from '../record/answers';
import { feltOf, fixesOf } from '../record/drives';

import { areaOf, dayOf, signsOf } from './areas';
import example from './example.json';

/** Where a drive went, on the map of the app. */
export interface Followable extends Followed {
  readonly roads: Roads;
  /** The file with the map of the area: the example's, that of an area, or none for a drive outside them. */
  readonly map: 'example' | { readonly area: string } | undefined;
  /** The day of that map, and that of its signs. */
  readonly day: string;
  /** Who found the signs beside its roads on photographs, or nothing where the app has none of those. */
  readonly signsBy: string | undefined;
  /** Where the phone was, for a drive outside the maps that the app has. */
  readonly trace: readonly Spot[];
  /** How fast they drove, in slices of the drive that are as long as each other. */
  readonly pace: readonly (Slice | undefined)[];
  /** How far they drove in metres, from which second and for how long. */
  readonly length: number;
  readonly from: number;
  readonly lasted: number;
  /** The houses, the trees and the green land of the map, for the film. */
  readonly land: LandPack | undefined;
}

/** The same drive with what it met and how it went. */
export type Round = Followable & Drive;

/** In how many slices the page shows the speed. One is some two or three dp wide on a phone. */
const slices = 120;

/** A map without a road, for a drive outside the maps that the app has. */
const nothing: RoadPack = {
  area: '',
  day: '',
  credit: '',
  names: [''],
  points: '',
  marks: '',
  roads: '',
  parks: '',
};

function followed(
  pack: RoadPack,
  roads: Roads,
  map: Round['map'],
  fixes: readonly Fix[],
  felt: readonly Felt[],
  signs?: SignPack,
): Followable {
  const drive = followDrive(roads, fixes, felt, signs && standingIn(signs, roads));
  const from = fixes[0]?.at ?? 0;
  const lasted = (fixes.at(-1)?.at ?? 0) - from;
  const trace = traceOf(roads, fixes);
  return {
    ...drive,
    roads,
    map,
    day: dayOf(pack, signs),
    signsBy: signs?.credit,
    trace,
    pace: paceOf(roads, drive.ways, { from, lasted }, slices),
    length:
      drive.ways.length > 0
        ? drive.parts.reduce((sum, { length }) => sum + length, 0)
        : lengthOf(trace),
    from,
    lasted,
    land: pack.land,
  };
}

/** The places of the phone, without the small steps of a car that stands still. */
function traceOf(roads: Roads, fixes: readonly Fix[]): readonly Spot[] {
  const trace: Spot[] = [];
  for (const { north, east, accuracy } of fixes) {
    if (accuracy > 60) continue;
    const spot = roads.placeOf(north, east);
    const last = trace.at(-1);
    if (last === undefined || Math.hypot(spot.x - last.x, spot.y - last.y) > 12) trace.push(spot);
  }
  return trace;
}

function lengthOf(trace: readonly Spot[]): number {
  return trace.reduce((sum, { x, y }, i) => {
    const last = trace[i - 1];
    return last === undefined ? 0 : sum + Math.hypot(x - last.x, y - last.y);
  }, 0);
}

/** The numbers of the file: the second, the steps north and east, the speed and the heading. */
function fixesIn(numbers: readonly number[], accuracy: number): readonly Fix[] {
  const fixes: Fix[] = [];
  let [north, east] = [0, 0];
  for (let i = 0; i + 4 < numbers.length; i += 5) {
    const [at = 0, up = 0, right = 0, speed = 0, heading = -1] = numbers.slice(i, i + 5);
    north += up;
    east += right;
    fixes.push({
      at,
      north: north / 1e6,
      east: east / 1e6,
      speed: speed / 100,
      heading: heading < 0 ? undefined : heading,
      accuracy,
    });
  }
  return fixes;
}

/** The drives that the phone has followed since the app opened: the example as 0, and the others by their numbers. */
const known = new Map<number, Followable>();

/** Follows a drive over the map, or the example that nobody drove. A long drive takes a phone a while, and only once. */
export function follow(drive: number | undefined): Followable {
  const key = drive ?? 0;
  const before = known.get(key);
  if (before !== undefined) return before;
  const way = drive === undefined ? exampleWay() : recordedWay(drive);
  known.set(key, way);
  return way;
}

/** The name of a thing to practise, by which its drive remembers it. */
export const nameOf = ({ kind, at }: Notice): string => `${kind}-${String(Math.round(at))}`;

/** What a drive met and how it went, as the two in the car say that it was. */
export function judged(way: Followable, { signs, rings, denied, lanes }: Answers): Round {
  /** Finds what they said of a place, by where it is in the area. */
  const saidAt = <Said extends { readonly north: number; readonly east: number }>(
    all: readonly Said[],
  ) => {
    const said = all.map((one) => ({ one, ...way.roads.placeOf(one.north, one.east) }));
    return ({ x, y }: Spot) => said.find((at) => Math.hypot(at.x - x, at.y - y) < samePlace)?.one;
  };
  const [sign, counted] = [saidAt(signs), saidAt(rings)];
  const round = {
    ...way,
    ...judgeDrive(way.roads, way, {
      signs: (crossroads) => sign(crossroads)?.stands,
      ringCount: (middle) => counted(middle)?.lanes,
      ringLane: (ring) => lanes.find((one) => isSameRing(one, ring))?.lane,
    }),
  };
  return believed(
    round,
    round.notices.filter((notice) => denied.includes(nameOf(notice))),
  );
}

/** The day of the example's map. */
export const exampleDay = example.pack.day;

/** What a phone would have said on the example, which nobody drove. */
export function exampleFixes(): readonly Fix[] {
  return fixesIn(numbersIn(example.drive), example.accuracy);
}

/** How that phone would have felt the car turn, in so many sums a second. */
export function exampleFelt(): readonly Felt[] {
  return numbersIn(example.felt).map((turned, i) => ({
    at: (i + 1) / example.sums,
    // The file has them in ten-thousandths of a radian.
    turned: turned / 1e4,
  }));
}

function exampleWay(): Followable {
  const pack = example.pack as unknown as RoadPack;
  return followed(pack, new Roads(pack), 'example', exampleFixes(), exampleFelt());
}

function recordedWay(drive: number): Followable {
  const fixes = fixesOf(drive);
  const area = areaOf(fixes);
  const pack = area?.pack ?? nothing;
  const map = area && { area: area.file };
  const signs = area && signsOf(area.file);
  return followed(pack, new Roads(pack, fixes), map, fixes, feltOf(drive), signs);
}

/** The round as the two in the car say that it was. What they deny went well. */
function believed(round: Round, denied: readonly Notice[]): Round {
  const isRight = (notice: Notice) => !denied.includes(notice);
  return {
    ...round,
    notices: round.notices.filter(isRight),
    areas: round.areas.map((area) => {
      // The speed counts seconds, and the other areas count times.
      const more = area.notices
        .filter((notice) => !isRight(notice))
        .reduce((sum, notice) => sum + (notice.kind === 'fast' ? notice.lasted : 1), 0);
      return {
        ...area,
        notices: area.notices.filter(isRight),
        well: Math.min(area.all, area.well + more),
      };
    }),
  };
}
