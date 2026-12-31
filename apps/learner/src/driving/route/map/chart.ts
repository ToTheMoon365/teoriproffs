// The map of a drive in the web part (EP-024). It draws the area from the app's
// own file, the way that they drove, the signs that they met and the car. On
// the page it leans back and stands still, and the way draws itself when the
// page opens. In full screen fingers move, turn and tilt it, and the car drives
// the way again (ride.ts).
import { ReadexPro_400Regular } from '@expo-google-fonts/readex-pro/400Regular';
import { ReadexPro_600SemiBold } from '@expo-google-fonts/readex-pro/600SemiBold';
import type { Feature } from 'geojson';
import { addProtocol, Map as MapView, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl';

import { bytesOf } from '../../../simulator/world/files';
import type { Picture } from '../signs';

import { groundColours } from '../grounds';

import { MapCar } from './car';
import { signSizeAt, styleOf, wayWideAt } from './mapStyle';
import { bringPictures, stackHigh } from './pictures';
import { Ride } from './ride';
import { leadOf, stacksOf } from './stack';
import { TileFile } from './tiles';
import type { Degrees, Track, TrackStop } from './track';

/** What the app says to the map. All lengths are in dp. */
export interface ChartProps {
  readonly track: Track;
  /** The signs of what they met: all of them, or those of one kind, which then show from any height. */
  readonly stops: readonly TrackStop[];
  readonly few: boolean;
  /** The things to practise: where they are, and the sign on the pin of each. */
  readonly pins: readonly { readonly at: Degrees; readonly picture: Picture }[];
  /** The part of the map that the page shows, and how much of the full screen lies under the app's own things. */
  readonly card: {
    readonly width: number;
    readonly height: number;
    /** Whether it is a round one, which shows the drive from straight above. */
    readonly isRound?: boolean;
    /** Whether one sees it so small that no word on it could be read. It is drawn twice as large. */
    readonly isSmall?: boolean;
    /** How much the drive leaves free above and below, where the page has things on the map. */
    readonly free?: { readonly top: number; readonly bottom: number };
  };
  readonly covered: { readonly top: number; readonly bottom: number };
  readonly open: boolean;
  /** Whether one sees it from the side, with houses that stand up. */
  readonly tilted: boolean;
}

export interface ChartEvents {
  /** A finger on a sign, by its number, or on a pin. */
  readonly place: (id: number) => void;
  readonly notice: (index: number) => void;
  /** Where the car is while it drives the way again, in seconds of the drive. */
  readonly moves: (second: number) => void;
  readonly rests: () => void;
  /** The map has left the car that drives on, or is with it again. */
  readonly frees: (isFree: boolean) => void;
}

/** How long the map takes from the page to the full screen, in milliseconds. The app's frame takes as long. */
const opens = 420;
/** How far the map leans back, so that its pins stand on it, and how far from the side, in degrees. */
const leans = { back: 42, side: 58 };
/** The least air around the drive, in dp. On the page a pin has room above, and the button of the film below. */
const air = { side: 34, top: 62, bottom: 68, round: 36, small: 30 };
/** How long the way takes to draw itself, and how long it waits for the page to show the map, in milliseconds. */
const comes = { after: 260, for: 1_500 };
/** So many dots the picture of a small map has for each dp that it is drawn on. */
const small = 1.5;
/** From which zoom the signs of the road show. From farther up they would only lie on each other. */
const signsFrom = 14;
/** How long one step of the zoom takes, in milliseconds, and how much of it the film takes, which follows a finger too. */
const steps = { during: 320, film: 0.8 };
/** What the film draws itself while it goes on. */
const own = ['way-shadow', 'way-glow', 'way-edge', 'way', 'way-over', 'places', 'pins', 'ends'];
const softly = (t: number) => 1 - (1 - t) ** 3;

export class Chart {
  private readonly map: MapView;
  private readonly events: ChartEvents;
  private readonly ride: Ride;
  private props: ChartProps;
  /** The zoom that the map is on its way to since a button was pressed. */
  private zooms: number | undefined;

  private constructor(map: MapView, props: ChartProps, events: ChartEvents) {
    this.map = map;
    this.props = props;
    this.events = events;
    this.ride = new Ride(map, props, {
      moves: events.moves,
      rests: events.rests,
      frees: events.frees,
      finds: () => {
        this.finds();
      },
      takes: (over) => {
        for (const id of own) {
          map.setLayoutProperty(id, 'visibility', over ? 'none' : 'visible');
        }
        this.houses();
      },
    });
    // The lanes lie on the ground, under every way. The way lies under the houses and the names of the streets.
    map.addLayer(this.ride.lanes, 'way-glow');
    map.addLayer(this.ride.trail, 'towers');
    map.on('click', ({ point }) => {
      this.hit(point.x, point.y);
    });
    map.on('zoomend', () => {
      this.zooms = undefined;
    });
  }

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
      style: styleOf(tiles.head.bounds, tiles.head.zooms, props.card.isSmall),
      bounds: boundsOf(props),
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
    chart.ride.draws(props.track, props.stops, props.few);
    chart.looks(0);
    await new Promise((idle) => map.once('idle', idle));
    void chart.fetchesCar();
    return chart;
  }

  /** The map can be read before the car is there. */
  private async fetchesCar(): Promise<void> {
    try {
      this.ride.gets(await MapCar.on(this.map));
    } catch (error) {
      console.warn('The map has no car:', error);
    }
  }

  update(props: ChartProps): void {
    const before = this.props;
    this.props = props;
    const isOther = props.track.of !== before.track.of;
    const isNew = isOther || props.track.said !== before.track.said;
    if (props.open || isNew) this.drawing?.();
    if (isNew) {
      this.ride.draws(props.track, props.stops, props.few);
      this.draws();
    }
    if (isOther) {
      this.looks(0);
      return;
    }
    const wasOn = this.ride.isOn;
    const hasOthers = JSON.stringify(props.stops) !== JSON.stringify(before.stops);
    if (!isNew && (hasOthers || props.few !== before.few)) {
      this.ride.shows(props.stops, props.few);
      this.signs();
      // One kind of sign is looked for on the whole drive.
      if (props.few && props.open && before.open && !wasOn) this.looks(opens);
    }
    if (JSON.stringify(props.pins) !== JSON.stringify(before.pins)) this.puts();
    this.ride.update(props);
    if (props.open !== before.open) {
      if (!this.ride.isOn) this.looks(opens);
    } else if (props.tilted !== before.tilted) {
      this.houses();
      if (!this.ride.isOn) this.tilts();
    }
  }

  /** Shows the car where it was at a second of the drive, or takes it away. */
  seek(second: number | null): void {
    this.ride.seek(second);
  }

  /** Lets the car drive the way again, from a second of the drive or from its start, or lets it stop. */
  play(on: boolean, from: number | null): void {
    this.drawing?.();
    this.ride.play(on, from);
  }

  /** Flies to where the car was at a second. */
  go(second: number): void {
    this.ride.go(second);
  }

  /** Comes so many steps nearer, or goes farther away. The next press counts from where this one ends. */
  zoom(by: number): void {
    if (this.ride.nears(by * steps.film)) return;
    const { map } = this;
    const [least, most] = [map.getMinZoom(), map.getMaxZoom()];
    const zoom = Math.min(Math.max((this.zooms ?? map.getZoom()) + by, least), most);
    map.easeTo({ zoom, duration: steps.during, easing: softly });
    this.zooms = zoom;
  }

  /** Shows the whole drive while the car drives on, or goes with the car again. */
  sees(what: 'drive' | 'car'): void {
    if (what === 'car') {
      this.ride.goesAlong();
      return;
    }
    this.ride.lets();
    this.looks(2 * opens);
  }

  /** What a finger on the page met, or nothing. */
  hit(x: number, y: number): boolean {
    const post = this.ride.hit(x, y);
    if (post !== undefined) {
      this.events.place(post);
      return true;
    }
    const near = 18;
    const found = this.map.queryRenderedFeatures(
      [
        [x - near, y - near],
        [x + near, y + near],
      ],
      { layers: ['pins', 'places'] },
    );
    const [first] = found
      .map((feature) => {
        const [east = 0, north = 0] = (feature.geometry as { coordinates: number[] }).coordinates;
        const at = this.map.project([east, north]);
        return { feature, down: y - at.y, away: Math.hypot(at.x - x, at.y - y) };
      })
      .sort((one, other) => one.away - other.away);
    if (first === undefined) return false;
    const { feature, down } = first;
    if (feature.layer.id === 'pins') this.events.notice(Number(feature.properties.id));
    else this.events.place(this.signAt(feature.properties, down));
    return true;
  }

  /** Which sign of a post on the flat map a finger met, so many dp under the middle of them all. */
  private signAt({ ids, picture }: Record<string, unknown>, down: number): number {
    const all = String(ids).split(' ').map(Number);
    const high = stackHigh(String(picture).split('+') as Picture[]);
    const share = down / (high * signSizeAt(this.map.getZoom())) + 0.5;
    const index = Math.min(Math.max(Math.floor(share * all.length), 0), all.length - 1);
    return all[index] ?? 0;
  }

  stop(): void {
    this.ride.halts();
    this.map.remove();
  }

  /** Tells when the map has drawn all that it has. */
  rests(done: () => void): void {
    this.map.once('idle', done);
    this.map.triggerRepaint();
  }

  /** The map on its card as it is now, as a picture that the app keeps for the next time. */
  async picture(): Promise<string> {
    const { map } = this;
    const { width, height } = this.props.card;
    const from = map.getPixelRatio();
    const to = this.props.card.isSmall === true ? small : Math.min(from, 2);
    const paper = document.createElement('canvas');
    [paper.width, paper.height] = [Math.round(width * to), Math.round(height * to)];
    // What the graphics chip drew is there only until the browser has shown it.
    await new Promise<void>((taken) => {
      map.once('render', () => {
        paper
          .getContext('2d')
          ?.drawImage(
            ...([map.getCanvas(), 0, 0, width * from, height * from] as const),
            ...([0, 0, paper.width, paper.height] as const),
          );
        taken();
      });
      map.triggerRepaint();
    });
    return paper.toDataURL('image/jpeg', 0.88);
  }

  /** The way draws itself over the map, which stands still, and then the map's own way and its pins take over. It does not when the way stands there already. */
  comes(stands: boolean, done: () => void): void {
    const isStill = stands || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const { track, open } = this.props;
    const driven = ownOf(track);
    const start = driven[0]?.points[0];
    if (isStill || open || start === undefined) {
      this.map.once('idle', done);
      this.draws();
      return;
    }
    this.fills(
      'way',
      track.lines.filter(({ ground }) => ground === 'before').map((line) => lineOf(line)),
    );
    const paper = document.createElementNS(vectors, 'svg');
    paper.setAttribute('class', 'comes');
    const wide = wayWideAt(this.map.getZoom());
    let whole = 0;
    const lines = driven.map(({ ground, points }) => {
      const spots = points.map((point) => this.map.project([...point]));
      const length = spots.reduce((sum, { x, y }, i) => {
        const last = spots[i - 1];
        return last === undefined ? 0 : sum + Math.hypot(x - last.x, y - last.y);
      }, 0);
      const line = `M${spots.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
      const before = whole;
      whole += length;
      return { ground, line, length, before };
    });
    // The white edge of every part lies under the colours of all of them.
    const drawn = ([true, false] as const).flatMap((isEdge) =>
      lines.map(({ ground, line, length, before }) => {
        const path = document.createElementNS(vectors, 'path');
        path.setAttribute('d', line);
        path.setAttribute('stroke', isEdge ? '#ffffff' : groundColours[ground]);
        path.setAttribute('stroke-width', String(wide + (isEdge ? 3.6 : 0)));
        path.setAttribute('stroke-dasharray', `${String(length)} ${String(length + 40)}`);
        paper.append(path);
        return { path, length, before };
      }),
    );
    const shows = (share: number) => {
      const far = share * whole;
      for (const { path, length, before } of drawn) {
        const part = Math.min(Math.max(far - before, 0), length);
        path.setAttribute('stroke-dashoffset', String(length - part));
        path.setAttribute('visibility', part === 0 ? 'hidden' : 'visible');
      }
    };
    shows(0);
    const begins = this.map.project([...start]);
    for (const [radius, colour] of [
      [9.4, '#ffffff'],
      [7.4, '#2560a8'],
      [3.8, '#ffffff'],
    ] as const) {
      const ring = document.createElementNS(vectors, 'circle');
      ring.setAttribute('cx', String(begins.x));
      ring.setAttribute('cy', String(begins.y));
      ring.setAttribute('r', String(radius));
      ring.setAttribute('fill', colour);
      paper.append(ring);
    }
    this.map.getContainer().append(paper);
    let next = 0;
    const ends = () => {
      cancelAnimationFrame(next);
      this.drawing = undefined;
      this.draws();
      this.map.once('idle', () => {
        paper.remove();
        done();
      });
    };
    this.drawing = ends;
    const from = performance.now() + comes.after;
    const draws = (now: number) => {
      const part = Math.min(Math.max((now - from) / comes.for, 0), 1);
      shows(part < 0.5 ? 4 * part ** 3 : 1 - (2 - 2 * part) ** 3 / 2);
      if (part < 1) next = requestAnimationFrame(draws);
      else ends();
    };
    next = requestAnimationFrame(draws);
  }
  /** Ends the drawing of the way at once, while it goes on. */
  private drawing: (() => void) | undefined;

  /** The whole drive, in the part of the map that one sees. */
  private looks(during: number): void {
    this.houses();
    const from = this.camera();
    this.finds();
    if (during === 0) return;
    const to = this.camera();
    this.map.jumpTo(from);
    this.map.easeTo({ ...to, duration: during, easing: softly });
  }

  private camera() {
    const [map, center] = [this.map, this.map.getCenter()];
    const [zoom, bearing, pitch] = [map.getZoom(), map.getBearing(), map.getPitch()];
    return { center, zoom, bearing, pitch, padding: map.getPadding() };
  }

  /** Puts the map so that the drive just has room. The library can say that only for a map that lies flat. */
  private finds(): void {
    const { track, open, tilted, card, covered } = this.props;
    const { clientWidth, clientHeight } = this.map.getContainer();
    const [right, bottom] = open
      ? [clientWidth, clientHeight - covered.bottom]
      : [card.width, card.height];
    const top = open ? covered.top : 0;
    const isRound = !open && card.isRound === true;
    const over = isRound ? { side: 0, top: 0, bottom: 0 } : { ...air, ...(open ? {} : card.free) };
    const [middleX, middleY] = [right / 2, (top + over.top + bottom - over.bottom) / 2];
    const [wide, high] = [right - 2 * over.side, bottom - top - over.top - over.bottom];
    const [west, south, east, north] = boundsOf(this.props);
    this.map.jumpTo({
      center: [(west + east) / 2, (south + north) / 2],
      bearing: 0,
      pitch: isRound ? 0 : open && tilted ? leans.side : leans.back,
      padding: {
        top,
        left: 0,
        // A round map is as wide as its part of the page, which the browser counts in whole dots.
        right: Math.max(clientWidth - right, 0),
        bottom: Math.max(clientHeight - bottom, 0),
      },
    });
    const points = track.lines.flatMap((line) => line.points);
    for (let i = 0; i < 8; i += 1) {
      const spots = points.map((point) => this.map.project([...point]));
      const [across, down] = [spots.map(({ x }) => x), spots.map(({ y }) => y)];
      const [left, most] = [Math.min(...across), Math.max(...across)];
      const [least, low] = [Math.min(...down), Math.max(...down)];
      const middle = [(left + most) / 2, (least + low) / 2] as const;
      const reach = Math.max(...spots.map(({ x, y }) => Math.hypot(x - middle[0], y - middle[1])));
      const larger = isRound
        ? (wide / 2 - (card.isSmall === true ? air.small : air.round)) / Math.max(reach, 1)
        : Math.min(wide / Math.max(most - left, 1), high / Math.max(low - least, 1));
      const { x, y } = this.map.project(this.map.getCenter());
      this.map.jumpTo({
        center: this.map.unproject([
          x + (left + most) / 2 - middleX,
          y + (least + low) / 2 - middleY,
        ]),
      });
      this.map.jumpTo({ zoom: Math.min(this.map.getZoom() + Math.log2(larger), 16) });
    }
  }

  /** From the side one sees the houses stand up. */
  private tilts(): void {
    const pitch = this.props.tilted ? leans.side : leans.back;
    this.map.easeTo({ pitch, duration: 2 * opens, easing: softly });
  }

  private houses(): void {
    const { open, tilted } = this.props;
    this.map.setLayoutProperty('towers', 'visibility', open && tilted ? 'visible' : 'none');
  }

  private draws(): void {
    const { track } = this.props;
    this.fills(
      'way',
      track.lines.map((line) => lineOf(line)),
    );
    const driven = ownOf(track);
    const [first, last] = [driven[0]?.points[0], driven.at(-1)?.points.at(-1)];
    this.fills('ends', [
      ...(last === undefined ? [] : [pointOf(last, { picture: 'ends' })]),
      ...(first === undefined ? [] : [pointOf(first, { picture: 'begins' })]),
    ]);
    this.puts();
    this.signs();
  }

  /** The pins of what to practise. */
  private puts(): void {
    this.fills(
      'pins',
      this.props.pins.map(({ at, picture }, id) => pointOf(at, { id, picture: `pin-${picture}` })),
    );
  }

  /** The signs of what they met, post by post. Where two posts have no room, the one that tells most stays. */
  private signs(): void {
    const { stops, few } = this.props;
    this.map.setLayerZoomRange('places', few ? 0 : signsFrom, 24);
    this.fills(
      'places',
      stacksOf(stops).map((stack) => {
        const { id, rank, at } = leadOf(stack);
        return pointOf(at, {
          ids: stack.map((one) => one.id).join(' '),
          picture: stack.map(({ picture }) => picture).join('+'),
          rank: rank * 1000 + id,
        });
      }),
    );
  }

  private fills(source: string, features: Feature[]): void {
    void this.map
      .getSource<GeoJSONSource>(source)
      ?.setData({ type: 'FeatureCollection', features });
  }
}

const vectors = 'http://www.w3.org/2000/svg';

type Line = Track['lines'][number];

/** The way of the drive itself, without where it was too fast and the drives before it. */
const ownOf = ({ lines }: Track) =>
  lines.flatMap(({ ground, points }) =>
    ground === 'over' || ground === 'before' ? [] : [{ ground, points }],
  );

const lineOf = ({ ground, points }: Line): Feature => ({
  type: 'Feature',
  properties: { ground },
  geometry: { type: 'LineString', coordinates: points.map((point) => [...point]) },
});

const pointOf = (at: Degrees, properties: Record<string, string | number>): Feature => ({
  type: 'Feature',
  properties,
  geometry: { type: 'Point', coordinates: [...at] },
});

/** Where the drive ends: west, south, east and north, in degrees. */
function boundsOf({ track }: ChartProps): [number, number, number, number] {
  const points = track.lines.flatMap((line) => line.points);
  const [east, north] = [points.map(([one]) => one), points.map(([, one]) => one)];
  return [Math.min(...east), Math.min(...north), Math.max(...east), Math.max(...north)];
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
