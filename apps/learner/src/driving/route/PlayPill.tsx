// The button on a map that lets the car drive the way again, or that opens the
// example before the first drive (EP-024).
import { StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { overPictureShadow } from '../../design/RoundTool';
import { colours, minTouchSize } from '../../design/tokens';
import { partColours } from '../../home/parts';

export function PlayPill({ label, onPress }: { label: string; onPress: () => void }) {
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      hitSlop={((minTouchSize - 40) / 2) * fit}
      style={({ pressed }) => [
        styles.pill,
        {
          bottom: 12 * fit,
          start: 12 * fit,
          height: 40 * fit,
          borderRadius: 20 * fit,
          paddingStart: 14 * fit,
          paddingEnd: 16 * fit,
          gap: 8 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID="play-pill"
    >
      <Svg width={13 * fit} height={14 * fit} viewBox="0 0 13 14">
        <Path
          d="M2 1.8v10.4L11.4 7z"
          fill="#ffffff"
          stroke="#ffffff"
          strokeWidth={2}
          strokeLinejoin="round"
        />
      </Svg>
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
  words: {
    color: colours.surface,
    fontWeight: '700',
  },
});
