// What the film of a round says at each of its parts (EP-024). A sentence that
// rests on a provision has its section under it, and what the app has made up
// or counted says so (D-230).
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

/** The words of each part of the film, in the order in which it shows them. The film of one place has a part for each. */
export function filmWords(
  { length, lasted }: Pick<Round, 'length' | 'lasted'>,
  { stops, whole }: Pick<FilmScene, 'stops' | 'whole'>,
  t: TFunction,
  language: string,
): readonly (readonly FilmWords[])[] {
  if (!whole) return stops.flatMap((stop) => wordsAt(stop, t).map((words) => [words]));
  const size = {
    km: new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(length / 1000),
    count: Math.max(1, Math.round(lasted / 60)),
  };
  const inTurn = [...stops].sort((one, other) =>
    one.way === other.way ? one.along - other.along : one.way - other.way,
  );
  // While the car flies on, the page counts what they meet.
  const onTheWay = { title: t('driving.scene.onTheWay'), counts: true };
  return [
    [{ title: t('driving.scene.whole.title'), line: t('driving.scene.whole.line', size) }],
    ...inTurn.map((stop) => [onTheWay, ...wordsAt(stop, t)]),
    [onTheWay, { title: t('driving.scene.home.title'), line: t('driving.scene.home.line') }],
  ];
}

/** The provision by which one gives way to whoever could come. */
const givesWay = { rightHand: '3 kap. 18 §', giveWay: '3 kap. 5 §', ring: '3 kap. 22 §' } as const;

function wordsAt(stop: FilmStop, t: TFunction): readonly FilmWords[] {
  const street = stop.name === '' ? t('driving.look.road') : stop.name;
  const counted = t('driving.scene.counted');
  switch (stop.kind) {
    case 'couldNotStop': {
      const { speed, needs, calm, waits } = stop;
      return [
        {
          title: t('driving.scene.couldNotStop.comes', { speed }),
          line: t(`driving.scene.couldNotStop.${waits}.comes`, { street }),
        },
        {
          title: t('driving.scene.couldNotStop.needs', { needs }),
          line: t(`driving.scene.couldNotStop.${waits}.needs`),
          sections: [inTime],
          note: counted,
        },
        {
          title: t(`driving.scene.couldNotStop.${waits}.someone`),
          line: `${t(`driving.scene.couldNotStop.${waits}.rule`)} ${t('driving.scene.couldNotStop.calm', calm)}`,
          sections: [givesWay[waits]],
          note: t('driving.scene.madeUp'),
        },
      ];
    }
    case 'fast': {
      const { speed, limit, calm, still } = stop;
      return [
        {
          title: t('driving.scene.fast.comes.title', { speed }),
          line: t('driving.scene.fast.comes.line', { street, limit }),
          sections: ['3 kap. 17 §'],
        },
        {
          title: t('driving.scene.fast.ball.title'),
          line: t('driving.scene.fast.ball.line', { limit, needs: calm.needs, speed, still }),
          sections: [inTime],
          note: counted,
        },
      ];
    }
    case 'rolled':
      return [
        {
          title: t('driving.scene.rolled.comes.title', { speed: stop.speed }),
          line: t('driving.scene.rolled.comes.line', { street }),
        },
        {
          title: t('driving.scene.rolled.stops.title'),
          line: t('driving.scene.rolled.stops.line'),
          sections: ['3 kap. 19 §', '3 kap. 5 §'],
        },
      ];
    case 'braked': {
      const { speed: from, to, three } = stop;
      return [
        {
          title: t('driving.scene.braked.comes.title'),
          line: t('driving.scene.braked.comes.line', { from, to }),
        },
        {
          title: t('driving.scene.braked.three.title'),
          line: t('driving.scene.braked.three.line', { from, three }),
          sections: ['3 kap. 2 §'],
          note: t('driving.scene.thumb'),
        },
      ];
    }
  }
}
