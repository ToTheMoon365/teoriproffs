// What lies over the map in full screen (EP-024): below, the button that lets
// the car drive the way again, and the speed at the moment that one sees. Its
// picture is also the way to a moment: a finger on it takes the car there.
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { overPictureShadow } from '../../design/RoundTool';
import { colours, minTouchSize, pageMargin } from '../../design/tokens';

import { mapColours } from './mapColours';
import { widest } from './pageWidth';
import { Pace } from './Pace';
import type { Round } from './round';

/** How far the card keeps from the edges, and the air in it, in dp. */
const room = { around: 12, inside: 14 };
/** The triangle and the two bars of the button, in a square of 20. */
const pictures = { goes: 'M6.500 4 16 10 6.500 16Z', stops: 'M5.500 4h2v12h-2ZM12.500 4h2v12h-2Z' };

export function FullMap({
  round,
  at,
  plays,
  onAt,
  onPlay,
  onHeight,
}: {
  round: Round;
  at: number | undefined;
  plays: boolean;
  onAt: (second: number) => void;
  onPlay: () => void;
  /** How much of the map the card covers, in dp. */
  onHeight: (height: number) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const across = Math.min(width / fit, widest) - 2 * room.around;
  return (
    <Animated.View
      entering={FadeInDown.duration(320).delay(120)}
      exiting={FadeOutDown.duration(200)}
      style={[styles.foot, { paddingBottom: insets.bottom + room.around * fit, gap: 6 * fit }]}
      pointerEvents="box-none"
      onLayout={({ nativeEvent }) => {
        onHeight(nativeEvent.layout.height);
      }}
      testID="full-map"
    >
      <View style={{ width: across * fit, height: 18 * fit }} pointerEvents="none">
        <Credit text={round.roads.credit} />
      </View>
      <View
        style={[
          styles.card,
          { width: across * fit, borderRadius: 24 * fit, padding: room.inside * fit },
        ]}
      >
        <Pace
          round={round}
          width={across - 2 * room.inside}
          at={at}
          onAt={onAt}
          legend={false}
          lead={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t(plays ? 'driving.film.stop' : 'driving.film.play')}
              hitSlop={((minTouchSize - 42) / 2) * fit}
              onPress={onPlay}
              style={({ pressed }) => [
                styles.play,
                { width: 42 * fit, height: 42 * fit, borderRadius: 21 * fit },
                pressed && styles.pressed,
              ]}
              testID="play-drive"
            >
              <Svg width={20 * fit} height={20 * fit} viewBox="0 0 20 20">
                <Path
                  d={plays ? pictures.stops : pictures.goes}
                  fill="#ffffff"
                  stroke="#ffffff"
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
              </Svg>
            </Pressable>
          }
        />
      </View>
    </Animated.View>
  );
}

/** Who made the map, at its end edge. The licence of the open map wants it wherever the map is. */
export function Credit({ text }: { text: string }) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.credit,
        { bottom: 5 * fit, end: 6 * fit, borderRadius: 6 * fit, paddingHorizontal: 5 * fit },
      ]}
      pointerEvents="none"
    >
      <AppText style={styles.small}>{text}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  foot: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    alignItems: 'center',
    paddingHorizontal: pageMargin / 2,
    zIndex: 6,
  },
  card: {
    backgroundColor: colours.surface,
    boxShadow: overPictureShadow,
  },
  credit: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
  },
  small: {
    color: '#4c5a6e',
    fontSize: 10,
    lineHeight: 14,
  },
  play: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: mapColours.way,
  },
  pressed: {
    opacity: 0.85,
  },
});
