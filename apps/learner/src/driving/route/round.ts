// A recorded drive and what the app found on it (EP-024). The sketch shows a
// round that nobody drove, on real streets of Gothenburg with the errors of a
// phone, and the phone itself works out the rest, as it would after a real one.
// tools/roads/example.ts makes the file.
import {
  noticesOf,
  numbersIn,
  placesOf,
  Roads,
  wayOf,
  type Fix,
  type Notice,
  type Place,
  type RoadPack,
  type Way,
} from '@teoriproffs/simulator/route';

import example from './example.json';

export interface Round {
  readonly roads: Roads;
  /** The way that the drive took, in parts when the phone lost it in between. */
  readonly ways: readonly Way[];
  readonly places: readonly Place[];
  /** What to look at, the most dangerous first. */
  readonly notices: readonly Notice[];
  /** How far they drove in metres, and for how long in seconds. */
  readonly length: number;
  readonly lasted: number;
}

function roundOf(pack: RoadPack, fixes: readonly Fix[]): Round {
  const roads = new Roads(pack);
  const ways = wayOf(roads, fixes);
  const places = placesOf(roads, ways);
  const [first, last] = [fixes[0], fixes.at(-1)];
  return {
    roads,
    ways,
    places,
    notices: noticesOf(roads, ways, places),
    length: ways.reduce((sum, way) => sum + (way.starts.at(-1) ?? 0), 0),
    lasted: (last?.at ?? 0) - (first?.at ?? 0),
  };
}

/** The numbers of the file: the second, the steps north and east, the speed and the heading. */
function fixesOf(numbers: readonly number[], accuracy: number): readonly Fix[] {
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

let shown: Round | undefined;

/** The round of the sketch, which the phone works out once. */
export function exampleRound(): Round {
  shown ??= roundOf(example.pack, fixesOf(numbersIn(example.drive), example.accuracy));
  return shown;
}
