// Makes the file of a whole area that the phone reads its drives with
// (EP-024):
//   node tools/roads/area.ts <its name> <the open map as JSON> [<its houses as JSON>]
// README.md has the queries for the Overpass API. Ask for a whole area, and
// never for the places of a drive. The file stays outside the repository,
// because it is large, and because it tells where somebody drives.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

import { packOf, type OpenMap } from './pack.ts';
import { townOf } from './town.ts';

const [name, roads, houses] = process.argv.slice(2);
if (name === undefined || roads === undefined) {
  throw new Error('usage: node tools/roads/area.ts <name> <roads.json> [<houses.json>]');
}
const read = (file: string) => JSON.parse(readFileSync(file, 'utf8')) as OpenMap;
const pack = packOf(
  read(roads),
  name,
  houses === undefined ? {} : { isTown: townOf(read(houses)) },
);
const folder = new URL('../../apps/learner/src/driving/route/areas/', import.meta.url);
mkdirSync(folder, { recursive: true });
const file = name
  .normalize('NFD')
  .replace(/\p{M}/gu, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/gu, '-');
const text = JSON.stringify(pack);
writeFileSync(new URL(`${file}.json`, folder), `${text}\n`);
console.log(`${file}.json: ${String(Math.round(text.length / 1000))} kB, the map of ${pack.day}`);
