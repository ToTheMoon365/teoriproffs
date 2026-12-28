// S37, the phone while they drive (EP-024): a steering wheel in the dark. While
// the car still stands it says what has to be ready. The supervisor sits beside
// the learner and counts as the driver (körkortsförordningen, chapter 4,
// sections 6 and 7), and the certificate is in the car (section 9). The car
// shows that somebody practises in it (section 5), and nobody holds the phone
// (trafikförordningen, chapter 4, section 10 e). Then the page says how the
// drive goes for a moment and goes dark, and it asks for nothing until they
// have arrived, because the driver looks at the road and not at the phone. The
// recorder keeps the drive, also if this page goes away.
import { useKeepAwake } from 'expo-keep-awake';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import CarFront from 'lucide-react-native/icons/car-front';
import Smartphone from 'lucide-react-native/icons/smartphone';
import Users from 'lucide-react-native/icons/users';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, BackHandler, Linking, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { minTouchSize, pageMargin } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';

import { night } from './night';
import {
  endRecording,
  startRecording,
  stopSeeking,
  tryAgain,
  useRecording,
  type Recording,
} from './record/recorder';
import { Wheel } from './record/Wheel';

/** For how long the page is lit after a touch, how dark it gets, and how long that takes. */
const dims = { after: 6_000, to: 0.14, for: 1_400 };
const wheelSize = 316;
/** So far has a car gone, in metres, that no longer stands, although the phone may be some metres wrong. */
const rolls = 30;
/** What has to be ready before they roll, and how high its three lines are, in dp. */
const ready = [
  ['holder', Smartphone],
  ['beside', Users],
  ['sign', CarFront],
] as const;
const readyHeight = 90;

export function DarkPage() {
  return (
    <Fit>
      <Dark />
    </Fit>
  );
}

function Dark() {
  const { t, i18n } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const fit = useFit();
  const recording = useRecording();
  // The words stay as they are while the page goes away.
  const [left, setLeft] = useState<Recording>();
  const drive = left ?? recording;
  const [touched, setTouched] = useState(0);
  const lit = useSharedValue(1);
  const drives = drive.kind === 'drives';
  useKeepAwake('practice-drive');

  useEffect(() => {
    void startRecording();
    // They may have been in the phone's settings to give the app its place.
    const back = AppState.addEventListener('change', (state) => {
      if (state === 'active') void tryAgain();
    });
    return () => {
      back.remove();
      stopSeeking();
    };
  }, []);

  // The page goes dark when nobody touches it while they drive, and comes back at a touch.
  useEffect(() => {
    lit.set(withTiming(1, { duration: 160 }));
    if (!drives) return;
    const later = setTimeout(() => {
      lit.set(withTiming(dims.to, { duration: dims.for }));
    }, dims.after);
    return () => {
      clearTimeout(later);
    };
  }, [drives, lit, touched]);

  const leaves = () => {
    setLeft(drive);
    const ended = endRecording();
    if (ended?.kept === true) {
      const params = { drive: String(ended.id), after: 'drive' };
      router.replace({ pathname: '/driving/round', params });
    } else {
      router.dismissTo({ pathname: '/driving', params: { short: String(ended?.id) } });
    }
  };
  // Back does not end a drive by mistake. It lights the page, which has its own button for that.
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!drives) return false;
      setTouched((times) => times + 1);
      return true;
    });
    return () => {
      back.remove();
    };
  }, [drives]);

  const light = useAnimatedStyle(() => ({ opacity: lit.get() }));
  const words =
    drive.kind === 'blocked'
      ? {
          title: t(`driving.now.blocked.${drive.by}.title`),
          line: t(`driving.now.blocked.${drive.by}.line`),
        }
      : drives
        ? {
            title: t('driving.now.title'),
            line:
              drive.metres < 500
                ? t('driving.now.line')
                : t('driving.now.size', {
                    minutes: Math.round(drive.lasted / 60),
                    km: new Intl.NumberFormat(i18n.language, {
                      maximumFractionDigits: 1,
                      minimumFractionDigits: 1,
                    }).format(drive.metres / 1000),
                  }),
          }
        : { title: t('driving.now.seeks'), line: t('driving.now.seeksLine') };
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
        <Animated.View style={[styles.middle, { gap: 30 * fit }, light]}>
          <Wheel
            size={wheelSize * fit}
            mode={drives ? 'drives' : drive.kind === 'blocked' ? 'stands' : 'seeks'}
            speed={drives ? drive.speed : 0}
            turns={drives ? drive.turns : 0}
          />
          <View style={[styles.words, { gap: 6 * fit }]} accessibilityLiveRegion="polite">
            <AppText accessibilityRole="header" style={styles.title}>
              {words.title}
            </AppText>
            <AppText style={styles.line}>{words.line}</AppText>
          </View>
          {drive.kind === 'blocked' ? null : (
            // Its room stays when the words go, so that the wheel stands still.
            <View style={{ minHeight: readyHeight * fit }}>
              {drives && drive.metres > rolls ? null : (
                <Animated.View exiting={FadeOut.duration(400)} style={{ gap: 12 * fit }}>
                  {ready.map(([id, icon]) => (
                    <View key={id} style={[styles.ready, { gap: 12 * fit }]}>
                      <Icon icon={icon} colour={night.muted} size={20} />
                      <AppText style={styles.readyText}>{t(`driving.now.ready.${id}`)}</AppText>
                    </View>
                  ))}
                </Animated.View>
              )}
            </View>
          )}
        </Animated.View>
        <Animated.View style={[styles.words, light]}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              if (drives) leaves();
              else if (drive.kind === 'blocked' && drive.by !== 'phone')
                void Linking.openSettings();
              else if (drive.kind === 'blocked') void startRecording();
              else router.back();
            }}
            style={({ pressed }) => [
              styles.end,
              {
                minHeight: (minTouchSize + 12) * fit,
                borderRadius: ((minTouchSize + 12) / 2) * fit,
                paddingHorizontal: 34 * fit,
              },
              pressed && styles.pressed,
            ]}
            testID="end-drive"
          >
            <AppText style={styles.endText}>
              {t(
                drives
                  ? 'driving.now.end'
                  : drive.kind !== 'blocked'
                    ? 'driving.now.cancel'
                    : drive.by === 'phone'
                      ? 'driving.now.again'
                      : 'driving.now.settings',
              )}
            </AppText>
          </Pressable>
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
  words: {
    alignItems: 'center',
  },
  title: {
    color: night.text,
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '600',
    textAlign: 'center',
  },
  line: {
    color: night.muted,
    textAlign: 'center',
  },
  ready: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  readyText: {
    color: night.text,
    fontSize: 16,
    lineHeight: 22,
  },
  end: {
    minWidth: 180,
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
});
