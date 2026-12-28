// How a drive went, area by area (EP-024). The areas are those that a phone can
// say something of among the ones of the driving test (TSFS 2012:43, 19 §): the
// speed, how one comes to a crossroads and to a roundabout, how one joins a
// motorway, and how smoothly one drives. It never sees the mirrors, the
// indicators, the place in the lane or the others on the road, so it says
// nothing of them, and the supervisor does.
import { stepAt, type Moment, type Way } from './match.ts';
import { givesWay, isTooFast, timesSlower, type Notice } from './notices.ts';
import type { Roads } from './pack.ts';
import type { Place } from './places.ts';

export type Area = 'speed' | 'crossroads' | 'ring' | 'joining' | 'braking';

export interface Assessed {
  readonly area: Area;
  /** How many there were, and how many of them went well: seconds of the speed, and times of the others. */
  readonly all: number;
  readonly well: number;
  /** What went less well, the most dangerous first. */
  readonly notices: readonly Notice[];
}

/** Slower than this, in metres a second, the car hardly drives, and its speed says nothing. */
const drives = 1.5;
/** Between two places of the phone at most so many seconds count, so that a silence is no driving. */
const silent = 3;

/** The areas that the drive had something of, in the order of the driving test. */
export function assess(
  roads: Roads,
  ways: readonly Way[],
  places: readonly Place[],
  notices: readonly Notice[],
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
  const gives = places.filter(givesWay);
  const [known, over] = speeds(roads, ways);
  return [
    of('speed', known, known - over),
    times('crossroads', gives.filter(({ kind }) => kind === 'crossroads').length),
    times('ring', gives.filter(({ kind }) => kind === 'ring').length),
    times(
      'joining',
      places.filter((place) => place.kind === 'fastRoad' && place.joined !== undefined).length,
    ),
    times(
      'braking',
      ways.reduce((sum, way) => sum + timesSlower(way), 0),
    ),
  ].filter(({ all }) => all > 0);
}

export function areaOf(notice: Notice): Area {
  switch (notice.kind) {
    case 'fast':
      return 'speed';
    case 'couldNotStop':
      return notice.place.kind === 'ring' ? 'ring' : 'crossroads';
    case 'rolled':
      return 'crossroads';
    case 'joinedSlowly':
      return 'joining';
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
