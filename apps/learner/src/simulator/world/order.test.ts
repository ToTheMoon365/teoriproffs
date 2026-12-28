// How an order plays in the scene: the app says what was right as soon as the
// last one is on its way, which then drives out of the picture (SWR-APP-456),
// and a wrong order slows down before two almost touch (SWR-APP-482).
import { describe, expect, it, jest } from '@jest/globals';
import { RightOfWay, momentsAt, playMistake, type RoadUser } from '@teoriproffs/simulator';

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
function play(order: readonly string[] = ['truck', 'you']) {
  const onEnd = jest.fn();
  let props: StageProps = {
    scene: { place: { signs: {}, turned: 0 }, light: 'day', weather: 'dry', roadUsers },
    light: 'day',
    weather: 'dry',
    view: 'above',
    phase: 'ask',
    order,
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

describe('TC-APP-369 the slow end of a wrong order (SWR-APP-482)', () => {
  const order = ['you', 'truck'];
  const task = new RightOfWay({ place: { signs: {}, turned: 0 }, roadUsers });
  const wrong = playMistake(task, task.mistakeIn(order)!)!;
  /** Where everyone is so many seconds into the playback. */
  const placesAt = (seconds: number) => momentsAt(wrong, seconds).map(({ at }) => at);
  /** The last 0.7 seconds go slower evenly, from the pace of the clock to nothing, and so they take twice as long. */
  const slowed = (clock: number): number => {
    const into = Math.min(Math.max(clock - (wrong.seconds - 0.7), 0), 1.4);
    return Math.min(clock, wrong.seconds - 0.7) + into - (into * into) / 2.8;
  };

  it.each([60, 25])('comes evenly to a stop with %s pictures in a second', (pictures) => {
    const { act, says, places, onEnd } = play(order);
    says({ phase: 'drive' });
    const lasts = wrong.seconds + 0.7;
    for (let picture = 1; picture / pictures < lasts + 0.2; picture += 1) {
      const clock = picture / pictures;
      act.play(1 / pictures);
      const right = placesAt(slowed(clock));
      places().forEach((at, index) => {
        expect(at).toBeCloseTo(right[index]!, 3);
      });
      if (clock < lasts - 1 / pictures) expect(onEnd).not.toHaveBeenCalled();
    }
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(places()).toEqual(placesAt(wrong.seconds));
  });

  it('plays a right order at the pace of the clock to its end', () => {
    const { act, says, places } = play();
    const twice = play();
    says({ phase: 'drive' });
    twice.says({ phase: 'drive' });
    for (let picture = 0; picture < 60 * 4; picture += 1) act.play(1 / 60);
    // One long step comes as far as many short ones.
    twice.act.play(4);
    places().forEach((at, index) => {
      expect(at).toBeCloseTo(twice.places()[index]!, 6);
    });
  });
});
