// What a recorded drive is called: the name that they gave it, or its day and
// from when to when it was, such as "I dag 14:05–14:24". Its number is its start
// in milliseconds since 1970.
import { useTranslation } from 'react-i18next';

import type { Drive } from '../record/drives';

type Lasted = Pick<Drive, 'metres' | 'lasted'>;
/** In ms: a day so long ago has not been this year's yet. */
const almostAYear = 330 * 86_400_000;

export function useDriveWords() {
  const { t, i18n } = useTranslation();
  const clockOf = (moment: number): string =>
    new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }).format(moment);
  /** From when to when it was, such as "16:01–16:20". */
  const timesOf = ({ id, lasted }: Pick<Drive, 'id' | 'lasted'>): string =>
    `${clockOf(id)}–${clockOf(id + lasted * 1000)}`;
  const spanOf = (drive: Pick<Drive, 'id' | 'lasted'>): string => {
    const time = timesOf(drive);
    const began = new Date(drive.id);
    const days = Math.round((midnight(new Date()) - midnight(began)) / 86_400_000);
    if (days === 0) return t('driving.drives.today', { time });
    if (days === 1) return t('driving.drives.yesterday', { time });
    const day = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short' });
    return `${day.format(began)} ${time}`;
  };
  const farOf = (metres: number): string =>
    new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 }).format(metres / 1000);
  /** How far, such as "7,8 km". */
  const kmOf = (metres: number): string => t('driving.drives.far', { km: farOf(metres) });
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
  /** The day of a drive on its card, such as "29 dec.", with its year when one could take it for a day of this year. */
  const shortDayOf = (drive: number): string =>
    new Intl.DateTimeFormat(i18n.language, {
      day: 'numeric',
      month: 'short',
      ...(midnight(new Date()) - drive < almostAYear ? {} : { year: 'numeric' }),
    }).format(drive);
  /** The day of a drive, such as "28 december 2026". */
  const dayOf = (drive: number): string =>
    new Intl.DateTimeFormat(i18n.language, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(drive);
  return { spanOf, sizeOf, sumOf, nameOf, kmOf, shortDayOf, dayOf, clockOf };
}

function midnight(moment: Date): number {
  return new Date(moment.getFullYear(), moment.getMonth(), moment.getDate()).getTime();
}
