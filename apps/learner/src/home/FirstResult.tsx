import { useTranslation } from 'react-i18next';

import { useWindowTurn } from '../design/windowTurn';
import { GaugeThing } from '../part/PartThing';
import { Popup, PopupText } from '../part/Popup';
import { progressLook } from '../progress/progressLook';

interface FirstResultProps {
  /** Whether it is due, which it waits its turn for, because it comes by itself. */
  open: boolean;
  score: { expected: number; low: number; high: number; scored: number; passMark: number };
  onClose: () => void;
  /** Opens Framsteg, where the rest stands. */
  onMore: () => void;
}

/**
 * Här står du (C44, D-172): the first picture, once, after the 20th answer
 * (SWR-APP-182), with the likely score on the gauge against the pass mark. What
 * raises it stands on Framsteg, one tap away (WP-258).
 */
export function FirstResult({ open, score, onClose, onMore }: FirstResultProps) {
  const { t } = useTranslation();
  const shown = useWindowTurn(open);
  const { expected, low, high, scored, passMark } = score;
  return (
    <Popup
      open={shown}
      onClose={onClose}
      look={progressLook}
      thing={<GaugeThing score={expected} of={scored} passMark={passMark} />}
      title={t('home.first.title')}
      action={{ label: t('home.first.more'), onPress: onMore, testID: 'first-result-more' }}
      quiet={{
        label: t('home.first.continue'),
        onPress: onClose,
        testID: 'first-result-continue',
      }}
      testID="first-result"
    >
      <PopupText
        spoken={t('home.scoreSpoken', { score: expected, scored, low, high, passMark })}
        testID="first-result-score"
      >
        {t('home.first.says', { low, high, passMark })}
      </PopupText>
    </Popup>
  );
}
