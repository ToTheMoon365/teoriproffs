// The learner is the slow one, with a queue behind: they make it easy to drive
// past, and move aside as soon as they can (3 kap. 38 §). There is a lay-by for
// it. They let all of them past, and drive out again when it is free (3 kap. 43 §).
import type { Help } from '../../teacher.ts';

import { layBy } from '../country-road.ts';
import { noseOf, tailOf, type RoadDriver } from '../driver.ts';
import type { RoadJudged } from '../remarks.ts';
import { laneAt } from '../road.ts';
import type { RoadLine } from '../sayings.ts';
import type { Around, Braking } from '../teacher.ts';
import { CountryTeacher } from './teacher.ts';

/** Whoever stands on the road for so long with others behind stops them, in seconds. */
const standsFor = 1;
/** So far past the lay-by the drive is over for whoever has not used it, in metres. */
const beyond = 30;

export class AsideTeacher extends CountryTeacher {
  /** When the car came into the lay-by, when the last of them was past, and when it was back on the road. */
  private inAt: number | undefined;
  private freeAt: number | undefined;
  private outAt: number | undefined;
  /** For how long it has stood on the road, in seconds. */
  private stands = 0;

  constructor(around: Around, help: Help) {
    super(around, 'queueBehind', help);
  }

  private get isAside(): boolean {
    return this.car.driver.lane.id === 'aside';
  }

  /** Those who are behind the car and have not driven past it. */
  private get waiting(): readonly RoadDriver[] {
    const { driver } = this.car;
    return this.about.filter((one) => tailOf(one) < noseOf(driver) + 1);
  }

  protected looks(seconds: number): void {
    const { car, isAside, seen, waiting } = this;
    const { s, speed } = car.driver;
    if (isAside) this.inAt ??= this.time;
    else if (this.inAt !== undefined && !this.changes) this.outAt ??= this.time;
    if (isAside && waiting.length === 0 && this.freeAt === undefined) {
      this.freeAt = this.time;
      if (!seen.has('aside')) this.praises('goodAside');
    }
    this.stands = !isAside && speed < 0.4 && waiting.length > 0 ? this.stands + seconds : 0;
    if (this.stands > standsFor && this.note({ subject: 'aside', why: 'stopped' }, 'miss')) {
      this.says({ says: 'stopsQueue', tone: 'stop', about: 'pedal' });
    }
    if (this.inAt === undefined && s > layBy.into) {
      if (this.note({ subject: 'aside', why: 'stayed' }, 'miss')) {
        this.says({ says: 'holdsUpQueue', tone: 'stop' });
      }
    }
  }

  /** The teacher stops the car before the end of the lay-by, and holds it there until it can come out. */
  protected override mustBrakeHere(hardest: number): Braking | undefined {
    const { car } = this;
    const { driver } = car;
    if (!this.isAside) return undefined;
    const room = layBy.stops - noseOf(driver);
    if (driver.speed ** 2 / (2 * Math.max(room, 0.4)) <= hardest) return undefined;
    // Whoever has waited there and rolls on has not come too late.
    if (this.freeAt === undefined) this.note({ subject: 'aside', why: 'late' }, 'miss');
    this.says({ says: 'layByEnds', tone: 'stop', about: 'brake' });
    return { until: () => driver.speed === 0 && (!car.gas || car.heads === 'left') };
  }

  /** In the lay-by one waits. */
  protected override hasReason(): boolean {
    return this.isAside;
  }

  protected isDone(): boolean {
    const isPast = this.inAt === undefined && this.car.driver.s > layBy.to + beyond;
    return isPast || this.isLongAgo(this.outAt, 1.6) || this.time > 85;
  }

  protected hint(): RoadLine | undefined {
    const { car, help, road, traffic } = this;
    const { driver, heads } = car;
    if (this.changes || this.outAt !== undefined) return undefined;
    if (!this.isAside) {
      const from = layBy.from - ([15, 40, 70] as const)[help] - this.looksOn;
      const isThere = driver.s > from && driver.s < layBy.into;
      return isThere && heads !== 'right'
        ? { says: 'driveAside', tone: 'tip', about: 'signal' }
        : undefined;
    }
    if (this.waiting.length > 0) {
      if (driver.speed < 0.3) return { says: 'waitForQueue', tone: 'tip' };
      const nears = noseOf(driver) > layBy.stops - ([21, 28, 38] as const)[help];
      return nears && this.hears('stopAside')
        ? { says: 'stopAside', tone: 'tip', about: 'brake' }
        : undefined;
    }
    const isFree = traffic.hasRoom(driver, laneAt(road, 'edge', driver.s)!);
    return isFree && heads !== 'left'
      ? { says: 'freeLeft', tone: 'tip', about: 'signal' }
      : undefined;
  }

  protected saw(): RoadJudged[] {
    return [this.good({ subject: 'aside', why: 'letBy' })];
  }
}
