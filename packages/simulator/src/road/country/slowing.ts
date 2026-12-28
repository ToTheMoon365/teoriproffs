// The speed on a country road where one has to slow down in time: before a
// sharp bend, and at the sign of a village (3 kap. 15 and 17 §§). Out of the
// village one waits with the speed for its next sign.
import { bendAt, countryLimits, sharpBend, village } from '../country-road.ts';
import { CountryTeacher } from './teacher.ts';
import type { RoadJudged } from '../remarks.ts';
import type { RoadLine } from '../sayings.ts';
import type { Braking } from '../teacher.ts';

/** How much the car is pressed outwards in a bend before it is a tip and before it is a fault, in m/s². */
const pressed = { much: 3.2, tooMuch: 4.5 };
/** How fast one is in the sharp bend at most without being pressed outwards much, and how fast the teacher makes the car, in m/s. */
const most = Math.sqrt(pressed.much * sharpBend.radius);
const teachers = 16.4;
/** The road bends as much as it does so far into the bend, in metres. */
const into = 12;
/** Neither a bend nor a sign is a reason to be slower than so, in m/s. */
const slowest = 7;

/** Before the bend, not in it. */
export class BendTeacher extends CountryTeacher {
  /** Whether the car is in the bend. */
  private get isIn(): boolean {
    const { s } = this.car.driver;
    return s > sharpBend.from + into && s < sharpBend.to - into;
  }

  protected looks(): void {
    const { car, seen } = this;
    const { speed, s, pull } = car.driver;
    const out = speed ** 2 * bendAt(s);
    if (out > pressed.much && s > sharpBend.from) {
      const grade = out > pressed.tooMuch ? 'miss' : 'help';
      if (this.note({ subject: 'speed', why: 'bend' }, grade)) this.tooFast(grade);
    }
    if (this.isIn && car.brake && !car.braked && pull < -1.5) {
      if (this.note({ subject: 'speed', why: 'inBend' }, 'help')) {
        this.says({ says: 'brakesInBend', tone: 'warn', about: 'brake' });
      }
    }
    const middle = (sharpBend.from + sharpBend.to) / 2;
    if (s > middle && s < middle + 1 && !seen.has('speed') && !seen.has('flow')) {
      this.praises('goodBend');
    }
  }

  private tooFast(grade: 'help' | 'miss'): void {
    this.says({ says: 'tooFastInBend', tone: grade === 'miss' ? 'stop' : 'warn', about: 'brake' });
  }

  protected override mustBrakeHere(hardest: number): Braking | undefined {
    const { driver } = this.car;
    const { speed, s } = driver;
    const room = sharpBend.from + into - s;
    const isTooFast =
      room > 0
        ? (speed ** 2 - most ** 2) / (2 * Math.max(room, 0.4)) > hardest
        : this.isIn && speed ** 2 * bendAt(s) > pressed.tooMuch;
    if (speed < most || !isTooFast) return undefined;
    this.note({ subject: 'speed', why: 'bend' }, 'miss');
    this.tooFast('miss');
    return { until: () => driver.speed <= teachers };
  }

  protected override hasReason(): boolean {
    const { s, speed } = this.car.driver;
    return s > sharpBend.sign - 20 && s < sharpBend.to && speed > slowest;
  }

  protected isDone(): boolean {
    return this.car.driver.s > sharpBend.to + 22 || this.time > 75;
  }

  protected hint(): RoadLine | undefined {
    const { car, help } = this;
    const { speed, s } = car.driver;
    const from = sharpBend.from - ([75, 112, 148] as const)[help];
    return speed > most - 0.8 && s > from && s < sharpBend.from && this.hears('slowForBend')
      ? { says: 'slowForBend', tone: 'tip', about: 'brake' }
      : undefined;
  }

  protected saw(): RoadJudged[] {
    return [this.good({ subject: 'speed', why: 'beforeBend' })];
  }
}

/** How much faster than the sign says one may be at it, before it is a tip and before it is a fault, in km/h. */
const over = { much: 5, tooMuch: 15 };
/** So much faster than that the car may get before the sign that ends a village, while the learner hears that they have to wait for it, in km/h. */
const whileHeard = 10;

/** The new speed holds from the sign on. */
export class VillageTeacher extends CountryTeacher {
  private wasAt = this.car.driver.s;

  protected looks(): void {
    const { s, speed } = this.car.driver;
    const { wasAt } = this;
    this.wasAt = s;
    if (wasAt >= village.from || s < village.from) return;
    const faster = speed * 3.6 - countryLimits.village;
    if (faster > over.much) {
      const grade = faster > over.tooMuch ? 'miss' : 'help';
      this.note({ subject: 'speed', why: 'pastSign' }, grade);
      this.says({ says: 'slowForVillage', tone: 'warn', about: 'brake' });
    } else if (!this.seen.has('flow')) this.praises('goodSign');
  }

  protected override hasReason(): boolean {
    const { s, speed } = this.car.driver;
    return s > village.from - 170 && s < village.from && speed > slowest;
  }

  protected isDone(): boolean {
    return this.car.driver.s > village.from + 85 || this.time > 75;
  }

  protected hint(): RoadLine | undefined {
    const { car, help } = this;
    const { speed, s } = car.driver;
    const from = village.from - ([62, 98, 135] as const)[help];
    return speed * 3.6 > countryLimits.village + over.much &&
      s > from &&
      this.hears('slowForVillage')
      ? { says: 'slowForVillage', tone: 'tip', about: 'brake' }
      : undefined;
  }

  protected saw(): RoadJudged[] {
    return [this.good({ subject: 'speed', why: 'atSign' })];
  }
}

/** Out of the village the lower speed holds until its sign, however few houses are left. */
export class OutOfVillageTeacher extends CountryTeacher {
  /** When the car came past the sign. */
  private outAt: number | undefined;
  /** Whether the learner has heard that the speed of the village holds until the sign. */
  private knows = false;

  /** How much faster the car goes than one may in the village, in km/h. */
  private get faster(): number {
    return this.car.driver.speed * 3.6 - countryLimits.village;
  }

  protected looks(): void {
    const { faster, seen } = this;
    if (this.outAt !== undefined) return;
    if (this.car.driver.s >= village.to) {
      this.outAt = this.time;
      if (!seen.has('speed') && !seen.has('flow')) this.praises('goodUntilSign');
      return;
    }
    if (faster <= whileHeard) return;
    const grade = faster > over.tooMuch ? 'miss' : 'help';
    if (!this.note({ subject: 'speed', why: 'beforeSign' }, grade)) return;
    this.says({ says: 'waitForSign', tone: grade === 'miss' ? 'stop' : 'warn', about: 'pedal' });
  }

  protected isDone(): boolean {
    return this.isLongAgo(this.outAt, 5) || this.time > 75;
  }

  /** What was said once holds until the sign. */
  protected override get goal(): RoadLine {
    return this.knows && this.outAt === undefined
      ? { says: 'waitForSign', tone: 'task' }
      : super.goal;
  }

  protected hint(): RoadLine | undefined {
    const { car, help, outAt } = this;
    if (outAt === undefined) {
      if (!car.gas || this.faster < ([4, 3, -1.2] as const)[help]) return undefined;
      this.knows = true;
      return { says: 'waitForSign', tone: 'tip', about: 'pedal' };
    }
    return this.isLongAgo(outAt, ([2.5, 1.5, 0.3] as const)[help]) && !this.speedsUp() && !car.gas
      ? { says: 'fasterNow', tone: 'tip', about: 'pedal' }
      : undefined;
  }

  protected saw(): RoadJudged[] {
    return [this.good({ subject: 'speed', why: 'fromSign' })];
  }
}
