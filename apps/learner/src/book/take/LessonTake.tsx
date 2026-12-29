// S40 A lesson as one soft take (D-242): the picture fills the upper part of the phone
// and the camera goes to what the words are about, one thing at a time. A finger draws
// the next words, or the button does, and the last step has the way to the check.
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import { StatusBar } from 'expo-status-bar';
import type { Provision } from '@teoriproffs/content-schema';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../../design/AppText';
import { Button } from '../../design/Button';
import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { minTouchSize, pageMargin, spacing } from '../../design/tokens';
import { useLanguage } from '../../i18n/LanguageProvider';
import { BookBar } from '../BookBar';
import { footRoom } from '../BookFooter';
import { SourceLine } from '../SourceLine';

import { partsOf, type Beat } from './deck';
import { LampWall } from './LampWall';
import { firstScene, isNight, sceneTo } from './scene';
import type { Take } from './take';
import { day, night } from './takeColours';
import { TakeLine } from './TakeLine';
import { Dark, TakeStage, useClock } from './TakeStage';
import { TakeWords } from './TakeWords';

/** How much of the phone the picture has, and the room that the words under it need, in dp. */
const share = { most: 0.55, least: 0.3 } as const;
const wordsRoom = 244;
/** How long the picture of a row stays before the next one takes its turn, in milliseconds. */
const turnsAfter = 1900;
/** How much of a page's way its words go, while they come and go. */
const slides = 0.42;

export function LessonTake({
  take,
  beats,
  chapter,
  provisions,
  quiet,
  onOpenProvision,
  onCheck,
}: {
  take: Take;
  beats: readonly Beat[];
  /** The chapter of the lesson, over its title. */
  chapter: string | undefined;
  provisions: readonly Provision[];
  /** How long the check is. */
  quiet: string;
  onOpenProvision: (id: string) => void;
  onCheck: () => void;
}) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const fit = useFit();
  const still = useReducedMotion();
  const pager = useRef<ScrollViewInstance>(null);
  const [scene, setScene] = useState(() => firstScene(take));
  const [held, setHeld] = useState(false);
  const { step, turn } = scene;
  useClock(scene, still);
  const beat = beats[step];
  const last = beats.length - 1;
  const look = isNight(take, step) ? night : day;

  const [across] = useState(() => new Animated.Value(0));
  const [draws] = useState(() =>
    Animated.event([{ nativeEvent: { contentOffset: { x: across } } }], { useNativeDriver: true }),
  );
  const show = (to: number) => {
    if (to === step || to < 0 || to > last) return;
    setHeld(false);
    setScene(sceneTo(take, scene, to));
  };
  const go = (to: number) => {
    show(to);
    pager.current?.scrollTo({ x: to * width, animated: !still });
  };
  /** A finger has drawn the words: the picture follows as soon as the next ones have most of the page. */
  const drawn = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    show(Math.round(nativeEvent.contentOffset.x / width));
  };

  // The pictures of the rows take turns until the learner chooses one.
  const turns = take.shots[step]?.turns?.length ?? 0;
  useEffect(() => {
    if (turns === 0 || held) return undefined;
    const next = setTimeout(() => {
      setScene((now) => sceneTo(take, now, now.step, (now.turn + 1) % turns));
    }, turnsAfter);
    return () => {
      clearTimeout(next);
    };
  }, [turns, held, take, scene]);

  const room = footRoom(insets.bottom, fit);
  const foot = room.paddingTop + minTouchSize * fit + room.paddingBottom;
  const stage = Math.round(
    Math.min(
      width * 1.2,
      Math.max(
        share.least * height,
        Math.min(share.most * height, height - foot - wordsRoom * fit * fontScale),
      ),
    ),
  );
  const parts = partsOf(beats);
  const place = beats.slice(0, step + 1).filter(({ part }) => part === beat?.part).length;
  /** What opens each part, by the part. */
  const heads = beats.flatMap((each) =>
    each.kind === 'opens' || each.kind === 'names' ? [each.title] : [],
  );
  const title = beats[0]?.kind === 'cover' ? beats[0].title.text : undefined;
  const top = insets.top + (minTouchSize + spacing.s) * fit;

  return (
    <View style={[styles.screen, { direction }]} testID="lesson">
      <StatusBar style={look === night ? 'light' : 'dark'} />
      <Dark take={take} scene={scene} />
      <TakeStage take={take} scene={scene} width={width} height={stage} head={top} />
      <Animated.ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={draws}
        scrollEventThrottle={16}
        onScrollEndDrag={drawn}
        onMomentumScrollEnd={drawn}
        overScrollMode="never"
        style={styles.fills}
        testID="take-pages"
      >
        {beats.map((each, i) => {
          const from = (i - 1) * width;
          const words = {
            opacity: across.interpolate({
              inputRange: [from + width * 0.35, i * width, (i + 0.65) * width],
              outputRange: [0, 1, 0],
              extrapolate: 'clamp',
            }),
            transform: [
              {
                translateX: across.interpolate({
                  inputRange: [from, i * width, (i + 1) * width],
                  outputRange: [-(1 - slides) * width, 0, (1 - slides) * width],
                  extrapolate: 'clamp',
                }),
              },
            ],
          };
          const isNow = i === step;
          const itsLook = isNight(take, i) ? night : day;
          const whole = each.kind === 'names' || each.kind === 'remember';
          return (
            <View
              // A lesson's steps never change places.
              key={i}
              style={{ width, height }}
              accessibilityElementsHidden={!isNow}
              importantForAccessibility={isNow ? 'auto' : 'no-hide-descendants'}
              testID={isNow ? 'take-step' : undefined}
            >
              {Math.abs(i - step) > 1 ? null : (
                <Animated.View
                  style={[
                    styles.words,
                    { top: whole ? top : stage, bottom: foot, direction },
                    words,
                  ]}
                >
                  <ScrollView
                    bounces={false}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                      paddingHorizontal: (pageMargin + 4) * fit,
                      paddingTop: whole ? 8 * fit : 0,
                      paddingBottom: 6 * fit,
                    }}
                  >
                    {each.kind === 'names' ? (
                      <>
                        <ContentText
                          language={each.title.language}
                          accessibilityRole="header"
                          style={[styles.wall, { color: itsLook.title, marginBottom: 18 * fit }]}
                        >
                          {each.title.text}
                        </ContentText>
                        <LampWall
                          lamps={take.shots[i]?.lamps ?? []}
                          names={each.names}
                          isNow={isNow}
                        />
                        <ContentText
                          language={each.text.language}
                          style={[styles.under, { color: itsLook.text, marginTop: 18 * fit }]}
                        >
                          {each.text.text}
                        </ContentText>
                        <SourceLine
                          sources={each.sources}
                          provisions={provisions}
                          onOpen={onOpenProvision}
                          advice={each.advice}
                          ink={itsLook.ink}
                          quiet={itsLook.quiet}
                        />
                      </>
                    ) : (
                      <TakeWords
                        beat={each}
                        over={
                          each.kind === 'cover'
                            ? chapter
                            : each.kind === 'opens'
                              ? title
                              : heads[each.part]?.text
                        }
                        parts={heads}
                        isNow={isNow}
                        look={itsLook}
                        light={take.shots[i]?.light}
                        turn={isNow ? turn : 0}
                        onTurn={(to) => {
                          setHeld(true);
                          setScene(sceneTo(take, scene, step, to));
                        }}
                        take={take}
                        rounds={take.shots[i]?.rounds}
                        provisions={provisions}
                        onOpenProvision={onOpenProvision}
                      />
                    )}
                  </ScrollView>
                </Animated.View>
              )}
            </View>
          );
        })}
      </Animated.ScrollView>
      <View style={styles.bar} pointerEvents="box-none">
        <BookBar kind="back" scrolled={false} clear tone={look === night ? 'dark' : 'light'}>
          <TakeLine
            parts={parts}
            part={beat?.part ?? -1}
            place={place}
            step={step}
            steps={beats.length}
            look={look}
          />
        </BookBar>
      </View>
      <View style={[styles.foot, room]} testID="action-bar">
        {step === last ? (
          <AppText style={[styles.quiet, { color: look.quiet, marginBottom: spacing.s * fit }]}>
            {quiet}
          </AppText>
        ) : null}
        <View style={[styles.ways, { gap: 10 * fit }]}>
          {step === 0 ? null : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('exam.previous')}
              onPress={() => {
                go(step - 1);
              }}
              style={({ pressed }) => [
                styles.back,
                {
                  width: (minTouchSize + 2) * fit,
                  height: (minTouchSize + 2) * fit,
                  borderRadius: ((minTouchSize + 2) / 2) * fit,
                  backgroundColor: look === night ? 'rgba(255, 255, 255, 0.13)' : '#ffffff',
                },
                pressed && styles.pressed,
              ]}
              testID="take-back"
            >
              <Icon icon={ArrowLeft} directional colour={look.title} />
            </Pressable>
          )}
          <View style={styles.next}>
            <Button
              label={
                step === last ? t('book.takeCheck') : t(step === 0 ? 'book.begin' : 'book.next')
              }
              variant={look === night ? 'white' : 'primary'}
              onPress={() => {
                if (step === last) onCheck();
                else go(step + 1);
              }}
              testID={step === last ? 'lesson-check' : 'take-next'}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: day.ground,
  },
  fills: {
    ...StyleSheet.absoluteFill,
    // The steps go from left to right. Their words have the direction of their language.
    direction: 'ltr',
  },
  words: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  wall: {
    fontSize: 26,
    lineHeight: 33,
    fontWeight: '600',
    textAlign: 'center',
  },
  under: {
    fontSize: 16,
    lineHeight: 24,
  },
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  foot: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  ways: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  back: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    transform: [{ scale: 0.93 }],
  },
  next: {
    flex: 1,
  },
  quiet: {
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
  },
});
