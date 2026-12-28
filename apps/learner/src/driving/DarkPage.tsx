// S37, the phone while they drive (EP-024): the driver's seat with a steering
// wheel, the road ahead at dusk, and what has to be ready while the car still
// stands. The supervisor sits beside the learner and counts as the driver
// (körkortsförordningen, chapter 4, sections 6 and 7), and the certificate is in
// the car (section 9). The car shows that somebody practises in it (section 5),
// with a plate that is green when the supervisor is an approved one (TSFS
// 2010:81, sections 2 to 5), and nobody holds the phone (trafikförordningen,
// chapter 4, section 10 e). When the phone has found its place the road begins
// to roll. Then night falls, and the page asks for nothing until they have
// arrived, because the driver looks at the road and not at the phone. The
// recorder keeps the drive, also if this page goes away.
import { useKeepAwake } from 'expo-keep-awake';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AppState,
  BackHandler,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import phone from '../../assets/driving/phone.webp';
import plate from '../../assets/driving/plate.webp';
import seat from '../../assets/driving/seat.webp';

import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { minTouchSize, pageMargin } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { RoundBack } from '../signIn/RoundBack';

import { Dusk } from './record/Dusk';
import {
  endRecording,
  startRecording,
  stopSeeking,
  tryAgain,
  useRecording,
  type Recording,
} from './record/recorder';
import { Wheel } from './record/Wheel';

/** For how long the page is lit after a touch, how dark it gets, how long that takes, and how long night takes to fall. */
const dims = { after: 6_000, to: 0.14, for: 1_400, night: 2_200 };
/** Where things stand on the page, in dp as drawn: the wheel, and how far down the words begin. */
const sizes = { wheel: 352, over: 136, seat: 506, least: 280 };
/** How much room the words, the pictures and the button need under the wheel. */
const under = 346;
/** So far has a car gone, in metres, that no longer stands, although the phone may be some metres wrong. */
const rolls = 30;
/** The phone looks for its place so long, in milliseconds, before the page says where it finds it best. */
const patience = 9_000;
/** What has to be ready before they roll, and how large each picture is, in dp. */
const ready = [
  { id: 'holder', picture: phone, size: 128 },
  { id: 'beside', picture: seat, size: 128 },
  { id: 'sign', picture: plate, size: 118 },
] as const;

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
  // Whoever comes back to a drive that goes on finds the night there.
  const [isNight, setIsNight] = useState(drives);
  const night = useSharedValue(isNight ? 1 : 0);
  const [isLong, setIsLong] = useState(false);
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
      night.set(withTiming(1, { duration: dims.night }));
      setIsNight(true);
    }, dims.after);
    return () => {
      clearTimeout(later);
    };
  }, [drives, lit, night, touched]);

  const seeks = drive.kind === 'seeks' || drive.kind === 'none';
  useEffect(() => {
    if (!seeks) return;
    const later = setTimeout(() => {
      setIsLong(true);
    }, patience);
    return () => {
      clearTimeout(later);
      setIsLong(false);
    };
  }, [seeks]);

  const leaves = () => {
    setLeft(drive);
    const ended = endRecording();
    if (ended?.kept === true) {
      const params = { drive: String(ended.id) };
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
        : {
            title: t('driving.now.seeks'),
            line: t(isLong ? 'driving.now.seeksLong' : 'driving.now.seeksLine'),
          };
  const { height } = useWindowDimensions();
  // On a low phone the wheel gets smaller, so that the words still have room under it.
  const top = Math.min(
    sizes.seat * fit,
    Math.max(height - insets.bottom - under * fit, sizes.least * fit),
  );
  const scale = top / sizes.seat;
  return (
    <View style={[styles.screen, { direction }]}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.whole} bounces={false}>
        <Pressable
          accessible={false}
          onPress={() => {
            setTouched(touched + 1);
          }}
          style={[
            styles.whole,
            { paddingBottom: insets.bottom + 18 * fit, paddingHorizontal: pageMargin * fit },
          ]}
          testID="driving-now"
        >
          <Animated.View style={[StyleSheet.absoluteFill, light]}>
            <Dusk scale={scale} night={night} isNight={isNight} rolls={drives} />
          </Animated.View>
          <Animated.View style={[styles.words, light]}>
            <View style={{ height: top, paddingTop: sizes.over * scale }}>
              <Wheel
                size={sizes.wheel * scale}
                mode={drives ? 'drives' : drive.kind === 'blocked' ? 'stands' : 'seeks'}
                speed={drives ? drive.speed : 0}
                turns={drives ? drive.turns : 0}
                night={night}
              />
            </View>
            <View style={styles.words} accessibilityLiveRegion="polite">
              <AppText accessibilityRole="header" style={styles.title}>
                {words.title}
              </AppText>
              <AppText style={styles.line}>{words.line}</AppText>
            </View>
            {drive.kind === 'blocked' || (drives && drive.metres > rolls) ? null : (
              <Animated.View
                exiting={FadeOut.duration(400)}
                style={[styles.ready, { gap: 4 * fit, marginTop: 10 * fit }]}
              >
                {ready.map(({ id, picture, size }) => (
                  <View key={id} style={styles.thing}>
                    <View style={{ height: 132 * fit, justifyContent: 'center' }}>
                      <Image
                        source={picture}
                        style={{ width: size * fit, height: size * fit }}
                        fadeDuration={0}
                      />
                    </View>
                    <AppText style={styles.thingText}>{t(`driving.now.ready.${id}`)}</AppText>
                  </View>
                ))}
              </Animated.View>
            )}
          </Animated.View>
          <Animated.View style={[styles.foot, { paddingTop: 12 * fit }, light]}>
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
                  minHeight: (minTouchSize + 4) * fit,
                  borderRadius: ((minTouchSize + 4) / 2) * fit,
                  paddingHorizontal: 34 * fit,
                },
                !seeks && styles.filled,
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
      {drives ? null : (
        <RoundBack
          onPress={() => {
            router.back();
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    // As the foot of the dash, which ends there.
    backgroundColor: '#030a1e',
  },
  whole: {
    flexGrow: 1,
  },
  words: {
    alignItems: 'center',
  },
  title: {
    color: '#f2f7ff',
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '600',
    textAlign: 'center',
  },
  line: {
    color: '#b9cdea',
    textAlign: 'center',
  },
  ready: {
    flexDirection: 'row',
    alignSelf: 'stretch',
  },
  thing: {
    flex: 1,
    alignItems: 'center',
  },
  thingText: {
    color: '#dbe8fa',
    fontSize: 14,
    lineHeight: 18,
    textAlign: 'center',
  },
  foot: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  end: {
    minWidth: 180,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filled: {
    backgroundColor: '#1b3354',
  },
  pressed: {
    backgroundColor: '#29507f',
  },
  endText: {
    color: '#dbe8fa',
    fontWeight: '600',
  },
});
