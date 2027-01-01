import { useTranslation } from 'react-i18next';

import { sheetLeaving } from '../design/Sheet';
import type { PartColours } from '../home/parts';
import { PartThing } from '../part/PartThing';
import { Popup, PopupText } from '../part/Popup';

/** The share of exams that a learner who is provklar would pass, which the suggestion to book names (SWR-APP-171). */
const provklarTimes = { times: 9, of: 10 };

/** The suggestion to book the test (SWR-APP-196), for a learner without a test day who is provklar. */
export function BookTest({
  open,
  look,
  onClose,
  onDay,
}: {
  open: boolean;
  look: PartColours;
  onClose: () => void;
  /** Opens the calendar of the test day, once this popup has gone. */
  onDay: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Popup
      open={open}
      onClose={onClose}
      look={look}
      thing={<PartThing thing="plan" />}
      title={t('plan.book.title')}
      action={{
        label: t('plan.book.button'),
        onPress: () => {
          onClose();
          // An iPhone shows one window at a time.
          setTimeout(onDay, sheetLeaving + 60);
        },
        testID: 'plan-book-date',
      }}
      quiet={{ label: t('plan.sheet.notNow'), onPress: onClose, testID: 'plan-book-not-now' }}
      testID="plan-book"
    >
      <PopupText>{t('plan.book.text', provklarTimes)}</PopupText>
    </Popup>
  );
}
