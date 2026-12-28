// The map of a drive in the web part (EP-024). It draws the area from the app's
// own file, the way that they drove, the signs that they met and the car. On
// the page it shows the whole drive and stands still. In full screen fingers
// move, turn and tilt it, and the car drives the way again.
import { ReadexPro_400Regular } from '@expo-google-fonts/readex-pro/400Regular';
import { ReadexPro_600SemiBold } from '@expo-google-fonts/readex-pro/600SemiBold';
import type { Feature } from 'geojson';
import {
  addProtocol,
  Map as MapView,
  setWorkerUrl,
  type GeoJSONSource,
  type LngLatBoundsLike,
} from 'maplibre-gl';

import { bytesOf } from '../../../simulator/world/files';
import { met, type Met } from '../signs';

import { MapCar } from './car';
import { styleOf } from './mapStyle';
import { bringPictures } from './pictures';
import { TileFile } from './tiles';
import { seatAt, type Degrees, type Seat, type Track } from './track';

/** What the app says to the map. All lengths are in dp. */
export interface ChartProps {
  readonly track: Track;
  /** The things to practise that have a number. */
  readonly numbers: readonly Degrees[];
  /** The kind of place whose signs stand on the map, or all of them. Without it they show when one comes near. */
  readonly lit: Met | 'all' | undefined;
  /** The part of the map that the page shows, and how much of the full screen lies under the app's own things. */
  readonly card: { readonly width: number; readonly height: number };
  readonly covered: { readonly top: number; readonly bottom: number };
  readonly open: boolean;
  /** Whether one sees it from the side, with houses that stand up. */
  readonly tilted: boolean;
}

export interface ChartEvents {
  readonly place: (id: number) => void;
  readonly notice: (index: number) => void;
  /** Where the car is while it drives the way again, in seconds of the drive. */
  readonly moves: (second: number) => void;
  readonly rests: () => void;
}

/** How long the map takes from the page to the full screen, in milliseconds. The app's frame takes as long. */
const opens = 420;
/** How long it takes to the places of one kind, and back to the whole drive, in milliseconds. */
const goes = 700;
/** Up to so many signs of one kind all show, also where they stand close. */
const few = 12;
/** How many seconds of the drive go in a second. */
const pace = 8;
/** How near the ground the map is while it follows the car. */
const follows = { zoom: 16.9, flat: 16, pitch: 58 };
const softly = (t: number) => 1 - (1 - t) ** 3;

export class Chart {
  private readonly map: MapView;
  private readonly events: ChartEvents;
  /** The car, once the phone has read it. */
  private car: MapCar | undefined;
  private props: ChartProps;
  private second: number | undefined;
  private runs: number | undefined;
  private bearing: number | undefined;

  private constructor(map: MapView, props: ChartProps, events: ChartEvents) {
    this.map = map;
    this.props = props;
    this.events = events;
    map.on('click', ({ point }) => {
      this.hit(point.x, point.y);
    });
    // A finger takes the map away from the car.
    for (const event of ['dragstart', 'pitchstart', 'rotatestart', 'zoomstart'] as const) {
      map.on(event, (moved) => {
        if (moved.originalEvent !== undefined) this.follows = false;
      });
    }
  }

  private follows = true;

  static async create(
    container: HTMLElement,
    file: string,
    worker: string,
    props: ChartProps,
    events: ChartEvents,
  ): Promise<Chart> {
    const [code, tiles] = await Promise.all([bytesOf(worker), TileFile.read(file), typefaces()]);
    // The library works out its tiles beside the page, with code that the app brings with it.
    setWorkerUrl(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
    addProtocol('area', ({ url }) =>
      Promise.resolve({ data: tiles.tile(url.slice('area://'.length)) }),
    );
    const map = new MapView({
      container,
      style: styleOf(tiles.head.bounds, tiles.head.zooms),
      bounds: boundsOf(props),
      fitBoundsOptions: { padding: airOf(props), maxZoom: 16 },
      attributionControl: false,
      minZoom: 7,
      maxZoom: 19.4,
      maxPitch: 72,
      fadeDuration: 160,
      pixelRatio: Math.min(window.devicePixelRatio, 2.6),
      canvasContextAttributes: { antialias: true },
    });
    bringPictures(map);
    await new Promise((loaded) => map.once('load', loaded));
    const chart = new Chart(map, props, events);
    chart.draws();
    if (props.open) chart.looks(0);
    await new Promise((idle) => map.once('idle', idle));
    void chart.fetchesCar();
    return chart;
  }

  /** The map can be read before the car is there. */
  private async fetchesCar(): Promise<void> {
    try {
      this.car = await MapCar.on(this.map);
      this.places();
    } catch (error) {
      console.warn('The map has no car:', error);
    }
  }

  /** Puts the car where it is in the drive. Gives where that is. */
  private places(): Seat | undefined {
    const seat = this.second === undefined ? undefined : seatAt(this.props.track.ways, this.second);
    this.car?.stands(seat);
    return seat;
  }

  update(props: ChartProps): void {
    const before = this.props;
    this.props = props;
    if (props.track.of !== before.track.of) {
      this.halts();
      this.draws();
      this.looks(0);
      return;
    }
    if (props.lit !== before.lit) {
      this.signs();
      if (!props.open && kindOf(props) !== kindOf(before)) this.looks(goes);
    }
    if (String(props.numbers) !== String(before.numbers)) this.counts();
    if (props.open !== before.open) {
      if (!props.open) this.halts();
      if (props.open && props.tilted) this.tilts(3 * opens);
      else this.looks(opens);
    } else if (props.tilted !== before.tilted) this.tilts(2 * opens);
  }

  /** Shows the car where it was at a second of the drive, or takes it away. */
  seek(second: number | undefined): void {
    this.second = second;
    const seat = this.places();
    if (seat !== undefined && this.props.open && this.follows) this.goesWith(seat, 1);
  }

  /** Lets the car drive the way again from where it stands, or lets it stop. */
  play(on: boolean, from: number): void {
    if (this.runs !== undefined) cancelAnimationFrame(this.runs);
    this.runs = undefined;
    if (!on) return;
    this.follows = true;
    this.second = from;
    const last = this.props.track.ways.at(-1)?.at.at(-1) ?? 0;
    let [before, said] = [performance.now(), 0];
    const drives = (now: number) => {
      const passed = Math.min(now - before, 80) / 1000;
      before = now;
      const second = Math.min((this.second ?? from) + passed * this.speed(), last);
      this.second = second;
      const seat = this.places();
      if (seat !== undefined && this.follows) this.goesWith(seat, passed);
      if (now - said > 120) {
        said = now;
        this.events.moves(second);
      }
      if (second >= last) {
        this.runs = undefined;
        this.events.rests();
        return;
      }
      this.runs = requestAnimationFrame(drives);
    };
    this.runs = requestAnimationFrame(drives);
  }

  /** What a finger on the page met, or nothing. */
  hit(x: number, y: number): boolean {
    const near = 18;
    const found = this.map.queryRenderedFeatures(
      [
        [x - near, y - near],
        [x + near, y + near],
      ],
      { layers: ['numbers', 'places'] },
    );
    const [first] = found
      .map((feature) => {
        const [east = 0, north = 0] = (feature.geometry as { coordinates: number[] }).coordinates;
        const at = this.map.project([east, north]);
        return { feature, away: Math.hypot(at.x - x, at.y - y) };
      })
      .sort((one, other) => one.away - other.away);
    if (first === undefined) return false;
    const id = Number(first.feature.properties.id);
    if (first.feature.layer.id === 'numbers') this.events.notice(id);
    else this.events.place(id);
    return true;
  }

  stop(): void {
    this.halts();
    this.map.remove();
  }

  /** A car that stands still in the drive does not hold up the film. */
  private speed(): number {
    const { ways } = this.props.track;
    const [here, soon] = [seatAt(ways, this.second ?? 0), seatAt(ways, (this.second ?? 0) + 4)];
    if (here === undefined || soon === undefined) return pace;
    const moved = Math.hypot(soon.at[0] - here.at[0], soon.at[1] - here.at[1]) * 90_000;
    return moved < 4 ? pace * 5 : pace;
  }

  private halts(): void {
    if (this.runs !== undefined) cancelAnimationFrame(this.runs);
    this.runs = undefined;
    this.bearing = undefined;
    this.follows = true;
    this.seek(undefined);
  }

  /** The map goes with the car, and turns softly after it. */
  private goesWith({ at, bearing }: Seat, passed: number): void {
    const { tilted } = this.props;
    const turn = ((bearing - (this.bearing ?? bearing) + 540) % 360) - 180;
    this.bearing = (this.bearing ?? bearing) + turn * Math.min(1, passed * 1.6);
    const near = Math.min(1, passed * 2.5);
    const zoom = tilted ? follows.zoom : follows.flat;
    const pitch = tilted ? follows.pitch : 0;
    this.map.jumpTo({
      center: [...at],
      bearing: tilted ? this.bearing : 0,
      zoom: this.map.getZoom() + (zoom - this.map.getZoom()) * near,
      pitch: this.map.getPitch() + (pitch - this.map.getPitch()) * near,
      padding: this.ahead(),
    });
  }

  /** From the side the car stands low in the picture, so that one sees far ahead of it. */
  private ahead() {
    const { covered, tilted } = this.props;
    return { top: covered.top + (tilted ? 160 : 0), bottom: covered.bottom, left: 0, right: 0 };
  }

  /** The whole drive, or the places of the one kind that shows, in the part of the map that one sees. */
  private looks(during: number): void {
    const { open, tilted } = this.props;
    this.houses();
    this.map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
    this.map.fitBounds(boundsOf(this.props), {
      padding: airOf(this.props),
      maxZoom: 16,
      bearing: 0,
      pitch: open && tilted ? 48 : 0,
      duration: during,
      easing: softly,
      linear: true,
    });
  }

  /** From the side one sees the car in its street, at the start before it has driven. From above the north is up again. */
  private tilts(during: number): void {
    this.houses();
    if (this.runs !== undefined) return;
    const move = { duration: during, easing: softly };
    if (!this.props.tilted) {
      this.map.easeTo({ pitch: 0, bearing: 0, ...move });
      return;
    }
    this.second ??= this.props.track.ways[0]?.at[0];
    const seat = this.places();
    if (seat === undefined) return;
    this.follows = true;
    this.bearing = seat.bearing;
    this.map.easeTo({
      center: [...seat.at],
      bearing: seat.bearing,
      zoom: follows.zoom,
      pitch: follows.pitch,
      padding: this.ahead(),
      ...move,
    });
  }

  private houses(): void {
    const { open, tilted } = this.props;
    this.map.setLayoutProperty('towers', 'visibility', open && tilted ? 'visible' : 'none');
  }

  private draws(): void {
    const { track } = this.props;
    this.fills(
      'way',
      track.lines.map(({ ground, points }) => ({
        type: 'Feature',
        properties: { ground },
        geometry: { type: 'LineString', coordinates: points.map((point) => [...point]) },
      })),
    );
    const [first, last] = [track.ways[0]?.points[0], track.ways.at(-1)?.points.at(-1)];
    this.fills('ends', [
      ...(last === undefined ? [] : [pointOf(last, { picture: 'ends' })]),
      ...(first === undefined ? [] : [pointOf(first, { picture: 'begins' })]),
    ]);
    this.counts();
    this.signs();
  }

  /** The numbers of what to practise. */
  private counts(): void {
    this.fills(
      'numbers',
      this.props.numbers.map((at, id) => pointOf(at, { id, picture: `number-${String(id + 1)}` })),
    );
  }

  /** The signs of one kind of place, or every sign. Where two have no room, the first kind of the page stays. */
  private signs(): void {
    const { track, lit } = this.props;
    const only = kindOf(this.props);
    const signs = track.places.flatMap(({ id, mets, at }) => {
      const picture = only ?? mets[0];
      if (picture === undefined || !mets.includes(picture)) return [];
      return [pointOf(at, { id, picture, rank: met.indexOf(picture) * 1000 + id })];
    });
    this.fills('places', signs);
    this.map.setLayoutProperty(
      'places',
      'icon-allow-overlap',
      only !== undefined && signs.length <= few,
    );
    this.map.setLayerZoomRange('places', lit === undefined ? 14 : 0, 24);
  }

  private fills(source: string, features: Feature[]): void {
    void this.map
      .getSource<GeoJSONSource>(source)
      ?.setData({ type: 'FeatureCollection', features });
  }
}

const pointOf = (at: Degrees, properties: Record<string, string | number>): Feature => ({
  type: 'Feature',
  properties,
  geometry: { type: 'Point', coordinates: [...at] },
});

/** The only kind of place whose signs stand on the map. */
const kindOf = ({ lit }: ChartProps): Met | undefined => (lit === 'all' ? undefined : lit);

function boundsOf(props: ChartProps): LngLatBoundsLike {
  const { lines, places } = props.track;
  const kind = kindOf(props);
  const theirs = places.flatMap(({ mets, at }) =>
    kind !== undefined && mets.includes(kind) ? [at] : [],
  );
  const points = theirs.length > 0 ? theirs : lines.flatMap((line) => line.points);
  const [east, north] = [points.map(([one]) => one), points.map(([, one]) => one)];
  return [
    [Math.min(...east), Math.min(...north)],
    [Math.max(...east), Math.max(...north)],
  ];
}

/** The air around the drive, so that it stands in the part of the map that one sees. */
function airOf({ card, covered, open }: ChartProps) {
  const around = 34;
  if (open) {
    return {
      top: covered.top + around,
      bottom: covered.bottom + around,
      left: around,
      right: around,
    };
  }
  return {
    top: around,
    left: around,
    right: Math.max(window.innerWidth - card.width, 0) + around,
    bottom: Math.max(window.innerHeight - card.height, 0) + around,
  };
}

/** The app's own typeface for the names on the map. Without it they show in the system font. */
async function typefaces(): Promise<void> {
  const load = async (name: string, address: string) => {
    try {
      document.fonts.add(await new FontFace(name, await bytesOf(address)).load());
    } catch {
      // The names are still there to read.
    }
  };
  // In a web view a file that is imported is its address, and not a number.
  await Promise.all([
    load('Map Plain', ReadexPro_400Regular as unknown as string),
    load('Map Strong', ReadexPro_600SemiBold as unknown as string),
  ]);
}
