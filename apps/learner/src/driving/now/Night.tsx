// The phone while the car rolls (S37, EP-024, WP-258). Night falls over the page,
// and then nothing moves on it, because the driver looks at the road and not at
// the phone. A touch lights it for a moment, with how long and how far they have
// driven and the one button that ends the drive. The first touch only lights it,
// so that nobody ends a drive by mistake.
import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { meaningColours, pageMargin } from '../../design/tokens';
import { even, move, native } from '../../part/motion';
import { rooms } from '../../part/rooms';

import { Wheel, type WheelPlace } from './Wheel';

/** How much light the page keeps in the dark, and in ms how soon it lights up and goes dark again. */
const dim = { to: 0.14, lights: 160, darkens: 1_400 } as const;

export function Night({
  falls,
  awake,
  wheel,
  ring,
  wordsFrom,
  line,
  onTouch,
  onEnd,
}: {
  /** How much of the night has come, from 0 to 1. */
  falls: Animated.Value;
  /** Whether somebody has touched the page a moment ago. */
  awake: boolean;
  wheel: WheelPlace;
  ring: { size: number; thick: number };
  /** How far down the words begin. */
  wordsFrom: number;
  line: string;
  onTouch: () => void;
  onEnd: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { bottom } = useSafeAreaInsets();
  const focused = useIsFocused();
  const [light] = useState(() => native(awake ? 1 : dim.to));
  useEffect(() => {
    const changes = move(light, awake ? 1 : dim.to, awake ? dim.lights : dim.darkens, even);
    changes.start();
    return () => {
      changes.stop();
    };
  }, [awake, light]);
  const { size, thick } = ring;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.ground, { opacity: falls }]}>
      {focused ? <StatusBar style="light" /> : null}
      <Pressable
        accessible={false}
        feel="none"
        onPress={onTouch}
        style={StyleSheet.absoluteFill}
        testID="driving-night"
      >
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: light }]}>
          <View
            style={[
              styles.ring,
              {
                left: wheel.x - size / 2,
                top: wheel.y - size / 2,
                width: size,
                height: size,
                borderRadius: size / 2,
                borderWidth: thick,
              },
            ]}
          >
            <Wheel wide={wheel.wide} />
          </View>
          <View style={[styles.words, { top: wordsFrom, paddingHorizontal: pageMargin * fit }]}>
            <AppText
              accessibilityRole="header"
              accessibilityLiveRegion="polite"
              style={styles.title}
            >
              {t('driving.now.title')}
            </AppText>
            <AppText textBreakStrategy="balanced" style={styles.line}>
              {line}
            </AppText>
          </View>
          <View
            style={[
              styles.foot,
              { paddingHorizontal: pageMargin * fit, bottom: bottom + rooms.under * fit },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              onPress={awake ? onEnd : onTouch}
              style={({ pressed }) => [
                styles.end,
                { minHeight: rooms.foot * fit, borderRadius: (rooms.foot / 2) * fit },
                pressed && styles.pressed,
              ]}
              testID="end-drive"
            >
              <AppText style={styles.label}>{t('driving.now.end')}</AppText>
            </Pressable>
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ground: { backgroundColor: '#030a1e' },
  ring: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: meaningColours.good.mark,
  },
  words: { position: 'absolute', start: 0, end: 0 },
  title: {
    color: '#f2f7ff',
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '600',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  line: { color: '#b9cdea', fontSize: 16, lineHeight: 23, textAlign: 'center' },
  foot: { position: 'absolute', start: 0, end: 0 },
  end: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#1b3354' },
  pressed: { backgroundColor: '#29507f' },
  label: { color: '#e6effc', fontSize: 18, lineHeight: 24, fontWeight: '600' },
});
