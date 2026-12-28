// What a recorded drive is called: the name that they gave it, or its day and
// from when to when it was, such as "I dag 14:05–14:24". Its number is its start
// in milliseconds since 1970.
import { useTranslation } from 'react-i18next';

import type { Drive } from '../record/drives';

type Lasted = Pick<Drive, 'metres' | 'lasted'>;

export function useDriveWords() {
  const { t, i18n } = useTranslation();
  const clockOf = (moment: number): string =>
    new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }).format(moment);
  /** From when to when it was, such as "16:01–16:20". */
  const timesOf = ({ id, lasted }: Pick<Drive, 'id' | 'lasted'>): string =>
    `${clockOf(id)}–${clockOf(id + lasted * 1000)}`;
  const spanOf = (drive: Pick<Drive, 'id' | 'lasted'>): string => {
    const time = timesOf(drive);
    const days = daysSince(drive.id);
    if (days === 0) return t('driving.drives.today', { time });
    if (days === 1) return t('driving.drives.yesterday', { time });
    const day = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short' });
    return `${day.format(drive.id)} ${time}`;
  };
  /** What the signs of the day of a drive are called, such as "Skyltar i dag" or "Skyltar 27 december". */
  const signsOfDay = (drive: number): string => {
    const days = daysSince(drive);
    if (days === 0) return t('driving.signsMet.today');
    if (days === 1) return t('driving.signsMet.yesterday');
    const day = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'long' });
    return t('driving.signsMet.day', { day: day.format(drive) });
  };
  const farOf = (metres: number): string =>
    new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 }).format(metres / 1000);
  /** How far and for how long, such as "19,7 km på 1 h 5 min". Beside its times a drive is as long as the clock says. */
  const sizeOf = ({ metres, lasted, id }: Lasted & Partial<Pick<Drive, 'id'>>): string => {
    const minuteOf = (moment: number) => Math.floor(moment / 60_000);
    const all = Math.max(
      1,
      id === undefined ? Math.round(lasted / 60) : minuteOf(id + lasted * 1000) - minuteOf(id),
    );
    const [hours, minutes] = [Math.floor(all / 60), all % 60];
    return t('driving.drives.size', {
      km: farOf(metres),
      time:
        hours === 0
          ? t('driving.drives.minutes', { count: minutes })
          : t('driving.drives.hours', { hours, minutes }),
    });
  };
  /** How many drives and how far, such as "3 körningar, 24,5 km". */
  const sumOf = (drives: readonly Lasted[]): string =>
    t('driving.drives.sum', {
      count: drives.length,
      km: farOf(drives.reduce((sum, { metres }) => sum + metres, 0)),
    });
  const nameOf = (drive: Pick<Drive, 'id' | 'name' | 'lasted'>): string =>
    drive.name ?? spanOf(drive);
  /** The month of a drive, such as "December", with its year when that is another. */
  const monthOf = (drive: number): string => {
    const began = new Date(drive);
    const isNow = began.getFullYear() === new Date().getFullYear();
    const month = new Intl.DateTimeFormat(i18n.language, {
      month: 'long',
      ...(isNow ? {} : { year: 'numeric' }),
    }).format(began);
    return month.charAt(0).toLocaleUpperCase(i18n.language) + month.slice(1);
  };
  /** The day of a drive, such as "28 december 2026". */
  const dayOf = (drive: number): string =>
    new Intl.DateTimeFormat(i18n.language, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(drive);
  return { spanOf, signsOfDay, sizeOf, sumOf, nameOf, monthOf, dayOf, clockOf };
}

/** How many days ago a drive began, by the calendar. */
const daysSince = (drive: number): number =>
  Math.round((midnight(Date.now()) - midnight(drive)) / 86_400_000);

/** When the day of a moment began. Drives of one day have the same. */
export function midnight(moment: number): number {
  const day = new Date(moment);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
}
