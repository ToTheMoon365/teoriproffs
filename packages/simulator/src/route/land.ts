// What stands around the roads of an area: the houses, the trees and the green
// land (EP-024). The phone gets it with the roads, in squares, and reads only
// those near a drive. It is for the eyes, and nothing of a drive rests on it.
import { numbersIn, type Roads, type Spot } from './pack.ts';

/** What a house is for, which says how high it is and what it looks like. */
export const houseUses = ['home', 'flats', 'other', 'shed'] as const;
export type HouseUse = (typeof houseUses)[number];
export const roofs = ['unknown', 'flat', 'gabled', 'hipped'] as const;
export type Roof = (typeof roofs)[number];
export const patchKinds = ['grass', 'forest', 'water', 'pitch', 'parking', 'rock'] as const;
export type PatchKind = (typeof patchKinds)[number];

/** The sides of a square, in millionths of a degree north and east: some 330 by 360 metres. */
export const landSquare = { north: 3000, east: 6000 } as const;

export interface LandPack {
  /**
   * What stands in each square, by the number of the square north and east. The
   * houses come first and then the trees, with a bar between them. A house is
   * one number for its use, its roof and its storeys, the number of its
   * corners, and its corners in decimetres from the south-west corner of the
   * square, each as a step from the one before. So are the trees, in half metres.
   */
  readonly squares: Readonly<Record<string, string>>;
  /** Each patch of land: its kind, the number of its corners, and its corners in millionths of a degree, each as a step from the one before. */
  readonly patches: string;
}

export interface House {
  readonly use: HouseUse;
  readonly roof: Roof;
  /** How many storeys it has, or nothing where the map does not say. */
  readonly storeys: number | undefined;
  /** Its corners against the clock, in metres as the roads have them. */
  readonly corners: readonly Spot[];
}
export interface Patch {
  readonly kind: PatchKind;
  readonly corners: readonly Spot[];
}
export interface Land {
  readonly houses: readonly House[];
  readonly trees: readonly Spot[];
  readonly patches: readonly Patch[];
}

/** The number that holds the use, the roof and the storeys of a house. */
export const houseNumber = (use: HouseUse, roof: Roof, storeys: number): number =>
  houseUses.indexOf(use) + 4 * roofs.indexOf(roof) + 16 * storeys;

/** What stands within so many metres of some places, each house and tree once. */
export function landNear(
  pack: LandPack,
  roads: Pick<Roads, 'placeOf'>,
  places: readonly Spot[],
  within: number,
): Land {
  const isNear = nearTo(places, within);
  const houses: House[] = [];
  const trees: Spot[] = [];
  const degree = roads.placeOf(1, 1);
  const zero = roads.placeOf(0, 0);
  const metres = { x: degree.x - zero.x, y: degree.y - zero.y };
  for (const [key, text] of Object.entries(pack.squares)) {
    const [north = 0, east = 0] = key.split(' ').map(Number);
    const at = roads.placeOf((north * landSquare.north) / 1e6, (east * landSquare.east) / 1e6);
    const size = {
      x: (landSquare.east / 1e6) * metres.x,
      y: (landSquare.north / 1e6) * metres.y,
    };
    if (!isNear({ x: at.x + size.x / 2, y: at.y + size.y / 2 }, Math.hypot(size.x, size.y) / 2))
      continue;
    const [first = '', second = ''] = text.split('|');
    const numbers = numbersIn(first);
    for (let i = 0; i < numbers.length;) {
      const [what, count] = [numbers[i]!, numbers[i + 1]!];
      const corners = cornersIn(numbers, i + 2, count, (x, y) => ({
        x: at.x + x / 10,
        y: at.y + y / 10,
      }));
      i += 2 + 2 * count;
      if (!isNear(corners[0]!)) continue;
      houses.push({
        use: houseUses[what % 4]!,
        roof: roofs[(what >> 2) % 4]!,
        storeys: what >> 4 === 0 ? undefined : what >> 4,
        corners,
      });
    }
    const stands = numbersIn(second);
    const all = cornersIn(stands, 0, stands.length / 2, (x, y) => ({
      x: at.x + x / 2,
      y: at.y + y / 2,
    }));
    for (const tree of all) if (isNear(tree)) trees.push(tree);
  }
  const patches: Patch[] = [];
  const lines = numbersIn(pack.patches);
  for (let i = 0; i < lines.length;) {
    const [kind, count] = [patchKinds[lines[i]!]!, lines[i + 1]!];
    const corners = cornersIn(lines, i + 2, count, (north, east) =>
      roads.placeOf(north / 1e6, east / 1e6),
    );
    i += 2 + 2 * count;
    if (reaches(corners, isNear)) patches.push({ kind, corners });
  }
  return { houses, trees, patches };
}

/** So many corners of a list, where each is a step from the one before. */
function cornersIn(
  numbers: readonly number[],
  from: number,
  count: number,
  placed: (one: number, other: number) => Spot,
): Spot[] {
  const corners: Spot[] = [];
  let [one, other] = [0, 0];
  for (let i = 0; i < count; i += 1) {
    one += numbers[from + 2 * i]!;
    other += numbers[from + 2 * i + 1]!;
    corners.push(placed(one, other));
  }
  return corners;
}

/** Whether a patch comes near, also when only the middle of a long side does. */
function reaches(corners: readonly Spot[], isNear: (spot: Spot, more?: number) => boolean) {
  const [xs, ys] = [corners.map(({ x }) => x), corners.map(({ y }) => y)];
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [low, high] = [Math.min(...ys), Math.max(...ys)];
  return isNear(
    { x: (left + right) / 2, y: (low + high) / 2 },
    Math.hypot(right - left, high - low) / 2,
  );
}

/** Says of a spot whether it is within so many metres of some places, and a little more when that is asked. */
export function nearTo(
  places: readonly Spot[],
  within: number,
): (spot: Spot, more?: number) => boolean {
  const side = Math.max(within, 1);
  const squares = new Map<string, Spot[]>();
  for (const place of places) {
    const key = `${String(Math.floor(place.x / side))} ${String(Math.floor(place.y / side))}`;
    const there = squares.get(key);
    if (there === undefined) squares.set(key, [place]);
    else there.push(place);
  }
  return ({ x, y }, more = 0) => {
    const far = within + more;
    const reach = Math.ceil(far / side);
    const [column, row] = [Math.floor(x / side), Math.floor(y / side)];
    // A large thing is asked of every place, which is quicker than many empty squares.
    if ((2 * reach + 1) ** 2 > squares.size)
      return places.some((place) => Math.hypot(place.x - x, place.y - y) < far);
    for (let i = column - reach; i <= column + reach; i += 1) {
      for (let k = row - reach; k <= row + reach; k += 1) {
        const there = squares.get(`${String(i)} ${String(k)}`);
        if (there?.some((place) => Math.hypot(place.x - x, place.y - y) < far) === true)
          return true;
      }
    }
    return false;
  };
}
