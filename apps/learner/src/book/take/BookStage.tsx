// The picture beside the words (D-242): it comes up with the page, stays at the top while
// one reads what it shows, and goes with the last of it. It has no frame. Its foot melts
// into the page, and the words that have been read fade away under it. As the words of a
// step come to where one reads, it glides to what they are about, and stands still again.
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { day, night } from '../read/looks';

import { layersOf, tall, type Layer, type Sight, type Track } from './camera';
import { useGlide, type Turn } from './glide';
import type { Shot, Take, TakeSet } from './take';

/** How far the words fade under the picture, in dp. */
const fadeUnder = 28;

/** Where a picture stands on the page: it comes up with it, stays from `rests` to `leaves`, and goes. */
export interface Stand {
  readonly rests: number;
  readonly leaves: number;
}

const along = (share: Animated.Value, { at, value }: Track) =>
  share.interpolate({ inputRange: [...at], outputRange: [...value], extrapolate: 'clamp' });

export function BookStage({
  take,
  first,
  turns,
  scroll,
  place,
  stand: { rests, leaves },
  sight,
  window,
  still,
}: {
  take: Take;
  first: Shot;
  turns: readonly Turn[];
  scroll: Animated.Value;
  /** Where the scroll was when the picture came near. */
  place: number;
  stand: Stand;
  sight: Sight;
  /** The height of the page on the phone, from whose foot the picture comes. */
  window: number;
  /** Whether the learner has asked for less motion: the picture then changes without a glide. */
  still: boolean;
}) {
  const { width, height } = sight;
  const { from, to, share } = useGlide({ first, turns, scroll, place, sight, still });
  const shots = [first, ...turns.map(({ shot }) => shot)];
  const sets = [...new Set(shots.map(({ set }) => set))];
  const names = Object.fromEntries(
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
  const { ground } = sets.some((set) => take.sets[set]?.night === true) ? night : day;
  const whole = height + fadeUnder;
  const comes = Math.max(rests, 1);
  const stands = {
    transform: [
      {
        translateY: scroll.interpolate({
          inputRange: [comes - window, comes, Math.max(leaves, comes + 1), leaves + whole + 1],
          outputRange: [rests > 0 ? window : 0, 0, 0, -whole],
          extrapolate: 'clamp',
        }),
      },
    ],
  };
  const foot = Math.round(height * 0.24);
  return (
    <Animated.View
      style={[styles.stage, { width, height: whole }, stands]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="book-stage"
    >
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
        <Melt colour={ground} width={width} top={0} deep={sight.top + 22} stops={fromPage} />
        <Melt colour={ground} width={width} top={height - foot} deep={foot} stops={toPage} />
      </View>
      <Melt colour={ground} width={width} top={height - 1} deep={fadeUnder + 1} stops={overWords} />
    </Animated.View>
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
const overWords: Stops = [
  [0, 1],
  [0.3, 0.86],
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
  stage: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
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
