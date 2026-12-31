// The maps of whole areas that this development build has (EP-024). They are
// files outside the repository, which `pnpm roads:area` makes, because they are
// large and tell where somebody drives. The phone has them with it on the
// drive, and no service for maps learns where that is.
import type { Fix, RoadPack, SignPack } from '@teoriproffs/simulator/route';

/** Metro's own call, which gathers the files of a folder when it builds. Jest has no such call. */
interface Gathers {
  readonly context?: (folder: string, deep: boolean, names: RegExp) => Files;
}
type Files = { readonly keys: () => string[] } & ((name: string) => unknown);

const files =
  (require as unknown as Gathers).context === undefined
    ? undefined
    : (require as unknown as Required<Gathers>).context('./areas', false, /\.json$/);

export interface Area {
  /** The name of its files, without an ending: the roads and the tiles of the map. */
  readonly file: string;
  readonly pack: RoadPack;
}

/** The files with the signs of the areas, which tools/roads/signs.ts makes, end like this. */
const signFiles = '-signs.json';

/** The roads of an area by the name of its files. */
export const packOf = (file: string): RoadPack | undefined =>
  files?.(`./${file}.json`) as RoadPack | undefined;

/** The signs that somebody has photographed in an area, or nothing where the app has none. */
export function signsOf(file: string): SignPack | undefined {
  const name = `./${file}${signFiles}`;
  return files?.keys().includes(name) === true ? (files(name) as SignPack) : undefined;
}

/** The day of a map, and that of the signs beside its roads. A drive is read again when one of them is new. */
export const dayOf = (pack: RoadPack | undefined, signs: SignPack | undefined): string =>
  [pack?.day, signs?.day].filter((day) => day !== undefined).join(' ');

/** The map that has most of the places of a drive, or nothing when no map has any. */
export function areaOf(fixes: readonly Fix[]): Area | undefined {
  let best: Area | undefined;
  let most = 0;
  for (const name of files?.keys() ?? []) {
    if (name.endsWith(signFiles)) continue;
    const pack = files?.(name) as RoadPack | undefined;
    if (pack?.bounds === undefined) continue;
    const [south, west, north, east] = pack.bounds;
    const inside = fixes.filter(
      (fix) => fix.north > south && fix.north < north && fix.east > west && fix.east < east,
    ).length;
    if (inside > most) [best, most] = [{ file: name.replace(/^\.\/|\.json$/gu, ''), pack }, inside];
  }
  return best;
}
