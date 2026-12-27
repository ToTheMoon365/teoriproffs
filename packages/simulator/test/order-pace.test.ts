import { describe, expect, it } from 'vitest';

import { RightOfWay, ordersOf, playOrder } from '../src/index.ts';
import { meetingOf } from '../src/traffic.ts';
import { crossings } from './crossings.ts';
import { must } from './must.ts';
import { roundabouts } from './roundabouts.ts';

const examples = Object.entries({ ...crossings, ...roundabouts });

/** Every order that the rules allow, and how it plays. */
const playsOf = (task: RightOfWay) =>
  ordersOf(task.waiting.map(({ id }) => id))
    .filter((order) => task.mistakeIn(order) === undefined)
    .map((order) => ({ order: order.join(', '), play: playOrder(task, order) }));

describe('TC-APP-344 pace of an order (SWR-APP-455, SWR-APP-456)', () => {
  it.each(examples)(
    'lets the next one set off while the one before is on its way out: %s',
    (_, scene) => {
      const task = new RightOfWay(scene);
      for (const { order, play } of playsOf(task)) {
        const { frames } = play;
        task.waiting.forEach((mover, index) => {
          const before = task.duties.filter(({ who }) => who === mover.id);
          if (before.length === 0) return;
          const setsOff = must(frames.find((frame) => must(frame[index]).at > mover.at + 0.05));
          const past = before.map(({ to }) => {
            const place = task.waiting.findIndex(({ id }) => id === to);
            const other = must(task.waiting[place]);
            const { from, otherFrom, otherTo } = must(meetingOf(mover, other));
            const nose = (who: number, metres: number, size: number): number =>
              frames.findIndex((frame) => must(frame[who]).at + size >= metres);
            // Nobody comes to the place where they meet before the one who drives first there.
            const [mine, theirs] = [
              nose(index, from, mover.size.front),
              nose(place, otherFrom, other.size.front),
            ];
            expect(mine, `${to} is before ${mover.id} in ${order}`).toBeGreaterThan(theirs + 15);
            return must(setsOff[place]).at - other.size.rear - otherTo;
          });
          expect(Math.min(...past), `${mover.id} sets off in ${order}`).toBeLessThan(2);
        });
      }
    },
  );

  it.each(examples)('is through in 9 seconds, and begins at once: %s', (_, scene) => {
    const task = new RightOfWay(scene);
    for (const { order, play } of playsOf(task)) {
      expect(play.through, order).toBeLessThanOrEqual(9);
      expect(play.through, order).toBeLessThan(play.seconds);
      expect(play.touched, order).toBe(false);
      // The first one rolls within half a second.
      expect(must(play.frames[15]).some(({ speed }) => speed > 0)).toBe(true);
      // Whoever is last has left the line well behind it when the reasons come.
      const then = must(play.frames[Math.round(play.through * 30)]);
      task.waiting.forEach(({ line, size, at }, index) => {
        const { at: now, gone } = must(then[index]);
        expect(gone || now + size.front > Math.min(line, at) + 7, order).toBe(true);
      });
    }
  });
});
