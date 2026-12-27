// The way past somebody slow in the lane of those who come towards: one waits
// behind them until it is free for long enough, drives past, and goes back to
// the right (3 kap. 32, 36 and 37 §§). Nobody does it where the line is whole,
// or when somebody behind has begun already (3 kap. 11 and 32 §§).
import type { Help } from '../../teacher.ts';

import { sideRoads } from '../country-road.ts';
import { CountryTeacher } from './teacher.ts';
import { gapTo, hasLeft, noseOf, tailOf, type RoadDriver } from '../driver.ts';
import type { Bars } from '../passing.ts';
import type { RoadJudged, RoadRemark } from '../remarks.ts';
import { wholeAt } from '../road.ts';
import type { RoadLine, RoadSaying } from '../sayings.ts';
import type { Around, Came } from '../teacher.ts';

/** The drives in which the learner drives past somebody. */
type Passed = 'tractor' | 'cyclist' | 'slowCar' | 'shortGap' | 'wholeLine' | 'passedFirst';

/**
 * How much time has to be left before somebody who comes towards for the
 * teacher to say that it is free, in seconds. The learner needs some of it to
 * hear it, to find the arrow and to press the gas, so what the teacher has said
 * stays true for a while.
 */
const freeWith = { says: 7, stays: 5.5 };
/** For so long one may stay behind somebody slow although it is free, in seconds, and so long a drive takes at most. */
const stays = { long: 14, most: 50 };

export class OvertakingTeacher extends CountryTeacher {
  /** Whom the learner drives past. */
  private readonly slow: RoadDriver;
  /** For how long, in seconds: behind them with a free lane, and beside them without the gas. */
  private readonly lasting = { free: 0, noGas: 0 };
  /** Why nobody may drive past them now, however free the other lane is. */
  private bars: Bars | undefined;
  private backAt: number | undefined;

  constructor(around: Around, event: Passed, help: Help) {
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
    if (this.isPast || driver.lane.id !== 'right') return false;
    // Nobody drives past somebody who is about to turn off.
    if (hasLeft(slow) || slow.signal !== 'straight') return false;
    return gapTo(driver, slow) < driver.speed * 3.6 + 12;
  }

  protected looks(seconds: number): void {
    const { car, lasting } = this;
    const { driver } = car;
    // Beside somebody one does not wait: the lane belongs to others.
    const isBeside = driver.lane.id === 'left' && !this.isPast;
    const waits = isBeside && !car.gas && driver.speed < car.limit * 0.9;
    lasting.noGas = waits ? lasting.noGas + seconds : 0;
    lasting.free = this.isFree() ? lasting.free + seconds : 0;
    // Whoever is behind a tractor can wait until it turns off. Everybody else goes on.
    if (this.event !== 'tractor' && lasting.free > stays.long) {
      this.note({ subject: 'passing', why: 'stayed' }, 'help');
    }
  }

  /** Whether the learner is behind them, and can drive past them now. */
  private isFree(): boolean {
    const { traffic, isBehind } = this;
    this.bars = isBehind ? traffic.barsNow() : undefined;
    if (!isBehind || this.bars !== undefined) return false;
    const met = traffic.meetsNow();
    const least = freeWith[this.line.says === 'freeToPass' ? 'stays' : 'says'];
    return (met === undefined || met.spare > least) && traffic.isClearLeft();
  }

  protected override isOver({ to }: Came): void {
    if (to.id !== 'right' || !this.isPast) return;
    this.backAt = this.time;
    if (!this.seen.has('passing') && !this.seen.has('lane')) this.praises('goodBack');
  }

  protected isDone(): boolean {
    const { backAt, car, slow, time } = this;
    const { driver } = car;
    if (backAt !== undefined) return this.isLongAgo(backAt, 2.2);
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
    const { car, bars, help, lasting, traffic } = this;
    if (this.changes || !this.isBehind) return undefined;
    if (car.waitsFor !== undefined) {
      const { id, lane } = car.waitsFor;
      const says = lane.towards === true ? 'waitForMeeting' : 'waitForPasser';
      return { says, tone: 'tip', about: 'signal', who: id };
    }
    if (lasting.free > 0) {
      return car.heads === 'straight' && lasting.free > ([3.5, 2, 0.6] as const)[help]
        ? { says: 'freeToPass', tone: 'tip', about: 'signal' }
        : undefined;
    }
    if (help === 0 || (help === 1 && car.heads !== 'left')) return undefined;
    if (bars !== undefined) {
      const { who } = bars;
      const says = this.waitsFor(bars);
      return { says, tone: 'tip', about: 'signal', ...(who !== undefined && { who: who.id }) };
    }
    const met = traffic.meetsNow();
    return met && { says: 'waitForMeeting', tone: 'tip', about: 'signal', who: met.who.id };
  }

  /** What one waits for behind them. */
  private waitsFor({ why }: Bars): RoadSaying {
    const { lane, s } = this.car.driver;
    if (why === 'behind') return 'waitForPasser';
    if (why === 'turns') return 'waitForTurn';
    return wholeAt(lane.beside.left!, s) === undefined ? 'waitForLine' : 'waitOnLine';
  }

  /** What went well in the way past them, by what this drive is about. */
  private get passed(): RoadRemark {
    if (this.backAt === undefined) return { subject: 'passing', why: 'waited' };
    if (this.event === 'wholeLine') return { subject: 'passing', why: 'afterLine' };
    if (this.event === 'passedFirst') return { subject: 'passing', why: 'letFirst' };
    return { subject: 'passing', why: 'free' };
  }

  protected saw(): RoadJudged[] {
    const { came, event, passed, traffic } = this;
    const who = event === 'passedFirst' ? traffic.passer?.who : undefined;
    return [
      this.good(passed, who),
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
