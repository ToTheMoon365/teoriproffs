// Animals by the road: one slows down for the first one, and waits, because
// there are often more of them (3 kap. 14 §).
import type { Help } from '../../teacher.ts';

import { CountryTeacher } from './teacher.ts';
import type { Deer } from '../deer.ts';
import { noseOf, tailOf } from '../driver.ts';
import type { RoadJudged } from '../remarks.ts';
import type { RoadLine } from '../sayings.ts';
import type { Around, Braking } from '../teacher.ts';

/** So slowly one drives where there may be another one, in m/s, and for so long one may hold the gas there, in seconds. */
const slowly = 7.5;
const tooSoon = 0.5;

export class DeerTeacher extends CountryTeacher {
  private readonly deer: Deer;
  /** For how long, in seconds: with a deer on the road and no brake, and with the gas on between the two. */
  private readonly lasting = { runs: 0, goes: 0 };
  /** When the last of them left the road. */
  private goneAt: number | undefined;

  constructor(around: Around, help: Help) {
    super(around, 'deer', help);
    this.deer = around.deer!;
  }

  /** Whether the car has the place ahead where they come over the road. */
  private get isBefore(): boolean {
    return noseOf(this.car.driver) < this.deer.at;
  }

  /** Whether the first one is over, and the other one has not come yet. */
  private get isBetween(): boolean {
    const { began, followed, stops } = this.deer;
    return began !== undefined && followed === undefined && stops === undefined && this.isBefore;
  }

  protected looks(seconds: number): void {
    const { car, deer, lasting } = this;
    const { speed } = car.driver;
    const { followed, stops, isDue } = deer;
    const room = stops === undefined ? Infinity : Math.max(stops - noseOf(car.driver), 0.5);
    // Whoever is slow already does not have to brake.
    const has = speed ** 2 / (2 * room) > 0.8;
    lasting.runs = has && !this.slowsDown ? lasting.runs + seconds : 0;
    lasting.goes = this.isBetween && car.gas && speed > slowly ? lasting.goes + seconds : 0;
    if (
      lasting.goes > tooSoon &&
      !isDue &&
      this.note({ subject: 'animal', why: 'early' }, 'help')
    ) {
      this.says({ says: 'moreDeer', tone: 'warn', about: 'pedal' });
    }
    // The other one does not run when the car could not stop for it, and that is what the learner hears.
    if (isDue && followed === undefined && this.isBefore && speed > slowly) {
      if (this.note({ subject: 'animal', why: 'fast' }, 'miss')) {
        this.says({ says: 'tooFastForDeer', tone: 'stop', about: 'brake' });
      }
    }
    if (this.goneAt !== undefined || followed === undefined || stops !== undefined) return;
    this.goneAt = this.time;
    if (!this.seen.has('animal')) this.praises('goodBrake');
  }

  protected override mustBrakeHere(hardest: number): Braking | undefined {
    const { car, deer } = this;
    const { driver } = car;
    const { stops } = deer;
    if (stops === undefined || noseOf(driver) > stops) return undefined;
    const room = stops - 1.5 - noseOf(driver);
    if (driver.speed ** 2 / (2 * Math.max(room, 0.4)) <= hardest) return undefined;
    this.note({ subject: 'animal', why: 'braked' }, 'miss');
    this.says({ says: 'brakeForDeer', tone: 'stop', about: 'brake' });
    return { until: () => driver.speed < 0.05 || deer.stops === undefined };
  }

  /** From when the first one runs until the last one is gone there is a reason to be slow, and to brake hard. */
  protected override hasReason(): boolean {
    if (this.deer.began === undefined || !this.isBefore) return false;
    return this.goneAt === undefined || this.since(this.goneAt) < 2;
  }
  protected override mayBrakeHard(): boolean {
    return this.hasReason();
  }

  protected isDone(): boolean {
    return tailOf(this.car.driver) > this.deer.at + 22 || this.time > 75;
  }

  protected hint(): RoadLine | undefined {
    const { car, help, lasting, deer } = this;
    if (lasting.runs > ([0.9, 0.45, 0.1] as const)[help]) {
      return { says: 'brakeForDeer', tone: 'warn', about: 'brake' };
    }
    const nears = this.isBetween && !deer.isDue && car.driver.speed > slowly;
    return nears && help > 0 ? { says: 'moreDeer', tone: 'tip', about: 'pedal' } : undefined;
  }

  protected saw(): RoadJudged[] {
    return [this.good({ subject: 'animal', why: 'waited' })];
  }
}
