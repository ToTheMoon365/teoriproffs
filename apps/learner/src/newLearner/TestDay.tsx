import Calendar from 'lucide-react-native/icons/calendar';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { writtenDate } from '../dates';
import { Choice } from '../design/Choice';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { useLanguage } from '../i18n/LanguageProvider';
import { TestDaySheet } from '../plan/TestDaySheet';
import { stepLook } from '../steps/stepLook';

/**
 * The test question of S31 (D-140, D-141, SWR-APP-049): the day, which opens
 * the calendar of Din plan, or that no test is booked yet, which takes the day
 * away again.
 */
export function TestDay({
  day,
  notBooked,
  onNotBooked,
}: {
  /** The chosen day, such as 2027-03-14, or an empty string. */
  day: string;
  notBooked: boolean;
  onNotBooked: (notBooked: boolean) => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const [picking, setPicking] = useState(false);
  return (
    <View accessibilityRole="radiogroup" style={{ gap: 10 * fit }}>
      <Choice
        onSky
        role="radio"
        label={day === '' ? t('newLearner.testHint') : writtenDate(day, language)}
        checked={day !== ''}
        mark={<Icon icon={Calendar} colour={stepLook.ink} />}
        onPress={() => {
          onNotBooked(false);
          setPicking(true);
        }}
        testID="test-day"
      />
      <Choice
        onSky
        role="radio"
        label={t('newLearner.notBooked')}
        checked={notBooked && day === ''}
        onPress={() => {
          onNotBooked(true);
        }}
        testID="test-not-booked"
      />
      <TestDaySheet
        open={picking}
        look={stepLook}
        onClose={() => {
          setPicking(false);
        }}
      />
    </View>
  );
}
