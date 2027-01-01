import { useTranslation } from 'react-i18next';

import { useFit } from '../design/fit';
import { Popup, PopupText } from '../part/Popup';
import { thingRoom } from '../part/PartThing';
import { stepLook } from '../steps/stepLook';

import type { LearnerAnswers } from './answers';
import { LearnerCard } from './LearnerCard';
import { useLearnerOnCard } from './learnerOnCard';

/**
 * Why S31 asks (D-141): the popup that the first Svara senare or Hoppa över
 * opens, with the learner's own card. It says what the answers give the
 * learner, that they take a minute and can be changed. Svara nu stays with the
 * questions, and the quiet way under it leaves them.
 */
export function WhySheet({
  open,
  leaving,
  learner,
  onAnswer,
  onLeave,
  onClose,
}: {
  open: boolean;
  /** The way that opened it: Svara senare on the welcome, Hoppa över on a question. */
  leaving: 'later' | 'skip';
  learner: LearnerAnswers;
  onAnswer: () => void;
  onLeave: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <Popup
      open={open}
      onClose={onClose}
      look={stepLook}
      thing={<LearnerCard width={1.35 * thingRoom * fit} {...useLearnerOnCard(learner)} />}
      title={t('newLearner.whyTitle')}
      action={{ label: t('newLearner.answerNow'), onPress: onAnswer, testID: 'why-answer' }}
      quiet={{ label: t(`newLearner.${leaving}`), onPress: onLeave, testID: 'why-leave' }}
      note={t('newLearner.whyNote')}
      testID="why-sheet"
    >
      <PopupText>{t('newLearner.whySays')}</PopupText>
    </Popup>
  );
}
