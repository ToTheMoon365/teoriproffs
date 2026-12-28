// Somebody behind drives past the learner, who keeps to the right and does not
// speed up until they are past (3 kap. 38 §).
import type { Help } from '../../teacher.ts';

import { CountryTeacher } from './teacher.ts';
import { noseOf, tailOf, type RoadDriver } from '../driver.ts';
import type { RoadJudged } from '../remarks.ts';
import type { RoadLine } from '../sayings.ts';
import type { Around } from '../teacher.ts';

/** So long it takes from their arrow until they are on their way out and one has seen it, in seconds. */
const notices = 1.7;
/** So much faster than one was then is a little too much, and too much, in m/s. */
const faster = { some: 0.9, much: 2.2 };
/** They are past when their tail is so far ahead of the learner's car, in metres. */
const ahead = 3;
/** So long the drive goes on after that, and at most, in seconds. */
const goesOn = { after: 6.2, most: 45 };

export class OvertakenTeacher extends CountryTeacher {
  /** Who drives past. */
  private readonly who: RoadDriver;
  /** For how long they have shown that they do, in seconds, and the lowest speed that the learner has had since one had to see it. */
  private shown = 0;
  private slowest = Infinity;
  private pastAt: number | undefined;

  constructor(around: Around, help: Help) {
    super(around, 'overtaken', help);
    this.who = around.about[0]!;
  }

  /** Whether they are driving past the learner now. */
  private get isPassing(): boolean {
    return this.shown > 0 && this.pastAt === undefined;
  }

  protected looks(seconds: number): void {
    const { car, who } = this;
    const { driver } = car;
    if (this.traffic.passer?.hasBegun === true) this.shown += seconds;
    if (!this.isPassing) return;
    if (tailOf(who) > noseOf(driver) + ahead) {
      this.pastAt = this.time;
      if (!this.seen.has('passing') && !this.seen.has('flow')) this.praises('goodLet');
      return;
    }
    if (this.shown < notices) return;
    this.slowest = Math.min(this.slowest, driver.speed);
    const more = driver.speed - this.slowest;
    if (more > faster.some) this.note({ subject: 'passing', why: 'spedUp' }, 'help', who);
    if (more > faster.much && this.note({ subject: 'passing', why: 'spedUp' }, 'miss', who)) {
      this.says({ says: 'spedUp', tone: 'stop', about: 'pedal' }, who);
    }
  }

  /** Until they are past there is no hurry. */
  protected override hasReason(): boolean {
    return this.pastAt === undefined || this.since(this.pastAt) < 3;
  }

  protected isDone(): boolean {
    return this.isLongAgo(this.pastAt, goesOn.after) || this.time > goesOn.most;
  }

  protected hint(): RoadLine | undefined {
    const { car, help, who } = this;
    if (this.isPassing) {
      const says = help === 2 || (help === 1 && car.gas && this.shown > 0.5);
      return says ? { says: 'letPast', tone: 'tip', about: 'pedal', who: who.id } : undefined;
    }
    const isSlow = this.pastAt !== undefined && !car.gas && car.driver.speed < car.limit * 0.85;
    return isSlow && help > 0 ? { says: 'speedAgain', tone: 'tip', about: 'pedal' } : undefined;
  }

  protected saw(): RoadJudged[] {
    return [this.good({ subject: 'passing', why: 'letPast' }, this.who)];
  }
}
