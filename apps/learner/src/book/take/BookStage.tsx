// The picture that follows the text (D-242): it comes up with the page, stays at the top
// while one reads what it shows, and goes with the last of it. It has no frame. Its foot
// melts into the page, and the words that have been read fade away under it.
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { day, night } from '../read/looks';

import { tall, type Layer, type Track } from './camera';
import type { Take, TakeSet } from './take';

/** How far the words fade under the picture, in dp. */
export const fadeUnder = 30;

/** Where a picture stands on the page: it comes up with it, stays from `rests` to `leaves`, and goes. */
export interface Stand {
  readonly rests: number;
  readonly leaves: number;
}

const along = (scroll: Animated.Value, { at, value }: Track) =>
  scroll.interpolate({ inputRange: [...at], outputRange: [...value], extrapolate: 'clamp' });

export function BookStage({
  take,
  layers,
  scroll,
  stand: { rests, leaves },
  width,
  height,
  head,
  window,
}: {
  take: Take;
  layers: readonly Layer[];
  scroll: Animated.Value;
  stand: Stand;
  width: number;
  /** How high the picture is, and how much of it lies under the bar. */
  height: number;
  head: number;
  /** The height of the phone's screen, from whose foot it comes. */
  window: number;
}) {
  const whole = height + fadeUnder;
  const isNight = layers.some(({ set }) => take.sets[set]?.night === true);
  const { ground } = isNight ? night : day;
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
  // The upper edge is soft while the picture comes up over the page, and gone when it is at the top.
  const edge = scroll.interpolate({
    inputRange: [comes - 90, comes],
    outputRange: [rests > 0 ? 1 : 0, 0],
    extrapolate: 'clamp',
  });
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
          {layers.map((layer) => {
            const set = take.sets[layer.set];
            return set === undefined ? null : (
              <Place
                key={layer.set}
                set={set}
                layer={layer}
                scroll={scroll}
                width={width}
                height={height}
                ground={ground}
              />
            );
          })}
        </View>
        <Melt colour={ground} width={width} top={0} deep={head} stops={underBar} />
        <Animated.View style={{ opacity: edge }}>
          <Melt colour={ground} width={width} top={0} deep={90} stops={fromPage} />
        </Animated.View>
        <Melt colour={ground} width={width} top={height - foot} deep={foot} stops={toPage} />
      </View>
      <Melt colour={ground} width={width} top={height - 1} deep={fadeUnder + 1} stops={overWords} />
    </Animated.View>
  );
}

function Place({
  set,
  layer,
  scroll,
  width,
  height,
  ground,
}: {
  set: TakeSet;
  layer: Layer;
  scroll: Animated.Value;
  width: number;
  height: number;
  ground: string;
}) {
  const high = width * tall;
  const { at, poses } = layer.camera;
  const way = (of: (pose: (typeof poses)[number]) => number) =>
    along(scroll, { at, value: poses.map(of) });
  const camera = {
    transform: [
      { translateX: way(({ x, zoom }) => (0.5 - x) * width * zoom) },
      { translateY: way(({ y, zoom }) => (0.5 - y) * high * zoom) },
      { scale: way(({ zoom }) => zoom) },
    ],
  };
  return (
    <Animated.View
      style={[
        styles.fills,
        { opacity: along(scroll, layer.on), zIndex: layer.level, backgroundColor: ground },
      ]}
    >
      <Animated.View
        style={[styles.world, { width, height: high, top: (height - high) / 2 }, camera]}
      >
        {layer.pictures.map(({ name, level, on }) => {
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
                zIndex: level,
                opacity: along(scroll, on),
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
/** Under the bar the picture stands back a little. */
const underBar: Stops = [
  [0, 0.82],
  [0.45, 0.6],
  [1, 0],
];
const fromPage: Stops = [
  [0, 1],
  [0.4, 0.62],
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
