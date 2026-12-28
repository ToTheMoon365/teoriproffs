// The distance on a country road: to somebody ahead who slows down and turns
// off, and with somebody close behind (3 kap. 2 and 16 §§).
import type { Help } from '../../teacher.ts';

import { sideRoads } from '../country-road.ts';
import { CountryTeacher } from './teacher.ts';
import { gapTo, hasLeft, type RoadDriver } from '../driver.ts';
import type { RoadJudged } from '../remarks.ts';
import type { RoadLine } from '../sayings.ts';
import type { Around } from '../teacher.ts';

/** With somebody close behind one needs so many seconds to who is ahead when they slow down. */
const longer = { least: 2.3, wanted: 3.4 };

export class FollowingTeacher extends CountryTeacher {
  /** Who turns off ahead of the learner. */
  private readonly turns: RoadDriver;
  private leftAt: number | undefined;
  private sawIt = false;
  /** For how long, in seconds: with too short a distance ahead, and with the gas on while they slow down. */
  private readonly lasting = { short: 0, gas: 0 };

  constructor(around: Around, event: 'ahead' | 'closeBehind', help: Help) {
    super(around, event, help);
    this.turns = around.about.find(({ turnsOff }) => turnsOff !== undefined)!;
  }

  /** How many seconds it is to who turns off. */
  private get seconds(): number {
    const { driver } = this.car;
    return gapTo(driver, this.turns) / Math.max(driver.speed, 1);
  }

  /** Whether somebody ahead is about to turn off. */
  private get isTurning(): boolean {
    return this.turns.signal !== 'straight' && this.leftAt === undefined;
  }

  protected looks(): void {
    const { turns, event } = this;
    if (this.isTurning && !this.sawIt) {
      this.sawIt = true;
      if (event === 'closeBehind' && this.seconds < longer.least) {
        this.note({ subject: 'distance', why: 'close' }, 'help', turns);
      }
    }
    if (this.leftAt !== undefined || !hasLeft(turns)) return;
    this.leftAt = this.time;
    if (!this.seen.has('distance') && !this.seen.has('flow')) this.praises('goodDistance');
  }

  /** Who is behind somebody who turns off is slow for a while. */
  protected override hasReason(): boolean {
    return this.isTurning || this.since(this.leftAt) < 2.5;
  }

  protected isDone(): boolean {
    const isPast = this.car.driver.s > sideRoads.first.at + 8;
    return (this.isLongAgo(this.leftAt, 2.4) && isPast) || this.time > 75;
  }

  protected hint(seconds: number): RoadLine | undefined {
    const { car, help, turns, event, lasting } = this;
    if (this.changes) return undefined;
    lasting.gas = this.isTurning && car.gas ? lasting.gas + seconds : 0;
    if (lasting.gas > ([1.6, 0.8, 0.1] as const)[help]) {
      return { says: 'easeOff', tone: 'tip', about: 'pedal', who: turns.id };
    }
    if (event !== 'closeBehind' || this.leftAt !== undefined) return undefined;
    const short = this.seconds < longer.wanted && car.gas;
    lasting.short = short ? lasting.short + seconds : 0;
    return lasting.short > ([5, 2.6, 0.8] as const)[help]
      ? { says: 'longerGap', tone: 'tip', about: 'pedal' }
      : undefined;
  }

  protected saw(): RoadJudged[] {
    const why = this.event === 'closeBehind' ? 'longer' : 'kept';
    return [this.good({ subject: 'distance', why }), this.good({ subject: 'flow', why: 'soft' })];
  }
}
