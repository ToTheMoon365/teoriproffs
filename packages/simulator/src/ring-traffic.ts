// Everyone who drives in a roundabout while the learner does: each one yields
// to those in the ring, follows those ahead, and keeps clear of the learner's
// car wherever it stands.
import type { Comer } from './comers.ts';
import { mix, type Point } from './geometry.ts';
import { crossesOn, slowlyIn, turnsOutAt, type Roundabout } from './roundabout.ts';
import type { Colour, Road, Turn } from './scene.ts';
import {
  Traffic,
  cornersOf,
  meetingOf,
  poseNow,
  sizes,
  speedsAlong,
  temperOf,
  type Ahead,
} from './traffic.ts';
import { stopsForWalkers, type Walker } from './walkers.ts';
import { inTheWay, meetingsOf, noseOf, tailOf, type Driver } from './yielding.ts';

/** Someone whom the learner meets. */
export interface Other extends Driver {
  readonly colour: Colour | undefined;
  /** Where it shows to the right that it turns out, in metres along its way. */
  readonly signals: { readonly from: number; readonly to: number };
}

/** The turn signal of someone where it is now. */
export const signalOf = ({ signals, size, at }: Other): Turn =>
  at + size.front > signals.from && at < signals.to ? 'right' : 'straight';

/** Someone at the start of its way, before it is known where it begins and whom it meets. */
function driverOf(ring: Roundabout, { id, kind, colour, from, to, top }: Comer): Other {
  const route = ring.route(from, to);
  const { way } = route;
  return {
    id,
    kind,
    colour,
    from,
    route,
    way,
    size: sizes[kind],
    allowed: speedsAlong(way, kind, top, slowlyIn(route)),
    at: 0,
    speed: 0,
    pull: 0,
    gone: false,
    meets: new Map(),
    waitsFor: undefined,
    signals: turnsOutAt(ring, route),
  };
}

/** How much of a road a vehicle needs before the next one, with its own length. */
const lengths = { car: 4, taxi: 4, bike: 4, walker: 4, truck: 7, bus: 9 } as const;

/**
 * Puts everyone as far back on its way as it takes to come to the learner's
 * place when it should. Leaves out whoever would have to begin in the ring.
 */
function castOf(ring: Roundabout, you: Driver, comers: readonly Comer[]): Other[] {
  const cast = comers.map((comer) => {
    const other = driverOf(ring, comer);
    const { way, allowed, route } = other;
    const speedAt = (at: number): number =>
      allowed[Math.min(allowed.length - 1, Math.round(at / way.step))]!;
    if (comer.behind !== undefined) {
      Object.assign(other, { at: you.at - comer.behind, speed: you.speed });
      return { comer, other };
    }
    let at = meetingOf(you, other, you.route.line)?.otherFrom ?? route.leaves;
    let left = comer.passes ?? 0;
    while (left > 0 && at > 0) {
      at -= Math.max(1, speedAt(at)) * 0.05;
      left -= 0.05;
    }
    const begins = at - Math.max(0, left) * comer.top;
    Object.assign(other, { at: begins, speed: at > 0 ? speedAt(at) : comer.top });
    return { comer, other };
  });
  // Nobody begins on top of somebody else on the same road.
  const last = new Map<string, Other>();
  for (const { other } of [...cast].sort((a, b) => b.other.at - a.other.at)) {
    const before = last.get(other.from);
    if (before !== undefined) {
      other.at = Math.min(other.at, before.at - 8 - lengths[other.kind] - lengths[before.kind]);
    }
    last.set(other.from, other);
  }
  const long = { bus: 24, truck: 24, car: 6, taxi: 6, bike: 6, walker: 6 } as const;
  return cast
    .filter(({ comer, other }) => comer.early || other.at < other.route.line - long[other.kind])
    .map(({ other }) => other);
}

export class RingTraffic {
  readonly you: Driver;
  readonly others: readonly Other[];
  /** Those who walk there. */
  readonly walkers: readonly Walker[];
  /** How hard each one has to brake now to keep clear of the learner, in m/s². */
  readonly brakesForYou = new Map<Driver, number>();
  private readonly traffic: Traffic<Driver>;
  /** True while the learner's car stands where nobody minds it: behind its line. */
  private readonly behindLine: () => boolean;
  /** Whether the learner's car, when it glides, has seen that there is room. */
  private goesIn = false;
  /** Those who come on slowly with the nose in the ring now. */
  private slow: readonly Driver[] = [];

  /**
   * `foot` gives the pull of the learner's car, from the one that a driver of its kind has. When it
   * `glides`, it minds its line as the others do.
   */
  constructor(
    ring: Roundabout,
    you: Driver,
    comers: readonly Comer[],
    {
      foot,
      behindLine,
      glides,
      walkers = [],
    }: {
      foot: (pull: number) => number;
      behindLine: () => boolean;
      glides: () => boolean;
      walkers?: readonly Walker[];
    },
  ) {
    this.you = you;
    this.walkers = walkers;
    this.behindLine = behindLine;
    this.others = castOf(ring, you, comers);
    const everyone = [you, ...this.others];
    for (const driver of everyone) driver.meets = meetingsOf(driver, everyone);
    this.traffic = new Traffic<Driver>(everyone, {
      heeds: (driver) => {
        const stops = (): readonly Ahead[] =>
          stopsForWalkers({ mover: driver, crosses: crossesOn(driver.route) }, walkers);
        if (driver === you) return glides() ? [...this.ownLine(), ...stops()] : [];
        return [
          ...this.lineOf(driver),
          ...this.learnerOf(driver),
          ...this.slowOf(driver),
          ...stops(),
        ];
      },
      foot: (driver, pull) => (driver === you ? foot(pull) : pull),
    });
  }

  step(seconds: number): void {
    if (this.walkers.some(({ over }) => over !== undefined)) {
      const everyone = [this.you, ...this.others].map((mover) => ({
        mover,
        crosses: crossesOn(mover.route),
      }));
      for (const walker of this.walkers) walker.step(seconds, everyone);
    } else {
      for (const walker of this.walkers) walker.step(seconds, []);
    }
    this.slow = this.others.filter(comesSlowly);
    this.traffic.step(seconds);
  }

  /** The learner drives another way from now on. Those who yield to them see where they are going. */
  turned(): void {
    const { you, others } = this;
    you.meets = meetingsOf(you, others);
    for (const other of others) {
      const meeting = meetingOf(other, you, other.route.line);
      const meets = new Map(other.meets);
      if (meeting === undefined) meets.delete(you);
      else meets.set(you, meeting);
      other.meets = meets;
    }
  }

  /** Who is in the way of someone at its line, or undefined when there is room to drive in. */
  inTheWay(driver: Driver): Driver | undefined {
    return inTheWay(driver, (other) => other === this.you && this.behindLine());
  }

  /** Someone who has come over the line and shows that it turns out by a road. */
  leaves(by: Road): Other | undefined {
    return this.others.find(
      (other) =>
        !other.gone &&
        other.route.to === by &&
        noseOf(other) > other.route.line + 1 &&
        other.at < other.route.leaves &&
        signalOf(other) === 'right',
    );
  }

  /**
   * Someone who comes in the ring to a driver who stands at the line, so near that whoever drives in
   * now stops them. A moment later they are past.
   */
  isNear(driver: Driver): Other | undefined {
    if (driver.speed > 0.1 || driver.route.line - noseOf(driver) > 2.4) return undefined;
    return this.others.find((other) => {
      const meeting = driver.meets.get(other);
      if (meeting === undefined || other.gone || other.speed < 3) return false;
      const left = meeting.otherFrom - noseOf(other);
      return left > 7.2 && left < 9.8;
    });
  }

  /** The line of the learner's car when it glides. Once there is room it drives in, and does not wonder. */
  private ownLine(): Ahead[] {
    const { you } = this;
    const ahead = this.goesIn ? [] : this.lineOf(you);
    this.goesIn ||= ahead.length === 0 && you.route.line - noseOf(you) < 3;
    return ahead;
  }

  /** The line of someone who has to wait there. */
  private lineOf(driver: Driver): Ahead[] {
    driver.waitsFor = undefined;
    const { speed, route } = driver;
    const gap = route.line - noseOf(driver);
    if (gap < -0.35 || gap > 45) return [];
    // Who can no longer stop before the line drives in.
    if (gap < (speed * speed) / (3 * temperOf(driver).brake) - 0.4) return [];
    const waitsFor = this.inTheWay(driver);
    if (waitsFor === undefined || gap >= Math.max(14, speed * 3.2)) return [];
    driver.waitsFor = waitsFor;
    return [{ gap: Math.max(gap, 0.02), speed: 0 }];
  }

  /**
   * The learner's car, when any part of it is in the way of someone. What it
   * takes to stay clear of it is written down: that is to hinder.
   */
  private learnerOf(driver: Driver): Ahead[] {
    const { you, brakesForYou } = this;
    brakesForYou.delete(driver);
    if (you.gone || (you.from === driver.from && this.behindLine())) return [];
    const body = bodyOn(driver, you);
    if (body === undefined) return [];
    const { gap, speed } = body;
    if (driver.speed > speed) {
      const needs = (driver.speed ** 2 - speed ** 2) / (2 * Math.max(gap, 0.3));
      brakesForYou.set(driver, needs);
    }
    return [{ gap: gap - 1.2, speed }];
  }

  /** Those who come on slowly with the nose in the ring. Whoever is in the ring lets them in. */
  private slowOf(driver: Driver): Ahead[] {
    return this.slow.flatMap((other) => {
      const body = other === driver ? undefined : bodyOn(driver, other);
      return body === undefined ? [] : [{ gap: body.gap - 1.2, speed: body.speed }];
    });
  }
}

/** Whether someone has the nose in the ring and comes on slowly, because someone ahead stands or stood there. */
function comesSlowly(other: Driver): boolean {
  const { line, enters } = other.route;
  return !other.gone && other.speed <= 3 && noseOf(other) >= line + 0.3 && tailOf(other) <= enters;
}

/** The corners of the ground that someone covers, with two more points on each of its long sides. */
function outlineOf(driver: Driver): Point[] {
  const corners = cornersOf(driver);
  const [frontLeft, frontRight, rearRight, rearLeft] = corners as [Point, Point, Point, Point];
  const along = ([x, y]: Point, [toX, toY]: Point): Point[] =>
    [1 / 3, 2 / 3].map((part) => [mix(x, toX, part), mix(y, toY, part)]);
  return [...corners, ...along(frontLeft, rearLeft), ...along(frontRight, rearRight)];
}

/**
 * How far it is to where someone's car is on the way of a driver, and how fast
 * that car moves away along it. Undefined when no part of it is in the way.
 */
function bodyOn(driver: Driver, body: Driver): Ahead | undefined {
  const { way, size, at } = driver;
  const [them, me] = [poseNow(body), poseNow(driver)];
  if (Math.hypot(them.x - me.x, them.y - me.y) > 40) return undefined;
  const passings = outlineOf(body)
    .map(([x, y]) => way.near(x, y))
    .filter((passing) => passing.off <= size.half + 0.3 && passing.at >= at);
  if (passings.length === 0) return undefined;
  const nearest = Math.min(...passings.map((passing) => passing.at));
  const away = Math.max(0, body.speed * Math.cos(way.at(nearest).angle - them.angle));
  return { gap: nearest - at - size.front, speed: away };
}
