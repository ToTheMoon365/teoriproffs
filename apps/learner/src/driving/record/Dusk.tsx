// What one sees from the driver's seat before they leave (S37, EP-024): the road
// ahead at dusk over the dash of the car. The road begins to roll when the phone
// has found its place, and as they drive night falls over all of it.
import { useState } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  type SharedValue,
} from 'react-native-reanimated';

import dash from '../../../assets/driving/dash.webp';
import road from '../../../assets/driving/road.webp';

import Road from './Road';

/** How the pictures are drawn, in dp: the road as wide as the page, and the dash over the foot of it. */
const drawn = {
  width: 393,
  road: { height: 390, seen: 390 },
  dash: { top: 280, height: 572 },
} as const;
/** How much of the dash one still sees by night. */
const dim = 0.16;

export function Dusk({
  scale,
  night,
  isNight,
  rolls,
}: {
  /** How much larger than drawn it stands. */
  scale: number;
  /** How much of the night has come, from 0 to 1, and whether all of it has. */
  night: SharedValue<number>;
  isNight: boolean;
  rolls: boolean;
}) {
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const [moves, setMoves] = useState(false);
  const outside = useAnimatedStyle(() => ({ opacity: 1 - night.get() }));
  const inside = useAnimatedStyle(() => ({ opacity: 1 - (1 - dim) * night.get() }));
  // On a tablet the road is wider than its place is high, and one sees the upper part of it.
  const picture = {
    width: '100%' as const,
    height: Math.max((width * drawn.road.height) / drawn.width, drawn.road.seen * scale),
  };
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[styles.road, { height: drawn.road.seen * scale }, outside]}>
        <Image source={road} style={picture} fadeDuration={0} />
        {isNight || still ? null : (
          <View style={[StyleSheet.absoluteFill, { opacity: moves ? 1 : 0 }]}>
            <Road
              rolls={rolls}
              onRolls={() => {
                setMoves(true);
                return Promise.resolve();
              }}
              dom={{
                style: styles.film,
                containerStyle: styles.film,
                scrollEnabled: false,
                bounces: false,
                overScrollMode: 'never',
                mediaPlaybackRequiresUserAction: false,
              }}
            />
          </View>
        )}
      </Animated.View>
      <Animated.View style={[styles.dash, { top: drawn.dash.top * scale }, inside]}>
        <Image
          source={dash}
          resizeMode="stretch"
          style={{ width: '100%', height: drawn.dash.height * scale }}
          fadeDuration={0}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  road: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    overflow: 'hidden',
  },
  film: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  dash: {
    position: 'absolute',
    start: 0,
    end: 0,
  },
});
