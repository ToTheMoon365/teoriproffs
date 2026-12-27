// Whether everyone has driven to where the next picture shows them. If not, as
// when they are back at the line or a film goes on from another step, the camera
// is there at once and the last picture melts away. In a drive that would look as
// if the picture skipped (SWR-APP-479).
import type { Moment, Track } from '@teoriproffs/simulator';

/** Nobody drives farther in a second than this, and less than so much besides is no jump, in metres. */
const [fastest, least] = [45, 0.5];

/** Where everyone is, and the way of the learner's car when it can take another one. */
export interface Standing {
  readonly now: readonly Moment[];
  readonly way?: Track | undefined;
}

/** Whether somebody has not driven from where they were. The learner is `first`. The others count while one sees them. */
export function haveJumped(
  { now, way }: Standing,
  before: Standing,
  first: number,
  seconds: number,
): boolean {
  const most = fastest * seconds + least;
  return now.some(({ at, gone }, index) => {
    const last = before.now[index]!;
    if (index !== first) {
      if (gone || last.gone) return false;
    } else if (way !== undefined && before.way !== undefined && way !== before.way) {
      // The car goes on along another way, whose metres count from another place.
      const [here, there] = [way.at(at), before.way.at(last.at)];
      return Math.hypot(here.x - there.x, here.y - there.y) > most;
    }
    return at < last.at - 0.05 || at > last.at + most;
  });
}
