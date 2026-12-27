// Who yields to whom where one drives into a roundabout, and when there is
// room to drive in.
import { clamp } from './geometry.ts';
import type { Route } from './roundabout.ts';
import type { Road } from './scene.ts';
import { meetingOf, poseNow, temperOf, type Meeting, type Mover } from './traffic.ts';

/** Someone who drives through a roundabout. */
export interface Driver extends Mover {
  readonly from: Road;
  route: Route;
  /** Those whom it may meet in the ring behind its line, and where their ways run together. */
  meets: ReadonlyMap<Driver, Meeting>;
  /** Whom it waits for at the line now. */
  waitsFor: Driver | undefined;
}

/** Whom a driver may meet in the ring, by the ways that everyone drives now. */
export function meetingsOf(driver: Driver, everyone: readonly Driver[]): Map<Driver, Meeting> {
  const { line } = driver.route;
  return new Map(
    everyone.flatMap((other) => {
      const meeting = other === driver ? undefined : meetingOf(driver, other, line);
      return meeting === undefined ? [] : [[other, meeting] as const];
    }),
  );
}

/** Where the nose of someone is, and where its tail is, in metres along its way. */
export const noseOf = ({ at, size }: Mover): number => at + size.front;
export const tailOf = ({ at, size }: Mover): number => at - size.rear;

/** The shortest time in which someone comes so many metres on, as fast as the bends of the way allow, in seconds. */
function timeTo(mover: Mover, metres: number): number {
  const { way, size, at, allowed } = mover;
  const { pull } = temperOf(mover);
  let speed = Math.max(mover.speed, 0.6);
  // Who stands still needs a moment to get away.
  let time = mover.speed < 0.3 && metres > 0 ? 0.25 : 0;
  for (let on = 0; on < metres; on += 0.5) {
    const index = Math.round((at + size.axles[0] + on) / way.step);
    const most = Math.max(1, allowed[clamp(index, 0, allowed.length - 1)]!);
    const then = Math.min(most, Math.sqrt(speed * speed + pull));
    time += 1 / (speed + then);
    speed = then;
  }
  return time;
}

/** The room that a careful driver keeps to who comes and to who has just passed, in seconds. */
const roomBefore = 0.9;
const roomAfter = -0.2;

/**
 * Who is in the way of someone at the line of a roundabout, or undefined when
 * there is room to drive in (3 kap. 22 §). A careful driver also waits for who
 * drives in before them on another road.
 */
export function inTheWay(driver: Driver, unseen: (other: Driver) => boolean): Driver | undefined {
  const { route, way, size } = driver;
  const nose = noseOf(driver);
  const toLine = timeTo(driver, route.line - nose);
  for (const [other, meeting] of driver.meets) {
    const [theirNose, theirTail] = [noseOf(other), tailOf(other)];
    if (other.gone || theirTail > meeting.otherTo + 0.2 || unseen(other)) continue;
    // Nobody waits for someone who stands and waits, or who is far away.
    if (other.waitsFor !== undefined && other.speed < 0.3) continue;
    if (meeting.otherFrom - theirNose > 80) continue;
    // Who has not driven in yet yields too, and only counts when they are there first.
    const left = other.route.line - theirNose;
    if (left > 0 && timeTo(other, left) > toLine + 0.7) continue;
    // One follows who is ahead on the same way, and who is behind there waits.
    const { x, y } = poseNow(other);
    const passing = way.near(x, y);
    const inLine = passing.off < (size.half + other.size.half) * 0.9;
    if (inLine && (passing.at < driver.at || other.from === driver.from)) continue;
    const comes = timeTo(other, meeting.otherFrom - theirNose);
    const passed = timeTo(driver, meeting.to - driver.at);
    if (comes > passed + roomBefore) continue;
    const clear = (meeting.otherTo - theirTail) / Math.max(other.speed, 2.2);
    if (clear > timeTo(driver, meeting.from - nose) + roomAfter) return other;
  }
  return undefined;
}
