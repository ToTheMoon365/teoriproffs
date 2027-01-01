// The two sheets of an exam in progress (S12, S13, D-184), with Prov's
// drawing. The close button never ends the exam at once: its sheet says what
// leaving does, and the way on stands first. Lämna in provet asks before it
// submits, and says how many questions count as wrong without an answer.
import { useTranslation } from 'react-i18next';

import { PartThing } from '../part/PartThing';
import { Popup, PopupText } from '../part/Popup';

import { examLook as look } from './examLook';
import { useTimeLeft } from './timeLeft';

interface ExamSheetProps {
  open: boolean;
  /** Goes on with the exam. */
  onClose: () => void;
}

/** Whether the learner wants to end the exam without a result (SWR-APP-249). It is not corrected then, and not one of the learner's exams. */
export function LeaveSheet({
  open,
  onClose,
  onStay = onClose,
  onLeave,
}: ExamSheetProps & {
  /** The way on, where that is more than closing the sheet. */
  onStay?: () => void;
  onLeave: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Popup
      open={open}
      onClose={onClose}
      look={look}
      thing={<PartThing thing="exam" />}
      title={t('exam.during.leaveTitle')}
      action={{ label: t('exam.continue'), onPress: onStay, testID: 'stay-in-exam' }}
      quiet={{ label: t('exam.during.leave'), onPress: onLeave, testID: 'leave-exam' }}
      testID="leave-sheet"
    >
      <PopupText>{t('exam.stage.leaveText')}</PopupText>
    </Popup>
  );
}

/** Whether the learner wants to submit the exam, with the questions left and the time left. */
export function SubmitSheet({
  open,
  onClose,
  onSubmit,
  left,
  endsAt,
}: ExamSheetProps & { onSubmit: () => void } & SubmitTextProps) {
  const { t } = useTranslation();
  return (
    <Popup
      open={open}
      onClose={onClose}
      look={look}
      thing={<PartThing thing="exam" />}
      title={t('exam.confirmTitle')}
      action={{ label: t('exam.confirm'), onPress: onSubmit, testID: 'confirm-submit' }}
      quiet={{ label: t('exam.continue'), onPress: onClose, testID: 'back-to-overview' }}
      testID="submit-sheet"
    >
      <SubmitText left={left} endsAt={endsAt} />
    </Popup>
  );
}

interface SubmitTextProps {
  /** The number of questions without an answer. */
  left: number;
  /** When the time of the exam runs out, in milliseconds since 1970. */
  endsAt: number;
}

/** The questions without an answer and the minutes left, which go on while the sheet is open. */
function SubmitText({ left, endsAt }: SubmitTextProps) {
  const { t } = useTranslation();
  const minutes = Math.floor(useTimeLeft(endsAt) / 60_000);
  return (
    <PopupText testID="submit-sheet-text">
      {`${left === 0 ? t('exam.allAnswered') : t('exam.during.submitOpen', { count: left })}\n${
        minutes === 0
          ? t('exam.during.lastMinute')
          : t('exam.during.minutesLeft', { count: minutes })
      }`}
    </PopupText>
  );
}
