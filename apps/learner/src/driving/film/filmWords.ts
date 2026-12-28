// What the film of a round says at each of its parts (EP-024). A sentence that
// rests on a provision has its section under it, and what the app has made up
// or counted says so (D-230).
import type { TFunction } from 'i18next';

import type { Round } from '../route/round';

import type { AgainState } from './film';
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

/** Whether the learner can drive the place again. Nobody knows why they braked hard. */
export const isDriven = (stop: FilmStop | undefined): boolean =>
  stop !== undefined && stop.kind !== 'braked';

/** Whether it went as it should, once the drive is over. */
export function wentWell({ end }: AgainState): boolean {
  return end !== undefined && ['waited', 'calm', 'stopped', 'stood'].includes(end.kind);
}

/** What the learner reads who drives a place again. Each of its rules has its provision, and what the app made up says so. */
export function againWords(stop: FilmStop, { now, end }: AgainState, t: TFunction): FilmWords {
  if (stop.kind === 'braked') return { title: '' };
  if (stop.kind === 'fast') {
    const { limit, calm } = stop;
    if (end?.kind === 'stopped') {
      const { room, reacted } = end;
      return {
        title: t('driving.scene.again.stopped.title'),
        line: [
          t('driving.scene.again.stopped.line', { count: room }),
          ...(reacted === undefined
            ? []
            : [t('driving.scene.again.stopped.reacted', { seconds: said(reacted, t) })]),
        ].join(' '),
        sections: [inTime],
      };
    }
    if (end?.kind === 'hit') {
      return {
        title: t('driving.scene.again.hit.title'),
        line: t('driving.scene.again.hit.line', { speed: end.speed, limit, needs: calm.needs }),
        sections: [inTime],
        note: t('driving.scene.counted'),
      };
    }
    // The ball itself says that one has to brake, as in the street.
    return {
      title: t('driving.scene.again.limit.title', { limit }),
      line: t('driving.scene.again.limit.line'),
    };
  }
  if (stop.kind === 'rolled') {
    if (end?.kind === 'rolled' || end?.kind === 'stood') {
      return {
        title: t(`driving.scene.again.${end.kind}.title`, end),
        line: t(`driving.scene.again.${end.kind}.line`),
        sections: ['3 kap. 19 §'],
      };
    }
    return now === 'free'
      ? { title: t('driving.scene.again.free'), line: t('driving.scene.again.letGo') }
      : {
          title: t('driving.scene.again.line.title'),
          line: t('driving.scene.again.line.line'),
        };
  }
  const { waits } = stop;
  const sections = [givesWay[waits]];
  const note = t('driving.scene.madeUp');
  switch (end?.kind) {
    case 'waited':
      return {
        title: t('driving.scene.again.waited.title'),
        line:
          end.room === undefined || end.room < 1
            ? t('driving.scene.again.waited.slow', end)
            : t('driving.scene.again.waited.line', {
                speed: end.speed,
                count: end.room,
                place: t(`driving.scene.again.${waits}.place`),
              }),
        sections,
        note,
      };
    case 'calm':
    case 'lucky':
    case 'late':
      return {
        title: t(`driving.scene.again.${end.kind}.title`),
        line: t(`driving.scene.again.${end.kind}.line`, end),
        sections: end.kind === 'late' ? [inTime, givesWay[waits]] : [inTime],
        note: end.kind === 'late' ? note : t('driving.scene.counted'),
      };
    default:
  }
  switch (now) {
    case 'sees':
      return {
        title: t(`driving.scene.again.${waits}.sees`),
        line: t('driving.scene.again.ready'),
      };
    case 'waits':
      return {
        title: t('driving.scene.again.waits'),
        line: t('driving.scene.again.letGoThen'),
      };
    case 'free':
      return { title: t('driving.scene.again.free'), line: t('driving.scene.again.letGo') };
    default:
      return {
        title: t(`driving.scene.again.${waits}.goal`),
        line: t('driving.scene.again.band'),
      };
  }
}

/** A number of seconds as one writes it, such as 0,8. */
const said = (seconds: number, t: TFunction): string =>
  t('driving.scene.again.seconds', { seconds: seconds.toFixed(1).split('.').join(',') });
