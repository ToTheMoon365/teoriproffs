// The page of a part of the app, behind its sign on Home (WP-258): the colour
// of the part from the top, under the contour lines of the app, with one
// thing to look at and where the learner stands: a picture beside the title,
// or a stage of its own under it. A white sheet with what the part holds lies
// over it, and the way on stands at the foot. The sign on Home grows into the
// same colour, so that the page goes on from it.
import { useRouter } from 'expo-router';
import { createContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated as Phone,
  Image,
  Platform,
  StyleSheet,
  View,
  type ImageSourcePropType,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import contours from '../../assets/contours.webp';
import { BookBar, PartTag } from '../book/BookBar';
import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { useFit } from '../design/fit';
import { colours, pageMargin, spacing } from '../design/tokens';
import { unfoldEasing } from '../design/Unfold';
import type { PartColours } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';
import { QuestionTop } from '../practice/QuestionTop';

import { useArrival } from './arrival';

/** In dp at a fit of 1: the bar at the top with its soft edge, the round corners of the sheet, the picture, the fade over the foot and its button. */
const size = { bar: 58, soft: 16, corner: 30, picture: 186, fade: 34, button: 62 } as const;

/** In ms: the sheet and the picture come to rest as the page shows. */
const landing = { wait: 60, time: 460 } as const;

/** How long it takes to open something on the sheet, and for the page to follow, in ms. */
export const openTime = 520;

/** Moves the page softly until a stretch of the sheet shows, from its upper edge on when it is longer than the page. */
export const ShowStretch = createContext<(top: number, bottom: number) => void>(() => undefined);

interface PartPageProps {
  /** The name of the part, in its tag. */
  name: string;
  title: string;
  /**
   * The thing of the part beside the title, such as the open book, with how
   * wide it is against its height. On Home the same thing lies in a square,
   * whose middle and side are given here from the middle of the picture, as
   * shares of its width.
   */
  picture?: {
    source: ImageSourcePropType;
    aspect: number;
    onHome: { x: number; y: number; side: number };
  };
  look: PartColours;
  /** A round tool at the end of the bar, such as the search of the road signs. */
  tool?: ReactNode;
  /** Where the learner stands, under the title. */
  standing: ReactNode;
  /** What fills the head from edge to edge under it, such as the signs of the next round. */
  stage?: ReactNode;
  /** The way on. */
  foot:
    | { label: string; time?: string; detail: string; onPress: () => void; testID: string }
    | undefined;
  /** What the part holds, on the sheet. */
  children: ReactNode;
  testID: string;
}

export function PartPage({
  name,
  title,
  picture,
  look,
  tool,
  standing,
  stage,
  foot,
  children,
  testID,
}: PartPageProps) {
  const router = useRouter();
  const { direction } = useLanguage();
  const { top, bottom } = useSafeAreaInsets();
  const frame = useSafeAreaFrame();
  const fit = useFit();
  const still = useReducedMotion();
  const bar = top + size.bar * fit;
  // On a small phone the picture leaves room for the title.
  const wide = Math.min(size.picture * fit, frame.width * 0.45);

  // The bar gets a ground of its own as soon as something goes under it.
  const scrolled = useSharedValue(0);
  const list = useAnimatedRef<Animated.ScrollView>();
  const along = useSharedValue(-1);
  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrolled.set(event.contentOffset.y);
    },
    // The finger is always the one that decides.
    onBeginDrag: () => {
      cancelAnimation(along);
    },
  });
  useAnimatedReaction(
    () => along.get(),
    (at, before) => {
      if (at >= 0 && at !== before) scrollTo(list, 0, at, false);
    },
  );
  const head = useRef(0);
  const footHeight =
    foot === undefined ? bottom : bottom + (size.button + spacing.m) * fit + size.fade * fit * 0.5;

  function show(from: number, to: number) {
    const now = scrolled.get();
    const sheetTop = head.current - size.corner * fit;
    const missing = sheetTop + to - (now + frame.height - footHeight);
    const most = sheetTop + from - bar - now;
    const by = Math.min(missing, most);
    if (by <= 1) return;
    along.set(now);
    along.set(
      still ? now + by : withTiming(now + by, { duration: openTime, easing: unfoldEasing }),
    );
  }
  const ground = useAnimatedStyle(() => ({
    opacity: interpolate(scrolled.get(), [0, size.soft], [0, 1], Extrapolation.CLAMP),
  }));

  // The thing flies here from the sign on Home, and back from where the page has scrolled to.
  const arrival = useArrival();
  const [leftAt] = useState(() => new Phone.Value(0, { useNativeDriver: true }));
  const high = picture === undefined ? 0 : wide / picture.aspect;
  const from = { top: top + 30 * fit, side: 6 * fit };
  const across = direction === 'rtl' ? from.side + wide / 2 : frame.width - from.side - wide / 2;
  const down = from.top + high / 2;
  const { source, onHome } = picture ?? {};
  useEffect(() => {
    if (source === undefined || onHome === undefined) return undefined;
    return arrival?.lands({
      foot: { x: across, y: down },
      square: { x: onHome.x * wide, y: onHome.y * wide, side: onHome.side * wide },
      thing: (
        <Image
          source={source}
          fadeDuration={0}
          style={[
            styles.picture,
            { left: 1 - wide / 2, top: 1 - high / 2, width: wide, height: high },
          ]}
        />
      ),
      scrolled: leftAt,
    });
  }, [arrival, source, onHome, across, down, wide, high, leftAt]);
  useEffect(
    () =>
      arrival?.onLeave((done) => {
        leftAt.setValue(scrolled.get());
        done();
      }),
    [arrival, leftAt, scrolled],
  );

  // A page that comes out of its sign is at rest in its card.
  const comes = !still && arrival === undefined;
  const landed = useSharedValue(comes ? 0 : 1);
  useEffect(() => {
    if (!comes) return;
    landed.set(
      withDelay(
        landing.wait,
        withTiming(1, { duration: landing.time, easing: Easing.bezier(0.2, 0.8, 0.2, 1) }),
      ),
    );
  }, [comes, landed]);
  const sheet = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - landed.get()) * 40 * fit }],
  }));
  const thing = useAnimatedStyle(() => ({
    transform: [
      { translateY: (1 - landed.get()) * 16 * fit },
      { scale: 0.94 + 0.06 * landed.get() },
    ],
  }));

  return (
    <View style={[styles.page, { direction, backgroundColor: look.pill }]} testID={testID}>
      {Platform.OS === 'ios' ? <View style={styles.lower} /> : null}
      <Animated.ScrollView
        ref={list}
        contentContainerStyle={styles.whole}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            {
              paddingTop: bar + 14 * fit,
              paddingBottom: (size.corner + (stage === undefined ? 26 : 10)) * fit,
              experimental_backgroundImage: `linear-gradient(172deg, ${look.pill}, ${look.tint} 78%)`,
            },
          ]}
          onLayout={(event) => {
            head.current = event.nativeEvent.layout.height;
          }}
        >
          <Image
            source={contours}
            resizeMode="cover"
            fadeDuration={0}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            // Behind a stage they step back, so that what stands there is all that shows.
            style={[styles.contours, { opacity: stage === undefined ? 0.55 : 0.3 }]}
          />
          {picture === undefined ? null : (
            <Phone.View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[
                styles.picture,
                { top: from.top, end: from.side, opacity: arrival?.stands ?? 1 },
              ]}
            >
              <Animated.Image
                source={picture.source}
                fadeDuration={0}
                style={[{ width: wide, height: high }, thing]}
              />
            </Phone.View>
          )}
          <View style={{ paddingHorizontal: pageMargin * fit }}>
            <AppText
              accessibilityRole="header"
              style={[styles.title, picture !== undefined && { maxWidth: 190 * fit }]}
            >
              {title}
            </AppText>
            {standing}
          </View>
          {stage === undefined ? null : (
            <Animated.View style={[{ marginTop: 14 * fit }, thing]}>{stage}</Animated.View>
          )}
        </View>
        <Animated.View
          style={[
            styles.sheet,
            {
              marginTop: -size.corner * fit,
              borderTopStartRadius: size.corner * fit,
              borderTopEndRadius: size.corner * fit,
              paddingTop: spacing.s * fit,
              paddingHorizontal: pageMargin * fit,
              paddingBottom:
                foot === undefined
                  ? bottom + spacing.l * fit
                  : bottom + (size.button + size.fade + spacing.m) * fit,
            },
            sheet,
          ]}
        >
          <ShowStretch value={show}>{children}</ShowStretch>
        </Animated.View>
      </Animated.ScrollView>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.top,
          {
            height: bar + size.soft * fit,
            experimental_backgroundImage: `linear-gradient(${look.pill} ${String(Math.round((100 * bar) / (bar + size.soft * fit)))}%, ${look.pill}00)`,
          },
          ground,
        ]}
      />
      <View style={styles.top} pointerEvents="box-none">
        <BookBar
          kind="back"
          scrolled={false}
          clear
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/');
          }}
        >
          <QuestionTop
            heading={
              <View style={styles.tag}>
                <PartTag label={name} pill="rgba(255, 255, 255, 0.72)" ink={look.ink} />
              </View>
            }
            tools={tool}
          />
        </BookBar>
      </View>
      {foot === undefined ? null : (
        <View
          pointerEvents="box-none"
          style={[
            styles.foot,
            {
              paddingTop: size.fade * fit,
              paddingHorizontal: pageMargin * fit,
              paddingBottom: bottom + spacing.m * fit,
            },
          ]}
          testID="action-bar"
        >
          <View pointerEvents="none" style={styles.fade} />
          <Button
            label={foot.label}
            time={foot.time}
            detail={foot.detail}
            onPress={foot.onPress}
            testID={foot.testID}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  whole: { flexGrow: 1 },
  // White under the sheet, where an iPhone lets the page spring past its end.
  lower: {
    position: 'absolute',
    start: 0,
    end: 0,
    top: '50%',
    bottom: 0,
    backgroundColor: colours.surface,
  },
  // The contour lines of the app (design/contours.ts), drawn once: the phone halts as it draws them.
  contours: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  picture: { position: 'absolute' },
  tag: { alignItems: 'flex-start' },
  title: { fontSize: 26, lineHeight: 33, fontWeight: '600', letterSpacing: -0.3 },
  sheet: { flexGrow: 1, backgroundColor: colours.surface },
  top: { position: 'absolute', start: 0, end: 0, top: 0 },
  foot: { position: 'absolute', start: 0, end: 0, bottom: 0 },
  fade: {
    ...StyleSheet.absoluteFill,
    experimental_backgroundImage: 'linear-gradient(rgba(255, 255, 255, 0), #ffffff 40%)',
  },
});
