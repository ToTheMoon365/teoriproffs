import type { StudyPart } from '@teoriproffs/core';
import { useTranslation } from 'react-i18next';

import type { partColours } from '../home/parts';

/** The door of Home whose colours and thing each part of the study time has. */
export const doorOf = {
  theory: 'book',
  signs: 'signs',
  practice: 'practice',
  exam: 'exam',
  simulator: 'sim',
} as const satisfies Record<StudyPart, keyof typeof partColours>;

/** The name of each part, as its door on Home has it. */
export const nameKeys = {
  theory: 'home.parts.book',
  signs: 'home.parts.signs',
  practice: 'home.parts.practice',
  exam: 'home.parts.exam',
  simulator: 'home.parts.sim',
} as const satisfies Record<StudyPart, string>;

/** A time as a screen reader says it, such as 1 timme och 10 minuter. */
export function useSpokenTime(): (minutes: number) => string {
  const { t } = useTranslation();
  return (minutes) => {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    const inMinutes = t('plan.week.spokenMinutes', { count: rest });
    if (hours === 0) return inMinutes;
    const inHours = t('plan.week.spokenHours', { count: hours });
    return rest === 0 ? inHours : t('plan.week.spokenBoth', { hours: inHours, minutes: inMinutes });
  };
}

/** A time as the page writes it, such as 1 h 10 min. */
export function useShownTime(): (minutes: number) => string {
  const { t } = useTranslation();
  return (minutes) => {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (hours === 0) return t('plan.week.minutes', { minutes: rest });
    return rest === 0
      ? t('plan.week.hours', { hours })
      : t('plan.week.hoursMinutes', { hours, minutes: rest });
  };
}
