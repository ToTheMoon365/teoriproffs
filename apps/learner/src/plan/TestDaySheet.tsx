import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';

import { dateOf } from '../dates';
import { Calendar } from '../design/Calendar';
import { Sheet, sheetGroundOf } from '../design/Sheet';
import type { PartColours } from '../home/parts';
import { learnerAnswers } from '../newLearner/answers';
import { settingsColours } from '../settings/settingsLook';

/**
 * The day of the real test in the app's calendar (C32, SWR-APP-049), in a
 * sheet over Din plan and over Prov (D-184), the same in both: a tap on a day
 * chooses it at once, Klar closes the sheet, and Ta bort provdagen takes the
 * day away, for a test that is moved or not booked yet.
 */
export function TestDaySheet({
  open,
  look = settingsColours,
  onClose,
}: {
  open: boolean;
  /** The colours of the page that it lies over, such as those of Prov. */
  look?: PartColours;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { test } = useSyncExternalStore(learnerAnswers.subscribe, learnerAnswers.get);

  function choose(day: string) {
    learnerAnswers.set({ test: day });
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('newLearner.testLabel')}
      centred
      ground={sheetGroundOf(look)}
      action={{ label: t('newLearner.testDone'), onPress: onClose, testID: 'test-day-done' }}
      quiet={
        test === ''
          ? undefined
          : {
              label: t('newLearner.testRemove'),
              onPress: () => {
                onClose();
                choose('');
              },
              testID: 'test-day-remove',
            }
      }
      testID="test-day-sheet"
    >
      <Calendar day={test} first={dateOf(new Date())} colour={look.ink} onDay={choose} />
    </Sheet>
  );
}
