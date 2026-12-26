// How sharp the picture is, and how often it is drawn. A scene that rests is as
// sharp as the screen itself, and one that moves is as sharp as the phone can
// keep up with (SWR-APP-374).

/** How many points the picture can have for each dp, beside those that the screen has. */
const steps = [2.5, 2, 1.65, 1.35, 1.1, 1];
/** So many pictures are looked at together, or as many as come in so many milliseconds. */
const look = 45;
const lookFor = 600;
/** So many pictures are left out after a change. */
const skip = 10;
/** The slowest that a scene may move, which is 48 pictures a second, and the slowest that one may rest. */
const slowest = { moves: 20.8, rests: 25 };
/** How long a sharper picture waits for its next try after it was too much, in milliseconds. */
const wait = { first: 8_000, most: 64_000 };

/** How sharp the picture was the last time, in points for each dp. */
export interface Sharpness {
  readonly moves: number;
  readonly rests: number;
}

/** How a drive went on the phone (SYS-195), which a tester can read (SWR-APP-380). */
export interface DrivePace {
  /** Pictures in a second. */
  readonly pictures: number;
  /** The time within which 95 % of the pictures came after the one before, in milliseconds. */
  readonly within: number;
  /** The points for each dp. */
  readonly sharpness: number;
}

/** What the times between the pictures of a drive say, or null when it was shown as a still picture. */
export function drivePace(gaps: readonly number[], sharpness: number): DrivePace | null {
  if (gaps.length < 10) return null;
  const sorted = [...gaps].sort((a, b) => a - b);
  return {
    pictures: (1000 * gaps.length) / gaps.reduce((sum, gap) => sum + gap, 0),
    within: sorted[Math.ceil(0.95 * gaps.length) - 1]!,
    sharpness,
  };
}

/** The sharpness of a scene that moves, or of one that rests. */
interface Level {
  step: number;
  /** How many looks in a row were good enough, and how many were too slow. */
  good: number;
  slow: number;
  /** How long this sharpness has been seen, and how long a sharper one has to wait, in milliseconds. */
  since: number;
  wait: number;
  /** What the points were before they became fewer, and how slow that was, until the next look tells whether it helped. */
  fell: { step: number; gap: number } | null;
  /** How long fewer points are no help, because something else takes the time. */
  deaf: number;
}

export class Pace {
  private readonly steps: readonly number[];
  private readonly moves: Level;
  private readonly rests: Level;
  private now: Level;
  /** How long nothing has moved, in milliseconds. */
  private still = 0;
  private gaps: number[] = [];
  private long = 0;
  private left = skip;
  /** How long the screen itself takes between two pictures. */
  private beat = 17;

  /** `screen` is how many points the screen has for each dp, and `kept` what the phone managed the last time. */
  constructor(screen: number, kept?: Sharpness) {
    const most = Math.min(screen, 3);
    this.steps = [most, ...steps.filter((step) => step < most)];
    // The first time a phone starts with two points when the scene moves, and then tries more.
    this.moves = this.level(kept?.moves ?? 2);
    this.rests = this.level(kept?.rests ?? most);
    this.now = this.rests;
  }

  private level(sharpness: number): Level {
    const step = this.steps.findIndex((points) => points <= sharpness + 0.01);
    return {
      step: step < 0 ? this.steps.length - 1 : step,
      good: 0,
      slow: 0,
      since: 0,
      wait: 0,
      fell: null,
      deaf: 0,
    };
  }

  get ratio(): number {
    return this.steps[this.now.step]!;
  }

  /** What the phone remembers to the next time. */
  get kept(): Sharpness {
    return { moves: this.steps[this.moves.step]!, rests: this.steps[this.rests.step]! };
  }

  /** Whether the next picture can wait. A scene that rests is drawn 60 times a second at most, which saves the battery. */
  waits(gap: number, moving: boolean): boolean {
    return !moving && this.now === this.rests && gap < 10.5;
  }

  /** Takes in how long after the last picture this one came, and says whether the sharpness changed. */
  next(gap: number, moving: boolean): boolean {
    this.still = moving ? 0 : this.still + gap;
    const before = this.ratio;
    const now = moving ? this.moves : this.still > 450 ? this.rests : this.now;
    if (now !== this.now) {
      this.now = now;
      this.again();
      return this.ratio !== before;
    }
    // One long wait is a new scene or a page that was hidden, and says nothing of
    // the drawing. Many in a row are a phone that cannot keep up at all.
    this.long = gap > 120 ? this.long + 1 : 0;
    if (this.long > 0 && this.long < 4) {
      this.again();
      return false;
    }
    now.since += gap;
    now.deaf -= gap;
    if (this.left > 0) this.left -= 1;
    else this.gaps.push(gap);
    const seen = this.gaps.reduce((sum, each) => sum + each, 0);
    if (this.gaps.length < look && (seen < lookFor || this.gaps.length < 6)) return false;
    const sorted = this.gaps.sort((a, b) => a - b);
    const at = (part: number): number => sorted[Math.floor(sorted.length * part)]!;
    if (moving) this.beat = Math.min(this.beat, at(0.3));
    this.gaps = [];
    const step = this.judge(now, at(0.8));
    if (step === now.step) return false;
    now.step = step;
    now.good = now.slow = now.since = 0;
    this.again();
    return true;
  }

  /** The step to go to, from how long the slower pictures of a look took. */
  private judge(level: Level, gap: number): number {
    const { step, fell } = level;
    if (fell !== null) {
      level.fell = null;
      if (gap > fell.gap * 0.9) {
        // Fewer points did not help, so something else takes the time, and the picture gets its points back.
        level.deaf = wait.first * 2;
        return fell.step;
      }
    }
    // Sharper than two points a phone has to keep the pace of its screen.
    const enough =
      level === this.rests ? slowest.rests : this.ratio > 2 ? this.beat * 1.3 : slowest.moves;
    if (gap <= enough) {
      level.slow = 0;
      level.good += 1;
      return step > 0 && level.good >= 3 && level.since >= level.wait ? step - 1 : step;
    }
    level.good = 0;
    level.slow += 1;
    // One slow look may be a sheet that opens. A picture that takes far too long does not wait for another.
    const sure = level.slow > 1 || gap > enough * 2;
    if (!sure || level.deaf > 0 || step === this.steps.length - 1) return step;
    level.fell = { step, gap };
    level.wait = Math.min(Math.max(level.wait * 2, wait.first), wait.most);
    // Half the points take about half the time, so the phone comes to its own sharpness at once.
    const right = this.ratio * Math.sqrt(enough / gap);
    const next = this.steps.findIndex((points) => points <= right);
    return Math.max(step + 1, next < 0 ? this.steps.length - 1 : next);
  }

  private again(): void {
    this.gaps = [];
    this.left = skip;
  }
}
