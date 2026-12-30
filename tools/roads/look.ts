// Tells what the app finds on a drive that a tester sent (receive.ts), place by
// place, so that each sign can be held against the street where they drove:
//   node tools/roads/look.ts <the map of the area.json> <the drive.json>
// It names streets and prints no positions, but it is as personal as the drive: it
// stays on this computer (README.md).
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import {
  followDrive,
  judgeDrive,
  Roads,
  type Felt,
  type Fix,
  type Road,
  type RoadPack,
} from '@teoriproffs/simulator/route';

/** The drive in lines: what they met and when, where they changed lanes, and then where the kind of the road changed. */
export function tellDrive(
  pack: RoadPack,
  fixes: readonly Fix[],
  felt: readonly Felt[] = [],
): readonly string[] {
  const roads = new Roads(pack, fixes);
  const { places, ways, changes } = judgeDrive(roads, followDrive(roads, fixes, felt));
  const from = fixes[0]?.at ?? 0;
  const clock = (at: number) => {
    const seconds = Math.round(at - from);
    return `${String(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, '0')}`;
  };
  const roadAt = ({ way: index, from: along }: { readonly way: number; readonly from: number }) => {
    const way = ways[index];
    const step = way?.steps[way.starts.findLastIndex((start) => start <= along)];
    return step === undefined ? '' : ` on ${tellRoad(roads.roadOf(step))}`;
  };
  const met = places.map((place) => {
    const rule = place.kind === 'crossroads' ? ` (${place.rule}, ${place.turn})` : '';
    return `${clock(place.at)} ${place.kind}${rule}${roadAt(place)}`;
  });
  const lanes = changes?.map(
    (change) =>
      `${clock(change.at)} to the ${change.side}, lane ${String(change.left)} to ${String(change.took)} of ${String(change.lanes.count)} from the right, in ${String(change.lasted)} s${roadAt(change)}`,
  ) ?? ['The phone could not tell.'];
  const kinds = ways.flatMap(({ steps, starts }) => {
    const told = steps.map((step) => tellRoad(roads.roadOf(step)));
    return told.flatMap((road, i) =>
      road === told[i - 1] ? [] : [`${String(Math.round(starts[i] ?? 0))} m ${road}`],
    );
  });
  return ['What they met:', ...met, 'Changes of lanes:', ...lanes, 'The roads:', ...kinds];
}

const tellRoad = ({ name, limit, mainRoad, town, motorRoad, kind }: Road): string =>
  [
    name === '' ? `a ${kind} without a name` : name,
    limit === undefined ? 'no limit known' : String(limit),
    mainRoad ? 'main road' : 'no main road',
    town ? 'in a built-up area' : 'outside built-up areas',
    ...(motorRoad ? ['road for motor vehicles'] : []),
  ].join(', ');

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [map, sent] = process.argv
    .slice(2)
    .map((file) => JSON.parse(readFileSync(file, 'utf8')) as unknown);
  if (map === undefined || sent === undefined) {
    throw new Error('Say which map and which drive: node tools/roads/look.ts <map> <drive>');
  }
  const { fixes, felt } = sent as { fixes: Fix[]; felt?: Felt[] };
  console.log(tellDrive(map as RoadPack, fixes, felt).join('\n'));
}
