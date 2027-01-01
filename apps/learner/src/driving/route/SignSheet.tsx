// Fanns det en skylt här? (EP-024) The map lacks many a sign, and without one
// the right-hand rule holds (trafikförordningen, chapter 3, section 18). So the
// app does not say who should have waited before it has asked the two who were
// there. It asks one crossroads at a time, and only where they came too fast to
// stop for somebody from the right. The next drive there knows the answer.
//
// Hade ni en egen fil här? The same holds where they came in on a main road from
// a slip road. Whoever comes in without changing lanes does not give way
// (section 21), and the map often has neither the sign nor the lanes.
import type { Ask } from '@teoriproffs/simulator/route';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Sheet, sheetGroundOf } from '../../design/Sheet';
import { colours, pageMargin } from '../../design/tokens';
import { partColours } from '../../home/parts';

import { comingIn } from './lessons';
import { widest } from './pageWidth';
import { PlaceMap } from './PlaceMap';
import { RuleLine, Street } from './PlaceSheet';
import type { Round } from './round';

/** How high the picture of the crossroads is, in dp. */
const high = 220;

/** The words of a question. The first answer is that a sign stands there, or that they had a lane of their own. */
const words = {
  couldNotStop: {
    asks: 'driving.sign.asks',
    title: 'driving.sign.title',
    line: 'driving.sign.line',
    yes: 'driving.sign.yes',
    no: 'driving.sign.no',
  },
  cameIn: {
    asks: 'driving.ownLane.asks',
    title: 'driving.ownLane.title',
    line: 'driving.ownLane.line',
    yes: 'driving.ownLane.yes',
    no: 'driving.ownLane.no',
  },
} as const;
export const asksOf = (ask: Ask | undefined) => words[ask?.kind ?? 'couldNotStop'];

export function SignSheet({
  round,
  open,
  onClose,
  onSay,
}: {
  round: Round;
  open: boolean;
  onClose: () => void;
  /** They say whether a sign stands at the crossroads, or whether they had to give way there. */
  onSay: (ask: Ask, stands: boolean) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { width } = useWindowDimensions();
  const [next, ...others] = round.asks;
  // The last question stays while the sheet goes out.
  const [kept, setKept] = useState(next);
  if (next !== undefined && next !== kept) setKept(next);
  if (kept === undefined) return null;
  const { place, name } = kept;
  const { title, line, yes, no } = asksOf(kept);
  const says = (isYes: boolean) => {
    // Whoever had a lane of their own did not give way.
    onSay(kept, kept.kind === 'cameIn' ? !isYes : isYes);
    if (others.length === 0) onClose();
  };
  return (
    <Sheet
      open={open && next !== undefined}
      onClose={onClose}
      title={t(title)}
      ground={sheetGroundOf(partColours.drive)}
      line={t(line)}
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
        label: t(yes),
        onPress: () => {
          says(true);
        },
        testID: 'sign-yes',
      }}
      quiet={{
        label: t(no),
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
        {kept.kind === 'cameIn' ? (
          <RuleLine
            words={t(comingIn.unknown.words)}
            law={comingIn.unknown.law}
            sections={comingIn.unknown.sections}
          />
        ) : (
          <RuleLine
            words={t('driving.sign.why', { speed: kept.speed })}
            law="traffic"
            sections={['3 kap. 18 §']}
          />
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  left: {
    color: colours.mutedText,
  },
});
