// A vehicle, or the driver in it, as it looks some way off: the same one with far fewer triangles, made
// from its finished model. node build-far.mjs <car, bus, truck or driver>
import { readFileSync } from 'node:fs';
import { DIR, Model, simplifier } from './model.mjs';
const NAME = process.argv[2] ?? 'car',
  // The head lamps of a car are dark until they shine. The other vehicles throw the shadow of their finished models.
  GONE = new Set(['lens', 'mirror', ...(NAME === 'car' ? ['beam', 'glow'] : ['caster'])]),
  COARSE = {
    paint: 0.007,
    second: 0.007,
    third: 0.004,
    glass: 0.007,
    alloy: 0.008,
    caster: 0.03,
    // The wheels of a bus and a truck are larger, and what is inside them is seen through the windows.
    ...(NAME === 'car' ? { tyre: 0.006 } : { tyre: 0.03, hub: 0.02, cloth: 0.04, lining: 0.03 }),
    // The joints of the load are narrow, and one sees them from far away.
    ...(NAME === 'truck' && { steel: 0.006 }),
  };
const file = readFileSync(`${DIR}/${NAME}.bin`),
  n = file.readUInt32LE(0),
  head = JSON.parse(file.subarray(4, 4 + n).toString()),
  at = 4 + n,
  m = new Model(`${NAME}-far`);
const slice = (Kind, from, count) =>
  new Kind(
    file.buffer.slice(
      file.byteOffset + from,
      file.byteOffset + from + count * Kind.BYTES_PER_ELEMENT,
    ),
  );
for (const part of head.parts) {
  if (GONE.has(part.material)) continue;
  const P = slice(Float32Array, at + part.p, part.n * 3),
    packed = slice(Int8Array, at + part.na, part.n * 4),
    I = Uint32Array.from(slice(part.wide ? Uint32Array : Uint16Array, at + part.ix, part.i)),
    N = new Float32Array(part.n * 3).map((_, i) => packed[Math.floor(i / 3) * 4 + (i % 3)] / 127),
    [ids] = simplifier.simplifyWithAttributes(
      I,
      P,
      3,
      N,
      3,
      [0.02, 0.02, 0.02],
      null,
      0,
      COARSE[part.material] ?? 0.014,
      ['ErrorAbsolute', 'Prune'],
    ),
    used = [...new Set(ids)],
    where = new Map(used.map((id, i) => [id, i])),
    pick = (from, size) => used.flatMap((id) => [...from.subarray(id * size, id * size + size)]);
  if (!ids.length) continue;
  m.add(
    part.material,
    pick(P, 3),
    pick(N, 3),
    [...ids].map((id) => where.get(id)),
    used.map((id) => packed[id * 4 + 3] / 127),
    part.wheel && { wheel: 1, ...(part.deep !== undefined && { deep: part.deep }) },
  );
}
m.save(DIR, head.meta);
