// The land of a whole area for the film of a real drive (EP-024): the houses,
// the trees and the green land. The file is large, so it stays beside the app,
// and the web view reads it and keeps only what stands near the drive.
// `pnpm roads:area` makes it outside the repository (tools/roads/README.md).
import { landNear, type LandPack, type Spot } from '@teoriproffs/simulator/route';

import { filmLandOf, noLand, type FilmLand, type LandOrder } from '../../../driving/film/scene';

/** Metro's own call, which gathers the files of a folder when it builds. Jest has no such call. */
interface Gathers {
  readonly context?: (folder: string, deep: boolean, names: RegExp) => Files;
}
type Files = { readonly keys: () => string[] } & ((name: string) => string);

const files =
  (require as unknown as Gathers).context === undefined
    ? undefined
    : (require as unknown as Required<Gathers>).context(
        '../../../driving/route/areas',
        false,
        /-land\.bin$/,
      );

/** The land of a film. Without the file of its area the streets stand alone. */
export async function landIn(land: FilmLand | LandOrder): Promise<FilmLand> {
  if (!('area' in land)) return land;
  const name = `./${land.area}-land.bin`;
  if (files?.keys().includes(name) !== true) return noLand;
  const answer = await fetch(files(name));
  if (!answer.ok) return noLand;
  return landAround((await answer.json()) as LandPack, land);
}

/** What the file of an area has near the places of a drive. */
export function landAround(pack: LandPack, { zero, degree, places, within }: LandOrder): FilmLand {
  const placeOf = (north: number, east: number): Spot => ({
    x: zero.x + east * (degree.x - zero.x),
    y: zero.y + north * (degree.y - zero.y),
  });
  const spots = places.flatMap((x, i) => (i % 2 === 0 ? [{ x, y: places[i + 1]! }] : []));
  return filmLandOf(landNear(pack, { placeOf }, spots, within));
}
