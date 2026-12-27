// How an order plays in the scene: the app says what was right as soon as the
// last one is on its way, which then drives out of the picture (SWR-APP-456).
import { describe, expect, it, jest } from '@jest/globals';
import type { RoadUser } from '@teoriproffs/simulator';

import { OrderAct } from './order';
import type { StageProps } from './stage';

const roadUsers: readonly RoadUser[] = [
  { id: 'you', kind: 'car', from: 'south', to: 'north' },
  { id: 'truck', kind: 'truck', from: 'east', to: 'west' },
];
const words = {
  you: 'Du',
  names: { truck: 'Lastbilen' },
  first: {
    rightHand: '',
    leftTurn: '',
    giveWay: '',
    stop: '',
    roundabout: '',
    walker: '',
    cyclist: '',
  },
  youWait: '',
  waits: '',
};

/** An order in the scene, and what the app tells it. */
function play() {
  const onEnd = jest.fn();
  let props: StageProps = {
    scene: { place: { signs: {}, turned: 0 }, light: 'day', weather: 'dry', roadUsers },
    light: 'day',
    weather: 'dry',
    view: 'above',
    phase: 'ask',
    order: ['truck', 'you'],
    run: 0,
    covered: 0,
    floor: 0,
    bar: { side: 'right', wide: 60, from: 0, to: 0 },
    words,
    holds: false,
    still: false,
    sleeps: false,
  };
  const act = new OrderAct(props, onEnd);
  const says = (more: Partial<StageProps>) => {
    props = { ...props, ...more };
    act.follow(props);
  };
  /** Draws pictures as a phone does, until something holds, and says how many seconds they took. */
  const goOnUntil = (holds: () => boolean): number => {
    let pictures = 0;
    while (!holds() && pictures < 60 * 20) {
      act.play(1 / 60);
      pictures += 1;
    }
    return pictures / 60;
  };
  const places = () => act.now.map(({ at }) => at);
  return { act, says, goOnUntil, places, onEnd };
}

describe('TC-APP-344 a right order in the scene (SWR-APP-456)', () => {
  it('ends for the app while the last one still drives out, and then everyone stands at the line', () => {
    const { act, says, goOnUntil, places, onEnd } = play();
    const atTheLine = places();
    says({ phase: 'drive' });
    expect(goOnUntil(() => onEnd.mock.calls.length > 0)).toBeLessThan(6);
    const [you = 0] = places();

    says({ phase: 'solved' });
    expect(act.drives).toBe(true);
    act.play(1 / 60);
    expect(places()[0]).toBeGreaterThan(you);
    // The numbers go with them, and nobody has a name at the edge of the picture.
    expect(act.labels().map(({ look, tapped }) => [look, tapped])).toEqual([
      ['number', false],
      ['number', false],
    ]);
    expect(goOnUntil(() => !act.drives)).toBeLessThan(5);
    expect(places()).toEqual(atTheLine);
    expect(act.labels().every(({ tapped }) => tapped === true)).toBe(true);
    // Nothing moves any more, so no picture is drawn.
    expect(act.play(1 / 60)).toBe(false);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('plays from the start when the learner asks for it before the last one has left', () => {
    const { act, says, goOnUntil, places, onEnd } = play();
    const atTheLine = places();
    says({ phase: 'drive' });
    goOnUntil(() => onEnd.mock.calls.length > 0);
    says({ phase: 'solved' });
    act.play(0.5);
    says({ phase: 'drive', run: 1 });
    act.play(0);
    expect(places()).toEqual(atTheLine);
    goOnUntil(() => onEnd.mock.calls.length > 1);
    expect(onEnd).toHaveBeenCalledTimes(2);
  });

  it('shows where everyone came without a drive when the phone asks for less motion', () => {
    const { act, says, places, onEnd } = play();
    const atTheLine = places();
    says({ still: true });
    says({ phase: 'drive' });
    act.play(0);
    expect(onEnd).toHaveBeenCalledTimes(1);
    says({ phase: 'solved' });
    act.play(0);
    places().forEach((at, index) => {
      expect(at).toBeGreaterThan((atTheLine[index] ?? 0) + 10);
    });
  });
});
