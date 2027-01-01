// What stands under the world in front on Simulator (S34, WP-258): the name of
// its exercise, how far the learner has come with it, and the ways to what
// belongs to it: its lesson, its sign and the questions about it. That of
// the next world comes as it comes forward, and the phone does that by itself.
import type { InstalledRelease } from '@teoriproffs/local-store';
import { memo, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, View } from 'react-native';

import { useAccess, useOffer } from '../../access/useAccess';
import { AppText } from '../../design/AppText';
import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import { colours, pageMargin } from '../../design/tokens';
import { partColours } from '../../home/parts';
import { textIn } from '../../i18n/contentText';
import { useLanguage } from '../../i18n/LanguageProvider';
import type { InFrontWays } from '../../part/inFrontWays';
import type { InFrontValues } from '../../part/useInFront';
import { relatedToExercise, type Related } from '../../related/related';
import { RelatedRow, type RelatedWay } from '../../related/RelatedRow';
import { useStore } from '../../store/StoreProvider';
import type { ExerciseGroup } from '../situationFacts';
import { useSpokenExercise } from '../spokenExercise';

import type { WorldLayout } from './worldLayout';

const look = partColours.sim;

interface WorldWordsProps {
  release: InstalledRelease;
  group: ExerciseGroup;
  /** Its place in the row, and whether it is in front. */
  index: number;
  inFront: boolean;
  values: InFrontValues;
  ways: InFrontWays;
  layout: Pick<WorldLayout, 'words' | 'relatedFrom' | 'card'>;
  /** The ways to what belongs to it (useRelated). */
  waysOf: (related: Related) => RelatedWay[];
}

export const WorldWords = memo(function WorldWords({
  release,
  group,
  index,
  inFront,
  values: { at, words, all },
  ways,
  layout,
  waysOf,
}: WorldWordsProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const db = useStore();
  const [access, offer] = [useAccess(), useOffer()];
  const spokenExercise = useSpokenExercise();
  const { situations } = group;
  const related = useMemo(
    () => relatedToExercise(situations, db, release, { access, offer }),
    [situations, db, release, access, offer],
  );
  const name = textIn(group.exercise.name, language);
  return (
    <Animated.View
      pointerEvents={inFront ? 'box-none' : 'none'}
      accessibilityElementsHidden={!inFront}
      importantForAccessibility={inFront ? 'auto' : 'no-hide-descendants'}
      style={[
        StyleSheet.absoluteFill,
        {
          opacity: Animated.multiply(
            Animated.multiply(Animated.subtract(index, at).interpolate(ways.words), words),
            all,
          ),
        },
      ]}
    >
      <View
        pointerEvents="none"
        style={[styles.words, { height: layout.words, paddingHorizontal: pageMargin * fit }]}
      >
        <ContentText
          language={name.language}
          accessibilityRole="header"
          accessibilityLabel={spokenExercise(group)}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          style={styles.name}
          testID={inFront ? 'exercise-name' : undefined}
        >
          {name.text}
        </ContentText>
        <AppText style={styles.line} testID={inFront ? 'exercise-line' : undefined}>
          {group.open
            ? t('simulator.stage.ofAll', { solved: group.counts.solved, total: situations.length })
            : t('simulator.stage.locked')}
        </AppText>
      </View>
      <View pointerEvents="box-none" style={{ paddingTop: layout.relatedFrom }}>
        <RelatedRow ways={waysOf(related)} look={look} height={layout.card} />
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  words: { alignItems: 'center' },
  name: {
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '600',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  line: { color: colours.mutedText, fontSize: 16, lineHeight: 23, textAlign: 'center' },
});
