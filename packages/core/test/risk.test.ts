import { describe, expect, it } from 'vitest';

import { riskGrade } from '../src/index.ts';

describe('the grade of a risk (SWR-APP-541)', () => {
  it('TC-APP-426 is 1 for fewer than 10 who died in five years, 2 for 10 to 99, and 3 from 100', () => {
    expect([0, 1, 9].map(riskGrade)).toEqual([1, 1, 1]);
    expect([10, 43, 99].map(riskGrade)).toEqual([2, 2, 2]);
    expect([100, 236, 5000].map(riskGrade)).toEqual([3, 3, 3]);
  });
});
