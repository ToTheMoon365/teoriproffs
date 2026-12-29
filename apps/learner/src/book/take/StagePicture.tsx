// The picture of a take as one sees it (D-242): the places that the camera moves in, and
// no frame. Its edges melt into the page. The lesson and its check both have one.
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { layersOf, tall, type Layer, type Sight, type Track } from './camera';
import type { Glide } from './glide';
import type { Shot, Take, TakeSet } from './take';

const along = (share: Animated.Value, { at, value }: Track) =>
  share.interpolate({ inputRange: [...at], outputRange: [...value], extrapolate: 'clamp' });

/** The pictures of each place that some shots need, so that the phone holds just those. */
export function namesOf(take: Take, shots: readonly Shot[]): Readonly<Record<string, string[]>> {
  const sets = [...new Set(shots.map(({ set }) => set))];
  return Object.fromEntries(
    sets.map((set) => [
      set,
      [
        ...new Set([
          take.sets[set]?.base ?? '',
          ...shots.flatMap((shot) => (shot.set === set ? [shot.picture] : [])),
        ]),
      ],
    ]),
  );
}

export function StagePicture({
  take,
  names,
  glide: { from, to, share },
  sight,
  ground,
  melts = { top: 22, foot: 0.24 },
}: {
  take: Take;
  /** The pictures that it holds, also those that wait for their turn. */
  names: Readonly<Record<string, readonly string[]>>;
  glide: Glide;
  sight: Sight;
  /** The colour of the page, which its edges melt into. */
  ground: string;
  /** How far its upper edge melts into what must be in sight, in dp, and its foot, as a share of its height. */
  melts?: { readonly top: number; readonly foot: number };
}) {
  const { width, height } = sight;
  const foot = Math.round(height * melts.foot);
  return (
    <View style={[styles.window, { width, height, backgroundColor: ground }]}>
      <View style={StyleSheet.absoluteFill}>
        {layersOf(take, names, from, to, sight).map((layer) => {
          const set = take.sets[layer.set];
          return set === undefined ? null : (
            <Place
              key={layer.set}
              set={set}
              layer={layer}
              share={share}
              width={width}
              height={height}
              ground={ground}
            />
          );
        })}
      </View>
      <Melt colour={ground} width={width} top={0} deep={sight.top + melts.top} stops={fromPage} />
      <Melt colour={ground} width={width} top={height - foot} deep={foot} stops={toPage} />
    </View>
  );
}

function Place({
  set,
  layer: { level, on, poses, pictures },
  share,
  width,
  height,
  ground,
}: {
  set: TakeSet;
  layer: Layer;
  share: Animated.Value;
  width: number;
  height: number;
  ground: string;
}) {
  const high = width * tall;
  const at = poses.map((_, i) => i / (poses.length - 1));
  const way = (of: (pose: (typeof poses)[number]) => number) =>
    along(share, { at, value: poses.map(of) });
  const camera = {
    transform: [
      { translateX: way(({ x, zoom }) => (0.5 - x) * width * zoom) },
      { translateY: way(({ y, zoom }) => (0.5 - y) * high * zoom) },
      { scale: way(({ zoom }) => zoom) },
    ],
  };
  return (
    <Animated.View
      style={[styles.fills, { opacity: along(share, on), zIndex: level, backgroundColor: ground }]}
    >
      <Animated.View
        style={[styles.world, { width, height: high, top: (height - high) / 2 }, camera]}
      >
        {pictures.map(({ name, level: nearer, on: seen }) => {
          const picture = set.pictures[name];
          if (picture === undefined) return null;
          const [x0, y0, x1, y1] = picture.frame ?? [0, 0, 1, 1];
          return (
            <Animated.Image
              key={name}
              source={picture.source}
              fadeDuration={0}
              resizeMethod="scale"
              accessible={false}
              style={{
                position: 'absolute',
                left: x0 * width,
                top: y0 * high,
                width: (x1 - x0) * width,
                height: (y1 - y0) * high,
                zIndex: nearer,
                opacity: along(share, seen),
              }}
            />
          );
        })}
      </Animated.View>
    </Animated.View>
  );
}

/** How much of the page one sees, from the top of a melt to its foot. */
type Stops = readonly (readonly [at: number, much: number])[];
/** Where the picture becomes the page: as round as light falls. */
const toPage: Stops = [
  [0, 0],
  [0.35, 0.24],
  [0.72, 0.82],
  [1, 1],
];
/** Its upper edge is as soft while it comes up, and at the top the bar stands on it. */
const fromPage: Stops = [
  [0, 1],
  [0.3, 0.8],
  [0.66, 0.34],
  [1, 0],
];
/** A soft edge from the colour of the page to what lies under it. */
export function Melt({
  colour,
  width,
  top,
  deep,
  stops,
}: {
  colour: string;
  width: number;
  top: number;
  deep: number;
  stops: Stops;
}) {
  // Each edge that differs has an ID of its own, because the page draws them all.
  const id = `melt${colour.slice(1)}${stops.map(([at, much]) => `${String(at * 100)}-${String(much * 100)}`).join('_')}`;
  return (
    <Svg width={width} height={deep} style={[styles.melt, { top }]}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {stops.map(([at, much]) => (
            <Stop key={at} offset={at} stopColor={colour} stopOpacity={much} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect width={width} height={deep} fill={`url(#${id})`} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  window: {
    overflow: 'hidden',
  },
  fills: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  world: {
    position: 'absolute',
    left: 0,
  },
  melt: {
    position: 'absolute',
    left: 0,
  },
});
