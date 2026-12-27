// The noise that the ground, the walls and the cabin read, so that nothing in
// the scene is as even as a drawing.
import { clamp, smooth } from '@teoriproffs/simulator';
import * as THREE from 'three';

import { random } from './random';

/** Adds a grid of random numbers to a square picture, soft between them and fitting itself on every side. */
function addLayer(
  to: Float64Array,
  size: number,
  cells: number,
  part: number,
  chance: () => number,
): void {
  const grid = new Float32Array(cells * cells);
  for (let cell = 0; cell < grid.length; cell += 1) grid[cell] = chance();
  const wide = size / cells;
  const soft = new Float64Array(wide);
  for (let step = 0; step < wide; step += 1) soft[step] = smooth(0, wide, step);
  // The rows of the grid come first, and then what lies between them.
  const rows = new Float64Array(cells * size);
  let point = 0;
  for (let cell = 0; cell < grid.length; cell += 1) {
    const from = grid[cell]!;
    const next = grid[cell % cells === cells - 1 ? cell + 1 - cells : cell + 1]!;
    for (let step = 0; step < wide; step += 1) rows[point++] = from + (next - from) * soft[step]!;
  }
  point = 0;
  for (let row = 0; row < size; row += 1) {
    const on = soft[row % wide]!;
    let from = Math.floor(row / wide) * size;
    let next = (from + size) % rows.length;
    for (let column = 0; column < size; column += 1) {
      const value = rows[from++]!;
      to[point++]! += part * (value + (rows[next++]! - value) * on);
    }
  }
}

/** A picture of noise that fits itself on every side: soft spots, small bumps and grain. */
export const noise: { value: THREE.Texture | null } = { value: null };

/** Makes the noise, unless it is there already. The shaders that read it are translated before that. */
export function makeNoise(): void {
  if (noise.value !== null) return;
  const size = 512;
  const chance = random(7);
  const [soft, fine] = [new Float64Array(size * size), new Float64Array(size * size)];
  // Each layer is a grid of random numbers, drawn soft between them. The coarse ones are the soft spots.
  for (const [cells, part] of [
    [4, 0.45],
    [8, 0.27],
    [16, 0.16],
    [32, 0.12],
    [64, 0.35],
    [128, 0.35],
    [256, 0.3],
  ] as const) {
    addLayer(cells < 64 ? soft : fine, size, cells, part, chance);
  }
  const high = new Float32Array(size * size);
  for (let point = 0; point < high.length; point += 1) {
    high[point] = fine[point]! * 0.6 + chance() * 0.4;
  }
  const out = new Uint8Array(size * size * 4);
  /** How steep it is between two points that lie on either side of one. */
  const steep = (to: number, from: number): number =>
    255 * clamp(0.5 + (high[to]! - high[from]!) * 0.9, 0, 1);
  for (let point = 0; point < high.length; point += 1) {
    const column = point % size;
    const row = point - column;
    out[4 * point] = 255 * soft[point]!;
    out[4 * point + 1] = steep(row + ((column + 1) % size), row + ((column + size - 1) % size));
    out[4 * point + 2] = steep(
      (point + size) % high.length,
      (point + high.length - size) % high.length,
    );
    out[4 * point + 3] = 255 * high[point]!;
  }
  const map = new THREE.DataTexture(out, size, size, THREE.RGBAFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 8;
  map.needsUpdate = true;
  noise.value = map;
}
