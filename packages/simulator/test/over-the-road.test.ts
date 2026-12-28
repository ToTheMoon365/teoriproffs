// Those who walk or cycle over a road in a situation that asks who is first:
// whoever drives lets them pass (SWR-APP-485), and every order plays.
import { describe, expect, it } from 'vitest';

import {
  crossingOf,
  learner,
  ordersOf,
  playMistake,
  playOrder,
  poseOf,
  provisionOf,
  RightOfWay,
  variantsOf,
  walkerLooks,
  type Place,
  type Road,
  type RoadUser,
} from '../src/index.ts';
import { must } from './must.ts';

const you = (to: Road): RoadUser => ({ id: learner, kind: 'car', from: 'south', to });
const drives = (kind: 'taxi' | 'truck' | 'bike', from: Road, to: Road): RoadUser => ({
  id: kind,
  kind,
  from,
  to,
});
const goes = (kind: 'walker' | 'bike', over: Road, from: Road, to: Road): RoadUser => ({
  id: kind,
  kind,
  over,
  from,
  to,
});
const town = (more: Partial<Place>): Place => ({ signs: {}, turned: 0, ...more });

const situations = {
  'a turn to the right, and somebody walks there': {
    place: town({ walks: ['east'] }),
    roadUsers: [you('east'), goes('walker', 'east', 'south', 'north')],
    order: ['walker', 'you'],
    rules: ['walker'],
  },
  'straight on, and somebody walks on the other side': {
    place: town({ walks: ['north'] }),
    roadUsers: [you('north'), goes('walker', 'north', 'east', 'west')],
    order: ['walker', 'you'],
    rules: ['walker'],
  },
  'a turn to the left, with a truck ahead and somebody who walks': {
    place: town({ walks: ['west'] }),
    roadUsers: [
      you('west'),
      drives('truck', 'north', 'south'),
      goes('walker', 'west', 'south', 'north'),
    ],
    order: ['truck', 'walker', 'you'],
    rules: ['leftTurn', 'walker'],
  },
  'somebody walks behind the learner, where a taxi turns in': {
    place: town({ walks: ['south'] }),
    roadUsers: [
      you('north'),
      drives('taxi', 'east', 'south'),
      goes('walker', 'south', 'west', 'east'),
    ],
    order: ['walker', 'taxi', 'you'],
    rules: ['rightHand', 'walker'],
  },
  'a turn to the right, and a cyclist beside goes straight on': {
    place: town({ walks: ['east'], cycles: ['east'] }),
    roadUsers: [you('east'), goes('bike', 'east', 'south', 'north')],
    order: ['bike', 'you'],
    rules: ['cyclist'],
  },
  'a cyclist and somebody who walks, each from a side': {
    place: town({ walks: ['east'], cycles: ['east'] }),
    roadUsers: [
      you('east'),
      goes('bike', 'east', 'north', 'south'),
      goes('walker', 'east', 'south', 'north'),
    ],
    order: ['bike', 'walker', 'you'],
    rules: ['cyclist', 'walker'],
  },
} as const;

describe.each(Object.entries(situations))('%s', (_, { place, roadUsers, order, rules }) => {
  const task = new RightOfWay({ place, roadUsers });

  it('TC-APP-385 lets them pass before whoever drives there', () => {
    expect(task.order).toEqual(order);
    expect(task.duties.map(({ by }) => by).filter((by, at, all) => all.indexOf(by) === at)).toEqual(
      rules,
    );
    // Who goes over the road yields to nobody.
    const over = roadUsers.filter((user) => user.over !== undefined).map(({ id }) => id);
    expect(task.duties.filter(({ who }) => over.includes(who as never))).toEqual([]);
  });

  it('TC-APP-385 plays every order, also with others in it: without a touch, or until two almost meet', () => {
    for (const one of [
      { place, roadUsers },
      ...variantsOf<{
        place: Place;
        roadUsers: readonly RoadUser[];
      }>({ place, roadUsers }),
    ]) {
      const played = new RightOfWay(one);
      for (const ids of ordersOf(played.waiting.map(({ id }) => id))) {
        const mistake = played.mistakeIn(ids);
        if (mistake === undefined) expect(playOrder(played, ids).touched).toBe(false);
        else expect(playMistake(played, mistake)?.touched).toBe(true);
      }
    }
  });
});

describe('where they stand and go', () => {
  it('TC-APP-385 begins on the pavement before the stripes, and ends on the other side', () => {
    const { place, roadUsers } = situations['a turn to the right, and somebody walks there'];
    const task = new RightOfWay({ place, roadUsers });
    const { half, zebra } = task.crossing;
    const walker = must(task.waiting.find(({ kind }) => kind === 'walker'));
    const before = poseOf(walker, walker.at);
    expect(before.y).toBeLessThan(-half - 0.2);
    expect(before.y).toBeGreaterThan(-half - 1.2);
    expect(before.x).toBeGreaterThan(zebra.from);
    expect(before.x).toBeLessThan(zebra.to);
    expect(before.angle).toBeCloseTo(Math.PI / 2, 1);
    const after = poseOf(walker, walker.through);
    expect(after.y).toBeGreaterThan(half);
    expect(walkerLooks).toContain(walker.looks);
    expect(task.signFor(walker.user)).toBe('B3');
  });

  it('TC-APP-385 gives those who cycle a place of their own, nearer the crossing than the stripes', () => {
    const { passage, zebra, line } = crossingOf(town({ walks: ['east'], cycles: ['east'] }));
    expect(passage.to).toBeLessThan(zebra.from);
    // The tail of a car that waits at its line is clear of it.
    expect(line + 4.42).toBeLessThan(passage.from);
  });

  it('TC-APP-385 rests on the paragraph about those who walk and cycle over a road', () => {
    expect(provisionOf.walker.section).toBe('3 kap. 61 §');
    expect(provisionOf.cyclist.section).toBe('3 kap. 61 §');
  });

  it('TC-APP-385 has no long vehicle wait on the stripes in a variant', () => {
    const kinds = variantsOf({
      place: town({ walks: ['north', 'south'] }),
      roadUsers: [you('north'), drives('taxi', 'north', 'south')],
    }).flatMap(({ roadUsers }) => roadUsers.map(({ kind }) => kind));
    expect(kinds).not.toContain('truck');
    expect(kinds).not.toContain('bus');
  });
});
