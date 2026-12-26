// How sharp the picture is, and how often it is drawn. A scene that rests is as sharp as the screen itself,
// and one that moves is as sharp as the phone can keep up with.

/** How many points the picture can have for each of the page's, beside those that the screen has. */
const STEPS = [2.5, 2, 1.65, 1.35, 1.1, 1];
/** So many pictures are looked at together, or as many as come in so many milliseconds, and so many are left out after a change. */
const LOOK = 45,
  LOOK_FOR = 600,
  SKIP = 10;
/** The slowest that a scene may move, which is 48 pictures a second, and the slowest that one may rest. */
const SLOWEST = { moves: 20.8, rests: 25 };
/** How long a sharper picture waits for its next try after it was too much, in milliseconds. */
const WAIT = [8000, 64000];

export class Pace {
  /** `screen` is how many points the screen has, and `kept` what the device managed the last time. */
  constructor(screen, kept = {}) {
    const most = Math.min(screen, 3);
    this.steps = [most, ...STEPS.filter((v) => v < most)];
    // A phone starts with two points when the scene moves, and then tries more.
    this.moves = this.level(kept.moves ?? 2);
    this.rests = this.level(kept.rests ?? most);
    this.now = this.rests;
    this.still = 0;
    this.gaps = [];
    this.long = 0;
    this.skip = SKIP;
    // How long the screen itself takes between two pictures, and how many of them there were in a second.
    this.beat = 17;
    this.speed = 0;
  }
  /**
   * The sharpness of a scene that moves, or of one that rests: how many looks in a row were good enough or
   * too slow, how long it has been seen, how long a sharper one has to wait, what the points were before
   * they became fewer, and how long fewer points are no help.
   */
  level(sharpness) {
    const step = this.steps.findIndex((v) => v <= sharpness + 0.01);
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
  get ratio() {
    return this.steps[this.now.step];
  }
  /** Whether the next picture can wait. A scene that rests is drawn 60 times a second at most, which saves the battery. */
  waits(gap, moving) {
    return !moving && this.now === this.rests && gap < 10.5;
  }
  /** Takes in how long after the last picture this one came. Gives the new sharpness when it changes. */
  next(gap, moving) {
    this.still = moving ? 0 : this.still + gap;
    const now = moving ? this.moves : this.still > 450 ? this.rests : this.now,
      before = this.ratio;
    if (now !== this.now) {
      this.now = now;
      this.again();
      return this.ratio === before ? null : this.ratio;
    }
    // One long wait is a new scene or a page that was hidden, and says nothing of the drawing. Many in a
    // row are a phone that cannot keep up at all.
    this.long = gap > 120 ? this.long + 1 : 0;
    if (this.long > 0 && this.long < 4) {
      this.again();
      return null;
    }
    now.since += gap;
    now.deaf -= gap;
    if (this.skip > 0) this.skip--;
    else this.gaps.push(gap);
    const seen = this.gaps.reduce((sum, v) => sum + v, 0);
    if (this.gaps.length < LOOK && (seen < LOOK_FOR || this.gaps.length < 6)) return null;
    const sorted = this.gaps.sort((a, b) => a - b),
      at = (part) => sorted[Math.floor(sorted.length * part)];
    if (moving) {
      this.beat = Math.min(this.beat, at(0.3));
      this.speed = Math.round(1000 / at(0.5));
    }
    this.gaps = [];
    const step = this.judge(now, at(0.8));
    if (step === now.step) return null;
    Object.assign(now, { step, good: 0, slow: 0, since: 0 });
    this.again();
    return this.ratio;
  }
  /** The step to go to, from how long the slower pictures of a look took. */
  judge(level, gap) {
    const { step, fell } = level;
    if (fell) {
      level.fell = null;
      if (gap > fell.gap * 0.9) {
        // Fewer points did not help, so something else takes the time, and the picture gets its points back.
        level.deaf = WAIT[0] * 2;
        return fell.step;
      }
    }
    // Sharper than two points a phone has to keep the pace of its screen.
    const enough =
      level === this.rests ? SLOWEST.rests : this.ratio > 2 ? this.beat * 1.3 : SLOWEST.moves;
    if (gap <= enough) {
      level.slow = 0;
      level.good++;
      return step > 0 && level.good >= 3 && level.since >= level.wait ? step - 1 : step;
    }
    level.good = 0;
    level.slow++;
    // One slow look may be a sheet that opens. A picture that takes far too long does not wait for another.
    const sure = level.slow > 1 || gap > enough * 2;
    if (!sure || level.deaf > 0 || step === this.steps.length - 1) return step;
    level.fell = { step, gap };
    level.wait = Math.min(Math.max(level.wait * 2, WAIT[0]), WAIT[1]);
    // Half the points take about half the time, so the phone comes to its own sharpness at once.
    const right = this.ratio * Math.sqrt(enough / gap),
      next = this.steps.findIndex((v) => v <= right);
    return Math.max(step + 1, next < 0 ? this.steps.length - 1 : next);
  }
  again() {
    this.gaps = [];
    this.skip = SKIP;
  }
  /** What the device remembers to the next time. */
  get kept() {
    return { moves: this.steps[this.moves.step], rests: this.steps[this.rests.step] };
  }
}
