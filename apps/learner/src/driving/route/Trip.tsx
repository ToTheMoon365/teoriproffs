// From when to when a drive was (EP-024): the small car drives from the one time
// to the other while the clock goes with it, once as the page opens.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { colours } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { useLanguage } from '../../i18n/LanguageProvider';

import { useDriveWords } from './driveName';
import { carSize, FlatCar } from './FlatCar';

const look = partColours.drive;
/** When the car leaves and how long it takes, in milliseconds. */
const drives = { after: 420, for: 2_100 };
/** The clock shows so many times on the way at most, so that one can read them. */
const mostTicks = 26;

export function Trip({ began, lasted }: { began: number; lasted: number }) {
  const { t } = useTranslation();
  const fit = useFit();
  const { direction } = useLanguage();
  const { clockOf } = useDriveWords();
  const isStill = useReducedMotion();
  const [wide, setWide] = useState(0);
  const end = began + lasted * 1000;
  const minutes = Math.floor(end / 60_000) - Math.floor(began / 60_000);
  const ticks = Math.max(1, Math.min(minutes, mostTicks));
  const [tick, setTick] = useState(isStill ? ticks : 0);
  const far = useSharedValue(isStill ? 1 : 0);
  useEffect(() => {
    if (isStill || wide === 0) return;
    far.set(
      withDelay(
        drives.after,
        withTiming(1, { duration: drives.for, easing: Easing.inOut(Easing.cubic) }),
      ),
    );
  }, [isStill, wide, far]);
  useAnimatedReaction(
    () => Math.floor(far.get() * ticks + 1e-6),
    (now, before) => {
      if (before !== null && now !== before) scheduleOnRN(setTick, now);
    },
  );
  const room = wide - carSize.long * fit;
  const way = direction === 'rtl' ? -1 : 1;
  const goes = useAnimatedStyle(() => ({
    transform: [{ translateX: way * far.get() * room }, { scaleX: way }],
  }));
  const driven = useAnimatedStyle(() => ({
    transform: [{ translateX: way * (far.get() - 1) * (room + (carSize.long / 2) * fit) }],
  }));
  const line = { height: 6 * fit, borderRadius: 3 * fit };
  return (
    <View
      style={[styles.trip, { gap: 10 * fit }]}
      accessible
      accessibilityLabel={t('driving.trip.spoken', { from: clockOf(began), to: clockOf(end) })}
      testID="trip"
    >
      <AppText style={styles.time}>{clockOf(began)}</AppText>
      <View
        style={[styles.road, { height: carSize.wide * fit }]}
        onLayout={({ nativeEvent }) => {
          setWide(nativeEvent.layout.width);
        }}
      >
        <View style={[styles.line, line]}>
          <Animated.View style={[StyleSheet.absoluteFill, styles.driven, line, driven]} />
        </View>
        {wide === 0 ? null : (
          <Animated.View style={[styles.car, goes]}>
            <FlatCar fit={fit} />
          </Animated.View>
        )}
      </View>
      <AppText style={styles.time}>{clockOf(began + (tick / ticks) * (end - began))}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  trip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  time: {
    color: look.ink,
    fontSize: 32,
    lineHeight: 40,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  road: {
    flex: 1,
    justifyContent: 'center',
  },
  line: {
    overflow: 'hidden',
    backgroundColor: look.pill,
  },
  driven: {
    backgroundColor: look.line,
  },
  car: {
    position: 'absolute',
    start: 0,
    borderColor: colours.surface,
  },
});
