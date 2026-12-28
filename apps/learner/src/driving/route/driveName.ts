// What a recorded drive is called: the name that they gave it, or its day and
// when it began, such as "I dag 14:05". Its number is its start in
// milliseconds since 1970.
import { useTranslation } from 'react-i18next';

import type { Drive } from '../record/drives';

export function useDriveWords() {
  const { t, i18n } = useTranslation();
  const timeOf = (drive: number): string => {
    const began = new Date(drive);
    const time = new Intl.DateTimeFormat(i18n.language, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(began);
    const days = Math.round((midnight(new Date()) - midnight(began)) / 86_400_000);
    if (days === 0) return t('driving.drives.today', { time });
    if (days === 1) return t('driving.drives.yesterday', { time });
    const day = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short' });
    return `${day.format(began)} ${time}`;
  };
  /** How far and for how long, such as "19,7 km · 1 h 5 min". */
  const sizeOf = (metres: number, seconds: number): string => {
    const all = Math.max(1, Math.round(seconds / 60));
    const [hours, minutes] = [Math.floor(all / 60), all % 60];
    return t('driving.drives.size', {
      km: new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 }).format(metres / 1000),
      time: t(hours === 0 ? 'driving.drives.minutes' : 'driving.drives.hours', { hours, minutes }),
    });
  };
  const nameOf = ({ id, name }: Pick<Drive, 'id' | 'name'>): string => name ?? timeOf(id);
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
  return { timeOf, sizeOf, nameOf, monthOf };
}

function midnight(moment: Date): number {
  return new Date(moment.getFullYear(), moment.getMonth(), moment.getDate()).getTime();
}
