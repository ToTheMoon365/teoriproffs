import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import { useTranslation } from 'react-i18next';

import { useFit } from '../design/fit';
import { SheetNote } from '../design/SheetNote';
import type { LearnerAnswers } from '../newLearner/answers';
import { LearnerCard } from '../newLearner/LearnerCard';
import { useLearnerOnCard } from '../newLearner/learnerOnCard';
import { Popup, PopupText } from '../part/Popup';
import { useWaitingAnswers } from '../sync/waiting';

import { settingsColours as look } from './settingsLook';

/**
 * The question before the learner signs out (S24, SWR-APP-323), with their
 * card: all that they have done stays with the account, and the answers that
 * have not been sent go there when they sign in here again.
 */
export function SignOutSheet({
  open,
  onClose,
  learner,
  onSignOut,
}: {
  open: boolean;
  onClose: () => void;
  learner: LearnerAnswers;
  onSignOut: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const card = useLearnerOnCard(learner);
  const waiting = useWaitingAnswers();
  return (
    <Popup
      open={open}
      onClose={onClose}
      look={look}
      title={t('settings.signOut.title')}
      thing={<LearnerCard width={132 * fit} {...card} />}
      action={{ label: t('account.signOut'), onPress: onSignOut, testID: 'sign-out-confirm' }}
      quiet={{ label: t('practice.cancel'), onPress: onClose, testID: 'sign-out-cancel' }}
      testID="sign-out-sheet"
    >
      <PopupText>{t('settings.signOut.text')}</PopupText>
      {waiting === 0 ? null : (
        <SheetNote
          icon={RefreshCw}
          text={t('settings.signOut.waiting', { count: waiting })}
          top={14}
          testID="sign-out-waiting"
        />
      )}
    </Popup>
  );
}
