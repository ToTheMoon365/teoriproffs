// The learner reads the steps at each kind of place beside a road, so they are few and short (EP-024).
import { describe, expect, it } from '@jest/globals';

import sv from '../../i18n/texts/sv.json';

import { stepsAt } from './knowHow';

describe('TC-APP-435 the steps at each kind of place', () => {
  it.each(Object.entries(stepsAt))('are few: %s', (_kind, steps) => {
    expect(steps.length).toBeGreaterThanOrEqual(3);
    expect(steps.length).toBeLessThanOrEqual(5);
  });

  it('are short', () => {
    for (const step of Object.values(sv.driving.steps)) {
      if (typeof step === 'string') continue;
      expect(step.title.length).toBeLessThanOrEqual(30);
      expect(step.line.length).toBeLessThanOrEqual(95);
    }
  });
});
