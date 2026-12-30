// How the map looks (EP-024): soft land, blue water, white streets with their
// names, the great roads in yellow with their numbers, and houses. The way that
// they drove is the only strong colour, so that one sees it at once. It lies a
// little over the ground, with a glow around it and a soft shadow under it.
import type { ExpressionSpecification, LayerSpecification, StyleSpecification } from 'maplibre-gl';

import { groundColours } from '../grounds';

export const mapInks = {
  land: '#f5f2ea',
  homes: '#eee9df',
  work: '#e9e6e6',
  wood: '#cfe6c0',
  field: '#eef2d8',
  park: '#c9e8b6',
  pitch: '#b8dfa3',
  water: '#a3d3f1',
  shore: '#cfeafa',
  street: '#ffffff',
  edge: '#d9d3c7',
  great: '#fbe3a2',
  greatEdge: '#e2be66',
  motorway: '#f8c977',
  motorwayEdge: '#d99b3f',
  asphalt: '#7d8896',
  asphaltEdge: '#5f6a78',
  paint: '#ffffff',
  rail: '#bdb8ae',
  house: '#ddd6c9',
  houseEdge: '#cbc3b4',
  tower: '#e6dfd2',
  text: '#3a4250',
  quiet: '#6c7482',
  lake: '#3f7ba6',
  over: '#e0730f',
  before: '#8fbdec',
} as const;

type Zooms = readonly (readonly [zoom: number, size: number])[];
/** A size that grows with the zoom. From zoom 15 it doubles with each step, as the ground does. */
function grows(sizes: Zooms, more = 0): ExpressionSpecification {
  return [
    'interpolate',
    ['exponential', 1.7],
    ['zoom'],
    ...sizes.flatMap(([zoom, size]) => [zoom, size + more]),
  ] as unknown as ExpressionSpecification;
}

interface RoadLook {
  readonly id: string;
  readonly kinds: readonly string[];
  readonly from: number;
  readonly fill: string;
  readonly edge: string;
  readonly wide: Zooms;
}
/** The roads, the smallest first, so that a great one lies over a small one. */
const roads: readonly RoadLook[] = [
  {
    id: 'service',
    kinds: ['service'],
    from: 14.5,
    fill: mapInks.street,
    edge: mapInks.edge,
    wide: [
      [14.5, 0.8],
      [16, 4],
      [18, 14],
      [20, 46],
    ],
  },
  {
    id: 'small',
    kinds: ['residential', 'unclassified', 'living_street'],
    from: 12,
    fill: mapInks.street,
    edge: mapInks.edge,
    wide: [
      [12, 0.6],
      [13, 1.5],
      [14, 3.2],
      [16, 9],
      [18, 28],
      [20, 92],
    ],
  },
  {
    id: 'middle',
    kinds: ['tertiary'],
    from: 11,
    fill: mapInks.street,
    edge: mapInks.edge,
    wide: [
      [11, 1.1],
      [13, 3],
      [14, 4.6],
      [16, 11],
      [18, 32],
      [20, 104],
    ],
  },
  {
    id: 'great',
    kinds: ['secondary', 'primary', 'trunk'],
    from: 7,
    fill: mapInks.great,
    edge: mapInks.greatEdge,
    wide: [
      [7, 0.6],
      [10, 1.8],
      [12, 3.2],
      [14, 5.6],
      [16, 12],
      [18, 36],
      [20, 116],
    ],
  },
  {
    id: 'motorway',
    kinds: ['motorway'],
    from: 7,
    fill: mapInks.motorway,
    edge: mapInks.motorwayEdge,
    wide: [
      [7, 1],
      [10, 2.4],
      [12, 3.8],
      [14, 6.2],
      [16, 13],
      [18, 40],
      [20, 130],
    ],
  },
];

const wayWide: Zooms = [
  [8, 3.6],
  [12, 5],
  [15, 6.5],
  [17, 9],
  [19, 18],
];

/** How wide the way is at a zoom, in dp, as grows has it. */
export function wayWideAt(zoom: number): number {
  const next = Math.max(
    wayWide.findIndex(([at]) => at > zoom),
    1,
  );
  const [[from, wide] = [0, 0], [to, wider] = [1, 0]] = [wayWide[next - 1], wayWide[next]];
  const part = (1.7 ** (zoom - from) - 1) / (1.7 ** (to - from) - 1);
  return wide + part * (wider - wide);
}

/** How large the signs are on the flat map, from zoom to zoom. */
const signSizes: Zooms = [
  [11, 0.68],
  [17, 0.72],
  [19, 1.05],
];

/** The same at one zoom. */
export function signSizeAt(zoom: number): number {
  const next = Math.max(
    signSizes.findIndex(([at]) => at > zoom),
    1,
  );
  const [[from, size] = [0, 0], [to, larger] = [1, 0]] = [signSizes[next - 1], signSizes[next]];
  const part = Math.min(Math.max((zoom - from) / (to - from), 0), 1);
  return size + part * (larger - size);
}
const fonts = { strong: ['Map Strong', 'sans-serif'], plain: ['Map Plain', 'sans-serif'] };
const halo = { 'text-halo-color': 'rgba(255, 255, 255, 0.94)', 'text-halo-width': 1.7 };

/** What a small map leaves out: the words and the arrows, which one could not read, and the soft shore, which would only be spots. */
const tooFine: ReadonlySet<string> = new Set([
  ...['one-way', 'small-name', 'middle-name', 'great-name', 'road-numbers', 'lake-names', 'names'],
  'shore',
]);
/** A small map is drawn larger than one sees it, so that it has the woods and the roads of a nearer one. The way and its two ends are then so many times as large, and nothing glows around it. */
const small = { way: 1.9, ends: 1.24, glow: 0 };

/** The layers of the map, from the ground up. */
export function styleOf(
  bounds: readonly [south: number, west: number, north: number, east: number],
  zooms: readonly [least: number, most: number],
  isSmall = false,
): StyleSpecification {
  const [south, west, north, east] = bounds;
  const area = { source: 'area' } as const;
  const surfaces: LayerSpecification[] = [
    { id: 'land', type: 'background', paint: { 'background-color': mapInks.land } },
    {
      id: 'built',
      type: 'fill',
      ...area,
      'source-layer': 'built',
      paint: {
        'fill-color': ['match', ['get', 'kind'], 'work', mapInks.work, mapInks.homes],
        'fill-antialias': false,
      },
    },
    {
      id: 'green',
      type: 'fill',
      ...area,
      'source-layer': 'green',
      paint: {
        'fill-color': [
          'match',
          ['get', 'kind'],
          'wood',
          mapInks.wood,
          'field',
          mapInks.field,
          'pitch',
          mapInks.pitch,
          mapInks.park,
        ],
        'fill-antialias': false,
      },
    },
    {
      id: 'water',
      type: 'fill',
      ...area,
      'source-layer': 'water',
      paint: { 'fill-color': mapInks.water },
    },
    {
      // The water is lighter near the land, as where it is shallow.
      id: 'shore',
      type: 'line',
      ...area,
      'source-layer': 'water',
      paint: { 'line-color': mapInks.shore, 'line-width': 5, 'line-blur': 5 },
    },
    {
      id: 'river',
      type: 'line',
      ...area,
      'source-layer': 'lines',
      filter: ['==', ['get', 'kind'], 'river'],
      paint: {
        'line-color': mapInks.water,
        'line-width': grows([
          [11, 0.8],
          [16, 5],
          [19, 20],
        ]),
      },
    },
    {
      id: 'rail',
      type: 'line',
      ...area,
      'source-layer': 'lines',
      filter: ['==', ['get', 'kind'], 'rail'],
      paint: {
        'line-color': mapInks.rail,
        'line-width': grows([
          [10, 0.8],
          [16, 2.6],
          [19, 6],
        ]),
        'line-dasharray': [5, 2.2],
      },
    },
  ];
  const streets = ['edge', 'fill'].flatMap((side) =>
    roads.map((road): LayerSpecification => ({
      id: `${road.id}-${side}`,
      type: 'line',
      ...area,
      'source-layer': 'roads',
      minzoom: road.from,
      filter: ['in', ['get', 'kind'], ['literal', [...road.kinds]]],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': side === 'edge' ? road.edge : road.fill,
        'line-width': grows(road.wide, side === 'edge' ? 1.5 : 0),
      },
    })),
  );
  const [by, glow] = isSmall ? [small.way, small.glow] : [1, 0.34];
  const wide = wayWide.map(([zoom, size]) => [zoom, size * by] as const);
  const way = (id: string, colour: ExpressionSpecification | string, more: number, over: boolean) =>
    ({
      id,
      type: 'line',
      source: 'way',
      filter: [over ? '==' : '!=', ['get', 'ground'], 'over'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': colour, 'line-width': grows(wide, more * by) },
    }) as LayerSpecification;
  /** What lies under the way and around it. */
  const soft = (
    id: string,
    colour: string,
    { more, blur, down, opacity }: Record<'more' | 'blur' | 'down' | 'opacity', number>,
  ): LayerSpecification => ({
    id,
    type: 'line',
    source: 'way',
    filter: ['!=', ['get', 'ground'], 'over'],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': colour,
      'line-width': grows(wayWide, more),
      'line-blur': blur,
      'line-opacity': opacity,
      'line-translate': [0, down],
    },
  });
  const style: StyleSpecification = {
    version: 8,
    sources: {
      area: {
        type: 'vector',
        tiles: ['area://{z}/{x}/{y}'],
        minzoom: zooms[0],
        maxzoom: zooms[1],
        bounds: [west, south, east, north],
      },
      way: { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, tolerance: 0.2 },
      places: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      pins: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      ends: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    },
    sky: {
      'sky-color': '#cfe5f4',
      'horizon-color': '#f3f0e9',
      'fog-color': '#f3f0e9',
      'sky-horizon-blend': 0.6,
      'horizon-fog-blend': 0.6,
      'fog-ground-blend': 0.75,
    },
    light: { anchor: 'viewport', color: '#ffffff', intensity: 0.28, position: [1.3, 210, 40] },
    layers: [
      ...surfaces,
      ...streets,
      {
        id: 'one-way',
        type: 'symbol',
        ...area,
        'source-layer': 'roads',
        minzoom: 15.5,
        filter: ['==', ['get', 'oneway'], 1],
        layout: {
          'symbol-placement': 'line',
          'symbol-spacing': 110,
          'icon-image': 'one-way',
          'icon-size': ['interpolate', ['linear'], ['zoom'], 15.5, 0.6, 18, 1.1],
          'icon-rotation-alignment': 'map',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
      },
      {
        id: 'houses',
        type: 'fill',
        ...area,
        'source-layer': 'houses',
        minzoom: 14.5,
        paint: {
          'fill-color': mapInks.house,
          'fill-outline-color': mapInks.houseEdge,
          'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14.5, 0, 15.2, 1],
        },
      },
      soft('way-glow', groundColours.town, { more: 17, blur: 15, down: 0, opacity: glow }),
      soft('way-shadow', groundColours.motorway, { more: 5, blur: 6, down: 3, opacity: glow }),
      way('way-edge', '#ffffff', 3.6, false),
      way(
        'way',
        [
          'match',
          ['get', 'ground'],
          'town',
          groundColours.town,
          'country',
          groundColours.country,
          'motorway',
          groundColours.motorway,
          'before',
          mapInks.before,
          groundColours.yard,
        ],
        0,
        false,
      ),
      way('way-over', mapInks.over, 0, true),
      {
        id: 'towers',
        type: 'fill-extrusion',
        ...area,
        'source-layer': 'houses',
        minzoom: 14.5,
        layout: { visibility: 'none' },
        paint: {
          'fill-extrusion-color': mapInks.tower,
          'fill-extrusion-height': [
            'interpolate',
            ['linear'],
            ['zoom'],
            14.5,
            0,
            15.3,
            ['get', 'height'],
          ],
          'fill-extrusion-opacity': 0.92,
          'fill-extrusion-vertical-gradient': true,
        },
      },
      ...[
        ['small-name', ['residential', 'unclassified', 'living_street'], 14.6, 11.5],
        ['middle-name', ['tertiary'], 13.2, 12],
        ['great-name', ['secondary', 'primary', 'trunk'], 12.6, 12.5],
      ].map(
        ([id, kinds, minzoom, size]) =>
          ({
            id,
            type: 'symbol',
            ...area,
            'source-layer': 'roads',
            minzoom,
            filter: ['all', ['in', ['get', 'kind'], ['literal', kinds]], ['has', 'name']],
            layout: {
              'symbol-placement': 'line',
              'symbol-spacing': 230,
              'text-field': ['get', 'name'],
              'text-font': fonts.plain,
              'text-size': [
                'interpolate',
                ['linear'],
                ['zoom'],
                14,
                size,
                18,
                (size as number) + 3,
              ],
              'text-max-angle': 32,
              'text-padding': 3,
            },
            paint: { 'text-color': mapInks.text, ...halo },
          }) as LayerSpecification,
      ),
      {
        id: 'road-numbers',
        type: 'symbol',
        ...area,
        'source-layer': 'roads',
        minzoom: 8,
        filter: ['has', 'ref'],
        layout: {
          'symbol-placement': 'line',
          'symbol-spacing': 320,
          'icon-image': [
            'case',
            ['==', ['slice', ['get', 'ref'], 0, 1], 'E'],
            'shield-e',
            'shield',
          ],
          'icon-text-fit': 'both',
          'icon-text-fit-padding': [2, 5, 1, 5],
          'icon-rotation-alignment': 'viewport',
          'text-rotation-alignment': 'viewport',
          'text-field': ['get', 'ref'],
          'text-font': fonts.strong,
          'text-size': 11,
        },
        paint: { 'text-color': '#ffffff' },
      },
      {
        id: 'lake-names',
        type: 'symbol',
        ...area,
        'source-layer': 'names',
        filter: ['==', ['get', 'rank'], 0],
        layout: {
          'text-field': ['get', 'name'],
          'text-font': fonts.plain,
          'text-size': ['interpolate', ['linear'], ['zoom'], 8, 12, 14, 15],
          'text-letter-spacing': 0.08,
          'text-max-width': 7,
        },
        paint: {
          'text-color': mapInks.lake,
          'text-halo-color': mapInks.water,
          'text-halo-width': 1,
        },
      },
      {
        id: 'names',
        type: 'symbol',
        ...area,
        'source-layer': 'names',
        maxzoom: 16.6,
        filter: ['>', ['get', 'rank'], 0],
        layout: {
          'text-field': ['get', 'name'],
          'text-font': fonts.strong,
          'text-size': [
            'interpolate',
            ['linear'],
            ['zoom'],
            8,
            ['match', ['get', 'rank'], 1, 15, 2, 13, 11],
            13,
            ['match', ['get', 'rank'], 1, 22, 2, 18, 3, 15, 4, 13.5, 11.5],
          ],
          'symbol-sort-key': ['get', 'rank'],
          'text-variable-anchor': ['center', 'bottom', 'top', 'left', 'right'],
          'text-radial-offset': 1.1,
          'text-max-width': 8,
          'text-padding': 4,
        },
        paint: {
          'text-color': ['match', ['get', 'rank'], [1, 2, 3], mapInks.text, mapInks.quiet],
          ...halo,
        },
      },
      {
        id: 'ends',
        type: 'symbol',
        source: 'ends',
        layout: {
          'icon-image': ['get', 'picture'],
          'icon-size': isSmall ? small.ends : 1,
          'icon-allow-overlap': true,
        },
      },
      {
        id: 'places',
        type: 'symbol',
        source: 'places',
        // The signs of the road show when one comes near. From far above they would only lie on each other.
        minzoom: 14,
        layout: {
          'icon-image': ['get', 'picture'],
          'icon-size': ['interpolate', ['linear'], ['zoom'], ...signSizes.flat()],
          'icon-padding': 1,
          'symbol-sort-key': ['get', 'rank'],
        },
      },
      {
        id: 'pins',
        type: 'symbol',
        source: 'pins',
        layout: {
          'icon-image': ['get', 'picture'],
          'icon-anchor': 'bottom',
          'icon-allow-overlap': true,
          'symbol-sort-key': ['-', 9, ['get', 'id']],
        },
      },
    ],
  };
  return isSmall ? { ...style, layers: style.layers.filter(({ id }) => !tooFine.has(id)) } : style;
}
