// From when to when a drive was (EP-024): the small car drives from the one time
// to the other, once, when the page has come to rest.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { partColours } from '../../home/parts';
import { useLanguage } from '../../i18n/LanguageProvider';

import { useDriveWords } from './driveName';
import { carSize, FlatCar } from './FlatCar';

const look = partColours.drive;
/**
 * How fast the car comes along, in one through seconds. It pulls away softly
 * and rolls out at the end, some two seconds later. A spring has a step for each
 * picture of the phone, and a timing of React Native only for every sixtieth of
 * a second. The phone's own drawing moves it, because Reanimated works out the
 * whole page anew for each picture on Android, which one saw (the PO, 2026-12-28).
 */
const pull = 3.1;
const rolls = {
  toValue: 1,
  mass: 1,
  stiffness: pull ** 2,
  damping: 2 * pull,
  overshootClamping: true,
  restDisplacementThreshold: 0.001,
  restSpeedThreshold: 0.001,
  useNativeDriver: true,
} as const;

export function Trip({
  began,
  lasted,
  goes,
}: {
  began: number;
  lasted: number;
  /** Whether the page has come to rest, so that the car may leave. */
  goes: boolean;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { direction } = useLanguage();
  const { clockOf } = useDriveWords();
  const isStill = useReducedMotion();
  const [wide, setWide] = useState(0);
  const [far] = useState(() => new Animated.Value(isStill ? 1 : 0));
  const mayGo = goes && wide > 0 && !isStill;
  useEffect(() => {
    if (!mayGo) return undefined;
    const drive = Animated.spring(far, rolls);
    drive.start();
    return () => {
      drive.stop();
    };
  }, [mayGo, far]);
  const room = wide - carSize.long * fit;
  const way = direction === 'rtl' ? -1 : 1;
  const [from, to] = [clockOf(began), clockOf(began + lasted * 1000)];
  const line = { height: 6 * fit, borderRadius: 3 * fit };
  const goesTo = (start: number, end: number) =>
    far.interpolate({ inputRange: [0, 1], outputRange: [way * start, way * end] });
  return (
    <View
      style={[styles.trip, { gap: 10 * fit }]}
      accessible
      accessibilityLabel={t('driving.trip.spoken', { from, to })}
      testID="trip"
    >
      <AppText style={styles.time}>{from}</AppText>
      <View
        style={[styles.road, { height: carSize.wide * fit }]}
        onLayout={({ nativeEvent }) => {
          setWide(nativeEvent.layout.width);
        }}
      >
        {wide === 0 ? null : (
          <>
            <View style={[styles.line, line]}>
              <Animated.View
                style={[
                  StyleSheet.absoluteFill,
                  styles.driven,
                  line,
                  { transform: [{ translateX: goesTo(-room - (carSize.long / 2) * fit, 0) }] },
                ]}
              />
            </View>
            <Animated.View
              style={[
                styles.car,
                { transform: [{ translateX: goesTo(0, room) }, { scaleX: way }] },
              ]}
            >
              <FlatCar fit={fit} />
            </Animated.View>
          </>
        )}
      </View>
      <AppText style={styles.time}>{to}</AppText>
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
  },
});
