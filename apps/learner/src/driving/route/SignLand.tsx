// The land that the signs of a drive and of a place stand in (EP-024), which one
// draws past with a finger. What is far away goes slower than the signs, as from
// a car. The land melts into the page above and below, and is as wide as the
// screen, also where the page is a narrower column.
import { useState, type ReactNode } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import land from '../../../assets/driving/land.webp';
import { aspectRatioOf } from '../../content/images';
import { useFit } from '../../design/fit';

/** In dp: how wide and high the land is, and where the foot of a post stands. */
export const landSizes = { wide: 1100, high: 300, ground: 224 };
/** How much of the way of the finger the land goes, because it is farther away than the signs. */
const farAway = 0.4;

export function SignLand({
  all,
  side = 0,
  snap,
  children,
  testID,
}: {
  /** How wide all that stands in it is, and the room at its two sides, in dp of the phone. */
  all: number;
  side?: number;
  /** Where the finger lets go, it comes to rest at one of these steps. */
  snap?: number;
  children: ReactNode;
  testID: string;
}) {
  const fit = useFit();
  const { width } = useWindowDimensions();
  const [x] = useState(() => new Animated.Value(0));
  const [follows] = useState(() =>
    Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: true }),
  );
  const [wide, high] = [landSizes.wide * fit, landSizes.high * fit];
  const most = Math.max(all + 2 * side - width, 1);
  const far = Math.max(Math.min(farAway * most, wide - width), 0);
  return (
    <View style={[styles.land, { width, height: high }]} testID={testID}>
      <Animated.Image
        source={land}
        fadeDuration={0}
        style={[
          styles.picture,
          { width: Math.max(wide, width), height: high },
          {
            transform: [
              {
                translateX: x.interpolate({
                  inputRange: [0, most],
                  outputRange: [0, -far],
                  extrapolate: 'clamp',
                }),
              },
            ],
          },
        ]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
      <Animated.ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        onScroll={follows}
        scrollEventThrottle={16}
        {...(snap === undefined ? {} : { snapToInterval: snap, decelerationRate: 'fast' as const })}
        contentContainerStyle={[styles.row, { paddingHorizontal: side }]}
      >
        {children}
      </Animated.ScrollView>
    </View>
  );
}

/** A sign on its grey post, which stands on the ground of the land. */
export function OnPost({
  picture,
  size,
  top,
  middle,
}: {
  /** The sign as an SVG. */
  picture: string;
  /** The largest that the sign is, its upper edge and the middle of the post in its room, in dp. */
  size: number;
  top: number;
  middle: number;
}) {
  const fit = useFit();
  const [wide, high] = roomOf(picture, size);
  const [from, foot] = [top + size / 2, landSizes.ground];
  return (
    <>
      <View
        style={[
          styles.shade,
          {
            top: (foot - 22) * fit,
            left: (middle - 14) * fit,
            width: 44 * fit,
            height: 44 * fit,
            borderRadius: 22 * fit,
          },
        ]}
      />
      <View
        style={[
          styles.post,
          {
            top: from * fit,
            left: (middle - 3.5) * fit,
            height: (foot - from) * fit,
            width: 7 * fit,
            borderRadius: 2 * fit,
          },
        ]}
      >
        <View style={[styles.lit, { width: 2.4 * fit }]} />
      </View>
      <View
        style={[styles.sign, { left: (middle - wide / 2) * fit, top: (from - high / 2) * fit }]}
      >
        <View style={[styles.corners, { borderRadius: 4 * fit }]}>
          <SvgXml xml={picture} width={wide * fit} height={high * fit} />
        </View>
      </View>
    </>
  );
}

/** How wide and high a sign is where its longer side is this long. */
export function roomOf(picture: string, size: number): readonly [number, number] {
  const ratio = aspectRatioOf(picture);
  return [Math.min(size, size * ratio), Math.min(size, size / ratio)];
}

const styles = StyleSheet.create({
  land: {
    alignSelf: 'center',
    overflow: 'hidden',
    // The signs stand in the order of their groups from the left in every language.
    direction: 'ltr',
  },
  picture: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  row: {
    minWidth: '100%',
    justifyContent: 'center',
  },
  shade: {
    position: 'absolute',
    backgroundColor: '#1e2a3b',
    opacity: 0.13,
    transform: [{ scaleY: 0.17 }],
  },
  post: {
    position: 'absolute',
    overflow: 'hidden',
    backgroundColor: '#94a1b1',
  },
  lit: {
    position: 'absolute',
    start: 0,
    top: 0,
    bottom: 0,
    backgroundColor: '#c6d0da',
  },
  sign: {
    position: 'absolute',
    filter: 'drop-shadow(0 3px 5px rgba(30, 42, 59, 0.22))',
  },
  corners: {
    overflow: 'hidden',
  },
});
