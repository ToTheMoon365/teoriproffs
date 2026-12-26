// What the learner does in a situation, step by step, also when a tap or the
// end of a drive comes at the wrong moment (SWR-APP-358, SWR-APP-366).
import { describe, expect, it } from '@jest/globals';
import { RightOfWay } from '@teoriproffs/simulator';

import { next, noAnswer, type Answer, type Step } from './answer';

/** A taxi comes from the right of the learner, and a truck from the left. */
const task = new RightOfWay({
  place: { signs: {}, turned: 0 },
  roadUsers: [
    { id: 'you', kind: 'car', from: 'south', to: 'north' },
    { id: 'taxi', kind: 'taxi', from: 'east', to: 'west' },
    { id: 'truck', kind: 'truck', from: 'west', to: 'east' },
  ],
});
const after = (steps: readonly Step[], from: Answer = noAnswer): Answer =>
  steps.reduce((answer, step) => next(task, answer, step), from);
const picks = (...ids: string[]): Step[] => ids.map((id) => ({ type: 'pick', id }));
const drives: Step = { type: 'drive' };
const played: Step = { type: 'played' };
const show: Step = { type: 'show' };

describe('the answer to a right-of-way situation', () => {
  it('closes the gap when a number is taken back', () => {
    expect(after(picks('taxi', 'you', 'truck', 'taxi')).order).toEqual(['you', 'truck']);
    expect(after(picks('taxi', 'taxi'))).toEqual(noAnswer);
  });

  it('drives only when everyone has a number', () => {
    expect(after([...picks('taxi', 'you'), drives]).phase).toBe('ask');
    expect(after([...picks('taxi', 'you', 'truck'), drives])).toMatchObject({
      phase: 'drive',
      right: true,
      run: 1,
    });
  });

  it('keeps what the learner answered while the right order plays', () => {
    const wrong = after([...picks('you', 'taxi', 'truck'), drives, played]);
    expect(wrong).toMatchObject({ phase: 'mistake', right: false });
    const shown = after([show, played], wrong);
    expect(shown).toMatchObject({ phase: 'solved', right: false, run: 2 });
    expect(shown.order).toEqual(['taxi', 'you', 'truck']);
    // It plays as many times as the learner wants.
    expect(after([show, played, show, played], shown)).toMatchObject({ phase: 'solved', run: 4 });
  });

  it('takes no notice of what comes at the wrong moment', () => {
    const driving = after([...picks('taxi', 'you', 'truck'), drives]);
    expect(after(picks('taxi'), driving)).toBe(driving);
    expect(after([drives, show], driving)).toBe(driving);
    expect(after([played, show], noAnswer)).toBe(noAnswer);
    // Nobody in the scene has the ID.
    expect(after(picks('bus'))).toBe(noAnswer);
  });
});
