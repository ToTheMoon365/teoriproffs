// The way past somebody slow in the lane of those who come towards: one waits
// behind them until it is free for long enough, drives past, and goes back to
// the right (3 kap. 32, 36 and 37 §§).
import type { Help } from '../../teacher.ts';

import { sideRoads } from '../country-road.ts';
import { CountryTeacher } from './teacher.ts';
import { gapTo, hasLeft, noseOf, tailOf, type RoadDriver } from '../driver.ts';
import type { RoadJudged } from '../remarks.ts';
import type { RoadLine } from '../sayings.ts';
import type { Around, Came } from '../teacher.ts';

/** How much time has to be left before somebody who comes towards for the teacher to say that it is free, in seconds. */
const freeWith = 4;
/** For so long one may stay behind somebody slow although it is free, in seconds, and so long a drive takes at most. */
const stays = { long: 14, most: 50 };

export class OvertakingTeacher extends CountryTeacher {
  /** Whom the learner drives past. */
  private readonly slow: RoadDriver;
  /** For how long, in seconds: behind them with a free lane, and beside them without the gas. */
  private readonly lasting = { free: 0, noGas: 0 };
  private backAt: number | undefined;

  constructor(around: Around, event: 'tractor' | 'cyclist', help: Help) {
    super(around, event, help);
    this.slow = around.about[0]!;
  }

  private get isPast(): boolean {
    return tailOf(this.car.driver) > noseOf(this.slow);
  }

  /** Whether the learner has come up behind the slow one and has it ahead still. */
  private get isBehind(): boolean {
    const { car, slow } = this;
    const { driver } = car;
    if (this.isPast || hasLeft(slow) || driver.lane.id !== 'right') return false;
    return gapTo(driver, slow) < driver.speed * 3.6 + 12;
  }

  protected looks(seconds: number): void {
    const { car, lasting, traffic } = this;
    const { driver } = car;
    // Beside somebody one does not wait: the lane belongs to others.
    const isBeside = driver.lane.id === 'left' && !this.isPast;
    const waits = isBeside && !car.gas && driver.speed < car.limit * 0.9;
    lasting.noGas = waits ? lasting.noGas + seconds : 0;
    const met = this.isBehind ? traffic.meetsNow() : undefined;
    const isFree = this.isBehind && (met === undefined || met.spare > freeWith);
    lasting.free = isFree ? lasting.free + seconds : 0;
    // Whoever is behind a tractor can wait until it turns off. A cyclist goes on.
    if (this.event === 'cyclist' && lasting.free > stays.long) {
      this.note({ subject: 'passing', why: 'stayed' }, 'help');
    }
  }

  protected override isOver({ to }: Came): void {
    if (to.id !== 'right' || !this.isPast) return;
    this.backAt = this.time;
    if (!this.seen.has('passing') && !this.seen.has('lane')) this.praises('goodBack');
  }

  protected isDone(): boolean {
    const { car, slow, time } = this;
    const { driver } = car;
    if (this.isLongAgo(this.backAt, 2.2)) return true;
    if (driver.lane.id !== 'right' || this.changes) return time > 75;
    const waited = hasLeft(slow) && driver.s > sideRoads.farm.at + 14;
    return waited || time > stays.most || driver.s > 1545;
  }

  protected override urges(): RoadLine | undefined {
    if (this.lasting.noGas > ([2, 1, 0.4] as const)[this.help]) {
      return { says: 'passOn', tone: 'tip', about: 'pedal' };
    }
    return super.urges();
  }

  protected hint(): RoadLine | undefined {
    const { car, help, lasting, traffic } = this;
    const { driver } = car;
    if (this.changes || !this.isBehind) return undefined;
    if (car.waitsFor !== undefined) {
      return { says: 'waitForMeeting', tone: 'tip', about: 'signal', who: car.waitsFor.id };
    }
    if (lasting.free > 0) {
      return driver.signal === 'straight' && lasting.free > ([5, 2.2, 0.6] as const)[help]
        ? { says: 'freeToPass', tone: 'tip', about: 'signal' }
        : undefined;
    }
    const met = traffic.meetsNow();
    return met !== undefined && help > 0 && (help === 2 || driver.signal === 'left')
      ? { says: 'waitForMeeting', tone: 'tip', about: 'signal', who: met.who.id }
      : undefined;
  }

  protected saw(): RoadJudged[] {
    const { came } = this;
    const waited = !this.isPast || hasLeft(this.slow);
    return [
      this.good({ subject: 'passing', why: waited ? 'waited' : 'free' }),
      this.good({ subject: 'distance', why: 'kept' }),
      ...(came === undefined
        ? []
        : [
            this.good({ subject: 'lane', why: 'back' }),
            this.good({ subject: 'signals', why: 'inTime' }),
          ]),
    ];
  }
}
