import { describe, expect, it } from '@jest/globals';

import { isUnseen } from './CheckPicture';

describe('the picture over a question', () => {
  it('counts as out of sight once the page has gone up over most of it', () => {
    expect(isUnseen(0, 280)).toBe(false);
    expect(isUnseen(60, 280)).toBe(false);
    expect(isUnseen(140, 280)).toBe(true);
  });
});
