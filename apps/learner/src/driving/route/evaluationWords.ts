// What the app says of a moment of a drive (EP-024): how it went where it can
// judge that, and otherwise how often they met it or how far they drove there.
import {
  joinedAt,
  slowestAt,
  type Notice,
  type Place,
  type Ring,
  type Way,
} from '@teoriproffs/simulator/route';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';

import type { GroupId } from './groups';
import type { MomentKind, Tally } from './lessons';
import type { Round } from './round';

export function useMomentWords() {
  const { t, i18n } = useTranslation();
  /** How far, such as "3,2 km". */
  const farOf = (metres: number) =>
    t('driving.moment.far', {
      km: new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 }).format(metres / 1000),
    });
  /** The speed counts seconds, and the others count times. */
  const shareOf = ({ all, well }: NonNullable<Tally['judged']>) =>
    t('practice.page.percent', { percent: Math.floor((100 * well) / all) });
  /** The short figure on the tile. */
  const figureOf = ({ kind, times, judged, metres }: Tally): string => {
    if (judged !== undefined) {
      return kind === 'speed'
        ? shareOf(judged)
        : t('practice.page.ofCount', { done: judged.well, total: judged.all });
    }
    return metres === undefined ? t('driving.moment.times', { count: times }) : farOf(metres);
  };
  /** The sentence over its rule. */
  const lineOf = ({ kind, times: count, judged, metres }: Tally): string => {
    if (metres !== undefined) return t('driving.moment.drove', { far: farOf(metres) });
    const here = count === 0 ? [] : [t('driving.moment.here', { count })];
    if (judged === undefined) return [...here, t('driving.moment.onlyYou')].join(' ');
    if (kind === 'speed') return t('driving.moment.speed', { share: shareOf(judged) });
    const { all, well } = judged;
    if (kind === 'braking') return t('driving.moment.braking', { count: all, well });
    if (all < count) return [...here, t('driving.moment.judged', { count: all, well })].join(' ');
    return [...here, t('driving.moment.well', { count: all, well })].join(' ');
  };
  /** How often they met the types of a main kind, or how far they drove there. */
  const timesOf = (moments: readonly Tally[]): string => {
    const count = moments.reduce(
      (sum, { times, metres }) => sum + (metres === undefined ? times : 0),
      0,
    );
    // How far they drove on a main road says nothing of the crossroads.
    const metres = moments.reduce(
      (sum, moment) => sum + (moment.kind === 'motorway' || count === 0 ? (moment.metres ?? 0) : 0),
      0,
    );
    return [
      ...(count === 0 ? [] : [t('driving.moment.times', { count })]),
      ...(metres === 0 ? [] : [farOf(metres)]),
    ].join(', ');
  };
  const spokenOf = (moment: Tally): string => {
    const name = t(`driving.met.${moment.kind}`);
    if (moment.judged === undefined || moment.kind === 'speed') {
      return `${name}, ${figureOf(moment)}`;
    }
    return t('driving.moment.spoken', { name, figure: figureOf(moment) });
  };
  return { lineOf, spokenOf, timesOf, farOf };
}

/** The name of a main kind. Whoever came on to a road and never left it by a slip road sees only that. */
export function useGroupName(): (id: GroupId, kinds: readonly MomentKind[]) => string {
  const { t } = useTranslation();
  return (id, kinds) => {
    const [first, ...others] = new Set(kinds);
    return id === 'slips' && first !== undefined && others.length === 0
      ? t(`driving.types.${first}`)
      : t(`driving.groups.${id}`);
  };
}

/** What a place is called. A crossroads says its form and its rule, such as "T-korsning med högerregeln". */
export function nameOfPlace(kind: MomentKind, place: Place | undefined, t: TFunction): string {
  // One lane is what a roundabout usually has, and beside its street there is no room for it. A guess is no name either.
  if (kind === 'ring' || (place?.kind === 'ring' && place.knownBy === undefined)) {
    return t('driving.place.ring');
  }
  if (place?.kind === 'crossroads') {
    const rule = kind === 'tRight' ? 'rightHand' : kind;
    if (rule === 'rightHand' || rule === 'giveWay' || rule === 'stop') {
      return t(`driving.crossing.${rule}`, { form: t(`driving.form.${place.form}`) });
    }
  }
  return t(`driving.met.${kind}`);
}

/** A street where its name stands first, such as "Väg 40". */
export const streetFirst = (name: string): string => name.charAt(0).toUpperCase() + name.slice(1);

/** Slower than this, in km/h, a car stood still for a phone. */
const stood = 3;
const exits = ['first', 'second', 'third', 'fourth'] as const;

/** The lane that they took in a roundabout with two lanes. Where the app only guesses it, or how many lanes there are, it says so. */
export function ringLaneOf({ size, knownBy, took }: Ring, t: TFunction): string | undefined {
  if (knownBy === undefined) {
    return t(`driving.place.ringCount.maybe.${size === 'twoLanes' ? 'two' : 'one'}`);
  }
  if (took === undefined) return undefined;
  const { lane, by } = took;
  return t(
    by === 'habit' ? `driving.place.ringLane.maybe.${lane}` : `driving.place.ringLane.${lane}`,
  );
}

/** Over how many metres before its end the app tells how they slowed down on a motorway. */
const last = 300;
/** How fast they drove at a place of the way, in km/h, or nothing before it began. */
const speedAt = (way: Way | undefined, along: number): number | undefined => {
  const there = way?.moments.filter((moment) => moment.along <= along).at(-1);
  return there === undefined ? undefined : Math.round(3.6 * there.speed);
};

/** What the phone measured at a place, in one sentence. */
export function factOf(round: Round, place: Place, t: TFunction): string {
  const way = round.ways[place.way];
  const slowest = way === undefined ? undefined : slowestAt(way, place);
  const speed =
    slowest === undefined
      ? []
      : [
          slowest < stood
            ? t('driving.place.stood')
            : t('driving.place.slowest', { speed: slowest }),
        ];
  switch (place.kind) {
    case 'lights':
      return place.waited < 2
        ? t('driving.place.through')
        : t('driving.place.waited', { count: place.waited });
    case 'ring': {
      const exit = exits[place.exit - 1] ?? 'later';
      const lane = ringLaneOf(place, t);
      return [
        ...(lane === undefined ? [] : [`${lane}.`]),
        t(`driving.place.exits.${exit}`),
        ...speed,
      ].join(' ');
    }
    case 'joins': {
      const joined = way && joinedAt(round.roads, way, place, round.held);
      return joined === undefined
        ? t('driving.place.passed')
        : t('driving.look.joinedSlowly.line', joined);
    }
    case 'motorwayEnds': {
      const [before, speed] = [speedAt(way, place.from - last), speedAt(way, place.from)];
      if (before === undefined || speed === undefined) return t('driving.place.passed');
      return before > speed
        ? t('driving.place.motorwayEnds.slowed', { before, speed, metres: last })
        : t('driving.place.motorwayEnds.speed', { speed });
    }
    case 'changesLane':
      return t(`driving.place.lanes.${place.side}`, { speed: place.speed });
    case 'park':
    case 'leaves':
    case 'fastRoad':
    case 'mainRoad':
      return t('driving.place.passed');
    default:
      return [
        ...(place.kind === 'crossroads' && place.rule === 'signed'
          ? [t('driving.place.signed')]
          : []),
        ...(place.kind === 'crossroads' &&
        (place.rule === 'noSign' || (place.beside && place.rule === 'unknown'))
          ? [t('driving.place.noSign')]
          : []),
        ...speed,
      ].join(' ');
  }
}

/** Whether a thing to practise is about this place. */
export const isAbout = (notice: Notice, place: Place): boolean =>
  'place' in notice && notice.place === place;
