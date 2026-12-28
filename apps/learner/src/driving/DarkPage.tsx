// S37, a sketch of the phone while they drive (EP-024): dark and silent. It
// says nothing and asks for nothing until they have arrived, because the
// driver looks at the road and not at the phone.
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { minTouchSize, pageMargin } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';

import { night } from './night';

/** How long the words stay before the screen goes dark, and how dark it gets. */
const dims = { after: 3_200, to: 0.16 };
/** The size of the light that breathes, in dp. */
const size = 132;

export function DarkPage() {
  return (
    <Fit>
      <Dark />
    </Fit>
  );
}

function Dark() {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const fit = useFit();
  const still = useReducedMotion();
  const [touched, setTouched] = useState(0);
  const breath = useSharedValue(0);
  const shown = useSharedValue(1);

  useEffect(() => {
    if (still) return;
    breath.set(
      withRepeat(withTiming(1, { duration: 2_600, easing: Easing.inOut(Easing.quad) }), -1, true),
    );
  }, [breath, still]);

  // The words go when nobody touches the phone, and come back at a touch.
  useEffect(() => {
    shown.set(
      withTiming(1, { duration: 160 }, () => {
        'worklet';
        shown.set(withDelay(dims.after, withTiming(dims.to, { duration: 1_400 })));
      }),
    );
  }, [shown, touched]);

  const breathes = useAnimatedStyle(() => ({
    opacity: 0.45 + 0.4 * breath.get(),
    transform: [{ scale: 0.92 + 0.08 * breath.get() }],
  }));
  const dim = useAnimatedStyle(() => ({ opacity: shown.get() }));
  const round = { width: size * fit, height: size * fit, borderRadius: (size / 2) * fit };
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.whole} bounces={false}>
      <Pressable
        accessible={false}
        onPress={() => {
          setTouched(touched + 1);
        }}
        style={[
          styles.whole,
          {
            direction,
            paddingTop: insets.top,
            paddingBottom: insets.bottom + 28 * fit,
            paddingHorizontal: pageMargin * fit,
          },
        ]}
        testID="driving-now"
      >
        <StatusBar style="light" />
        <View style={[styles.middle, { gap: 34 * fit }]}>
          <Animated.View style={[styles.light, round, breathes]} />
          <Animated.View style={[styles.words, { gap: 6 * fit }, dim]}>
            <AppText accessibilityRole="header" style={styles.title}>
              {t('driving.now.title')}
            </AppText>
            <AppText style={styles.line}>{t('driving.now.line')}</AppText>
          </Animated.View>
        </View>
        <Animated.View style={[styles.words, { gap: 14 * fit }, dim]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('driving.now.end')}
            onPress={() => {
              router.dismissTo({ pathname: '/driving', params: { after: 'drive' } });
            }}
            style={({ pressed }) => [
              styles.end,
              {
                minHeight: (minTouchSize + 8) * fit,
                borderRadius: ((minTouchSize + 8) / 2) * fit,
                paddingHorizontal: 28 * fit,
              },
              pressed && styles.pressed,
            ]}
            testID="end-drive"
          >
            <AppText style={styles.endText}>{t('driving.now.end')}</AppText>
          </Pressable>
          <AppText style={styles.sketch}>{t('driving.now.sketch')}</AppText>
        </Animated.View>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#050b15',
  },
  whole: {
    flexGrow: 1,
  },
  middle: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  light: {
    backgroundColor: '#0d1a2e',
    boxShadow: '0 0 70px rgba(255, 210, 122, 0.28), inset 0 0 40px rgba(255, 230, 173, 0.2)',
  },
  words: {
    alignItems: 'center',
  },
  title: {
    color: night.text,
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '600',
  },
  line: {
    color: night.muted,
    textAlign: 'center',
  },
  end: {
    minWidth: 160,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  pressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  endText: {
    color: night.text,
    fontWeight: '600',
  },
  sketch: {
    color: night.muted,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
});
