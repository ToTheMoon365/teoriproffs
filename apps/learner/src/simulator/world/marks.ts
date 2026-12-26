// What is drawn on the road after a mistake (SWR-APP-364): the way of the one
// who drives first, the line where the other one waits, and a ring round the
// place where they would have met.
import { poseOf, wayStart, type Crossing, type Mover, type Way } from '@teoriproffs/simulator';
import * as THREE from 'three';

const flat = (shape: THREE.BufferGeometry, color: string, opacity: number): THREE.Mesh => {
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
  // Before the glass of the cars, and the ring after everything.
  mesh.renderOrder = 2;
  return mesh;
};

/** A band along a way, from `from` and for so many metres: strong at first, and then it fades. */
function band(way: Way, from: number, metres: number): THREE.Mesh {
  const parts = 48;
  const half = 0.72;
  const [points, colours, index]: [number[], number[], number[]] = [[], [], []];
  for (let part = 0; part <= parts; part += 1) {
    const share = part / parts;
    const { x, y, angle } = way.at(from + metres * share);
    const [aside, on] = [-Math.sin(angle) * half, Math.cos(angle) * half];
    points.push(x + aside, y + on, 0.03, x - aside, y - on, 0.03);
    const strong = Math.min(1, share * 9) * (1 - share) ** 0.9;
    colours.push(1, 1, 1, strong, 1, 1, 1, strong);
    const at = part * 2;
    if (part < parts) index.push(at, at + 1, at + 2, at + 1, at + 3, at + 2);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(colours, 4));
  shape.setIndex(index);
  const mesh = flat(shape, '#3f97ff', 0.92);
  const material = mesh.material as THREE.MeshBasicMaterial;
  material.vertexColors = true;
  material.side = THREE.DoubleSide;
  return mesh;
}

/** The marks of a mistake: `first` drives first, and `waits` should have waited at its line. */
export function marksOf(crossing: Crossing, waits: Mover, first: Mover): THREE.Group {
  const marks = new THREE.Group();
  // From where it waited, and through the crossing.
  marks.add(band(first.way, wayStart - crossing.line - first.size.front, 26));

  const line = waits.way.at(wayStart - crossing.line + 0.35);
  const stop = flat(new THREE.PlaneGeometry(0.42, 2.7), '#ffc13b', 0.96);
  stop.position.set(line.x, line.y, 0.035);
  stop.rotation.z = line.angle;
  marks.add(stop);

  const noses = [waits, first].map((mover) => {
    const { x, y, angle } = poseOf(mover, mover.at);
    const { front } = mover.size;
    return [x + Math.cos(angle) * front, y + Math.sin(angle) * front] as const;
  });
  const ring = flat(new THREE.RingGeometry(2.5, 2.86, 48), '#d92d20', 0.95);
  ring.position.set((noses[0]![0] + noses[1]![0]) / 2, (noses[0]![1] + noses[1]![1]) / 2, 0.05);
  (ring.material as THREE.MeshBasicMaterial).depthTest = false;
  ring.renderOrder = 7;
  marks.add(ring);
  return marks;
}
