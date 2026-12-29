// Tells what the app finds on a drive that a tester sent (receive.ts), place by
// place, so that each sign can be held against the street where they drove:
//   node tools/roads/look.ts <the map of the area.json> <the drive.json>
// It names streets and prints no positions, but it is as personal as the drive: it
// stays on this computer (README.md).
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import { readDrive, Roads, type Fix, type Road, type RoadPack } from '@teoriproffs/simulator/route';

/** The drive in lines: what they met and when, and then where the kind of the road changed. */
export function tellDrive(pack: RoadPack, fixes: readonly Fix[]): readonly string[] {
  const roads = new Roads(pack, fixes);
  const { places, ways } = readDrive(roads, fixes);
  const from = fixes[0]?.at ?? 0;
  const clock = (at: number) => {
    const seconds = Math.round(at - from);
    return `${String(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, '0')}`;
  };
  const met = places.map((place) => {
    const way = ways[place.way];
    const step = way?.steps[way.starts.findLastIndex((start) => start <= place.from)];
    const rule = place.kind === 'crossroads' ? ` (${place.rule}, ${place.turn})` : '';
    const road = step === undefined ? '' : ` on ${tellRoad(roads.roadOf(step))}`;
    return `${clock(place.at)} ${place.kind}${rule}${road}`;
  });
  const kinds = ways.flatMap(({ steps, starts }) => {
    const told = steps.map((step) => tellRoad(roads.roadOf(step)));
    return told.flatMap((road, i) =>
      road === told[i - 1] ? [] : [`${String(Math.round(starts[i] ?? 0))} m ${road}`],
    );
  });
  return ['What they met:', ...met, 'The roads:', ...kinds];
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
  console.log(tellDrive(map as RoadPack, (sent as { fixes: Fix[] }).fixes).join('\n'));
}
