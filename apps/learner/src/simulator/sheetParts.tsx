// What the sheets under a scene share (S36): their title with its mark, the
// provisions that an answer rests on, and the buttons at their foot.
import type { Provision, SourceReference } from '@teoriproffs/content-schema';
import Scale from 'lucide-react-native/icons/scale';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { HelpMark, RightMark, WrongMark } from '../design/AnswerMarks';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { colours, minTouchSize, partSizes } from '../design/tokens';
import { partColours } from '../home/parts';
import { provisionOf } from '../practice/legalBasis';

import { sectionsText } from './situationWords';

const marks = { right: RightMark, help: HelpMark, wrong: WrongMark };
const inks = { right: colours.correct, help: '#92400e', wrong: colours.incorrect };

/** The title, with the mark and the colour of an answer that was right or wrong or needed help, and the place in the round. */
export function Head({
  title,
  mark,
  place,
}: {
  title: string;
  mark?: keyof typeof marks | undefined;
  place?: string;
}) {
  const fit = useFit();
  const Mark = mark === undefined ? undefined : marks[mark];
  return (
    <View style={[styles.head, { gap: 10 * fit }]}>
      {Mark === undefined ? null : <Mark />}
      <AppText
        accessibilityRole="header"
        style={[styles.title, mark !== undefined && { color: inks[mark] }]}
      >
        {title}
      </AppText>
      {place === undefined ? null : (
        <AppText style={styles.place} testID="round-place">
          {place}
        </AppText>
      )}
    </View>
  );
}

/** What the answer rests on (SWR-APP-369): the statute and its sections, which open their wording. */
export function Law({
  sources,
  provisions,
  onOpen,
}: {
  sources: readonly SourceReference[];
  provisions: readonly Provision[];
  onOpen: (sources: readonly SourceReference[]) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const [first] = sources;
  if (first === undefined) return null;
  const { ink } = partColours.sim;
  const sections = sectionsText(
    sources.map(({ section }) => section),
    t('simulator.and'),
  );
  const opens = sources.some((source) => provisionOf(provisions, source) !== undefined);
  const place = {
    minWidth: minTouchSize * fit,
    minHeight: minTouchSize * fit,
    marginTop: 10 * fit,
    gap: 10 * fit,
  };
  const content = (
    <>
      <Icon icon={Scale} colour={ink} size={18} />
      <View style={styles.lawTexts}>
        <AppText style={styles.statute}>{first.name}</AppText>
        <AppText style={[styles.sections, { color: ink }]}>{sections}</AppText>
      </View>
    </>
  );
  if (!opens) {
    return (
      <View accessible style={[styles.law, place]} testID="law">
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${first.name} ${sections}`}
      accessibilityHint={t('practice.openProvision')}
      onPress={() => {
        onOpen(sources);
      }}
      style={[styles.law, place]}
      testID="law"
    >
      {({ pressed }) => (
        <>
          <PressGround pressed={pressed} start={-10} end={-14} top={0} bottom={0} onTint />
          {content}
        </>
      )}
    </Pressable>
  );
}

/** The foot of the sheet: its button, or two beside each other. */
export function Buttons({ children, row = false }: { children: ReactNode; row?: boolean }) {
  const fit = useFit();
  return (
    <View style={[row && styles.row, { marginTop: 14 * fit, gap: 10 * fit }]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flexShrink: 1,
    fontSize: 20,
    lineHeight: 27,
    fontWeight: '600',
  },
  place: {
    marginStart: 'auto',
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  law: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  lawTexts: {
    flexShrink: 1,
  },
  statute: {
    color: colours.mutedText,
    fontSize: partSizes.source,
    lineHeight: 18,
  },
  sections: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
  },
});
