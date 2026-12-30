// Finds the signs that stand beside the roads of an area (EP-024, D-244), for the
// practice drives:
//   node tools/roads/signs.ts <the file of the area, without its ending> <a folder that keeps the answers>
// Trafikverket's register says where a rule holds, and not where its sign stands,
// and the open map has few signs. Mapillary has found them on photographs that
// people took on the roads, with which way each faces and when somebody last saw
// it. It never proves that a sign is missing, because it has only those where
// somebody drove with a camera.
//
// The key of the app at Mapillary stays outside the repository, in
// MAPILLARY_TOKEN or in ~/.config/teoriproffs/mapillary. The tool asks for a
// whole area, and never for the places of a drive (README.md).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

import type { RoadPack, SignPack } from '@teoriproffs/simulator/route';

const service = 'https://graph.mapillary.com/map_features';

/**
 * The signs that a car meets, by their codes in vägmärkesförordningen (SFS 2007:90). Mapillary has names of its own for
 * them, the same for every country. What only holds for parking, walkers, bicycles and lorries is not here, nor what is
 * there for a while, such as at a roadwork. Nor are the kinds that turned out to be other signs in Sweden, when one
 * looked at some of each on the photographs: a road for motor vehicles, a walking-speed area, a one-way road straight
 * ahead and an older sign of a camera (README.md).
 */
export const codes: Readonly<Record<string, string>> = {
  'warning--curve-left--g1': 'a1-left',
  'warning--curve-right--g1': 'a1-right',
  'warning--double-curve-first-left--g1': 'a2-left',
  'warning--double-curve-first-right--g1': 'a2-right',
  'warning--steep-descent--g1': 'a3',
  'warning--steep-ascent--g1': 'a4',
  'warning--road-narrows--g1': 'a5',
  'warning--road-narrows-left--g1': 'a5',
  'warning--road-narrows-right--g1': 'a5',
  'warning--uneven-road--g1': 'a8',
  'warning--road-bump--g1': 'a9',
  'warning--slippery-road-surface--g1': 'a10',
  'warning--loose-road-surface--g1': 'a11',
  'warning--pedestrians-crossing--g1': 'a13',
  'warning--children--g1': 'a15',
  'warning--bicycles-crossing--g4': 'a16',
  'warning--equestrians-crossing--g1': 'a18',
  'warning--domestic-animals--g1': 'a19',
  'warning--wild-animals--g1': 'a19',
  'warning--wild-animals--g7': 'a19',
  'warning--traffic-signals--g1': 'a22',
  'warning--two-way-traffic--g1': 'a25',
  'warning--crossroads-with-priority-to-the-right--g1': 'a28',
  'warning--crossroads--g1': 'a29',
  'warning--junction-with-a-side-road-perpendicular-left--g1': 'a29',
  'warning--junction-with-a-side-road-perpendicular-right--g1': 'a29',
  'warning--roundabout--g1': 'a30',
  'warning--traffic-queues-likely--g1': 'a34',
  'warning--railroad-crossing-with-barriers--g1': 'a35',
  'warning--railroad-crossing-without-barriers--g1': 'a36',
  'warning--other-danger--g1': 'a40',
  'regulatory--yield--g1': 'b1',
  'regulatory--stop--g1': 'b2',
  'information--pedestrians-crossing--g1': 'b3',
  'regulatory--priority-road--g1': 'b4',
  'regulatory--end-of-priority-road--g1': 'b5',
  'regulatory--give-way-to-oncoming-traffic--g1': 'b6',
  'regulatory--priority-over-oncoming-vehicles--g1': 'b7',
  'information--bicycles-crossing--g1': 'b8',
  'regulatory--no-left-turn--g1': 'c25-left',
  'regulatory--no-right-turn--g1': 'c25-right',
  'regulatory--no-u-turn--g1': 'c26',
  'regulatory--no-overtaking--g1': 'c27',
  'regulatory--end-of-no-overtaking--g4': 'c28',
  'regulatory--roundabout--g1': 'd3',
  'information--motorway--g1': 'e1',
  'information--end-of-motorway--g1': 'e2',
  'information--built-up-area--g1': 'e5',
  'information--end-of-built-up-area--g1': 'e6',
  'regulatory--one-way-left--g1': 'e16-left',
  'regulatory--one-way-right--g1': 'e16-right',
  'information--dead-end--g1': 'e17',
  'information--camera--g3': 'e24',
};

/** The code of a kind of sign, with its number where it is a limit. */
export function codeOf(kind: string): string | undefined {
  const [, limit] = /^regulatory--maximum-speed-limit-(\d+)--g1$/u.exec(kind) ?? [];
  return limit === undefined ? codes[kind] : `c31-${limit}`;
}

/** A sign as Mapillary answers. A few have no place. */
export interface Answer {
  readonly id: string;
  readonly object_value: string;
  readonly geometry?: { readonly coordinates: readonly [east: number, north: number] };
  /** Which way it faces, in degrees with the clock from the north. */
  readonly aligned_direction?: number;
  readonly last_seen_at: string;
}

interface Found {
  readonly code: string;
  /** In millionths of a degree. */
  readonly north: number;
  readonly east: number;
  readonly faces: number;
  /** The year and the month when somebody last saw it, as one number such as 2508. */
  readonly seen: number;
}

/** Two pictures of one sign put it in places this near to each other, in metres, and let it face ways that differ this much, in degrees. */
const same = { metres: 15, degrees: 45 };
/** Signs of a kind take each other's place, so that the newest of two limits on one post is the one that stands there. */
const kindOf = (code: string) => code.replace(/-.*$/u, '');

/** The signs of an area as the phone reads them, each once, as it was when somebody last saw it. */
export function packOf(
  answers: readonly Answer[],
  { area, day }: { readonly area: string; readonly day: string },
): SignPack {
  const all = [...new Map(answers.map((answer) => [answer.id, answer])).values()]
    .flatMap((answer) => foundIn(answer) ?? [])
    .sort((one, other) =>
      other.seen === one.seen ? one.north - other.north : other.seen - one.seen,
    );
  const kept: Found[] = [];
  const near = new Map<string, Found[]>();
  /** Two rows of squares of this size reach further than two pictures of one sign do. */
  const square = 400;
  for (const sign of all) {
    const [row, column] = [Math.floor(sign.north / square), Math.floor(sign.east / square)];
    const others = [-1, 0, 1].flatMap((up) =>
      [-1, 0, 1].flatMap(
        (right) => near.get(`${String(row + up)} ${String(column + right)}`) ?? [],
      ),
    );
    if (others.some((other) => isSame(sign, other))) continue;
    kept.push(sign);
    const key = `${String(row)} ${String(column)}`;
    near.set(key, [...(near.get(key) ?? []), sign]);
  }
  kept.sort((one, other) =>
    one.north === other.north ? one.east - other.east : one.north - other.north,
  );
  const names = [...new Set(kept.map(({ code }) => code))].sort();
  let last = { north: 0, east: 0 };
  const signs = kept.flatMap((sign) => {
    const step = [sign.north - last.north, sign.east - last.east];
    last = sign;
    return [names.indexOf(sign.code), ...step, sign.faces, sign.seen];
  });
  return { area, day, credit: 'Mapillary', codes: names, signs: signs.join(' ') };
}

function foundIn(answer: Answer): Found | undefined {
  const code = codeOf(answer.object_value);
  const { geometry, aligned_direction: faces, last_seen_at: seen } = answer;
  if (code === undefined || geometry === undefined || faces === undefined) return undefined;
  const [east, north] = geometry.coordinates.map((degrees) => Math.round(degrees * 1e6));
  return {
    code,
    north: north ?? 0,
    east: east ?? 0,
    faces: Math.round(faces) % 360,
    seen: Number(seen.slice(2, 4) + seen.slice(5, 7)),
  };
}

function isSame(one: Found, other: Found): boolean {
  if (kindOf(one.code) !== kindOf(other.code)) return false;
  const turned = Math.abs(((one.faces - other.faces + 540) % 360) - 180);
  if (turned > same.degrees) return false;
  const degree = 0.11132;
  const wide = degree * Math.cos((one.north / 1e6) * (Math.PI / 180));
  const apart = Math.hypot((one.north - other.north) * degree, (one.east - other.east) * wide);
  return apart < same.metres;
}

// ---- The questions

type Box = readonly [west: number, south: number, east: number, north: number];
/** How large a part of the area one question is about, in degrees. The service takes less than a hundredth of a square degree. */
const cell = { north: 0.05, east: 0.1 };
/** How many questions are on their way at the same time, how often it asks again, and in how many smaller parts of a part. */
const asks = { atOnce: 8, again: 3, smaller: 5, most: 5000 };

export function cellsOf([south, west, north, east]: readonly [number, number, number, number]) {
  const cells: Box[] = [];
  for (let row = Math.floor(south / cell.north); row * cell.north < north; row += 1) {
    for (let column = Math.floor(west / cell.east); column * cell.east < east; column += 1) {
      cells.push([
        ...([column * cell.east, row * cell.north] as const),
        ...([(column + 1) * cell.east, (row + 1) * cell.north] as const),
      ]);
    }
  }
  return cells;
}

/** The four quarters of a part, for a part with more signs than one answer has. */
const quartersOf = ([west, south, east, north]: Box): readonly Box[] => {
  const [middle, half] = [(west + east) / 2, (south + north) / 2];
  return [
    [west, south, middle, half],
    [middle, south, east, half],
    [west, half, middle, north],
    [middle, half, east, north],
  ];
};

function keyOfTheApp(): string {
  const { MAPILLARY_TOKEN: given } = process.env;
  const file = path.join(homedir(), '.config', 'teoriproffs', 'mapillary');
  const key = given ?? (existsSync(file) ? readFileSync(file, 'utf8') : '');
  if (key.trim() === '')
    throw new Error(`no key for Mapillary: set MAPILLARY_TOKEN or write ${file}`);
  return key.trim();
}

async function signsIn(box: Box, folder: string, key: string, depth = 0): Promise<Answer[]> {
  const file = path.join(folder, `${box.map((degrees) => degrees.toFixed(4)).join('_')}.json`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8')) as Answer[];
  const query = new URLSearchParams({
    fields: 'id,object_value,geometry,aligned_direction,last_seen_at',
    bbox: box.map((degrees) => degrees.toFixed(5)).join(','),
    object_values: 'regulatory--*,warning--*,information--*',
    limit: String(asks.most),
  });
  for (let times = 0; times < asks.again; times += 1) {
    if (times > 0) await pause(1500 * times);
    const answer = await fetch(`${service}?${query.toString()}`, {
      headers: { Authorization: `OAuth ${key}` },
      signal: AbortSignal.timeout(60_000),
    }).catch(() => undefined);
    if (answer?.ok === true) {
      const { data } = (await answer.json()) as { readonly data: Answer[] };
      if (data.length >= asks.most) break;
      writeFileSync(file, JSON.stringify(data));
      return data;
    }
    if (((await answer?.text()) ?? '').includes('reduce the amount')) break;
  }
  if (depth === asks.smaller) throw new Error(`no answer about ${box.join(', ')}. Run it again.`);
  const parts: Answer[] = [];
  for (const quarter of quartersOf(box)) {
    parts.push(...(await signsIn(quarter, folder, key, depth + 1)));
  }
  return parts;
}

async function main(): Promise<void> {
  const [area, folder] = process.argv.slice(2);
  if (area === undefined || folder === undefined) {
    throw new Error('usage: node tools/roads/signs.ts <area> <a folder that keeps the answers>');
  }
  const areas = new URL('../../apps/learner/src/driving/route/areas/', import.meta.url);
  const { area: name, bounds } = JSON.parse(
    readFileSync(new URL(`${area}.json`, areas), 'utf8'),
  ) as RoadPack;
  if (bounds === undefined) throw new Error(`${area} does not say where it ends`);
  mkdirSync(folder, { recursive: true });
  const [key, cells] = [keyOfTheApp(), cellsOf(bounds)];
  const answers: Answer[] = [];
  const queue = [...cells];
  await Promise.all(
    Array.from({ length: asks.atOnce }, async () => {
      for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
        answers.push(...(await signsIn(next, folder, key)));
      }
    }),
  );
  const pack = packOf(answers, { area: name, day: new Date().toISOString().slice(0, 10) });
  const text = JSON.stringify(pack);
  writeFileSync(new URL(`${area}-signs.json`, areas), `${text}\n`);
  const count = pack.signs.split(' ').length / 5;
  console.log(
    `${area}-signs.json: ${String(count)} signs of ${String(pack.codes.length)} kinds out of ${String(answers.length)}, ${String(Math.round(text.length / 1000))} kB`,
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
