// What stands under the drive in front on the door of Övningskörning (S35,
// WP-258): when it was and how far, and the row that opens it, which says what
// there is to practise. Before the first drive the example stands there, which
// nobody drove. The words of the next drive come as it comes forward.
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, View } from 'react-native';

import { AppText } from '../../../design/AppText';
import { useFit } from '../../../design/fit';
import { colours, pageMargin } from '../../../design/tokens';
import { partColours } from '../../../home/parts';
import type { InFrontWays } from '../../../part/inFrontWays';
import { SoftRow } from '../../../part/SoftRow';
import type { InFrontValues } from '../../../part/useInFront';
import { exampleDrive } from '../results';

import { rowHigh, type DriveLayout } from './driveLayout';
import type { DriveToSee } from './drivesToSee';
import { useWent, Went } from './Went';

interface DriveWordsProps {
  drive: DriveToSee;
  /** Its place in the row, and whether it is in front. */
  index: number;
  inFront: boolean;
  values: InFrontValues;
  ways: InFrontWays;
  layout: Pick<DriveLayout, 'words' | 'rowFrom'>;
  onOpen: () => void;
}

export const DriveWords = memo(function DriveWords({
  drive: { id, name, line, result, reads },
  index,
  inFront,
  values: { at, words, all },
  ways,
  layout,
  onOpen,
}: DriveWordsProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const wentOf = useWent();
  const went = wentOf(result, reads);
  const isExample = id === exampleDrive;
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
        {isExample ? (
          <AppText style={styles.first}>{t('driving.drives.firstLine')}</AppText>
        ) : (
          <>
            <AppText
              accessibilityRole="header"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={styles.name}
            >
              {name}
            </AppText>
            <AppText numberOfLines={1} style={styles.line}>
              {line}
            </AppText>
          </>
        )}
      </View>
      <View
        pointerEvents="box-none"
        style={{ paddingTop: layout.rowFrom, paddingHorizontal: pageMargin * fit }}
      >
        <SoftRow
          look={partColours.drive}
          art={<Went result={result} />}
          title={isExample ? name : went}
          {...(isExample ? { line } : {})}
          height={rowHigh}
          spoken={[name, line, went].join('. ')}
          onPress={onOpen}
          testID={isExample ? 'example' : `drive-${String(id)}`}
        />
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
  first: { fontSize: 17, lineHeight: 24, textAlign: 'center' },
});
