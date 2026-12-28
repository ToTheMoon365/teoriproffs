// The maps of whole areas that this development build has (EP-024). They are
// files outside the repository, which `pnpm roads:area` makes, because they are
// large and tell where somebody drives. The phone has them with it on the
// drive, and no service for maps learns where that is.
import type { Fix, RoadPack } from '@teoriproffs/simulator/route';

/** Metro's own call, which gathers the files of a folder when it builds. Jest has no such call. */
interface Gathers {
  readonly context?: (folder: string, deep: boolean, names: RegExp) => Files;
}
type Files = { readonly keys: () => string[] } & ((name: string) => RoadPack);

const files =
  (require as unknown as Gathers).context === undefined
    ? undefined
    : (require as unknown as Required<Gathers>).context('./areas', false, /\.json$/);

export interface Area {
  /** The name of its files, without an ending: the roads and the tiles of the map. */
  readonly file: string;
  readonly pack: RoadPack;
}

/** The roads of an area by the name of its files. */
export const packOf = (file: string): RoadPack | undefined => files?.(`./${file}.json`);

/** The map that has most of the places of a drive, or nothing when no map has any. */
export function areaOf(fixes: readonly Fix[]): Area | undefined {
  let best: Area | undefined;
  let most = 0;
  for (const name of files?.keys() ?? []) {
    const pack = files?.(name);
    if (pack?.bounds === undefined) continue;
    const [south, west, north, east] = pack.bounds;
    const inside = fixes.filter(
      (fix) => fix.north > south && fix.north < north && fix.east > west && fix.east < east,
    ).length;
    if (inside > most) [best, most] = [{ file: name.replace(/^\.\/|\.json$/gu, ''), pack }, inside];
  }
  return best;
}
