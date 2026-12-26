import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, pageMargin } from '../design/tokens';

/** How long a note stands, in milliseconds: long enough to be read, and longer when it has more to say. */
const standsFor = (text: string): number => 2_600 + text.length * 45;

/** A short note over a scene, such as how one looks around in the car. It goes away by itself. */
export function SceneNote({
  text,
  bottom,
  onGone,
}: {
  text: string;
  /** How far over the bottom of the screen it stands, in dp. */
  bottom: number;
  onGone: () => void;
}) {
  const fit = useFit();
  const on = useSharedValue(0);
  useEffect(() => {
    on.set(withTiming(1, { duration: 260 }));
    const goes = setTimeout(() => {
      on.set(withTiming(0, { duration: 260 }));
    }, standsFor(text));
    const gone = setTimeout(onGone, standsFor(text) + 280);
    return () => {
      clearTimeout(goes);
      clearTimeout(gone);
    };
  }, [text, on, onGone]);
  const fading = useAnimatedStyle(() => ({ opacity: on.get() }));
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[styles.place, { bottom, paddingHorizontal: pageMargin * fit }, fading]}
      testID="scene-note"
    >
      <View
        style={[
          styles.note,
          { borderRadius: 14 * fit, paddingHorizontal: 14 * fit, paddingVertical: 9 * fit },
        ]}
      >
        <AppText style={styles.text}>{text}</AppText>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  place: {
    position: 'absolute',
    start: 0,
    end: 0,
    alignItems: 'center',
  },
  note: {
    backgroundColor: colours.text,
  },
  text: {
    color: colours.surface,
    fontSize: 14,
    lineHeight: 18,
  },
});
