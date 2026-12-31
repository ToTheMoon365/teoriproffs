import { describe, expect, it } from '@jest/globals';

import { swipeTo } from './swipe';

describe('a swipe through the road signs (SWR-APP-281)', () => {
  it.each([
    ['goes on when it has gone far enough', 2, 2.31, 0, 3],
    ['goes back when it has gone far enough the other way', 2, 1.69, 0, 1],
    ['goes on when it is short but fast', 2, 2.1, 1.5, 3],
    ['goes back when it is short but fast the other way', 2, 1.9, -1.5, 1],
    ['stays when it is short and slow', 2, 2.2, 0.4, 2],
    ['stays when the finger turns back before it lets go', 2, 2.4, -1.5, 2],
    ['goes one sign on, however fast it is', 2, 2.9, 40, 3],
    ['goes one sign back, however fast it is', 2, 1.1, -40, 1],
    ['never goes past the last sign', 4, 4.4, 2, 4],
    ['never goes before the first sign', 0, -0.4, -2, 0],
  ])('%s', (_, from, at, speed, to) => {
    expect(swipeTo(from, at, speed, 0, 4)).toBe(to);
  });
});
