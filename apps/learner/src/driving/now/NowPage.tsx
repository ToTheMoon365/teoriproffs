// S37, the phone while they drive (EP-024, WP-258). It has the form of the other
// pages of the app, with one thing in a ring: the steering wheel, which rises
// there from the button that starts a drive. A light runs round the ring until
// the phone has found its place, and then the ring is green. Under it stands what
// has to be ready while the car still stands (Ready). When the car rolls, night
// falls over the page, and it asks for nothing until they have arrived (Night).
// The recorder keeps the drive, also if this page goes away.
import { useKeepAwake } from 'expo-keep-awake';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  AppState,
  Linking,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BookBar } from '../../book/BookBar';
import { AppText } from '../../design/AppText';
import { Fit, useFit } from '../../design/fit';
import { foundPlaceHaptic } from '../../design/haptics';
import { colours, meaningColours, pageMargin } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { useLanguage } from '../../i18n/LanguageProvider';
import { Foot } from '../../part/Foot';
import { groundOf } from '../../part/ground';
import { afterDrawing, even, move, native, unseen } from '../../part/motion';
import { ReachRing } from '../../part/ReachRing';
import { ringLayout, ringShares } from '../../part/ringLayout';
import { rooms } from '../../part/rooms';
import { RoundDisc } from '../../part/RoundDisc';
import { SoftSwap } from '../../part/SoftSwap';
import { useBack } from '../../part/useBack';
import { useGivesPlace } from '../../part/useGivesPlace';
import {
  endRecording,
  startRecording,
  stopSeeking,
  tryAgain,
  useRecording,
  type Recording,
} from '../record/recorder';
import { wheelAt } from '../route/StartWheel';

import { Night } from './Night';
import { Ready, readyHigh } from './Ready';
import { Seeker } from './Seeker';
import { FlyingWheel, Wheel } from './Wheel';

const look = partColours.drive;
/** How wide the wheel is against the disc that it stands on. */
const wheelShare = 0.8;
/** So far has a car gone, in metres, that no longer stands, although the phone may be some metres wrong. */
const rollsFrom = 30;
/** In ms: how long the page stays lit after a touch, and how long night takes to fall. */
const night = { after: 6_000, falls: 2_200 } as const;
/** In ms: the phone looks for its place so long before the page says where it finds it best. */
const patience = 9_000;
/** In seconds: who has stood still so long hears that no drive was kept. */
const waited = 60;
/** In ms: the wheel lies on the button while the page fades in, and rises. What stands round it comes on the way, and goes before the wheel is back. */
const time = { lies: 190, rises: 640, comes: 420, back: 380, goes: 200 } as const;

interface Words {
  key: string;
  title: string;
  line: string;
}

export function NowPage() {
  return (
    <Fit>
      <Now />
    </Fit>
  );
}

function Now() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const recording = useRecording();
  // The words stay as they are while the page goes away.
  const [left, setLeft] = useState<Recording>();
  const drive = left ?? recording;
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

  const isFound = drive.kind === 'drives';
  // Nobody has to look at the phone to know that it is ready.
  const wasFound = useRef(isFound);
  useEffect(() => {
    if (isFound && !wasFound.current) foundPlaceHaptic();
    wasFound.current = isFound;
  }, [isFound]);

  const rolls = drive.kind === 'drives' && drive.metres > rollsFrom;
  const [touched, setTouched] = useState(() => Date.now());
  const [awake, setAwake] = useState(true);
  useEffect(() => {
    const later = setTimeout(
      () => {
        setAwake(false);
      },
      Math.max(0, touched + night.after - Date.now()),
    );
    return () => {
      clearTimeout(later);
    };
  }, [touched]);
  const wakes = () => {
    setAwake(true);
    setTouched(Date.now());
  };
  // Whoever comes back to a drive that goes on finds the night there.
  const [falls] = useState(() => native(rolls ? 1 : 0));
  const [isNight, setIsNight] = useState(rolls);
  useEffect(() => {
    if (!rolls || isNight) return undefined;
    const comes = move(falls, 1, night.falls, even);
    comes.start(({ finished }) => {
      if (finished) setIsNight(true);
    });
    return () => {
      comes.stop();
    };
  }, [rolls, isNight, falls]);

  const givesPlace = useGivesPlace();
  const ends = () => {
    if (left !== undefined) return;
    setLeft(drive);
    const ended = endRecording();
    if (ended?.kept === true) {
      const params = { drive: String(ended.id) };
      givesPlace({ pathname: '/driving/round', params });
    } else {
      router.dismissTo({ pathname: '/driving', params: { short: String(ended?.id) } });
    }
  };
  /** They leave before the car has rolled. Whoever has waited long hears why there is no drive. */
  const cancels = () => {
    if (drive.kind === 'drives' && drive.lasted > waited) {
      ends();
      return false;
    }
    setLeft(drive);
    endRecording();
    return true;
  };
  const place = usePlaces();
  return (
    <View style={styles.page}>
      {isNight ? null : (
        <Day drive={drive} rolls={rolls} falls={falls} place={place} onCancel={cancels} />
      )}
      {rolls ? (
        <Night
          falls={falls}
          awake={awake}
          wheel={place.wheel}
          ring={{ size: place.ring, thick: place.thick }}
          wordsFrom={place.wordsFrom}
          line={
            drive.metres < 500
              ? t('driving.now.line')
              : t('driving.now.size', {
                  minutes: Math.round(drive.lasted / 60),
                  km: new Intl.NumberFormat(i18n.language, {
                    maximumFractionDigits: 1,
                    minimumFractionDigits: 1,
                  }).format(drive.metres / 1000),
                })
          }
          onTouch={wakes}
          onEnd={ends}
        />
      ) : null}
    </View>
  );
}

/** Where things stand on the page, in dp of the screen, by day and by night. */
function usePlaces() {
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const screen = useSafeAreaFrame();
  const bars = useSafeAreaInsets();
  const layout = ringLayout(screen, bars, fit, fontScale, false, readyHigh(fontScale));
  const top = bars.top + rooms.bar * fit;
  return {
    layout,
    scrolls: layout.height > screen.height + 1,
    top,
    ring: layout.ring,
    thick: layout.ring * ringShares.thick,
    wheel: {
      x: screen.width / 2,
      y: top + layout.middle,
      wide: layout.disc * wheelShare,
    },
    button: wheelAt(screen, bars.bottom, fit, fontScale),
    wordsFrom: top + layout.stage + rooms.dots * fit,
  };
}

/** The page while the car stands: the phone looks for its place, has found it, or does not get it. */
function Day({
  drive,
  rolls,
  falls,
  place,
  onCancel,
}: {
  drive: Recording;
  rolls: boolean;
  falls: Animated.Value;
  place: ReturnType<typeof usePlaces>;
  /** Ends what has begun. True when the page then goes back as it came. */
  onCancel: () => boolean;
}) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const { width } = useSafeAreaFrame();
  const still = useReducedMotion();
  const { layout, top, ring, thick, wheel, button } = place;

  const seeks = drive.kind === 'seeks' || drive.kind === 'none';
  const [isLong, setIsLong] = useState(false);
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

  // The wheel rises from the button, and the rest of the page comes round it.
  const [flight] = useState(() => native(0));
  const [comes] = useState(() => native(0));
  const [isThere, setIsThere] = useState(false);
  const [goes, setGoes] = useState(false);
  useEffect(() => {
    if (goes) return undefined;
    let moves: Animated.CompositeAnimation | undefined;
    const drawn = afterDrawing(() => {
      moves = Animated.sequence([
        Animated.delay(still ? 0 : time.lies),
        Animated.parallel([
          move(flight, 1, still ? 0 : time.rises),
          Animated.sequence([
            Animated.delay(still ? 0 : time.rises - time.comes),
            move(comes, 1, time.comes, even),
          ]),
        ]),
      ]);
      moves.start(({ finished }) => {
        if (finished) setIsThere(true);
      });
    });
    return () => {
      drawn();
      moves?.stop();
    };
  }, [goes, still, flight, comes]);
  useEffect(() => {
    if (!goes) return undefined;
    let moves: Animated.CompositeAnimation | undefined;
    const drawn = afterDrawing(() => {
      moves = Animated.parallel([
        move(flight, 0, still ? 0 : time.back),
        move(comes, 0, time.goes, even),
      ]);
      moves.start(({ finished }) => {
        if (finished) router.back();
      });
    });
    return () => {
      drawn();
      moves?.stop();
    };
  }, [goes, still, flight, comes, router]);
  const cancels = () => {
    if (goes || !onCancel()) return;
    if (router.canGoBack()) setGoes(true);
    else router.replace('/driving');
  };
  useBack(rolls ? undefined : cancels);

  const words = wordsNow();
  function wordsNow(): Words {
    if (drive.kind === 'blocked') {
      const by = `driving.now.blocked.${drive.by}` as const;
      return { key: drive.by, title: t(`${by}.title`), line: t(`${by}.line`) };
    }
    if (drive.kind === 'drives') {
      return {
        key: 'stands',
        title: t('driving.now.stands'),
        line: t('driving.now.standsLine'),
      };
    }
    return {
      key: isLong ? 'long' : 'seeks',
      title: t('driving.now.seeks'),
      line: t(isLong ? 'driving.now.seeksLong' : 'driving.now.seeksLine'),
    };
  }
  const flies = !isThere || goes;
  // The words of the day are gone before those of the night come.
  const dusk = falls.interpolate({
    inputRange: [0, 0.25],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });
  const shown = Animated.multiply(comes, dusk);
  return (
    <View style={[styles.page, { direction }]} testID="driving-now">
      <StatusBar style="dark" />
      <View style={[StyleSheet.absoluteFill, groundOf(look)]} pointerEvents="none" />
      <ScrollView
        scrollEnabled={isThere && place.scrolls}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ height: layout.height, paddingTop: top }}
      >
        <View style={{ height: layout.stage }}>
          <Animated.View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[
              styles.ring,
              {
                left: (width - ring) / 2,
                top: layout.middle - ring / 2,
                width: ring,
                height: ring,
                opacity: comes,
              },
            ]}
          >
            <View style={StyleSheet.absoluteFill}>
              <ReachRing
                size={ring}
                thick={thick}
                share={seeks ? 0 : 1}
                colour={
                  drive.kind === 'blocked' ? meaningColours.gap.mark : meaningColours.good.mark
                }
                look={look}
              />
            </View>
            <Seeker size={ring} thick={thick} colour={look.line} seeks={seeks} />
            <RoundDisc size={layout.disc} look={look}>
              <View style={{ opacity: flies ? unseen : 1 }}>
                <Wheel wide={wheel.wide} />
              </View>
            </RoundDisc>
          </Animated.View>
        </View>
        <Animated.View
          style={{ height: rooms.dots * fit + layout.words + layout.ways, opacity: shown }}
        >
          <View
            accessibilityLiveRegion="polite"
            style={{ paddingTop: rooms.dots * fit, paddingHorizontal: pageMargin * fit }}
          >
            <SoftSwap value={words} keyOf={({ key }) => key}>
              {({ title, line }) => (
                <>
                  <AppText
                    accessibilityRole="header"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                    style={styles.title}
                    testID="driving-now-title"
                  >
                    {title}
                  </AppText>
                  <AppText
                    textBreakStrategy="balanced"
                    style={styles.line}
                    testID="driving-now-line"
                  >
                    {line}
                  </AppText>
                </>
              )}
            </SoftSwap>
          </View>
          {drive.kind === 'blocked' ? null : (
            <View
              style={[styles.ready, { top: rooms.dots * fit + layout.words + layout.waysFrom }]}
            >
              <Ready />
            </View>
          )}
        </Animated.View>
      </ScrollView>
      <Animated.View style={[styles.foot, { opacity: shown }]} pointerEvents="box-none">
        {drive.kind === 'blocked' ? (
          <Foot
            look={look}
            label={t(drive.by === 'phone' ? 'driving.now.again' : 'driving.now.settings')}
            onPress={() => {
              if (drive.by === 'phone') void startRecording();
              else void Linking.openSettings();
            }}
            testID="end-drive"
          />
        ) : (
          <Foot
            look={look}
            white
            label={t('driving.now.cancel')}
            onPress={cancels}
            testID="end-drive"
          />
        )}
      </Animated.View>
      <Animated.View style={[styles.top, { opacity: dusk }]} pointerEvents="box-none">
        <BookBar kind="back" clear scrolled={false} onPress={cancels} />
      </Animated.View>
      {flies ? <FlyingWheel flight={flight} from={button} to={wheel} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colours.background },
  ring: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  title: {
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '600',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  line: { color: colours.mutedText, fontSize: 16, lineHeight: 23, textAlign: 'center' },
  ready: { position: 'absolute', start: 0, end: 0 },
  foot: { position: 'absolute', start: 0, end: 0, bottom: 0 },
  top: { position: 'absolute', start: 0, end: 0, top: 0 },
});
