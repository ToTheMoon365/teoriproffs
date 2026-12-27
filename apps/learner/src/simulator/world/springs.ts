// How things move that have weight: the camera that flies, the head that turns
// and the body of a car on its springs. Every step is worked out exactly, so a
// phone that draws fewer pictures shows the same movement (SWR-APP-357).

/** What follows a place as if a spring pulled it there. */
export class Spring {
  at = 0;
  speed = 0;
  private readonly beat: number;
  private readonly damped: number;
  /** Where the place was that it follows. */
  private to = 0;

  /** `beat` is how fast it is, in radians a second. A spring that is `damped` by 1 never goes too far, and one by less swings back. */
  constructor(beat: number, damped = 1) {
    this.beat = beat;
    this.damped = damped;
  }

  /** Stands still at a place, as if it had always been there. */
  rest(at = 0): void {
    this.at = this.to = at;
    this.speed = 0;
  }

  /** Moves on towards a place, by some seconds. Gives where it is then. Another `beat` makes it stiffer or softer for now. */
  step(seconds: number, to: number, beat = this.beat): number {
    const { damped } = this;
    const off = this.at - to;
    const fades = Math.exp(-beat * damped * seconds);
    const swing = beat * Math.sqrt(1 - damped * damped);
    // Without a swing the sine and its beat are both nothing, and only the time is left.
    const [cos, sin] =
      swing > 0 ? [Math.cos(swing * seconds), Math.sin(swing * seconds) / swing] : [1, seconds];
    const { speed } = this;
    this.at = to + fades * (off * cos + (speed + damped * beat * off) * sin);
    this.speed = fades * (speed * cos - (damped * beat * speed + beat * beat * off) * sin);
    return this.at;
  }

  /**
   * Follows a place that has moved evenly since the last time. It comes as far
   * behind whatever the pace of the pictures, so that nothing jerks when the
   * phone leaves one out.
   */
  follow(seconds: number, to: number, beat = this.beat): number {
    const from = this.to;
    this.to = to;
    if (seconds === 0) return this.at;
    // Seen from a point that goes on just as fast, so far behind the place, it is a spring like any other.
    const pace = (to - from) / seconds;
    const behind = (2 * this.damped * pace) / beat;
    this.at += behind - from;
    this.speed -= pace;
    this.step(seconds, 0, beat);
    this.at += to - behind;
    this.speed += pace;
    return this.at;
  }
}

/**
 * What is left of the way to a place. It sets off softly, is fastest on the
 * way and lands without a jolt, and who changes the place halfway keeps the
 * speed. Four springs in a row move so, each of which follows the one before.
 */
export class Glide {
  left = 0;
  speed = 0;
  private pull = 0;
  private jerk = 0;
  private pace = 7;

  /** Is there. */
  end(): void {
    this.left = this.speed = this.pull = this.jerk = 0;
  }

  /**
   * Has another way left from now on, and goes on from the speed that it has.
   * At a `pace` of 7 half of the way takes half a second, and nearly all of it 1.4.
   */
  turn(left: number, speed: number, pace = this.pace): void {
    this.left = left;
    this.speed = speed;
    this.pace = pace;
  }

  step(seconds: number): number {
    const { pace, left, speed, pull, jerk } = this;
    const [p2, p3] = [pace * pace, pace * pace * pace];
    // What fades away is a curve of the third degree.
    const b = speed + pace * left;
    const c = (pull + 2 * pace * speed + p2 * left) / 2;
    const d = (jerk + 3 * pace * pull + 3 * p2 * speed + p3 * left) / 6;
    const y = left + seconds * (b + seconds * (c + seconds * d));
    const y1 = b + seconds * (2 * c + seconds * 3 * d);
    const y2 = 2 * c + seconds * 6 * d;
    const y3 = 6 * d;
    const fades = Math.exp(-pace * seconds);
    this.left = fades * y;
    this.speed = fades * (y1 - pace * y);
    this.pull = fades * (y2 - 2 * pace * y1 + p2 * y);
    this.jerk = fades * (y3 - 3 * pace * y2 + 3 * p2 * y1 - p3 * y);
    return this.left;
  }
}
