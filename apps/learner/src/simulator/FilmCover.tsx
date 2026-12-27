import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { overPictureShadow } from '../design/RoundTool';
import { colours, minTouchSize } from '../design/tokens';

/** The size of the mark over a scene that stands still, in dp. */
const size = 68;

/**
 * What lies over the film of an introduction (S36, SWR-APP-461): a tap
 * anywhere on the scene stops the time, and another one lets it go on.
 */
export function FilmCover({
  paused,
  bottom,
  onPress,
}: {
  paused: boolean;
  /** How far up the sheet reaches, in dp. The mark stands in the middle over it. */
  bottom: number;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(
        paused ? 'simulator.introduction.play' : 'simulator.introduction.pause',
      )}
      onPress={onPress}
      style={[StyleSheet.absoluteFill, styles.cover, { paddingBottom: bottom }]}
      testID="film"
    >
      {paused ? (
        <Animated.View entering={FadeIn.duration(140)} exiting={FadeOut.duration(140)}>
          <View
            style={[
              styles.mark,
              { width: size * fit, height: size * fit, borderRadius: (size / 2) * fit },
            ]}
            testID="film-paused"
          >
            <Svg width={30 * fit} height={30 * fit} viewBox="0 0 30 30">
              <Path
                d="M9 5.600a1.600 1.600 0 0 1 2.400-1.400l14 8.900a1.900 1.900 0 0 1 0 3.300l-14 8.900a1.600 1.600 0 0 1-2.400-1.400z"
                fill={colours.accent}
              />
            </Svg>
          </View>
        </Animated.View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cover: {
    minHeight: minTouchSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    boxShadow: overPictureShadow,
  },
});
