// Fanns det en skylt här? (EP-024) The map lacks many a sign, and without one
// the right-hand rule holds (trafikförordningen, chapter 3, section 18). So the
// app does not say who should have waited before it has asked the two who were
// there. It asks one crossroads at a time, and only where they came too fast to
// stop for somebody from the right. The next drive there knows the answer.
import type { Notice } from '@teoriproffs/simulator/route';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Sheet } from '../../design/Sheet';
import { colours, pageMargin } from '../../design/tokens';

import { widest } from './pageWidth';
import { PlaceMap } from './PlaceMap';
import { RuleLine, Street } from './PlaceSheet';
import type { Round } from './round';

/** How high the picture of the crossroads is, in dp. */
const high = 220;

export function SignSheet({
  round,
  open,
  onClose,
  onSay,
}: {
  round: Round;
  open: boolean;
  onClose: () => void;
  /** They say whether a sign stands at the crossroads. */
  onSay: (notice: Notice, stands: boolean) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { width } = useWindowDimensions();
  const [next, ...others] = round.asks;
  // The last question stays while the sheet goes out.
  const [kept, setKept] = useState(next);
  if (next !== undefined && next !== kept) setKept(next);
  if (kept?.kind !== 'couldNotStop') return null;
  const { place, speed, name } = kept;
  const says = (stands: boolean) => {
    onSay(kept, stands);
    if (others.length === 0) onClose();
  };
  return (
    <Sheet
      open={open && next !== undefined}
      onClose={onClose}
      title={t('driving.sign.title')}
      line={t('driving.sign.line')}
      art={
        <PlaceMap
          round={round}
          way={place.way}
          from={place.from}
          to={place.to}
          room={[Math.min(width / fit, widest) - 2 * pageMargin, high]}
        />
      }
      action={{
        label: t('driving.sign.yes'),
        onPress: () => {
          says(true);
        },
        testID: 'sign-yes',
      }}
      quiet={{
        label: t('driving.sign.no'),
        onPress: () => {
          says(false);
        },
        testID: 'sign-no',
      }}
      {...(others.length === 0
        ? {}
        : {
            figure: (
              <AppText style={styles.left}>
                {t('driving.sign.left', { count: round.asks.length })}
              </AppText>
            ),
          })}
      testID="sign-sheet"
    >
      <View style={{ gap: 14 * fit, marginTop: 16 * fit, marginBottom: 6 * fit }}>
        <Street round={round} way={place.way} along={place.from} name={name} />
        <RuleLine
          words={t('driving.sign.why', { speed })}
          law="traffic"
          sections={['3 kap. 18 §']}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  left: {
    color: colours.mutedText,
  },
});
