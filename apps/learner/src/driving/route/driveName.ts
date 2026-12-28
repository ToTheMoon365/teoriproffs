// What a recorded drive is called: its day and when it began, such as
// "I dag 14:05". Its number is its start in milliseconds since 1970.
import { useTranslation } from 'react-i18next';

export function useDriveName(): (drive: number) => string {
  const { t, i18n } = useTranslation();
  return (drive) => {
    const began = new Date(drive);
    const time = new Intl.DateTimeFormat(i18n.language, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(began);
    const days = Math.round((midnight(new Date()) - midnight(began)) / 86_400_000);
    if (days === 0) return t('driving.rounds.today', { time });
    if (days === 1) return t('driving.rounds.yesterday', { time });
    const day = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short' });
    return `${day.format(began)} ${time}`;
  };
}

function midnight(moment: Date): number {
  return new Date(moment.getFullYear(), moment.getMonth(), moment.getDate()).getTime();
}
