// What the film of a round says at each of its parts (EP-024). A sentence that
// rests on a provision has its section under it, and what the app has made up
// or counted says so (D-230).
import type { Notice } from '@teoriproffs/simulator/route';
import type { TFunction } from 'i18next';

import type { Round } from '../route/round';

import type { FilmScene, FilmStop } from './scene';

export interface FilmWords {
  readonly title: string;
  readonly line?: string;
  /** Whether the signs of what they have met so far stand there instead of a line. */
  readonly counts?: boolean;
  /** The sections of Trafikförordningen that it rests on. */
  readonly sections?: readonly string[];
  /** What is made up, or how the app has counted. */
  readonly note?: string;
}

const inTime = '3 kap. 14 §';

/** The words of each part of the film, in the order in which it shows them. */
export function filmWords(
  { length, lasted, notices }: Round,
  { stops }: FilmScene,
  t: TFunction,
  language: string,
): readonly (readonly FilmWords[])[] {
  const size = {
    km: new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(length / 1000),
    count: Math.max(1, Math.round(lasted / 60)),
  };
  const met = stops
    .map((stop, i) => ({ stop, notice: notices[i] }))
    .sort((one, other) => one.stop.way - other.stop.way || one.stop.along - other.stop.along);
  // While the car flies on, the page counts what they meet.
  const onTheWay = { title: t('driving.film.onTheWay'), counts: true };
  return [
    [{ title: t('driving.film.whole.title'), line: t('driving.film.whole.line', size) }],
    ...met.map(({ stop, notice }) => [onTheWay, ...wordsAt(stop, notice, t)]),
    [onTheWay, { title: t('driving.film.home.title'), line: t('driving.film.home.line') }],
  ];
}

function wordsAt(stop: FilmStop, notice: Notice | undefined, t: TFunction): readonly FilmWords[] {
  const name = notice?.name ?? '';
  const street = name === '' ? t('driving.look.road') : name;
  const counted = t('driving.film.counted');
  switch (stop.kind) {
    case 'couldNotStop': {
      const { speed, needs, calm } = stop;
      return [
        {
          title: t('driving.film.couldNotStop.comes.title', { speed }),
          line: t('driving.film.couldNotStop.comes.line', { street }),
        },
        {
          title: t('driving.film.couldNotStop.needs.title', { needs }),
          line: t('driving.film.couldNotStop.needs.line'),
          sections: [inTime],
          note: counted,
        },
        {
          title: t('driving.film.couldNotStop.someone.title'),
          line: t('driving.film.couldNotStop.someone.line', {
            speed: calm.speed,
            needs: calm.needs,
          }),
          sections: ['3 kap. 18 §'],
          note: t('driving.film.madeUp'),
        },
      ];
    }
    case 'fast': {
      const { speed, limit, calm, still } = stop;
      return [
        {
          title: t('driving.film.fast.comes.title', { speed }),
          line: t('driving.film.fast.comes.line', { street, limit }),
          sections: ['3 kap. 17 §'],
        },
        {
          title: t('driving.film.fast.ball.title'),
          line: t('driving.film.fast.ball.line', { limit, needs: calm.needs, speed, still }),
          sections: [inTime],
          note: counted,
        },
      ];
    }
    case 'rolled':
      return [
        {
          title: t('driving.film.rolled.comes.title', { speed: stop.speed }),
          line: t('driving.film.rolled.comes.line', { street }),
        },
        {
          title: t('driving.film.rolled.stops.title'),
          line: t('driving.film.rolled.stops.line'),
          sections: ['3 kap. 19 §', '3 kap. 5 §'],
        },
      ];
    case 'braked': {
      const { speed: from, to, three } = stop;
      return [
        {
          title: t('driving.film.braked.comes.title'),
          line: t('driving.film.braked.comes.line', { from, to }),
        },
        {
          title: t('driving.film.braked.three.title'),
          line: t('driving.film.braked.three.line', { from, three }),
          sections: ['3 kap. 2 §'],
          note: t('driving.film.thumb'),
        },
      ];
    }
  }
}
