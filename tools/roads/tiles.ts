// Makes the map of an area as the phone shows it (EP-024), cut into vector tiles
// in one file, so that a phone draws it without asking a service for maps:
//   node tools/roads/tiles.ts <the file to make> <south,west,north,east> <map.json>...
// README.md has the queries for the Overpass API. Ask for a whole area, and
// never for the places of a drive.
import { readFileSync, writeFileSync } from 'node:fs';

import { GeoJSONVT } from '@maplibre/geojson-vt';
import { fromGeojsonVt } from '@maplibre/vt-pbf';

import { groundOf, layers, type GroundMap } from './ground.ts';

const [file, box, ...sources] = process.argv.slice(2);
const [south = 0, west = 0, north = 0, east = 0] = (box ?? '').split(',').map(Number);
if (file === undefined || sources.length === 0 || !(north > south && east > west)) {
  throw new Error('usage: node tools/roads/tiles.ts <file> <south,west,north,east> <map.json>...');
}
/** The least and the greatest zoom of the tiles. The phone makes the last ones larger. */
const zooms = { least: 7, most: 14 };
const extent = 4096;

const maps = sources.map((source) => JSON.parse(readFileSync(source, 'utf8')) as GroundMap);
const seen = groundOf(maps);
/** The things of a layer that one sees from the same zoom, ready to cut. */
const cuts = layers.flatMap((layer) => {
  const zoomsOf = new Set(seen.filter((one) => one.layer === layer).map(({ from }) => from));
  return [...zoomsOf].map((from) => ({
    layer,
    from,
    tiles: new GeoJSONVT(
      {
        type: 'FeatureCollection',
        features: seen
          .filter((one) => one.layer === layer && one.from === from)
          .map(({ feature }) => feature),
      },
      { maxZoom: zooms.most, indexMaxZoom: 9, extent, buffer: 80, tolerance: 4 },
    ),
  }));
});

/** Which column and row of tiles a place is in. */
const columnOf = (lon: number, z: number) => Math.floor(((lon + 180) / 360) * 2 ** z);
const rowOf = (lat: number, z: number) => {
  const turned = Math.asinh(Math.tan((lat * Math.PI) / 180));
  return Math.floor(((1 - turned / Math.PI) / 2) * 2 ** z);
};
const parts: Uint8Array[] = [];
const tiles: Record<string, readonly [from: number, length: number]> = {};
let at = 0;
for (let z = zooms.least; z <= zooms.most; z += 1) {
  for (let x = columnOf(west, z); x <= columnOf(east, z); x += 1) {
    for (let y = rowOf(north, z); y <= rowOf(south, z); y += 1) {
      const found = Object.fromEntries(
        layers.flatMap((layer) => {
          const features = cuts.flatMap((cut) =>
            cut.layer === layer && cut.from <= z
              ? (cut.tiles.getTile(z, x, y)?.features ?? [])
              : [],
          );
          return features.length === 0 ? [] : [[layer, { features }] as const];
        }),
      );
      if (Object.keys(found).length === 0) continue;
      const tile = fromGeojsonVt(found, {
        version: 2,
        extent,
      });
      parts.push(tile);
      tiles[`${String(z)}/${String(x)}/${String(y)}`] = [at, tile.length];
      at += tile.length;
    }
  }
}
const day = maps.map((map) => map.osm3s.timestamp_osm_base.slice(0, 10)).sort()[0] ?? '';
const head = new TextEncoder().encode(
  JSON.stringify({
    day,
    credit: '© OpenStreetMap contributors',
    bounds: [south, west, north, east],
    zooms: [zooms.least, zooms.most],
    tiles,
  }),
);
const length = new Uint8Array(new Uint32Array([head.length]).buffer);
writeFileSync(file, Buffer.concat([length, head, ...parts]));
console.log(
  `${String(Object.keys(tiles).length)} tiles, ${String(Math.round(at / 1000))} kB, the map of ${day}`,
);
