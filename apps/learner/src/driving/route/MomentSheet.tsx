// One moment in its sheet (EP-024), such as the roundabouts: how it went, the
// rule with its provision, the theory, the film and the exercise about it, and
// where they met it. So what happened on the road leads to what one learns from
// it. The page of a drive shows its places there, and that of all drives the
// drives.
import { Fragment, type ReactElement, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { Sheet, sheetGroundOf } from '../../design/Sheet';
import { colours, minTouchSize } from '../../design/tokens';
import { Hairline, WhiteCard } from '../../design/WhiteCard';
import { partColours } from '../../home/parts';

import { Doors } from './Doors';
import { rulesOf, type MomentKind } from './lessons';
import { rowMark } from './MomentRow';
import { RuleLine } from './PlaceSheet';

export function MomentSheet({
  open,
  kind,
  line,
  art,
  title,
  rows,
  more,
  onClose,
}: {
  open: boolean;
  kind: MomentKind;
  /** How it went, in a sentence or two. */
  line: string;
  art: ReactNode;
  /** The name of the card with the rows, and the rows, each with a key. */
  title: string;
  rows: readonly ReactElement[];
  /** The button under the rows that brings all of them, or nothing when they stand there. */
  more?: { readonly label: string; readonly onPress: () => void } | undefined;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t(`driving.met.${kind}`)}
      ground={sheetGroundOf(partColours.drive)}
      line={line}
      art={art}
      quiet={{ label: t('driving.close'), onPress: onClose, testID: 'moment-close' }}
      testID="moment-sheet"
    >
      <View style={{ gap: 16 * fit, marginTop: 14 * fit }}>
        {rulesOf(kind).map(({ words, law, sections }) => (
          <RuleLine key={words} words={t(words)} law={law} sections={sections} />
        ))}
        {kind === 'speed' ? (
          <AppText style={styles.quiet}>{t('driving.moment.margin')}</AppText>
        ) : null}
        <Doors key={kind} kind={kind} onLeave={onClose} />
      </View>
      {rows.length === 0 ? null : (
        <WhiteCard title={title} testID="moment-places">
          {rows.map((row, i) => (
            <Fragment key={row.key}>
              {i === 0 ? null : <Hairline start={rowMark.text} />}
              {row}
            </Fragment>
          ))}
          {more === undefined ? null : (
            <Pressable
              accessibilityRole="button"
              onPress={more.onPress}
              style={({ pressed }) => [
                styles.more,
                { minHeight: minTouchSize * fit },
                pressed && styles.pressed,
              ]}
              testID="moment-all"
            >
              <AppText style={styles.moreText}>{more.label}</AppText>
            </Pressable>
          )}
        </WhiteCard>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  quiet: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  more: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreText: {
    color: partColours.drive.ink,
    fontWeight: '600',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
});
