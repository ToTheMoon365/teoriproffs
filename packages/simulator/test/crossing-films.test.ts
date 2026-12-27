// The films of the introductions to crossings: everyone comes driving, each one
// drives in its turn by the rules, and nobody comes too near another
// (SWR-APP-477).
import { describe, expect, it } from 'vitest';

import {
  CrossingFilm,
  crossingOf,
  introductions,
  isInCrossing,
  learner,
  poseOf,
  provisionsOfStep,
  signsInFilm,
  startInFilm,
  stepsOf,
  turnOf,
  type CrossingIntroduction,
} from '../src/index.ts';
import { meetingOf, overlap, sizes } from '../src/traffic.ts';
import { must } from './must.ts';

const inCrossings = introductions.filter(isInCrossing);
/** So far apart are the places in a film that a test looks at, in seconds. */
const each = 1 / 30;

function lookInto(introduction: CrossingIntroduction) {
  const film = new CrossingFilm(introduction);
  const { drive, seconds } = film;
  const times = Array.from({ length: Math.floor(seconds / each) }, (_, index) => index * each);
  const indexOf = (id: string): number => drive.movers.findIndex((one) => one.id === id);
  const momentOf = (id: string, at: number) => must(drive.shotAt(at).moments[indexOf(id)]);
  /** How far the nose of somebody is past its line, in metres. */
  const past = (id: string, at: number): number => {
    const { line, size } = must(drive.movers[indexOf(id)]);
    return momentOf(id, at).at + size.front - line;
  };
  return { film, drive, times, seconds, indexOf, momentOf, past };
}

describe.each(inCrossings)('the film of %s', (introduction) => {
  const { film, drive, times, seconds, momentOf, past } = lookInto(introduction);

  it('TC-APP-362 goes from step to step without a gap, and rests each on a provision', () => {
    const { steps } = film;
    expect(steps.map(({ id }) => id)).toEqual(stepsOf(introduction));
    let last = 0;
    for (const { id, from, to } of steps) {
      expect(from).toBe(last);
      // Long enough to see something happen, and never so long that nothing does.
      expect(to - from).toBeGreaterThan(1.4);
      expect(to - from).toBeLessThan(6);
      expect(provisionsOfStep(introduction, id).length).toBeGreaterThan(0);
      last = to;
    }
    expect(last).toBe(seconds);
    expect(seconds).toBeLessThanOrEqual(drive.seconds);
  });

  it('TC-APP-362 lets each one drive in its turn by the rules', () => {
    for (const { who, to } of drive.duties) {
      const [one, other] = [who, to].map((id) =>
        must(drive.movers.find((mover) => mover.id === id)),
      );
      const { from, otherTo } = must(meetingOf(must(one), must(other), must(one).line));
      const comes = times.find((at) => momentOf(who, at).at + must(one).size.front > from);
      const left = must(times.find((at) => momentOf(to, at).at - must(other).size.rear > otherTo));
      if (comes !== undefined) expect(comes).toBeGreaterThan(left);
    }
  });

  it('TC-APP-362 makes nobody brake who drives first', () => {
    for (const { to } of drive.duties.filter(({ who }) => who === learner)) {
      for (const at of times) {
        if (past(to, at) < -20 || past(to, at) > 12) continue;
        expect(momentOf(to, at).pull).toBeGreaterThan(-0.2);
      }
    }
  });

  it('TC-APP-362 has room round everyone all the time', () => {
    const margin = 0.35;
    for (const at of times) {
      const corners = drive.shotAt(at).moments.map((moment, index) => {
        const mover = must(drive.movers[index]);
        const { x, y, angle } = poseOf(mover, moment.at, moment);
        const { front, rear, half } = mover.size;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        return [
          [front + margin, half + margin],
          [front + margin, -half - margin],
          [-rear - margin, -half - margin],
          [-rear - margin, half + margin],
        ].map(([on = 0, off = 0]) => [x + on * cos - off * sin, y + on * sin + off * cos] as const);
      });
      corners.forEach((one, index) => {
        for (const other of corners.slice(index + 1)) expect(overlap(one, other)).toBe(false);
      });
    }
  });

  it('TC-APP-362 glides, and shows its turn in time', () => {
    const turn = turnOf(must(drive.movers[0]).user);
    const pulls = times.map((at) => momentOf(learner, at).pull);
    pulls.slice(3).forEach((pull, index) => {
      expect(Math.abs(pull - must(pulls[index]))).toBeLessThan(0.8);
    });
    for (const at of times) {
      const { signal } = momentOf(learner, at);
      if (turn === 'straight') expect(signal).toBe('straight');
      else if (past(learner, at) > -30 && past(learner, at) < 0) expect(signal).toBe(turn);
    }
  });

  it('TC-APP-362 begins where the app draws the lines of the roads', () => {
    const { way, at, speed } = startInFilm(introduction);
    const start = momentOf(learner, 0);
    expect(start.at).toBeCloseTo(at, 6);
    expect(start.speed).toBeCloseTo(speed, 6);
    expect(way.length).toBeCloseTo(must(drive.movers[0]).way.length, 6);
  });
});

describe('where the learner waits', () => {
  it('TC-APP-362 stands still at the stop sign, with the nose at its line, before it drives on', () => {
    const { film, drive, times, momentOf, past } = lookInto('stopAtLine');
    expect(signsInFilm('stopAtLine')).toMatchObject({ south: 'B2', west: 'B4' });
    const still = times.filter((at) => momentOf(learner, at).speed < 0.05);
    expect(still.length * each).toBeGreaterThan(3);
    for (const at of still) {
      expect(past(learner, at)).toBeLessThan(0.05);
      expect(past(learner, at)).toBeGreaterThan(-0.8);
    }
    const { from, to } = must(film.steps.find(({ id }) => id === 'look'));
    expect(from).toBeGreaterThan(must(still[0]) - 0.3);
    expect(to).toBeLessThan(must(still.at(-1)) + each);
    expect(drive.duties.map(({ by }) => by)).toEqual(['stop']);
  });

  it.each(['yieldToRight', 'giveWay', 'turnLeft'] as const)(
    'TC-APP-362 stands at its line in the step of %s that says so',
    (introduction) => {
      const { film, momentOf, past } = lookInto(introduction);
      const { from, to } = must(film.steps.find(({ id }) => id === 'wait'));
      expect(momentOf(learner, (from + to) / 2).speed).toBeLessThan(0.25);
      expect(past(learner, to)).toBeLessThan(0.1);
      expect(film.goes).toBeGreaterThan(to);
    },
  );

  it('TC-APP-362 never stands on the main road, where the others wait for it', () => {
    const { drive, times, momentOf } = lookInto('onMainRoad');
    expect(Math.min(...times.map((at) => momentOf(learner, at).speed)) * 3.6).toBeGreaterThan(28);
    expect(drive.duties.map(({ who, to }) => [who, to])).toEqual([
      ['taxi', learner],
      ['green', learner],
    ]);
  });

  it('TC-APP-362 stays behind the bike, and keeps to the right before it turns there', () => {
    const { drive, times, momentOf, past } = lookInto('turnRight');
    const { half } = sizes.car;
    const { lane } = crossingOf({ signs: {}, turned: 0 });
    for (const at of times.filter((time) => past(learner, time) < 0)) {
      expect(past('bike', at)).toBeGreaterThan(past(learner, at) + 4);
      // It stays on the asphalt.
      expect(lane - (momentOf(learner, at).aside ?? 0) + half).toBeLessThan(3.1);
    }
    expect(drive.duties).toEqual([]);
  });
});
