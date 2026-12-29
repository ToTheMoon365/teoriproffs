import type { Notice } from '@teoriproffs/simulator/route';
import type { TFunction } from 'i18next';

import { streetFirst } from './evaluationWords';
import { waitsAt } from './lessons';

/** For how long, such as "22 sekunder" or "1 min 10 s". */
export function lastedWords(seconds: number, t: TFunction): string {
  if (seconds < 60) return t('driving.look.seconds', { count: seconds });
  return t('driving.look.minutes', { minutes: Math.floor(seconds / 60), seconds: seconds % 60 });
}

/** The words of a thing to look at, on its row and in its sheet. */
export function noticeWords(notice: Notice, t: TFunction): { title: string; line: string } {
  const street = notice.name === '' ? t('driving.look.road') : notice.name;
  switch (notice.kind) {
    case 'couldNotStop':
      return {
        title: t(`driving.look.couldNotStop.${waitsAt(notice)}`, { street }),
        line: t('driving.look.couldNotStop.line', { speed: notice.speed, needs: notice.needs }),
      };
    case 'joinedSlowly':
      return {
        title: t('driving.look.joinedSlowly.title'),
        line: t('driving.look.joinedSlowly.line', { speed: notice.speed, limit: notice.limit }),
      };
    case 'fast':
      return {
        title: t('driving.look.fast.title'),
        line: t(notice.name === '' ? 'driving.look.fast.nameless' : 'driving.look.fast.line', {
          street: streetFirst(street),
          time: lastedWords(notice.lasted, t),
          speed: notice.speed,
          limit: notice.limit,
        }),
      };
    case 'rolled':
      return {
        title: t('driving.look.rolled.title', { street }),
        line: t('driving.look.rolled.line', { speed: notice.speed }),
      };
    case 'braked':
      return {
        title: t('driving.look.braked.title'),
        line: t('driving.look.braked.line', { from: notice.from, to: notice.to }),
      };
  }
}
