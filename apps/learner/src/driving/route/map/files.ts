// The files of the map that the app brings with it (EP-024): the example's area
// and the code that works out the tiles. A development build also has the maps
// of whole areas, which `pnpm roads:tiles` makes outside the repository.
import worker from '../../../../assets/map/worker.bin';
import example from '../../../../assets/map/example.bin';

/** Metro's own call, which gathers the files of a folder when it builds. Jest has no such call. */
interface Gathers {
  readonly context?: (folder: string, deep: boolean, names: RegExp) => Files;
}
type Files = { readonly keys: () => string[] } & ((name: string) => string);

const files =
  (require as unknown as Gathers).context === undefined
    ? undefined
    : (require as unknown as Required<Gathers>).context('../areas', false, /\.bin$/);

export const workerFile = worker;

/** The address of an area's file, or nothing when the app has no map of it. */
export function areaFile(area: string | undefined): string | undefined {
  if (area === undefined) return example;
  const name = `./${area}.bin`;
  return files?.keys().includes(name) === true ? files(name) : undefined;
}
