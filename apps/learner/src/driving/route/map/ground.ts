// Where things lie on the earth for the layers that the app draws on the map
// itself (EP-024). The library counts the whole earth from 0 to 1, which a phone
// cannot tell metres apart in. So each layer has a middle of its own, and counts
// metres from there: x to the east, y to the north and z up.
import { MercatorCoordinate, type Map as MapView } from 'maplibre-gl';

import type { Degrees } from './track';

/** What the earth measures round its middle, in metres. */
const earth = 40_075_016.686;
export const radians = (degrees: number) => (degrees * Math.PI) / 180;

export class Ground {
  private readonly middle: MercatorCoordinate;
  /** How much of the earth a metre is there. */
  readonly metre: number;
  readonly at: Degrees;

  constructor(at: Degrees) {
    this.at = at;
    this.middle = MercatorCoordinate.fromLngLat([...at]);
    this.metre = 1 / (earth * Math.cos(radians(at[1])));
  }

  spot(at: Degrees): readonly [x: number, y: number] {
    const { x, y } = MercatorCoordinate.fromLngLat([...at]);
    return [(x - this.middle.x) / this.metre, (this.middle.y - y) / this.metre];
  }

  /** From metres here to the picture, by the map's own matrix, column by column. The numbers are exact until the end. */
  whole(earthToPicture: ArrayLike<number>): number[] {
    const { metre, middle } = this;
    const m = Array.from(earthToPicture);
    const [x, y] = [middle.x, middle.y];
    return [0, 1, 2, 3]
      .map((row) => [
        m[row]! * metre,
        m[row + 4]! * -metre,
        m[row + 8]! * metre,
        m[row]! * x + m[row + 4]! * y + m[row + 12]!,
      ])
      .reduce<number[]>((all, row, i) => {
        row.forEach((value, column) => (all[column * 4 + i] = value));
        return all;
      }, new Array<number>(16).fill(0));
  }
}

/** How many metres a dp is in the middle of the map. */
export const metresOfDp = (map: MapView, north: number): number =>
  (earth * Math.cos(radians(north))) / (512 * 2 ** map.getZoom());
