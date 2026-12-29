// The buttons over a map in full screen (EP-024), under the bar: nearer, farther
// away, and everything at once. While the car drives on and the map has left it,
// the last one goes along with the car again. Fingers on the map do the same.
import LocateFixed from 'lucide-react-native/icons/locate-fixed';
import Minus from 'lucide-react-native/icons/minus';
import Plus from 'lucide-react-native/icons/plus';
import Scan from 'lucide-react-native/icons/scan';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { overPictureShadow } from '../../design/RoundTool';
import { colours, minTouchSize } from '../../design/tokens';
import { partColours } from '../../home/parts';

const look = partColours.drive;
/** How far they stand from the edge and from the bar, and from each other, in dp. */
const sizes = { edge: 12, under: 8, apart: 10 };

export function MapTools({
  top,
  free = false,
  onZoom,
  onSees,
}: {
  /** How high the bar is over them, in dp. */
  top: number;
  /** Whether the car drives on without the map. */
  free?: boolean;
  onZoom: (by: number) => void;
  onSees: (what: 'drive' | 'car') => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const size = minTouchSize * fit;
  const round = { width: size, height: size, borderRadius: size / 2 };
  return (
    <Animated.View
      entering={FadeIn.duration(260).delay(160)}
      exiting={FadeOut.duration(120)}
      style={[
        styles.place,
        { top: top + sizes.under * fit, end: sizes.edge * fit, gap: sizes.apart * fit },
      ]}
      pointerEvents="box-none"
      testID="map-tools"
    >
      <View style={[styles.two, { borderRadius: size / 2 }]}>
        {([1, -1] as const).map((by) => (
          <Pressable
            key={by}
            accessibilityRole="button"
            accessibilityLabel={t(by > 0 ? 'image.zoomIn' : 'image.zoomOut')}
            onPress={() => {
              onZoom(by);
            }}
            style={({ pressed }) => [styles.tool, round, pressed && styles.pressed]}
            testID={by > 0 ? 'zoom-in' : 'zoom-out'}
          >
            <Icon icon={by > 0 ? Plus : Minus} colour={look.ink} size={22} strokeWidth={2.2} />
          </Pressable>
        ))}
        <View style={[styles.line, { top: size - 0.5, start: 11 * fit, end: 11 * fit }]} />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(free ? 'driving.map.follow' : 'driving.map.whole')}
        onPress={() => {
          onSees(free ? 'car' : 'drive');
        }}
        style={({ pressed }) => [
          styles.tool,
          styles.alone,
          round,
          free && styles.follows,
          pressed && (free ? styles.dim : styles.pressed),
        ]}
        testID="see-whole"
      >
        <Icon
          icon={free ? LocateFixed : Scan}
          colour={free ? colours.onAccent : look.ink}
          size={22}
          strokeWidth={2.2}
        />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  place: {
    position: 'absolute',
    zIndex: 4,
    alignItems: 'center',
  },
  two: {
    backgroundColor: colours.surface,
    boxShadow: overPictureShadow,
  },
  tool: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: {
    position: 'absolute',
    height: 1,
    backgroundColor: look.pill,
  },
  alone: {
    backgroundColor: colours.surface,
    boxShadow: overPictureShadow,
  },
  follows: {
    backgroundColor: look.ink,
  },
  pressed: {
    backgroundColor: look.tint,
  },
  dim: {
    opacity: 0.86,
  },
});
