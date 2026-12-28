// Makes the round that the sketch of Övningskörning shows (EP-024): a drive
// that nobody made, on real streets of Gothenburg, with the errors of a phone.
//   node tools/roads/example.ts <the open map of the area as JSON>
// The map is what the Overpass API gives for the query in README.md. It stays
// outside the repository, and the example holds only the streets of its round.
import { readFileSync, writeFileSync } from 'node:fs';

import { pointOn, Roads } from '@teoriproffs/simulator/route';

import { driven, type Slip, type Stop } from './drive.ts';
import { packOf, type OpenMap } from './pack.ts';

const [file] = process.argv.slice(2);
if (file === undefined) throw new Error('usage: node tools/roads/example.ts <map.json>');
const map = JSON.parse(readFileSync(file, 'utf8')) as OpenMap;

/** From a car park through small streets, to another car park, and home by the fast road. */
const stops: readonly Stop[] = [
  { north: 57.66082, east: 11.91118, stands: 9 },
  { north: 57.6586, east: 11.92425, stands: 0 },
  { north: 57.6422, east: 11.95217, stands: 75 },
  { north: 57.64593, east: 11.94239, stands: 0 },
  { north: 57.66076, east: 11.91144, stands: 10 },
];
const slips: readonly Slip[] = [
  { kind: 'blind', from: 330, to: 400, speed: 46 },
  { kind: 'fast', from: 950, to: 1700, over: 9 },
  { kind: 'late', at: 8515, to: 12 },
];

const all = new Roads(packOf(map, ''));
const round = driven(all, stops, { seed: 5, slips, wrong: 5 });
if (round === undefined) throw new Error('The map has no road between the stops.');
const { way, fixes } = round;

// The streets near the round, and the great roads around it.
const spots = Array.from({ length: Math.ceil((way.starts.at(-1) ?? 0) / 40) }, (_, i) =>
  pointOn(all, way, i * 40),
);
const isNear = (north: number, east: number) => {
  const { x, y } = all.placeOf(north, east);
  return spots.some((spot) => Math.hypot(spot.x - x, spot.y - y) < 230);
};
const pack = packOf(map, 'Göteborg', { keeps: isNear });

let [north, east] = [0, 0];
const drive = fixes.flatMap((fix) => {
  const [up, right] = [Math.round(fix.north * 1e6) - north, Math.round(fix.east * 1e6) - east];
  north += up;
  east += right;
  return [fix.at, up, right, Math.round((fix.speed ?? 0) * 100), fix.heading ?? -1];
});
const to = new URL('../../apps/learner/src/driving/route/example.json', import.meta.url);
const text = JSON.stringify(
  { pack, accuracy: fixes[0]?.accuracy ?? 0, drive: drive.join(' ') },
  null,
  2,
);
writeFileSync(to, `${text}\n`);
console.log(`${String(Math.round(text.length / 1000))} kB, ${String(fixes.length)} seconds`);
