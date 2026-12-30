// The signs that stand together on one post (EP-024), as beside a real road: a
// limit over the sign of a main road, and not one beside the other. No more than
// three share a post (TSFS 2019:74, advice to 1 kap. 3 § vägmärkesförordningen),
// and their order is the one that most posts on the photographs of a whole
// region have (tools/roads/README.md).
import { codeOfPicture, pictureOf, type Picture } from '../signs';

import { isRing } from './stand';
import type { TrackStop } from './track';

/** How many signs a post has at most, and how near each other along the way they stand on one, in metres. */
const most = 3;
const together = 25;

/** From the top of a post down: warnings, the limit, what else is forbidden and ordered, and the signs of a road. The sign of a main road is the lowest, and under it is what is no sign, such as the lights. */
const order = [/^a/u, /^c31/u, /^c/u, /^d/u, /^[ef]/u, /^b(?!4)/u, /^b4/u];
const placeOf = (picture: Picture) => {
  const code = codeOfPicture(picture);
  return code === undefined ? order.length : order.findIndex((kind) => kind.test(code));
};

/** The signs of a drive post by post, those of each from the top down. */
export function stacksOf(stops: readonly TrackStop[]): readonly (readonly TrackStop[])[] {
  const groups: TrackStop[][] = [];
  // The sign of a roundabout stands on its island, and what there is to practise stands out by itself.
  const isAlone = (stop: TrackStop) => isRing(stop) || stop.practise;
  const inOrder = [...stops].sort((one, other) =>
    one.way === other.way ? one.along - other.along : one.way - other.way,
  );
  for (const stop of inOrder) {
    const last = groups.at(-1);
    const [first] = last ?? [];
    const joins =
      last !== undefined &&
      first !== undefined &&
      !isAlone(first) &&
      !isAlone(stop) &&
      first.way === stop.way &&
      stop.along - first.along < together &&
      last.every(({ picture }) => picture !== stop.picture);
    if (joins) last.push(stop);
    else groups.push([stop]);
  }
  return groups
    .flatMap(parted)
    .map((stack) => [...stack].sort((one, other) => placeOf(one.picture) - placeOf(other.picture)));
}

/** Signs in the order of the way, on as many posts as they need: two posts where they stand farthest from each other. */
function parted(group: readonly TrackStop[]): readonly (readonly TrackStop[])[] {
  if (group.length <= most) return [group];
  const gaps = group.slice(1).map(({ along }, i) => along - (group[i]?.along ?? 0));
  const at = gaps.indexOf(Math.max(...gaps)) + 1;
  return [...parted(group.slice(0, at)), ...parted(group.slice(at))];
}

/** The one of a post that tells most. Its place is that of the post. */
export const leadOf = (stack: readonly TrackStop[]): TrackStop =>
  stack.reduce((lead, stop) => (stop.rank < lead.rank ? stop : lead));

/** How large the signs of one post are and where, in dp from its top. */
export interface Plates {
  readonly wide: number;
  readonly high: number;
  readonly each: readonly {
    readonly picture: Picture;
    readonly wide: number;
    readonly high: number;
    readonly middle: number;
  }[];
}

/** The longest side of a sign that shares its post, as a share of one that stands alone, and how much smaller they all are the more they are. A sign higher than it is wide is as wide as the others. */
const sizes = { main: 0.82, sign: 0.94, high: 1.08, plate: 1.36, smaller: [1, 0.95, 0.88] };
/** The air between two of them. */
const air = 0.035;

export function platesOf(pictures: readonly Picture[], size: number): Plates {
  const [first] = pictures;
  if (pictures.length === 1 && first !== undefined) {
    return { wide: size, high: size, each: [{ ...boxOf(first, size), middle: size / 2 }] };
  }
  const all = size * (sizes.smaller[pictures.length - 1] ?? 1);
  let down = 0;
  const each = pictures.map((picture) => {
    const box = boxOf(picture, all * shareOf(picture));
    const middle = down + box.high / 2;
    down += box.high + air * all;
    return { ...box, middle };
  });
  return { wide: Math.max(...each.map(({ wide }) => wide)), high: down - air * all, each };
}

function shareOf(picture: Picture): number {
  if (picture.startsWith('endsIn-')) return sizes.plate;
  if (picture === 'mainRoad') return sizes.main;
  const { wide, high } = boxOf(picture, 1);
  return high > 1.2 * wide ? sizes.high : sizes.sign;
}

/** A picture in its own proportions, with a longest side of a size. */
function boxOf(picture: Picture, size: number) {
  const [, , wide = 1, high = 1] = (/viewBox="([^"]+)"/u.exec(pictureOf(picture))?.[1] ?? '')
    .split(' ')
    .map(Number);
  const larger = size / Math.max(wide, high);
  return { picture, wide: wide * larger, high: high * larger };
}
