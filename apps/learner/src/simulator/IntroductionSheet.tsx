// The sheet under the film of an introduction (S36): what each step is, with
// the provision that it rests on, the way past it and from step to step, and
// after the last one the way to try it (SWR-APP-458, SWR-APP-460, SWR-APP-463).
// The words of the steps lie beside each other and turn as the signs of a group
// do in their sheet (S47), and what stands beside them keeps its place.
import type { Provision, SourceReference } from '@teoriproffs/content-schema';
import type { LucideIcon } from 'lucide-react-native';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AppText } from '../design/AppText';
import { Aside, skipped } from '../design/Aside';
import { Button } from '../design/Button';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { secondHalf, toPage } from '../design/pageMotion';
import { Pressable } from '../design/Pressable';
import { colours, minTouchSize } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';

import { Buttons, Head, Law } from './sheetParts';

/** The room beside a title for the way past the introduction, and the gap between the arrows, in dp. */
const sizes = { skip: 104, arrows: 10 };
/** How far beyond the first page and the last one a finger can pull, in pages, and how far or how fast it has to go to turn one. */
const swipe = { give: 0.12, far: 0.28, fast: 1.4 };

interface Words {
  readonly title: string;
  readonly text: string;
}

export function IntroductionSheet({
  steps,
  end,
  at,
  again,
  provisions,
  onLaw,
  onSkip,
  onGo,
  onAgain,
}: {
  steps: readonly (Words & { readonly sources: readonly SourceReference[] })[];
  /** What it says after the last step. */
  end: Words;
  /** The step that shows, counted from 0. After the last one comes the end. */
  at: number;
  /** How many times the learner has begun it once more. */
  again: number;
  provisions: readonly Provision[];
  onLaw: (sources: readonly SourceReference[]) => void;
  /** Goes past it, or on from its end, to the learner's own try. */
  onSkip: () => void;
  onGo: (to: number) => void;
  onAgain: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const reduceMotion = useReducedMotion();
  const { width } = useWindowDimensions();
  const { direction } = useLanguage();
  const last = steps.length;
  const over = at === last;
  // When it begins once more, its first step follows its end as any other step follows the one before.
  const first = again * (last + 1);
  const endAt = over || again === 0 ? first + last : first - 1;
  const place = useSharedValue(first + at);
  const from = useSharedValue(first + at);
  useEffect(() => {
    place.set(toPage(first + at, reduceMotion));
  }, [first, at, place, reduceMotion]);

  // The next step lies after this one in the direction of reading.
  const pagesPerDp = (direction === 'rtl' ? 1 : -1) / width;
  function settle(to: number) {
    if (to < 0 || to === at) place.set(toPage(first + at, reduceMotion));
    else onGo(to);
  }
  const pan = usePanGesture({
    enabled: !over && !reduceMotion,
    activeOffsetX: [-12, 12],
    failOffsetY: [-12, 12],
    onActivate: () => {
      'worklet';
      from.set(place.get());
    },
    onUpdate: (event) => {
      'worklet';
      place.set(Math.max(first - swipe.give, from.get() + event.translationX * pagesPerDp));
    },
    onDeactivate: (event) => {
      'worklet';
      const moved = place.get() - first - at;
      const speed = event.velocityX * pagesPerDp;
      const turns = Math.abs(moved) > swipe.far || Math.abs(speed) > swipe.fast;
      scheduleOnRN(settle, turns ? at + Math.sign(moved) : at);
    },
  });

  // What stands beside the words of the steps gives way to the buttons at the end.
  const beside = useAnimatedStyle(() => ({
    opacity: secondHalf(Math.min(1, Math.abs(place.get() - endAt))),
  }));
  const still = [!over ? null : styles.untouched, beside];
  const page = (key: string, index: number, shown: boolean, content: ReactNode) => (
    <View key={key} style={styles.page}>
      <Aside move={place} at={index} shown={shown} inFlow>
        {content}
      </Aside>
    </View>
  );
  return (
    <GestureDetector gesture={pan}>
      <View>
        <View style={styles.pages}>
          {steps.map(({ title, text, sources }, index) =>
            page(
              title,
              first + index,
              index === at,
              <>
                <View style={{ paddingEnd: sizes.skip * fit }}>
                  <Head title={title} />
                </View>
                <Said text={text} />
                <View style={{ marginTop: 4 * fit, paddingEnd: arrowsWidth(fit) }}>
                  <Law sources={sources} provisions={provisions} onOpen={onLaw} />
                </View>
              </>,
            ),
          )}
          {page(
            'end',
            endAt,
            over,
            <>
              <Head title={end.title} />
              <Said text={end.text} />
              <Buttons row>
                <Button
                  half
                  variant="soft"
                  label={t('simulator.again')}
                  onPress={onAgain}
                  testID="introduction-again"
                />
                <Button
                  half
                  label={t('simulator.introduction.tryIt')}
                  onPress={onSkip}
                  testID="introduction-try"
                />
              </Buttons>
            </>,
          )}
        </View>
        <Animated.View {...skipped(!over)} style={[styles.skip, still]}>
          <Pressable
            accessibilityRole="button"
            onPress={onSkip}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            testID="skip-introduction"
          >
            <AppText style={styles.skipText}>{t('simulator.introduction.skip')}</AppText>
          </Pressable>
        </Animated.View>
        <Animated.View
          {...skipped(!over)}
          style={[styles.arrows, { gap: sizes.arrows * fit }, still]}
        >
          <Arrow
            icon={ChevronLeft}
            label={t('simulator.introduction.back')}
            disabled={at === 0}
            onPress={() => {
              onGo(at - 1);
            }}
            testID="step-back"
          />
          <Arrow
            icon={ChevronRight}
            label={t('simulator.introduction.forward')}
            onPress={() => {
              onGo(at + 1);
            }}
            testID="step-forward"
          />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const arrowsWidth = (fit: number): number => (2 * minTouchSize + 2 * sizes.arrows) * fit;

/** The sentence under the title of a page. */
function Said({ text }: { text: string }) {
  const fit = useFit();
  return <AppText style={[styles.text, { marginTop: 5 * fit }]}>{text}</AppText>;
}

/** A round button to the step before or after. */
function Arrow({
  icon,
  label,
  disabled = false,
  onPress,
  testID,
}: {
  icon: LucideIcon;
  label: string;
  disabled?: boolean;
  onPress: () => void;
  testID: string;
}) {
  const fit = useFit();
  const size = minTouchSize * fit;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.arrow,
        { width: size, height: size, borderRadius: size / 2 },
        pressed && styles.pressed,
        disabled && styles.off,
      ]}
      testID={testID}
    >
      <Icon icon={icon} directional colour={colours.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // The pages lie over each other in one row, so that the highest gives the sheet its height.
  pages: {
    flexDirection: 'row',
  },
  page: {
    width: '100%',
    marginEnd: '-100%',
    pointerEvents: 'box-none',
  },
  text: {
    fontSize: 16,
    lineHeight: 23,
  },
  skip: {
    position: 'absolute',
    top: 2,
    end: 0,
  },
  skipText: {
    color: colours.accent,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  },
  arrows: {
    position: 'absolute',
    bottom: 0,
    end: 0,
    flexDirection: 'row',
  },
  arrow: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eef2f7',
  },
  pressed: {
    backgroundColor: colours.selected,
  },
  off: {
    opacity: 0.4,
  },
  untouched: {
    pointerEvents: 'none',
  },
});
