// After a drive (EP-024, WP-128): how it went, as each of the two says it. The
// learner answers first, before the replay, and the supervisor then answers
// without seeing it. Where the two see it differently, they have something to
// talk about (ResultPage).
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { BookFooter } from '../book/BookFooter';
import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours, minTouchSize, pageMargin, partSizes } from '../design/tokens';
import { partColours } from '../home/parts';
import { pictureShape } from '../simulator/SituationPicture';

import { DrivePage } from './DrivePage';
import { endDrive, nextPass, useSketch } from './sketch';
import { grades, type Grade } from './stages';
import { StandSymbol } from './StandSymbol';

/** How wide the small world of the moment is, in dp. */
const world = 190;
/** The answers from alone to with help, as the symbols fill. */
const choices = [...grades].reverse();
const standOfGrade = { alone: 'done', reminded: 'reminded', helped: 'helped' } as const;

export function AnswersPage() {
  return (
    <Fit>
      <Answers />
    </Fit>
  );
}

function Answers() {
  const { t } = useTranslation();
  const router = useRouter();
  const fit = useFit();
  // The answers change what comes next, and this drive stays the one that they are about.
  const [pass] = useState(nextPass(useSketch()));
  const [mine, setMine] = useState<Grade>();
  const [chosen, setChosen] = useState<Grade>();
  const who = mine === undefined ? 'mine' : 'theirs';

  function next() {
    if (chosen === undefined) return;
    if (mine === undefined) {
      setMine(chosen);
      setChosen(undefined);
      return;
    }
    endDrive(mine, chosen);
    if (pass.replay) router.replace({ pathname: '/driving/replay', params: { after: 'drive' } });
    else router.replace('/driving/result');
  }

  return (
    <DrivePage
      after
      foot={
        <BookFooter
          label={
            who === 'mine'
              ? t('driving.answers.mine.next')
              : t(pass.replay ? 'driving.answers.theirs.turn' : 'driving.answers.theirs.next')
          }
          disabled={chosen === undefined}
          onPress={next}
          testID="answer"
        />
      }
      testID="answers"
    >
      <Animated.View
        key={who}
        entering={FadeIn.duration(220)}
        style={{ paddingHorizontal: pageMargin * fit }}
      >
        <Image
          source={pass.picture}
          resizeMode="contain"
          fadeDuration={0}
          accessibilityIgnoresInvertColors
          accessible={false}
          style={[styles.world, { width: world * fit, height: (world / pictureShape) * fit }]}
        />
        <AppText style={styles.who}>{t(`driving.answers.who.${who}`)}</AppText>
        <AppText accessibilityRole="header" style={styles.title}>
          {t(`driving.answers.${who}.title`)}
        </AppText>
        <AppText style={styles.muted}>{t(`driving.moments.${pass.moment}`)}</AppText>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t(`driving.answers.${who}.title`)}
          style={{ gap: 12 * fit, marginTop: 18 * fit }}
        >
          {choices.map((grade) => {
            const on = grade === chosen;
            const [name, line] = [
              t(`driving.answers.${grade}`),
              t(`driving.answers.${who}.${grade}`),
            ];
            return (
              <Pressable
                key={grade}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`${name}. ${line}`}
                onPress={() => {
                  setChosen(grade);
                }}
                style={({ pressed }) => [
                  styles.choice,
                  {
                    minHeight: (minTouchSize + 30) * fit,
                    borderRadius: 22 * fit,
                    paddingHorizontal: 18 * fit,
                    gap: 16 * fit,
                  },
                  on && styles.on,
                  pressed && !on && styles.pressed,
                ]}
                testID={`grade-${grade}`}
              >
                <StandSymbol stand={standOfGrade[grade]} size={36} />
                <View style={styles.words}>
                  <AppText style={styles.name}>{name}</AppText>
                  <AppText style={styles.line}>{line}</AppText>
                </View>
              </Pressable>
            );
          })}
        </View>
        <AppText style={[styles.line, styles.quiet, { marginTop: 14 * fit }]}>
          {t(`driving.answers.${who}.line`)}
        </AppText>
      </Animated.View>
    </DrivePage>
  );
}

const styles = StyleSheet.create({
  world: {
    alignSelf: 'center',
  },
  who: {
    color: partColours.drive.ink,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  muted: {
    color: colours.mutedText,
  },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.surface,
    borderWidth: 2,
    borderColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 6px 18px rgba(30, 42, 59, 0.07)',
  },
  on: {
    borderColor: partColours.drive.line,
    backgroundColor: partColours.drive.tint,
  },
  pressed: {
    backgroundColor: colours.pressed,
    borderColor: colours.pressed,
  },
  words: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '600',
  },
  line: {
    color: colours.mutedText,
    fontSize: 15,
    lineHeight: 21,
  },
  quiet: {
    textAlign: 'center',
  },
});
