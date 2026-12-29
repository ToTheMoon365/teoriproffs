// The picture of a take (D-242): from the top edge of the phone, behind the bar, and
// without a frame. It melts into the page at its foot. The camera moves over the whole
// of a place, and what one looks closer at has a picture of its own, as sharp there.
import { useEffect } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { isNight, shownAt, type Scene, type SetScene } from './scene';
import { day, night } from './takeColours';
import type { Take, TakeSet } from './take';
import { rests, times, type Track } from './timeline';

/** The height of every picture of a place by its width. */
const tall = 1.25;
/** The clock is a throw that nothing slows down, because it steps with every picture of the phone. */
const evenly = 1 - 1e-9;

/** Lets the clock of a scene go for as long as something moves in it. */
export function useClock({ clock }: Scene, still: boolean): void {
  useEffect(() => {
    if (still) {
      clock.setValue(times.goes);
      return undefined;
    }
    const run = Animated.decay(clock, {
      velocity: 1,
      deceleration: evenly,
      useNativeDriver: true,
      isInteraction: false,
    });
    run.start();
    const rest = setTimeout(() => {
      run.stop();
    }, times.goes + times.drifts);
    return () => {
      clearTimeout(rest);
      run.stop();
    };
  }, [clock, still]);
}

export const along = (clock: Animated.Value, { at, value }: Track) =>
  clock.interpolate({
    inputRange: [...at],
    outputRange: [...value],
    extrapolate: 'clamp',
  });

export function TakeStage({
  take,
  scene,
  width,
  height,
}: {
  take: Take;
  scene: Scene;
  width: number;
  height: number;
}) {
  // What the steps beside this one show is there before one comes to them.
  const near = [scene.step - 1, scene.step, scene.step + 1].flatMap((step) => {
    const turns = take.shots[step]?.turns ?? [undefined];
    return turns.map((_, turn) => shownAt(take, step, turn));
  });
  return (
    <View
      style={[styles.stage, { width, height }]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {Object.entries(take.sets).map(([name, set]) => {
        const shown = scene.sets[name];
        const wanted = near.flatMap(({ set: at, picture }) =>
          at === name && picture !== undefined ? [picture] : [],
        );
        if (shown === undefined && wanted.length === 0) return null;
        return (
          <Place
            key={name}
            set={set}
            shown={shown}
            wanted={[...new Set([set.base, ...Object.keys(shown?.pictures ?? {}), ...wanted])]}
            isNow={take.shots[scene.step]?.set === name}
            clock={scene.clock}
            width={width}
            height={height}
          />
        );
      })}
    </View>
  );
}

const away: SetScene = {
  flight: { at: [0, 1], poses: [] },
  on: rests(0),
  pictures: {},
  top: '',
};

function Place({
  set,
  shown = away,
  wanted,
  isNow,
  clock,
  width,
  height,
}: {
  set: TakeSet;
  shown: SetScene | undefined;
  wanted: readonly string[];
  isNow: boolean;
  clock: Animated.Value;
  width: number;
  height: number;
}) {
  const high = width * tall;
  const { at, poses } = shown.flight;
  const way = (of: (pose: (typeof poses)[number]) => number) =>
    poses.length === 0
      ? of({ x: 0.5, y: 0.5, zoom: 1 })
      : along(clock, { at, value: poses.map(of) });
  const camera = {
    transform: [
      { translateX: way(({ x, zoom }) => (0.5 - x) * width * zoom) },
      { translateY: way(({ y, zoom }) => (0.5 - y) * high * zoom) },
      { scale: way(({ zoom }) => zoom) },
    ],
  };
  const { ground } = set.night ? night : day;
  const wide = (name: string): number => {
    const frame = set.pictures[name]?.frame;
    return frame === undefined ? 1 : frame[2] - frame[0];
  };
  return (
    <Animated.View
      style={[
        styles.fills,
        { opacity: along(clock, shown.on), zIndex: isNow ? 1 : 0, backgroundColor: ground },
      ]}
    >
      <Animated.View
        style={[styles.world, { width, height: high, top: (height - high) / 2 }, camera]}
      >
        {wanted.map((name) => {
          const picture = set.pictures[name];
          if (picture === undefined) return null;
          const [x0, y0, x1, y1] = picture.frame ?? [0, 0, 1, 1];
          const track = shown.pictures[name];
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
                // The closer a picture is, the higher it lies, and the one that comes covers one as close.
                zIndex:
                  name === set.base
                    ? 0
                    : Math.round(20 / wide(name)) + (name === shown.top ? 1 : 0),
                opacity: name === set.base ? 1 : along(clock, track ?? rests(0)),
              }}
            />
          );
        })}
      </Animated.View>
      <Melt colour={ground} width={width} height={height} />
    </Animated.View>
  );
}

/** Where the picture becomes the page: over a good part of its foot, and as round as the light falls. */
function Melt({ colour, width, height }: { colour: string; width: number; height: number }) {
  const deep = Math.round(height * 0.34);
  const id = `melt-${colour.slice(1)}`;
  return (
    <Svg width={width} height={deep} style={[styles.melt, { top: height - deep }]}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colour} stopOpacity={0} />
          <Stop offset="0.35" stopColor={colour} stopOpacity={0.28} />
          <Stop offset="0.7" stopColor={colour} stopOpacity={0.82} />
          <Stop offset="1" stopColor={colour} stopOpacity={1} />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={deep} fill={`url(#${id})`} />
    </Svg>
  );
}

/** The dark that comes over the page with a dark place. */
export function Dark({ take, scene }: { take: Take; scene: Scene }) {
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.fills,
        { backgroundColor: night.ground, opacity: along(scene.clock, scene.night) },
      ]}
      testID={isNight(take, scene.step) ? 'take-night' : 'take-day'}
    />
  );
}

const styles = StyleSheet.create({
  stage: {
    position: 'absolute',
    left: 0,
    top: 0,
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
