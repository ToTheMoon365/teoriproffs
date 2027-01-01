import { useRouter } from 'expo-router';
import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { dayAndMonth, daysUntil, localDay } from '../dates';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { CalendarDrawing } from '../plan/CalendarDrawing';
import { DayLeaf } from '../plan/DayLeaf';
import { TestDaySheet } from '../plan/TestDaySheet';

import { examLook } from './examLook';

export interface RealTest {
  /** The day with the days left until it, or what to do. */
  line: string;
  /** The day on the leaf of a calendar, this large. */
  art: (size: number) => ReactNode;
  /** Opens the calendar, and from the day itself on the report of how it went (SWR-APP-056). */
  open: () => void;
  /** The calendar, which the page shows over itself. */
  sheet: ReactNode;
}

/**
 * Ditt riktiga prov on Prov (S33, SWR-APP-244): the planned day of the real
 * test, which the learner chooses, changes or removes in the calendar
 * (SWR-APP-049).
 */
export function useRealTest(today: string): RealTest {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const router = useRouter();
  const { test } = useSyncExternalStore(learnerAnswers.subscribe, learnerAnswers.get);
  const [choosing, setChoosing] = useState(false);
  const days = test === '' ? undefined : daysUntil(test, localDay(today));
  return {
    line:
      days === undefined
        ? t('exam.page.testNone')
        : days > 0
          ? t('exam.page.testIn', { date: dayAndMonth(test, language), count: days })
          : t(days < 0 ? 'exam.page.testAfter' : 'exam.page.testToday'),
    art: (size) =>
      test === '' ? (
        <View style={[styles.art, { borderRadius: (12 / 44) * size }]}>
          <CalendarDrawing size={size} colours={examLook} />
        </View>
      ) : (
        <DayLeaf day={test} size={size} colours={examLook} />
      ),
    open: () => {
      if (days === undefined || days > 0) setChoosing(true);
      else router.push('/result-report');
    },
    sheet: (
      <TestDaySheet
        open={choosing}
        look={examLook}
        onClose={() => {
          setChoosing(false);
        }}
      />
    ),
  };
}

const styles = StyleSheet.create({
  art: { overflow: 'hidden' },
});
