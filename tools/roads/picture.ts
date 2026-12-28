// Reads a PNG with a point's red, green, blue and strength in a byte each, as the
// map services send them. It needs no library for that.
import { inflateSync } from 'node:zlib';

export interface Raster {
  readonly width: number;
  readonly height: number;
  /** Red, green, blue and strength of each point, line by line from the top. */
  readonly data: Uint8Array;
}

export function readPicture(file: Buffer): Raster {
  const [width, height] = [file.readUInt32BE(16), file.readUInt32BE(20)];
  const [depth, colour, , , laced] = file.subarray(24, 29);
  if (depth !== 8 || colour !== 6 || laced !== 0) {
    throw new Error(`cannot read a PNG of the kind ${String(depth)}/${String(colour)}`);
  }
  const parts: Buffer[] = [];
  for (let at = 8; at < file.length;) {
    const length = file.readUInt32BE(at);
    if (file.toString('latin1', at + 4, at + 8) === 'IDAT')
      parts.push(file.subarray(at + 8, at + 8 + length));
    at += length + 12;
  }
  const raw = inflateSync(Buffer.concat(parts));
  const line = width * 4;
  const data = new Uint8Array(line * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (line + 1)] ?? 0;
    for (let x = 0; x < line; x += 1) {
      const to = y * line + x;
      const left = x < 4 ? 0 : (data[to - 4] ?? 0);
      const above = y === 0 ? 0 : (data[to - line] ?? 0);
      const corner = x < 4 || y === 0 ? 0 : (data[to - line - 4] ?? 0);
      const value = raw[y * (line + 1) + 1 + x] ?? 0;
      data[to] = value + guess(filter, left, above, corner);
    }
  }
  return { width, height, data };
}

/** What the five filters of a PNG expect of a byte, from the ones beside it. */
function guess(filter: number, left: number, above: number, corner: number): number {
  if (filter === 1) return left;
  if (filter === 2) return above;
  if (filter === 3) return (left + above) >> 1;
  if (filter !== 4) return 0;
  const about = left + above - corner;
  const [a, b, c] = [Math.abs(about - left), Math.abs(about - above), Math.abs(about - corner)];
  return a <= b && a <= c ? left : b <= c ? above : corner;
}
