// The file with the map of an area (EP-024), which tools/roads/tiles.ts makes.
// Its tiles lie after a head that says where each one is. The web part reads
// the file once, and asks no service for maps, which would learn where they
// drove.
import { bytesOf } from '../../../simulator/world/files';

interface Head {
  /** Where the map ends: south, west, north and east, in degrees. */
  readonly bounds: readonly [number, number, number, number];
  readonly zooms: readonly [least: number, most: number];
  readonly tiles: Readonly<Record<string, readonly [from: number, length: number] | undefined>>;
}

export class TileFile {
  readonly head: Head;
  private readonly bytes: ArrayBuffer;
  private readonly start: number;

  private constructor(bytes: ArrayBuffer) {
    const length = new DataView(bytes).getUint32(0, true);
    this.bytes = bytes;
    this.start = 4 + length;
    this.head = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, length))) as Head;
  }

  static async read(address: string): Promise<TileFile> {
    return new TileFile(await bytesOf(address));
  }

  /** One tile by its zoom, column and row, such as `14/8800/5000`. It is empty outside the map. */
  tile(name: string): ArrayBuffer {
    const found = this.head.tiles[name];
    if (found === undefined) return new ArrayBuffer(0);
    const from = this.start + found[0];
    return this.bytes.slice(from, from + found[1]);
  }
}
