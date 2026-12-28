// How a drive went, moment by moment (EP-024). These are the ones that a phone
// can say something of: the speed, how one comes to a place where one gives way,
// how one joins a motorway, and how smoothly one brakes. It never sees the
// mirrors, the indicators, the place in the lane or the others on the road, so
// it says nothing of them, and the supervisor does.
import type { Held } from './held.ts';
import { stepAt, type Moment, type Way } from './match.ts';
import { isJudged, isTooFast, joinedAt, timesSlower, type Notice } from './notices.ts';
import type { Roads } from './pack.ts';
import type { Place } from './places.ts';

export type Area = 'speed' | 'rightHand' | 'giveWay' | 'stop' | 'ring' | 'joins' | 'braking';

export interface Assessed {
  readonly area: Area;
  /** How many the app could judge, and how many of them went well: seconds of the speed, and times of the others. */
  readonly all: number;
  readonly well: number;
  /** What went less well, the most dangerous first. */
  readonly notices: readonly Notice[];
}

/** Slower than this, in metres a second, the car hardly drives, and its speed says nothing. */
const drives = 1.5;
/** Between two places of the phone at most so many seconds count, so that a silence is no driving. */
const silent = 3;

/** The areas that the drive had something of. */
export function assess(
  roads: Roads,
  ways: readonly Way[],
  places: readonly Place[],
  notices: readonly Notice[],
  held: readonly Held[] = [],
): readonly Assessed[] {
  const of = (area: Area, all: number, well: number): Assessed => ({
    area,
    all,
    well,
    notices: notices.filter((notice) => areaOf(notice) === area),
  });
  const times = (area: Area, count: number) => {
    const less = notices.filter((notice) => areaOf(notice) === area).length;
    return of(area, count, Math.max(count - less, 0));
  };
  const judged = places.filter((place) => wasJudged({ roads, ways, held }, place));
  const count = (area: Area) => judged.filter((place) => areaAt(place) === area).length;
  const [known, over] = speeds(roads, ways);
  return [
    of('speed', known, known - over),
    ...(['rightHand', 'giveWay', 'stop', 'ring', 'joins'] as const).map((area) =>
      times(area, count(area)),
    ),
    times(
      'braking',
      ways.reduce((sum, way) => sum + timesSlower(way), 0),
    ),
  ].filter(({ all }) => all > 0);
}

/** Whether the app could say how it went at a place: they gave way there, or joined a fast road, and nothing held them back. */
export function wasJudged(
  {
    roads,
    ways,
    held,
  }: { readonly roads: Roads; readonly ways: readonly Way[]; readonly held: readonly Held[] },
  place: Place,
): boolean {
  const way = ways[place.way];
  if (way === undefined) return false;
  if (place.kind === 'joins') return joinedAt(roads, way, place, held) !== undefined;
  return isJudged(way, place);
}

/** What the learner shows at a place that the app can judge. */
function areaAt(place: Place): Area | undefined {
  switch (place.kind) {
    case 'ring':
    case 'joins':
      return place.kind;
    case 'crossroads': {
      const { rule } = place;
      return rule === 'rightHand' || rule === 'giveWay' || rule === 'stop' ? rule : undefined;
    }
    default:
      return undefined;
  }
}

export function areaOf(notice: Notice): Area {
  switch (notice.kind) {
    case 'fast':
      return 'speed';
    case 'couldNotStop':
    case 'rolled':
      return areaAt(notice.place) ?? 'rightHand';
    case 'joinedSlowly':
      return 'joins';
    case 'braked':
      return 'braking';
  }
}

/** For how many seconds the map knew the limit while they drove, and for how many of them the car was over it. */
function speeds(roads: Roads, ways: readonly Way[]): readonly [known: number, over: number] {
  let [known, over] = [0, 0];
  for (const way of ways) {
    let last: Moment | undefined;
    for (const moment of way.moments) {
      const lasted = last === undefined ? 0 : Math.min(moment.at - last.at, silent);
      last = moment;
      if (moment.guessed || moment.speed < drives) continue;
      if (roads.roadOf(stepAt(way, moment.along)).limit === undefined) continue;
      known += lasted;
      if (isTooFast(roads, way, moment)) over += lasted;
    }
  }
  return [known, over];
}
