// A recorded drive and what the app found on it (EP-024). The phone itself
// works it out, from its own map of the area. Before the first drive the page
// shows a round that nobody drove, on real streets of Gothenburg with the
// errors of a phone, which tools/roads/example.ts makes.
import {
  noticesOf,
  numbersIn,
  placesOf,
  Roads,
  wayOf,
  type Fix,
  type LandPack,
  type Notice,
  type Place,
  type RoadPack,
  type Spot,
  type Way,
} from '@teoriproffs/simulator/route';

import { fixesOf } from '../record/drives';

import { areaOf } from './areas';
import example from './example.json';

export interface Round {
  readonly roads: Roads;
  /** The way that the drive took, in parts when the phone lost it in between. */
  readonly ways: readonly Way[];
  /** Where the phone was, for a drive outside the maps that the app has. */
  readonly trace: readonly Spot[];
  readonly places: readonly Place[];
  /** What to look at, the most dangerous first. */
  readonly notices: readonly Notice[];
  /** How far they drove in metres, and for how long in seconds. */
  readonly length: number;
  readonly lasted: number;
  /** The houses, the trees and the green land of the map, for the film. */
  readonly land: LandPack | undefined;
}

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

function roundOf(pack: RoadPack, roads: Roads, fixes: readonly Fix[]): Round {
  const ways = wayOf(roads, fixes);
  const places = placesOf(roads, ways);
  const [first, last] = [fixes[0], fixes.at(-1)];
  const trace = traceOf(roads, fixes);
  return {
    roads,
    ways,
    trace,
    places,
    notices: noticesOf(roads, ways, places),
    length:
      ways.length > 0
        ? ways.reduce(
            (sum, { moments }) => sum + (moments.at(-1)?.along ?? 0) - (moments[0]?.along ?? 0),
            0,
          )
        : lengthOf(trace),
    lasted: (last?.at ?? 0) - (first?.at ?? 0),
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

/** The rounds that the phone has worked out since the app opened: the example as 0, and the drives by their numbers. */
const known = new Map<number, Round>();

/** The round of a drive, or the example that nobody drove. */
export function roundFor(drive: number | undefined): Round {
  const key = drive ?? 0;
  const before = known.get(key);
  if (before !== undefined) return before;
  const round = drive === undefined ? exampleRound() : recordedRound(drive);
  known.set(key, round);
  return round;
}

/** What a phone would have said on the example, which nobody drove. */
export function exampleFixes(): readonly Fix[] {
  return fixesIn(numbersIn(example.drive), example.accuracy);
}

function exampleRound(): Round {
  return roundOf(example.pack, new Roads(example.pack), exampleFixes());
}

function recordedRound(drive: number): Round {
  const fixes = fixesOf(drive);
  const pack = areaOf(fixes) ?? nothing;
  return roundOf(pack, new Roads(pack, fixes), fixes);
}
