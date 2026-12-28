// Past somebody who walks along the road, on the learner's side of it: one
// slows down, lets those who come towards drive by first, and gives them room.
// Without room one drives past slowly (2 kap. 1 § and 3 kap. 14 §).
import type { Help } from '../../teacher.ts';

import { noseOf, tailOf, takesToComeOver } from '../driver.ts';
import type { OnFoot } from '../on-foot.ts';
import { leavesAt } from '../passing.ts';
import type { RoadJudged } from '../remarks.ts';
import type { RoadLine } from '../sayings.ts';
import type { Around } from '../teacher.ts';
import { CountryTeacher } from './teacher.ts';

/** So much room beside them is enough, in metres. No provision has a number, so it is advice. */
const enough = 1.5;
/** As slow as this one can pass them with less room, and faster than that other one it is a fault, in km/h. */
const near = { slow: 38, fast: 60 };
/** From so far away there is a reason to drive slowly, in metres. */
const sees = 190;
/** Whoever is faster than so when they see them hears that one slows down, in km/h. */
const slowsTo = 52;
/** Who comes towards is there first when less time than this is left to go out and back, in seconds. */
const spares = 1.5;

export class WalkerTeacher extends CountryTeacher {
  private readonly onFoot: OnFoot;
  /** The least room beside them, in metres, and when the car was past them. */
  private room = Infinity;
  private passedAt: number | undefined;
  /** Whether the learner has heard that they drive past slowly, because there is no time to go out. */
  private slowly = false;

  constructor(around: Around, help: Help) {
    super(around, 'walker', help);
    this.onFoot = around.onFoot!;
  }

  /** How far it is to them from the front of the car, in metres. */
  private get left(): number {
    return this.onFoot.s - noseOf(this.car.driver);
  }

  protected looks(): void {
    const { car, onFoot, seen } = this;
    const { driver } = car;
    if (this.passedAt !== undefined || this.left > 0) return;
    if (onFoot.s < tailOf(driver)) {
      this.passedAt = this.time;
      if (!seen.has('walker') && !seen.has('flow') && this.room >= enough) this.praises('goodRoom');
      return;
    }
    this.room = Math.min(this.room, onFoot.roomTo(driver));
    const kmh = driver.speed * 3.6;
    if (this.room >= enough || kmh <= near.slow) return;
    const grade = kmh > near.fast ? 'miss' : 'help';
    if (!this.note({ subject: 'walker', why: 'close' }, grade)) return;
    this.says({ says: 'closeToWalker', tone: grade === 'miss' ? 'stop' : 'warn', about: 'pedal' });
  }

  protected override hasReason(): boolean {
    return this.passedAt === undefined && this.left < sees;
  }

  /** Until they are behind the car one has a reason to be in the other lane. */
  protected override mayStayLeft(): boolean {
    return this.passedAt === undefined && this.left < sees;
  }

  protected isDone(): boolean {
    const isBack = this.car.driver.lane.id === 'right' && !this.changes;
    return (isBack && this.isLongAgo(this.passedAt, 1.8)) || this.time > 75;
  }

  /** Until the car is past them, the learner drives slowly. */
  protected override get goal(): RoadLine {
    const { driver } = this.car;
    const stays = driver.lane.id === 'right' && !this.changes && this.car.heads !== 'left';
    return this.slowly && stays && this.passedAt === undefined
      ? { says: 'slowPast', tone: 'task' }
      : super.goal;
  }

  protected hint(): RoadLine | undefined {
    const { car, help, left, onFoot, traffic } = this;
    const { driver, heads, before } = car;
    const { speed } = driver;
    if (this.passedAt !== undefined || left < 0 || driver.lane.id === 'left') return undefined;
    if (left > ([125, 145, 175] as const)[help]) return undefined;
    const kmh = speed * 3.6;
    if (kmh > slowsTo && this.hears('slowForWalker')) {
      return { says: 'slowForWalker', tone: 'tip', about: 'brake' };
    }
    if (heads === 'left') return undefined;
    // So far the car comes before it is out of their way.
    const out = (before.out + leavesAt * takesToComeOver(speed)) * (speed + onFoot.speed);
    if (left < out + 4) {
      if (kmh <= near.slow - 4 || !this.hears('slowPast')) return undefined;
      this.slowly = true;
      return { says: 'slowPast', tone: 'tip', about: 'brake' };
    }
    if (left > out + ([8, 15, 24] as const)[help]) return undefined;
    const met = traffic.meetsNow();
    return met !== undefined && met.spare < spares
      ? { says: 'waitForMeeting', tone: 'tip', about: 'pedal', who: met.who.id }
      : { says: 'freeToPass', tone: 'tip', about: 'signal' };
  }

  protected saw(): RoadJudged[] {
    return [this.good({ subject: 'walker', why: this.room >= enough ? 'room' : 'slowly' })];
  }
}
