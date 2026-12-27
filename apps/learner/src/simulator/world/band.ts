// A band of light along a way: strong where it begins, and then it fades. It
// shows who drives first after a mistake, and where the learner's car goes in
// a drive.
import type { Track } from '@teoriproffs/simulator';
import * as THREE from 'three';

const parts = 48;

/** What a band can have of its own: half its width, in metres, and how strong it is after a share of its length. */
interface BandLook {
  readonly half?: number;
  readonly strong?: (share: number) => number;
}
const fades = (share: number): number => Math.min(1, share * 9) * (1 - share) ** 0.9;

/** What lies on the road and is no part of it: it has its own light, and nothing hides behind it. */
export const flat = (shape: THREE.BufferGeometry, color: string, opacity: number): THREE.Mesh => {
  const mesh = new THREE.Mesh(
    shape,
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  // Before the glass of the cars.
  mesh.renderOrder = 2;
  return mesh;
};

export class Band {
  readonly object: THREE.Mesh;
  private readonly at: THREE.BufferAttribute;
  private readonly half: number;
  private readonly opacity: number;

  constructor(
    colour: string,
    opacity: number,
    { half = 0.72, strong: strength = fades }: BandLook = {},
  ) {
    this.half = half;
    this.opacity = opacity;
    const shape = new THREE.BufferGeometry();
    const [colours, index]: [number[], number[]] = [[], []];
    for (let part = 0; part <= parts; part += 1) {
      const strong = strength(part / parts);
      colours.push(1, 1, 1, strong, 1, 1, 1, strong);
      const at = part * 2;
      if (part < parts) index.push(at, at + 1, at + 2, at + 1, at + 3, at + 2);
    }
    this.at = new THREE.BufferAttribute(new Float32Array((parts + 1) * 6), 3);
    shape.setAttribute('position', this.at.setUsage(THREE.DynamicDrawUsage));
    shape.setAttribute('color', new THREE.Float32BufferAttribute(colours, 4));
    shape.setIndex(index);
    this.object = flat(shape, colour, opacity);
    // Its places change while its box would stay.
    this.object.frustumCulled = false;
    const material = this.object.material as THREE.MeshBasicMaterial;
    material.vertexColors = true;
    material.side = THREE.DoubleSide;
  }

  /** How much of its strength it has now, from 0 to 1. */
  set strength(share: number) {
    (this.object.material as THREE.MeshBasicMaterial).opacity = this.opacity * share;
  }

  /** Lays it along a way, from `from` and for so many metres. */
  lay(way: Track, from: number, metres: number): this {
    const { half } = this;
    for (let part = 0; part <= parts; part += 1) {
      const { x, y, angle } = way.at(from + (metres * part) / parts);
      const [aside, on] = [-Math.sin(angle) * half, Math.cos(angle) * half];
      this.at.setXYZ(part * 2, x + aside, y + on, 0.03);
      this.at.setXYZ(part * 2 + 1, x - aside, y - on, 0.03);
    }
    this.at.needsUpdate = true;
    return this;
  }
}
