// Makes the example that Övningskörning shows before the first drive (EP-024): one
// that nobody made, on real streets of Gothenburg, with the errors of a phone.
//   node tools/roads/example.ts <the roads> <the houses> <the trees> <the green land>
// These four are what the Overpass API gives for the queries in README.md. They
// stay outside the repository, and the example holds only what is near its round.
import { readFileSync, writeFileSync } from 'node:fs';

import { pointOn, Roads, type RoadPack } from '@teoriproffs/simulator/route';

import { driven, sums, type Change, type Slip, type Stop } from './drive.ts';
import { landOf, type LandMap } from './land.ts';
import { packOf, type OpenMap } from './pack.ts';

const files = process.argv.slice(2);
if (files.length !== 4) {
  throw new Error(
    'usage: node tools/roads/example.ts <roads.json> <houses.json> <trees.json> <green.json>',
  );
}
const [map, houses, trees, green] = files.map(
  (file) => JSON.parse(readFileSync(file, 'utf8')) as unknown,
) as [OpenMap, LandMap, LandMap, LandMap];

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
/** On the fast road home they overtake: out to the left lane, and back again. Then they take the left lane before a roundabout, and the inner one in it. */
const changes: readonly Change[] = [
  { from: 7560, to: 7665, lane: 2 },
  { from: 7890, to: 7995 },
  { from: 8660, to: 8690, lane: 2 },
  { from: 8744, to: 8790 },
];
/** A phone of today in a holder. */
const phone = { wrong: 2.5, lasts: 240, shakes: 0.25 };

const all = new Roads(packOf(map, ''));
const round = driven(all, stops, { seed: 5, slips, changes, phone });
if (round === undefined) throw new Error('The map has no road between the stops.');
const { way, fixes, felt } = round;

// The streets near the round, and the great roads around it.
const spots = Array.from({ length: Math.ceil((way.starts.at(-1) ?? 0) / 40) }, (_, i) =>
  pointOn(all, way, i * 40),
);
const within = (metres: number) => (north: number, east: number) => {
  const { x, y } = all.placeOf(north, east);
  return spots.some((spot) => Math.hypot(spot.x - x, spot.y - y) < metres);
};
const pack: RoadPack = {
  ...packOf(map, 'Göteborg', { keeps: within(230) }),
  land: landOf({ houses, trees, green }, within(170)),
};

let [north, east] = [0, 0];
const drive = fixes.flatMap((fix) => {
  const [up, right] = [Math.round(fix.north * 1e6) - north, Math.round(fix.east * 1e6) - east];
  north += up;
  east += right;
  return [fix.at, up, right, Math.round((fix.speed ?? 0) * 100), Math.round(fix.heading ?? -1)];
});
// How the car turned, so many times a second, in ten-thousandths of a radian to the left.
const turns = felt.map(({ turned }) => Math.round(turned * 1e4));
const to = new URL('../../apps/learner/src/driving/route/example.json', import.meta.url);
const text = JSON.stringify(
  { pack, accuracy: fixes[0]?.accuracy ?? 0, drive: drive.join(' '), sums, felt: turns.join(' ') },
  null,
  2,
);
writeFileSync(to, `${text}\n`);
console.log(`${String(Math.round(text.length / 1000))} kB, ${String(fixes.length)} seconds`);
