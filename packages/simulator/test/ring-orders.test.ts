import { describe, expect, it } from 'vitest';

import {
  RightOfWay,
  momentsAtTheLine,
  ordersOf,
  playMistake,
  playOrder,
  provisionOf,
  showsWhy,
  type Duty,
} from '../src/index.ts';
import { must } from './must.ts';
import { roundabouts } from './roundabouts.ts';

const examples = Object.entries(roundabouts);

/** The rules of one of the examples. */
const taskOf = (name: string): RightOfWay => new RightOfWay(must(roundabouts[name]));

const listed = (duties: readonly Duty[]): string[] =>
  duties.map(({ who, to, by }) => `${who} yields to ${to}: ${by}`).sort();

describe('TC-APP-316 right of way in a roundabout (SWR-APP-405, SWR-APP-439)', () => {
  it.each(examples)('lets who is in it drive first: %s', (_, { duties, right, ...scene }) => {
    const task = new RightOfWay(scene);
    expect(listed(task.duties)).toEqual(listed(duties));
    const allowed = ordersOf(scene.roadUsers.map(({ id }) => id)).filter(
      (order) => task.mistakeIn(order) === undefined,
    );
    expect(allowed.map(String).sort()).toEqual(right.map(String).sort());
    expect(right).toContainEqual(task.order);
    expect(provisionOf.roundabout.section).toBe('3 kap. 22 §');
  });

  it.each(examples)('plays every order of %s', (_, { right, ...scene }) => {
    const task = new RightOfWay(scene);
    for (const order of ordersOf(scene.roadUsers.map(({ id }) => id))) {
      const mistake = task.mistakeIn(order);
      if (mistake === undefined) {
        const play = playOrder(task, order);
        expect(play.touched).toBe(false);
        // Everyone has driven in, or on, before anybody has grown tired of looking.
        expect(play.seconds).toBeLessThan(15);
        const came = play.movers.map(({ id, at }, index) => ({
          id,
          far: at - (task.waiting[index]?.at ?? 0),
        }));
        expect(came.filter(({ far }) => far < 13)).toEqual([]);
        continue;
      }
      expect(showsWhy(task, mistake)).toBe(true);
      const play = playMistake(task, mistake);
      expect(play?.touched).toBe(true);
      expect(play?.seconds).toBeLessThan(5);
    }
    expect(right).toContainEqual(task.order);
  });

  it('names the two that may drive at once', () => {
    const task = taskOf('a bus is in the roundabout, and a taxi waits on the road towards you');
    expect([...(task.atOnce() ?? [])].sort()).toEqual(['bus', 'taxi']);
    expect(task.undecided()).toBeUndefined();
  });

  it('gives the reason of each one', () => {
    const task = taskOf('a taxi comes from the left in the roundabout');
    expect(task.reasonFor('taxi', ['taxi', 'you'])).toEqual({ kind: 'inTheRing' });
    expect(task.reasonFor('you', ['taxi', 'you'])).toEqual({ kind: 'roundabout', to: 'taxi' });
    const three = taskOf('a bus is in the roundabout, and a taxi waits on the road towards you');
    expect(three.reasonFor('taxi', ['bus', 'taxi', 'you'])).toEqual({ kind: 'crossesNobody' });
  });

  it('says by which road the learner drives out, and whether they are in it already', () => {
    const cluesOf = (name: string) => taskOf(name).ringClues();
    expect(cluesOf('a taxi comes from the left in the roundabout')).toEqual({
      exit: 2,
      inRing: false,
    });
    expect(cluesOf('you are in the roundabout, and a taxi waits on the next road')).toEqual({
      exit: 3,
      inRing: true,
    });
    expect(cluesOf('a cyclist is in the roundabout, and you turn right')?.exit).toBe(1);
    const crossing = new RightOfWay({
      place: { signs: {}, turned: 0 },
      roadUsers: [{ id: 'you', kind: 'car', from: 'south', to: 'north' }],
    });
    expect(crossing.ringClues()).toBeUndefined();
    expect(crossing.crossing.line).toBeGreaterThan(0);
  });

  it('has no order for two who wait where their ways meet', () => {
    const task = new RightOfWay({
      place: { kind: 'roundabout', turned: 0 },
      roadUsers: [
        { id: 'you', kind: 'car', from: 'south', to: 'north' },
        { id: 'taxi', kind: 'taxi', from: 'east', to: 'west' },
      ],
    });
    expect(task.undecided()).toEqual(['you', 'taxi']);
    expect(() => task.crossing).toThrow('roundabout');
  });

  it('has the sign of a roundabout for those who wait at its lines, and none for who is in it', () => {
    const task = taskOf('a bus is in the roundabout, and a taxi waits on the road towards you');
    const signs = task.waiting.map(({ id, user }) => [id, task.signFor(user)]);
    expect(Object.fromEntries(signs)).toEqual({ you: 'B1', bus: undefined, taxi: 'B1' });
    for (const { at, size, line, user } of task.waiting) {
      // Who waits has the front at the line, and who is in the ring has passed it.
      if (user.inRing === true) expect(at + size.front).toBeGreaterThan(line);
      else expect(at + size.front).toBeCloseTo(line);
    }
    const crossing = new RightOfWay({
      place: { signs: { south: 'B2', north: 'B2', east: 'B4', west: 'B4' }, turned: 0 },
      roadUsers: [
        { id: 'you', kind: 'car', from: 'south', to: 'north' },
        { id: 'taxi', kind: 'taxi', from: 'east', to: 'west' },
      ],
    });
    expect(crossing.waiting.map(({ user }) => crossing.signFor(user))).toEqual(['B2', 'B4']);
  });

  it.each(examples)(
    'lets the one who waits go when the other is out of the way: %s',
    (_, scene) => {
      const task = new RightOfWay(scene);
      const { frames, movers } = playOrder(task, must(task.order));
      for (const duty of task.duties) {
        const [waits, first] = [duty.who, duty.to].map((id) => {
          const index = movers.findIndex((mover) => mover.id === id);
          return frames.map((frame) => must(frame[index]).at);
        });
        const goes = must(waits).findIndex((at) => at > must(waits?.[0]) + 0.05);
        // It goes as soon as the other one has left the place where they would have met.
        const { rear } = must(movers.find(({ id }) => id === duty.to)).size;
        expect(must(first?.[goes]) - rear).toBeGreaterThan(task.clears(duty) - 0.7);
      }
    },
  );

  it('shows to the right only before the road out', () => {
    const signalsOf = (name: string) => momentsAtTheLine(taskOf(name)).map(({ signal }) => signal);
    // The learner takes the second road and shows nothing at the line.
    expect(signalsOf('a taxi comes from the left in the roundabout')).toEqual([
      'straight',
      'straight',
    ]);
    expect(signalsOf('a cyclist is in the roundabout, and you turn right')[0]).toBe('right');
  });
});
