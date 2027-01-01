// What holds now in the rows of the settings (S24, SWR-APP-316), in words.
import type { TFunction } from 'i18next';

import { dayAndMonth, daysBetween, localDay, writtenDate } from '../dates';
import { testDayOf } from '../home/home';
import type { Language } from '../i18n/languages';
import { lastDays } from '../purchase/accessPeriods';
import { lastDayWords } from '../purchase/wayWords';

/** After this many days the year stands in a day too, since its month may soon come again. */
const sameYear = 300;

/** What the account has of Hela vägen, for the first row. */
interface WayFacts {
  /** The last day of the access that holds, or undefined in the free version. */
  lastDay: string | undefined;
  /** Whether a purchase waits for someone's approval. */
  waits: boolean;
  /** The last day of an access that no longer holds, or undefined without any. */
  ended: string | undefined;
  today: string;
}

/**
 * How long Hela vägen lasts (SWR-APP-107), or, in the free version, that its
 * purchase waits, when it ended, or where the learner sees what it opens
 * (SWR-APP-348).
 */
export function wayFact(
  t: TFunction,
  language: Language,
  { lastDay, waits, ended, today }: WayFacts,
): string {
  if (lastDay === undefined) {
    if (waits) return t('receipts.waits');
    if (ended === undefined) return t('lock.seeWholeWay');
    const write = daysBetween(ended, today) > sameYear ? writtenDate : dayAndMonth;
    return t('settings.way.ended', { date: write(ended, language) });
  }
  const left = daysBetween(today, lastDay);
  if (left <= 0) return t('settings.way.today');
  if (left <= lastDays) return t('settings.way.left', { count: left });
  return t('settings.way.until', { date: lastDayWords(lastDay, language) });
}

/** The planned test day against today, such as "5 februari, om 42 dagar" (SWR-APP-049). */
export function testLine(t: TFunction, language: Language, test: string, today: string): string {
  const day = testDayOf(test, localDay(today));
  if (day.kind === 'none') return t('settings.test.none');
  const date = dayAndMonth(test, language);
  switch (day.kind) {
    case 'days':
      return t('settings.test.in', { count: day.days, day: date });
    case 'today':
      return t('settings.test.today', { day: date });
    case 'passed':
      return t('settings.test.passed', { day: date });
  }
}
