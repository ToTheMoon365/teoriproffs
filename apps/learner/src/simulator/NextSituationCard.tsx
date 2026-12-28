// The exercise of the next situation on the road of S34 (SWR-APP-403, C83): a
// card with the world of the situation, which stands out over its edge, then
// the question, what one sees in it, and how far the learner has come in the
// exercise. It never says the rule, because the rule is the answer. A press on
// it does what the button at the foot does.
import Lock from 'lucide-react-native/icons/lock';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { colours, minTouchSize, pageMargin } from '../design/tokens';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { HeroGround, heroShape } from '../practice/HeroCard';

import { FilmTool } from './FilmTool';
import { RiskMark } from './RiskMark';
import { SituationDots } from './SituationDots';
import type { ExerciseGroup, NextSituation } from './situationFacts';
import { asks } from './situationWords';
import { pictureShape, SituationPicture, worldIn } from './SituationPicture';
import { useSpokenRisk } from './spokenExercise';

const look = partColours.sim;

/** The room for the car over the world, how wide the world is, and how much of it stands over the card, in dp and of 1. */
export const cardSizes = { over: 58, wide: 292, out: 0.4 } as const;

/** How long the world takes to rise and sink once, in milliseconds. */
const breath = 5_200;

export function NextSituationCard({
  next: { kind, situation },
  group: { exercise, film, counts, risk },
  onPress,
  onFilm,
}: {
  next: NextSituation;
  group: ExerciseGroup;
  onPress: () => void;
  onFilm: () => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const still = useReducedMotion();
  const labels = {
    first: t('practice.page.startHere'),
    again: t('signs.page.again'),
    next: t('simulator.page.next'),
    done: t('simulator.page.allSolved'),
    locked: t('simulator.page.next'),
  };
  const locked = kind === 'locked';
  const question =
    situation.task === 'order' ? asks(t, situation).question : t('simulator.driving.question');
  const summary = textIn(situation.summary, language);
  const name = textIn(exercise.name, language);
  const spokenRisk = useSpokenRisk();
  const danger = risk === undefined ? '' : ` ${spokenRisk(risk, true)}.`;
  const spoken = `${labels[kind]}: ${question} ${summary.text}${danger}`;

  // The world floats: it rises and sinks a few times as the page opens, and then rests.
  const rises = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    rises.set(
      withRepeat(
        withTiming(1, { duration: breath / 2, easing: Easing.inOut(Easing.sin) }),
        8,
        true,
      ),
    );
  }, [still, rises]);
  const floats = useAnimatedStyle(() => ({ transform: [{ translateY: rises.get() * -7 }] }));

  const wide = cardSizes.wide * fit;
  const high = wide / pictureShape;
  const out = high * cardSizes.out;
  return (
    <View
      style={{ paddingTop: cardSizes.over * fit + out, paddingHorizontal: (pageMargin - 4) * fit }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={locked ? t('access.lockedWholeWay', { name: spoken }) : spoken}
        onPress={onPress}
        style={[
          styles.card,
          heroShape(look, fit),
          styles.first,
          { paddingTop: high * worldIn.bottom - out + 12 * fit },
        ]}
        testID="next-situation-card"
      >
        {({ pressed }) => (
          <>
            <View style={[styles.ground, { borderRadius: 24 * fit }]}>
              <HeroGround look={look} />
            </View>
            <PressGround pressed={pressed} start={0} end={0} radius={24} onTint />
            <Animated.View style={[styles.world, { top: -out }, floats]}>
              <SituationPicture
                situation={situation}
                locked={locked}
                style={{ width: wide }}
                testID={`next-situation-${situation.id}`}
              />
              {risk === undefined ? null : <RiskMark grade={risk} testID="next-situation-risk" />}
            </Animated.View>
            {locked ? (
              <View
                style={[
                  styles.lock,
                  {
                    top: 14 * fit,
                    end: 14 * fit,
                    width: 38 * fit,
                    height: 38 * fit,
                    borderRadius: 19 * fit,
                  },
                ]}
                testID="next-situation-lock"
              >
                <Icon icon={Lock} colour={colours.surface} size={18} strokeWidth={2.2} />
              </View>
            ) : null}
            <View style={{ paddingHorizontal: 18 * fit, paddingBottom: 18 * fit }}>
              <AppText style={styles.label}>{labels[kind]}</AppText>
              <AppText style={[styles.title, { marginTop: 2 * fit }]}>{question}</AppText>
              <ContentText
                language={summary.language}
                style={[styles.line, { marginTop: 3 * fit }]}
              >
                {summary.text}
              </ContentText>
              <View
                style={[
                  styles.foot,
                  {
                    minHeight: 36 * fit,
                    marginTop: 14 * fit,
                    // The way to the film stands beside it.
                    paddingEnd: film ? 156 * fit : 0,
                  },
                ]}
              >
                <ContentText language={name.language} style={styles.name}>
                  {name.text}
                </ContentText>
                <View style={{ marginTop: 5 * fit }}>
                  <SituationDots counts={counts} testID={`exercise-${exercise.id}-dots`} />
                </View>
              </View>
            </View>
          </>
        )}
      </Pressable>
      {film ? (
        <View style={[styles.film, { bottom: 18 * fit, end: (pageMargin - 4 + 16) * fit }]}>
          <FilmTool name={name.text} words onPress={onFilm} testID={`film-${exercise.id}`} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: minTouchSize,
  },
  first: {
    marginTop: 0,
  },
  ground: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  world: {
    position: 'absolute',
    alignSelf: 'center',
  },
  lock: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: look.ink,
    boxShadow: '0 2px 10px rgba(16, 22, 32, 0.22)',
  },
  label: {
    color: look.ink,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
  },
  line: {
    fontSize: 15,
    lineHeight: 22,
  },
  foot: {
    justifyContent: 'center',
  },
  name: {
    color: look.ink,
    fontSize: 14,
    lineHeight: 20,
  },
  film: {
    position: 'absolute',
  },
});
