// The end of a drive (EP-024, WP-128): what the learner and the supervisor said
// beside each other, what the phone saw, one thing to talk about, and how the
// moment stands now. The phone asks whether it saw right and never decides
// anything: a look with the eyes alone is hard to see for a camera, and a
// learner who did look must not be told off for it.
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { BookFooter } from '../book/BookFooter';
import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { Fit, useFit } from '../design/fit';
import { colours, minTouchSize, pageMargin, partSizes } from '../design/tokens';
import { partColours } from '../home/parts';

import { ChainRow } from './ChainRow';
import type { LinkState } from './chapters';
import { DrivePage } from './DrivePage';
import { night } from './night';
import { passOn } from './passes';
import { answerPhone, exampleDrive, useSketch } from './sketch';
import type { Grade } from './stages';
import { StandSymbol } from './StandSymbol';

const look = partColours.drive;
/** What the phone saw on the drive in the replay (chapters.ts), and what is left when the learner says that they did look. */
const saw: readonly LinkState[] = ['done', 'missed', 'missed', 'done'];
const corrected: readonly LinkState[] = ['done', 'waits', 'waits', 'done'];
const looks = saw.slice(0, 3);
const standOfGrade = { alone: 'done', reminded: 'reminded', helped: 'helped' } as const;

export function ResultPage() {
  return (
    <Fit>
      <Result />
    </Fit>
  );
}

function Result() {
  const { t } = useTranslation();
  const router = useRouter();
  const fit = useFit();
  const { last = exampleDrive } = useSketch();
  const pass = passOn(last.moment);
  const agree = last.mine === last.theirs;
  const now = last.now === 'once' || last.now === 'done' ? last.now : 'again';
  return (
    <DrivePage
      after
      foot={
        <BookFooter
          label={t('driving.result.end')}
          onPress={() => {
            router.dismissTo('/driving');
          }}
          testID="end-result"
        />
      }
      testID="result"
    >
      <View style={{ paddingHorizontal: (pageMargin - 4) * fit, gap: 12 * fit }}>
        <View style={{ paddingHorizontal: 4 * fit, marginBottom: 6 * fit }}>
          <AppText accessibilityRole="header" style={styles.title}>
            {t(agree ? 'driving.result.same' : 'driving.result.differ')}
          </AppText>
          <AppText style={styles.muted}>{t(`driving.moments.${last.moment}`)}</AppText>
        </View>
        <View
          style={[styles.white, styles.both, { borderRadius: 24 * fit, paddingVertical: 16 * fit }]}
          testID="both-answers"
        >
          <Said who={t('driving.result.you')} grade={last.mine} />
          <View style={styles.between} />
          <Said who={t('driving.result.them')} grade={last.theirs} />
        </View>
        {pass.replay ? <PhoneSaw right={last.phoneRight} /> : null}
        <View style={[styles.talk, { borderRadius: 24 * fit, padding: 18 * fit, gap: 2 * fit }]}>
          <AppText style={styles.talkTitle}>{t('driving.result.talk')}</AppText>
          <AppText style={styles.ask}>
            {t(agree ? `driving.passes.${last.moment}.talk` : 'driving.result.apart')}
          </AppText>
        </View>
        <View
          style={[
            styles.white,
            styles.now,
            { borderRadius: 24 * fit, padding: 18 * fit, gap: 16 * fit },
          ]}
          testID="stands-now"
        >
          <StandSymbol stand={last.now} size={36} />
          <View style={styles.words}>
            <AppText style={styles.name}>{t(`driving.result.${now}.title`)}</AppText>
            <AppText style={styles.line}>{t(`driving.result.${now}.line`)}</AppText>
          </View>
        </View>
      </View>
    </DrivePage>
  );
}

/** What one of the two said: the symbol of the answer, who it is, and the answer in words. */
function Said({ who, grade }: { who: string; grade: Grade }) {
  const { t } = useTranslation();
  const fit = useFit();
  const answer = t(`driving.answers.${grade}`);
  return (
    <View
      accessible
      accessibilityLabel={`${who}: ${answer}`}
      style={[styles.said, { gap: 8 * fit, paddingHorizontal: 8 * fit }]}
    >
      <StandSymbol stand={standOfGrade[grade]} size={44} />
      <View style={styles.saidWords}>
        <AppText style={styles.line}>{who}</AppText>
        <AppText style={[styles.name, styles.centred]}>{answer}</AppText>
      </View>
    </View>
  );
}

/** What the phone saw, on the night of the replay, and whether the learner agrees. */
function PhoneSaw({ right }: { right: boolean | undefined }) {
  const { t } = useTranslation();
  const fit = useFit();
  const seen = looks.filter((state) => state === 'done').length;
  return (
    <View
      style={[styles.dark, { borderRadius: 24 * fit, padding: 18 * fit, gap: 16 * fit }]}
      testID="phone-saw"
    >
      <View style={{ gap: 2 * fit }}>
        <AppText style={styles.darkTitle}>
          {t('driving.result.phone.title', { seen, all: looks.length })}
        </AppText>
        <AppText style={styles.darkLine}>{t('driving.result.phone.line')}</AppText>
      </View>
      <ChainRow chain={right === false ? corrected : saw} />
      <View style={[styles.answer, { minHeight: (minTouchSize + 36) * fit, gap: 10 * fit }]}>
        {right === undefined ? (
          <>
            <AppText style={styles.darkAsk}>{t('driving.result.phone.ask')}</AppText>
            <View style={[styles.buttons, { gap: 10 * fit }]}>
              {([true, false] as const).map((yes) => (
                <Button
                  key={String(yes)}
                  half
                  variant="soft"
                  label={t(yes ? 'driving.result.phone.yes' : 'driving.result.phone.no')}
                  onPress={() => {
                    answerPhone(yes);
                  }}
                  testID={yes ? 'phone-right' : 'phone-wrong'}
                />
              ))}
            </View>
          </>
        ) : (
          <Animated.View entering={FadeIn.duration(220)}>
            <AppText style={styles.darkAsk} accessibilityLiveRegion="polite">
              {t(right ? 'driving.result.phone.right' : 'driving.result.phone.wrong')}
            </AppText>
          </Animated.View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  muted: {
    color: colours.mutedText,
  },
  white: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px rgba(30, 42, 59, 0.08)',
  },
  both: {
    flexDirection: 'row',
  },
  between: {
    width: 1,
    backgroundColor: colours.divider,
  },
  said: {
    flex: 1,
    alignItems: 'center',
  },
  saidWords: {
    alignItems: 'center',
  },
  centred: {
    textAlign: 'center',
  },
  name: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
  },
  line: {
    color: colours.mutedText,
    fontSize: 15,
    lineHeight: 21,
  },
  dark: {
    backgroundColor: night.ground,
    boxShadow: '0 8px 24px rgba(13, 26, 46, 0.22)',
  },
  darkTitle: {
    color: night.text,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600',
  },
  darkLine: {
    color: night.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  darkAsk: {
    color: night.text,
    fontSize: 16,
    lineHeight: 23,
  },
  answer: {
    justifyContent: 'center',
  },
  buttons: {
    flexDirection: 'row',
  },
  talk: {
    backgroundColor: look.tint,
  },
  talkTitle: {
    color: look.ink,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  ask: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '600',
  },
  now: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  words: {
    flex: 1,
    minWidth: 0,
  },
});
