// The picture of a take as one sees it (D-242): the places that the camera moves in, and
// no frame. Its edges melt into the page. The lesson and its check both have one.
import { Animated, Image, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { pileOf, tall, type Card, type Sight, type Stay, type Track } from './camera';
import type { Shot, Take, TakeSet } from './take';

/** What a track is at the point that the picture has come to. One that never changes is a plain number. */
const along = (point: Animated.Value, { at, value }: Track) =>
  value.every((each) => each === value[0])
    ? (value[0] ?? 0)
    : point.interpolate({ inputRange: [...at], outputRange: [...value], extrapolate: 'clamp' });

export function StagePicture({
  take,
  shots,
  point,
  sight,
  ground,
  melts = { top: 22, foot: 0.24 },
}: {
  take: Take;
  /** What it shows, one after the other, also what waits for its turn. */
  shots: readonly Shot[];
  /** How far it has come: 0 at the first shot, 1 at the next, and so on. */
  point: Animated.Value;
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
      {pileOf(take, shots, sight).map((stay) => {
        const set = take.sets[stay.set];
        return set === undefined ? null : (
          <Place
            key={stay.key}
            set={set}
            stay={stay}
            point={point}
            width={width}
            height={height}
            ground={ground}
          />
        );
      })}
      <Melt colour={ground} width={width} top={0} deep={sight.top + melts.top} stops={fromPage} />
      <Melt colour={ground} width={width} top={height - foot} deep={foot} stops={toPage} />
    </View>
  );
}

/** A place and its pictures under one camera. It comes and goes as one thing. */
function Place({
  set,
  stay: { on, camera, cards },
  point,
  width,
  height,
  ground,
}: {
  set: TakeSet;
  stay: Stay;
  point: Animated.Value;
  width: number;
  height: number;
  ground: string;
}) {
  const high = width * tall;
  const world = {
    width,
    height: high,
    top: (height - high) / 2,
    transform: [
      { translateX: along(point, camera.x) },
      { translateY: along(point, camera.y) },
      { scale: along(point, camera.zoom) },
    ],
  };
  return (
    <Animated.View
      style={[styles.fills, { opacity: along(point, on), backgroundColor: ground }]}
      needsOffscreenAlphaCompositing
    >
      <Animated.View style={[styles.world, world]}>
        {cards.map((card) => (
          <CardPictures key={card.key} set={set} card={card} point={point} width={width} />
        ))}
      </Animated.View>
    </Animated.View>
  );
}

function CardPictures({
  set,
  card: { pictures, on },
  point,
  width,
}: {
  set: TakeSet;
  card: Card;
  point: Animated.Value;
  width: number;
}) {
  const high = width * tall;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: along(point, on) }]}>
      {pictures.map((name) => {
        const picture = set.pictures[name];
        if (picture === undefined) return null;
        const [x0, y0, x1, y1] = picture.frame ?? [0, 0, 1, 1];
        return (
          <Image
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
            }}
          />
        );
      })}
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
