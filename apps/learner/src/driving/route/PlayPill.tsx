// The button over a picture that plays (EP-024): on the map of a drive it lets the
// car drive the way again, and on the picture of a place it opens its film. It
// stands over the wave at the foot of the picture.
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { overPictureShadow } from '../../design/RoundTool';
import { colours, minTouchSize, pageMargin } from '../../design/tokens';
import { partColours } from '../../home/parts';

export function PlayPill({
  label,
  onPress,
  waits = false,
  over = 44,
}: {
  label: string;
  onPress: () => void;
  /** They have pressed it, and what plays is not ready yet. */
  waits?: boolean;
  /** How far over the foot of the picture it stands, in dp. */
  over?: number | undefined;
}) {
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy: waits }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        {
          bottom: over * fit,
          start: pageMargin * fit,
          minHeight: minTouchSize * fit,
          borderRadius: (minTouchSize / 2) * fit,
          paddingStart: 17 * fit,
          paddingEnd: 20 * fit,
          gap: 10 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID="play-pill"
    >
      <View style={[styles.mark, { width: 13 * fit, height: 14 * fit }]}>
        {waits ? (
          <ActivityIndicator size={16 * fit} color={colours.surface} testID="play-waits" />
        ) : (
          <Svg width={13 * fit} height={14 * fit} viewBox="0 0 13 14">
            <Path
              d="M2 1.8v10.4L11.4 7z"
              fill="#ffffff"
              stroke="#ffffff"
              strokeWidth={2}
              strokeLinejoin="round"
            />
          </Svg>
        )}
      </View>
      <AppText style={styles.words}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: partColours.drive.ink,
    boxShadow: overPictureShadow,
  },
  pressed: {
    opacity: 0.86,
  },
  mark: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  words: {
    color: colours.surface,
    fontWeight: '600',
  },
});
