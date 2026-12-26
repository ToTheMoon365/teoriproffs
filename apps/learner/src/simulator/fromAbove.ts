// Where the camera stands that sees a crossing from above. The world draws with
// it, and the app draws the lines of the roads with it while the world is built
// (SWR-APP-375), so that the scene comes exactly where its lines stood.

import { crossingOf, edgesOf } from '@teoriproffs/simulator';

/** A place in the world in metres: to the east, to the north and up. */
export type Place = readonly [x: number, y: number, z: number];

/** How far from the middle of a crossing the view reaches, in metres. */
const reach = 17;
/** How steeply the camera looks down, in radians. */
const tilt = 0.88;
/** How wide the camera sees, in degrees from the top to the bottom. */
export const fieldAbove = 44;

/** How much of the picture has to hold the scene, over the sheet that covers the rest. */
const least = 0.3;

/** How much wider the camera sees when a sheet covers a share of the picture from below. */
export const zoomFor = (covered: number): number => 1 / Math.max(1 - covered, least);

/** Where the camera stands, for a picture of a shape (its width by its height) of which a sheet covers a share. */
export function eyeAbove(shape: number, covered: number): Place {
  const half = Math.atan(
    Math.tan((fieldAbove * Math.PI) / 360) * Math.min(1, shape / (1 - covered)),
  );
  const far = (reach / Math.tan(half)) * 0.93;
  return [-0.17 * far * Math.cos(tilt), -far * Math.cos(tilt), far * Math.sin(tilt)];
}

const minus = (a: Place, b: Place): Place => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Place, b: Place): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Place, b: Place): Place => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Place): Place => {
  const long = Math.hypot(...a);
  return [a[0] / long, a[1] / long, a[2] / long];
};

/** Gives where a place stands in a picture from above, in dp from its top left corner. */
export function projectionAbove(
  wide: number,
  high: number,
  covered: number,
): (place: Place) => [x: number, y: number] {
  const eye = eyeAbove(wide / high, covered);
  const ahead = unit([-eye[0], -eye[1], -eye[2]]);
  const right = unit(cross(ahead, [0, 0, 1]));
  const up = cross(right, ahead);
  const scale = high / 2 / (Math.tan((fieldAbove * Math.PI) / 360) * zoomFor(covered));
  return (place) => {
    const from = minus(place, eye);
    const deep = dot(from, ahead);
    return [
      wide / 2 + (dot(from, right) / deep) * scale,
      // The middle of the scene stands in the middle of what the sheet leaves.
      high / 2 - (dot(from, up) / deep) * scale - (covered * high) / 2,
    ];
  };
}

/** A line on the screen, and how long it is. */
export interface RoadLine {
  readonly path: string;
  readonly long: number;
}

/** Where the asphalt of a crossing ends, in metres. Every crossing has the same roads, and only the signs differ. */
let edges: ReturnType<typeof edgesOf> | undefined;

/** The lines of the roads of a crossing, in a picture from above of which a sheet covers a share (SWR-APP-375). */
export function linesOfRoads(wide: number, high: number, covered: number): RoadLine[] {
  edges ??= edgesOf(crossingOf({ signs: {}, turned: 0 }), { square: 0.8 });
  const project = projectionAbove(wide, high, covered);
  return edges.map((edge) => {
    const points = edge.map(([x, y]) => project([x, y, 0.12]));
    const long = points.reduce((sum, [x, y], index) => {
      const from = points[index - 1];
      return from === undefined ? sum : sum + Math.hypot(x - from[0], y - from[1]);
    }, 0);
    const path = points
      .map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
      .join('');
    return { path, long };
  });
}
