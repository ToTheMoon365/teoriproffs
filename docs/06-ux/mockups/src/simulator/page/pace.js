// How sharp the picture is, and how often it is drawn. A scene that rests is as sharp as the screen itself,
// and one that moves is as sharp as the phone can keep up with.

/** How many points the picture can have for each of the page's, beside those that the screen has. */
const STEPS = [2.5, 2, 1.65, 1.35, 1.1, 0.9];
/** So many pictures are looked at together, and so many are left out after a change. */
const LOOK = 45,
  SKIP = 10;

export class Pace {
  /** `screen` is how many points the screen has, and `kept` what the device managed the last time. */
  constructor(screen, kept = {}) {
    const most = Math.min(screen, 3);
    this.steps = [most, ...STEPS.filter((v) => v < most)];
    const from = (v) => Math.max(0, this.steps.findIndex((s) => s <= v + 0.01));
    // A phone starts with two points when the scene moves, and then tries more.
    this.moves = { step: from(kept.moves ?? 2), roof: 0, good: 0 };
    this.rests = { step: from(kept.rests ?? most), roof: 0, good: 0 };
    this.now = this.rests;
    this.still = 0;
    this.gaps = [];
    this.skip = SKIP;
    // How long the screen itself takes between two pictures, and how many of them there were in a second.
    this.beat = 17;
    this.speed = 0;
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
    // A long wait is a new scene or a page that was hidden, and says nothing of the drawing.
    if (gap > 120) this.again();
    else if (this.skip > 0) this.skip--;
    else this.gaps.push(gap);
    if (this.gaps.length < LOOK) return null;
    const sorted = this.gaps.sort((a, b) => a - b),
      most = sorted[Math.floor(LOOK * 0.8)];
    this.gaps = [];
    if (now === this.moves) {
      this.beat = Math.min(this.beat, sorted[Math.floor(LOOK * 0.3)]);
      this.speed = Math.round(1000 / sorted[LOOK >> 1]);
    }
    // Sharper than two points a phone has to keep the pace of its screen, and else 57 pictures a second.
    const enough = now === this.rests ? 25 : before > 2 ? this.beat * 1.3 : 17.5;
    if (most > enough && now.step < this.steps.length - 1) {
      now.step++;
      now.roof = now.step;
      now.good = 0;
    } else if (most <= enough && now.step > now.roof && ++now.good >= 3) {
      now.step--;
      now.good = 0;
    }
    if (this.ratio === before) return null;
    this.again();
    return this.ratio;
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
