// Those who walk where roads meet: where they walk over a road, how they look
// before they step out, and that whoever drives lets them pass (SWR-APP-483,
// SWR-APP-484).
import { describe, expect, it } from 'vitest';

import {
  CrossingFilm,
  crossingOf,
  introductions,
  isInCrossing,
  placeInFilm,
  poseOf,
  RingFilm,
  roads,
  type Moment,
  type Mover,
  type WalkerNow,
} from '../src/index.ts';
import { speedsAlong, sizes } from '../src/traffic.ts';
import { stopsForWalkers, Walker, type Crosses, type Spot } from '../src/walkers.ts';
import { Way } from '../src/way.ts';
import { must } from './must.ts';

const each = 1 / 30;
const timesIn = (seconds: number): readonly number[] =>
  Array.from({ length: Math.floor(seconds / each) }, (_, index) => index * each);

/** What one has to know of a car to say where its body is. */
type Drives = Parameters<typeof poseOf>[0];

/** How far somebody who walks is from the body of a car, in metres. Below zero they touch. */
function roomTo({ x, y }: WalkerNow, mover: Drives, moment: Moment): number {
  const { x: east, y: north, angle } = poseOf(mover, moment.at, moment);
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const on = (x - east) * cos + (y - north) * sin;
  const off = Math.abs((y - north) * cos - (x - east) * sin) - mover.size.half;
  const along = Math.max(on - mover.size.front, -on - mover.size.rear);
  return Math.max(along, off) < 0
    ? Math.max(along, off)
    : Math.hypot(Math.max(along, 0), Math.max(off, 0));
}

describe('where one walks over the roads of a crossing', () => {
  const crossing = crossingOf({ signs: {}, turned: 0, walks: roads });

  it('TC-APP-383 has stripes over the whole road, and the sign for who comes and for who drives out', () => {
    const { zebra, half, line, on } = crossing;
    const painted = (road: (typeof roads)[number], out: number, aside: number): boolean => {
      const [x, y] = on(road, out, aside);
      return crossing.paint.some(({ distance }) => distance(x, y) < 0);
    };
    for (const road of roads) {
      const middle = (zebra.from + zebra.to) / 2;
      const stripes = Array.from({ length: 66 }, (_, index) => (index + 0.5) / 10 - half);
      const share = stripes.filter((aside) => painted(road, middle, aside)).length / 66;
      expect(share).toBeGreaterThan(0.4);
      expect(share).toBeLessThan(0.5);
      const posts = crossing.walkPosts.filter(
        ({ at: [x, y] }) => Math.hypot(x - on(road, middle, 0)[0], y - on(road, middle, 0)[1]) < 6,
      );
      expect(posts.flatMap(({ signs }) => signs.map(({ code }) => code))).toEqual(['B3', 'B3']);
      // The posts stand beside the asphalt.
      for (const { at } of posts) expect(crossing.road(...at)).toBeGreaterThan(0.3);
    }
    // A car that waits at its line leaves the stripes free.
    expect(line + sizes.car.front + sizes.car.rear).toBeLessThan(zebra.from);
  });

  it('TC-APP-383 has none where the place says so', () => {
    const plain = crossingOf({ signs: {}, turned: 0 });
    expect(plain.walkPosts).toEqual([]);
    expect(crossingOf({ signs: {}, turned: 0, walks: ['east'] }).walkPosts).toHaveLength(2);
    expect(placeInFilm('yieldToRight').walks).toBeUndefined();
    expect(placeInFilm('turnRight').walks).toEqual(roads);
  });
});

const over: readonly Spot[] = [
  ['east', 40, -5.2],
  ['east', 12, -5.2],
  ['east', 12, 5.2],
  ['east', 40, 5.2],
];

describe('somebody who walks over a road', () => {
  const crossing = crossingOf({ signs: {}, turned: 0, walks: roads });
  const walker = (steps: number): Walker =>
    new Walker(
      { id: 'one', looks: 'woman', goes: over, over: { road: 'east', from: -1 }, steps },
      crossing,
    );
  /** Somebody who drives out on that road, so many metres before the place where one stops. */
  const comes = (before: number, speed: number): { mover: Mover; crosses: readonly Crosses[] } => {
    const way = new Way([
      [-60, -1.65],
      [60, -1.65],
    ]);
    const stops = 60 + crossing.stopsAt.out;
    return {
      mover: {
        id: 'car',
        kind: 'car',
        way,
        size: sizes.car,
        allowed: speedsAlong(way, 'car', speed),
        at: stops - before - sizes.car.front,
        speed,
        pull: 0,
        gone: false,
      },
      crosses: [{ road: 'east', side: -1, stops, clear: 60 + crossing.zebra.to + 0.2 }],
    };
  };
  const { half } = crossing;

  it('TC-APP-384 steps out when it should, and looks to the left and to the right before that', () => {
    const one = walker(4);
    const heads: { readonly y: number; readonly head: number }[] = [];
    for (let time = 0; time < 4; time += 1 / 60) {
      one.step(1 / 60, []);
      const { y, head } = one.seen();
      heads.push({ y, head });
    }
    expect(Math.abs(one.seen().y + half)).toBeLessThan(0.15);
    const left = heads.findIndex(({ head }) => head > 0.9);
    const right = heads.findIndex(({ head }) => head < -0.9);
    expect(left).toBeGreaterThan(0);
    expect(right).toBeGreaterThan(left);
    expect(must(heads[right]).y).toBeLessThan(-half);
  });

  it('TC-APP-384 waits at the kerb for who can no longer stop, and walks on when they have passed', () => {
    const one = walker(2);
    const car = comes(14, 13);
    let least = Infinity;
    for (let time = 0; time < 9; time += 1 / 60) {
      one.step(1 / 60, [car]);
      car.mover.at += car.mover.speed / 60;
      const seen = one.seen();
      if (seen.y > -half) {
        least = Math.min(least, roomTo(seen, car.mover, { ...car.mover, signal: 'straight' }));
      }
    }
    expect(least).toBeGreaterThan(1.5);
    expect(one.seen().y).toBeGreaterThan(0);
  });

  it('TC-APP-384 is in the way from just before the kerb until past the half of who drives there', () => {
    const one = walker(3);
    const car = comes(12, 6);
    const other: Crosses = { ...must(car.crosses[0]), side: 1 };
    const blocked: number[] = [];
    const across: number[] = [];
    for (let time = 0; time < 14; time += 1 / 60) {
      one.step(1 / 60, []);
      const { y } = one.seen();
      if (stopsForWalkers(car, [one]).length > 0) blocked.push(y);
      if (stopsForWalkers({ ...car, crosses: [other] }, [one]).length > 0) across.push(y);
    }
    expect(blocked[0]).toBeGreaterThan(-half - 1.7);
    expect(blocked[0]).toBeLessThan(-half - 1);
    expect(blocked.at(-1)).toBeGreaterThan(0.8);
    expect(blocked.at(-1)).toBeLessThan(1.2);
    expect(across.at(-1)).toBeGreaterThan(half);
  });
});

const inTown = introductions.filter(isInCrossing);
const filmOf = (name: (typeof inTown)[number] | 'driveInRing'): CrossingFilm | RingFilm =>
  name === 'driveInRing' ? new RingFilm() : new CrossingFilm(name);

describe.each([...inTown, 'driveInRing'] as const)('those who walk in the film of %s', (name) => {
  const film = filmOf(name);
  const { drive, seconds, steps } = film;
  const shots = timesIn(seconds).map((at) => drive.shotAt(at));
  /** In a roundabout the learner's car takes another way when it shows where it drives out. */
  const ownWay = (at: number): Drives['way'] =>
    film instanceof RingFilm ? film.drive.shotAt(at).way : must(drive.movers[0]).way;

  it('TC-APP-384 walk as people do, and never jump', () => {
    expect(drive.walkers.length).toBeGreaterThan(1);
    drive.walkers.forEach((_, index) => {
      shots.slice(1).forEach(({ walkers }, before) => {
        const [now, last] = [must(walkers[index]), must(must(shots[before]).walkers[index])];
        // Who goes on the outer side of a bend goes a little faster.
        expect(Math.hypot(now.x - last.x, now.y - last.y) / each).toBeLessThan(1.8);
      });
    });
  });

  it('TC-APP-384 have room round them all the time', () => {
    for (const at of timesIn(seconds)) {
      const { moments, walkers } = drive.shotAt(at);
      moments.forEach((moment, who) => {
        if (moment.gone) return;
        const { size, way } = must(drive.movers[who]);
        const mover = { size, way: who === 0 ? ownWay(at) : way };
        for (const walker of walkers) {
          expect(roomTo(walker, mover, moment)).toBeGreaterThan(0.6);
        }
      });
    }
  });

  if (name === 'turnRight' || name === 'driveInRing' || name === 'letWalk') {
    it('TC-APP-384 pass before the car of the learner, which stands still for them', () => {
      const { from, to } = must(steps.find(({ id }) => id === 'walks'));
      const still = timesIn(seconds).filter(
        (at) => at > from && at < to && must(drive.shotAt(at).moments[0]).speed < 0.1,
      );
      expect(still.length * each).toBeGreaterThan(1.2);
    });
  }
});

describe('the film about those who walk', () => {
  it('TC-APP-384 stops before the crossing while somebody is about to walk out from either side, and drives on when all are over', () => {
    const film = new CrossingFilm('letWalk');
    const { drive, steps, goes } = film;
    const [you] = drive.movers;
    const { stops } = must(must(you).crosses.find(({ side }) => side === 1));
    expect(drive.waitsAt).toBe(stops);
    const { from, to } = must(steps.find(({ id }) => id === 'walks'));
    expect(new Set(drive.walkers.map(({ over }) => must(over).from))).toEqual(new Set([1, -1]));
    expect(goes).toBeGreaterThan(from);
    expect(goes).toBeLessThan(to + 0.5);
    const { moments } = drive.shotAt(to - 1);
    expect(must(moments[0]).speed).toBeLessThan(0.05);
    const nose = must(moments[0]).at + must(you).size.front;
    expect(stops - nose).toBeGreaterThan(-0.05);
    expect(stops - nose).toBeLessThan(0.8);
  });
});
