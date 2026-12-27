// The card on top of S34 (SWR-APP-403): the situation that comes next as a
// picture of its place, its question, and what one sees in it. It never says
// the rule, because the rule is the answer. A press on it does what the button
// at the foot does.
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Lock from 'lucide-react-native/icons/lock';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { colours, minTouchSize } from '../design/tokens';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { HeroGround, heroShape } from '../practice/HeroCard';

import type { NextSituation } from './situationFacts';
import { pictureShape, SituationPicture } from './SituationPicture';

const look = partColours.sim;

export function NextSituationCard({
  next: { kind, situation },
  onPress,
}: {
  next: NextSituation;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const labels = {
    first: t('practice.page.startHere'),
    again: t('signs.page.again'),
    next: t('simulator.page.next'),
    done: t('simulator.page.allSolved'),
    locked: t('simulator.page.next'),
  };
  const locked = kind === 'locked';
  const question =
    situation.task === 'drive' ? t('simulator.driving.question') : t('simulator.question');
  const summary = textIn(situation.summary, language);
  const spoken = `${labels[kind]}: ${question} ${summary.text}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={locked ? t('access.lockedWholeWay', { name: spoken }) : spoken}
      onPress={onPress}
      style={[styles.card, heroShape(look, fit)]}
      testID="next-situation-card"
    >
      {({ pressed }) => (
        <>
          <HeroGround look={look} />
          <PressGround pressed={pressed} start={0} end={0} radius={24} onTint />
          <SituationPicture
            situation={situation}
            style={styles.picture}
            testID={`next-situation-${situation.id}`}
          />
          {locked ? (
            <View
              style={[
                styles.lock,
                {
                  top: 12 * fit,
                  end: 12 * fit,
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
          <View
            style={{ paddingHorizontal: 16 * fit, paddingTop: 13 * fit, paddingBottom: 17 * fit }}
          >
            <AppText style={styles.label}>{labels[kind]}</AppText>
            <AppText style={[styles.title, { marginTop: 2 * fit }]}>{question}</AppText>
            <ContentText language={summary.language} style={[styles.line, { marginTop: 3 * fit }]}>
              {summary.text}
            </ContentText>
          </View>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: minTouchSize,
    overflow: 'hidden',
  },
  picture: {
    aspectRatio: pictureShape,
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
});
