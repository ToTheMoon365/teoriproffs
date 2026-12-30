// Every place of the planet at once (WP-257), for the learner who chooses: six
// large cards, each with its place, its sky and the car on its way there.
import { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LockMark } from '../../book/StateSymbol';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { colours } from '../../design/tokens';
import { QuietButton } from '../BigButton';
import { placeNames, places, type Place } from '../facts';
import { inks, type NewHomeProps } from '../newHome';
import { useFoot } from '../useFoot';

import { cardPictures, type Growth } from './planetPictures';

const rows = [places.slice(0, 2), places.slice(2, 4), places.slice(4, 6)] as const;
const gap = 13;

export function ChoosePlace({
  shown,
  growth,
  locks,
  onOpen,
  onBack,
}: Pick<NewHomeProps, 'locks' | 'onOpen'> & {
  shown: boolean;
  /** How the planet looks on the cards. */
  growth: Growth;
  onBack: () => void;
}) {
  const fit = useFit();
  const insets = useSafeAreaInsets();
  const foot = useFoot();
  const seen = useSharedValue(0);
  useEffect(() => {
    seen.set(withTiming(shown ? 1 : 0, { duration: 280 }));
  }, [shown, seen]);
  const style = useAnimatedStyle(() => ({ opacity: seen.get() }));
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.page, style]}
      pointerEvents={shown ? 'auto' : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      testID="choose-place"
    >
      <AppText
        accessibilityRole="header"
        style={[styles.where, { marginTop: insets.top + 17 * fit, marginHorizontal: 24 * fit }]}
      >
        Vart vill du?
      </AppText>
      <View
        style={[
          styles.grid,
          {
            gap: gap * fit,
            paddingHorizontal: 20 * fit,
            marginTop: 14 * fit,
            marginBottom: foot.bottom + 56 * fit,
          },
        ]}
      >
        {rows.map((row, index) => (
          <View key={row.join()} style={[styles.row, { gap: gap * fit }]}>
            {row.map((place) => (
              <Card
                key={place}
                place={place}
                picture={cardPictures[growth][places.indexOf(place)] ?? 0}
                shown={shown}
                wait={50 * index}
                lock={locks[place]}
                onPress={() => {
                  onOpen(place);
                }}
              />
            ))}
          </View>
        ))}
      </View>
      <QuietButton
        label="Tillbaka"
        onPress={onBack}
        style={[styles.back, { bottom: foot.bottom, left: 24 * fit, right: 24 * fit }]}
        testID="choose-back"
      />
    </Animated.View>
  );
}

function Card({
  place,
  picture,
  shown,
  wait,
  lock,
  onPress,
}: {
  place: Place;
  picture: number;
  shown: boolean;
  wait: number;
  lock: NewHomeProps['locks'][Place];
  onPress: () => void;
}) {
  const fit = useFit();
  const calm = useReducedMotion();
  const away = useSharedValue(1);
  useEffect(() => {
    if (calm) return;
    away.set(
      withDelay(
        shown ? wait : 280,
        withTiming(shown ? 0 : 1, {
          duration: shown ? 500 : 0,
          easing: Easing.bezier(0.2, 0.9, 0.25, 1),
        }),
      ),
    );
  }, [shown, wait, calm, away]);
  const style = useAnimatedStyle(() => ({
    transform: calm ? [] : [{ translateY: 46 * away.get() }, { scale: 1 - 0.06 * away.get() }],
  }));
  if (lock === 'hidden') return <View style={styles.cell} />;
  return (
    <Animated.View style={[styles.cell, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          lock === 'locked' ? `${placeNames[place]}, ingår i Hela vägen` : placeNames[place]
        }
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          { borderRadius: 28 * fit, minHeight: 96 * fit },
          pressed && styles.pressed,
        ]}
        testID={`choose-${place}`}
      >
        <Image
          source={picture}
          style={[styles.picture, { borderRadius: 28 * fit }]}
          resizeMode="cover"
        />
        <AppText style={[styles.name, { left: 16 * fit, top: 13 * fit }]}>
          {placeNames[place]}
        </AppText>
        {lock === 'locked' ? (
          <View style={[styles.lock, { right: 14 * fit, top: 12 * fit }]}>
            <LockMark size={26} />
          </View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  page: {
    backgroundColor: colours.background,
  },
  where: {
    color: inks.title,
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '600',
    letterSpacing: -0.9,
  },
  grid: {
    flex: 1,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
  },
  cell: {
    flex: 1,
  },
  card: {
    flex: 1,
    boxShadow: '0 6px 16px rgba(30, 42, 59, 0.08)',
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  picture: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  name: {
    position: 'absolute',
    color: inks.title,
    fontSize: 16.5,
    lineHeight: 23,
    fontWeight: '600',
  },
  lock: {
    position: 'absolute',
  },
  back: {
    position: 'absolute',
  },
});
