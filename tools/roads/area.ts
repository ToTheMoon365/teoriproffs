// Makes the file of a whole area that the phone reads its drives with
// (EP-024):
//   node tools/roads/area.ts <its name> <the open map as JSON> [<its houses> [<its trees> <its green land>]]
// README.md has the queries for the Overpass API. Ask for a whole area, and
// never for the places of a drive. The files stay outside the repository,
// because they are large, and because they tell where somebody drives.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

import { landOf, type LandMap } from './land.ts';
import { packOf, type OpenMap } from './pack.ts';
import { townOf } from './town.ts';

const [name, roads, houses, trees, green] = process.argv.slice(2);
if (name === undefined || roads === undefined) {
  throw new Error(
    'usage: node tools/roads/area.ts <name> <roads.json> [<houses.json> [<trees.json> <green.json>]]',
  );
}
const read = (from: string) => JSON.parse(readFileSync(from, 'utf8')) as OpenMap & LandMap;
const built = houses === undefined ? undefined : read(houses);
const pack = packOf(read(roads), name, built === undefined ? {} : { isTown: townOf(built) });
const folder = new URL('../../apps/learner/src/driving/route/areas/', import.meta.url);
mkdirSync(folder, { recursive: true });
const file = name
  .normalize('NFD')
  .replace(/\p{M}/gu, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/gu, '-');
function keep(as: string, what: unknown): void {
  const text = JSON.stringify(what);
  writeFileSync(new URL(as, folder), `${text}\n`);
  console.log(`${as}: ${String(Math.round(text.length / 1000))} kB, the map of ${pack.day}`);
}
keep(`${file}.json`, pack);
// What stands around the roads, which only the film of a drive reads.
if (built !== undefined && trees !== undefined && green !== undefined) {
  keep(`${file}-land.bin`, landOf({ houses: built, trees: read(trees), green: read(green) }));
}
