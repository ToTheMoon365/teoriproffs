// The replay of a turn to the right (EP-024), as the scene plays it: the
// chapters in one take, and then the learner's own turn. The pictures come 60
// times a second, and nobody jumps between two of them.
import { describe, expect, it } from '@jest/globals';
import type { LookTarget } from '@teoriproffs/simulator';

import {
  chapters,
  type ReplayNames,
  type StoryOrders,
  type StoryState,
  type TryOrders,
  type TryState,
} from '../../driving/chapters';

import type { Directed } from './replay';
import { Chapters } from './replay-chapters';
import { Try } from './replay-try';

const names: ReplayNames = { mirror: 'M', side: 'S', blind: 'B', cyclist: 'C' };
const each = 1 / 60;

/** The most that the car goes between two pictures, in metres, forwards and back in time. */
const goes = { on: 0.16, back: 1.6 };

describe('the chapters of a replay', () => {
  const orders: StoryOrders = { kind: 'story', run: 1, plays: true, jumps: 0, chapter: 0, names };
  const whole = chapters.reduce((sum, { lasts }) => sum + lasts, 0);

  function plays(seconds: number, from: Partial<StoryOrders> = {}) {
    const states: StoryState[] = [];
    const director = new Chapters({ ...orders, ...from }, (state) => states.push(state));
    const pictures: Directed[] = [];
    for (let now = 0; now < seconds; now += each) pictures.push(director.next(each));
    return { states, pictures, director };
  }

  it('goes from the learner to the teacher, and says how the chain stands on the way', () => {
    const { states } = plays(whole + 0.5);
    const lastOf = (chapter: number) => states.filter((state) => state.chapter === chapter).at(-1);
    expect(lastOf(0)?.chain).toEqual(['done', 'waits', 'waits', 'waits']);
    for (const chapter of [1, 2, 3]) {
      expect(lastOf(chapter)?.chain).toEqual(['done', 'missed', 'missed', 'done']);
    }
    expect(states.find(({ chapter }) => chapter === 4)?.chain).toEqual(new Array(4).fill('waits'));
    expect(lastOf(4)).toMatchObject({ chain: new Array(4).fill('done'), over: true });
  });

  it('has the cyclist there only when the app has said so, and ends in daylight', () => {
    const { pictures } = plays(whole + 0.5);
    const someone = chapters.slice(0, 3).reduce((sum, { lasts }) => sum + lasts, 0);
    pictures.forEach(({ moments }, index) => {
      const now = index * each;
      if (Math.abs(now - someone) > 0.1) expect(moments[1]?.gone).toBe(now < someone);
    });
    expect(pictures[0]?.gaze.dark).toBe(1);
    expect(pictures.at(-1)?.gaze.dark).toBeCloseTo(0, 3);
  });

  it('is one take, in which time runs back before one’s eyes', () => {
    const { pictures } = plays(whole);
    let back = 0;
    for (let index = 1; index < pictures.length; index += 1) {
      const [before, now] = [pictures[index - 1], pictures[index]];
      const moved = (now?.moments[0]?.at ?? 0) - (before?.moments[0]?.at ?? 0);
      expect(moved).toBeLessThan(goes.on);
      expect(moved).toBeGreaterThan(-goes.back);
      expect(now?.leaps).toBe(false);
      back = Math.min(back, moved);
    }
    expect(back).toBeLessThan(-0.3);
  });

  it('jumps when the learner goes to another chapter', () => {
    const { director, states } = plays(2);
    director.follow({ ...orders, jumps: 1, chapter: 3 });
    expect(director.next(each).leaps).toBe(true);
    expect(director.next(each).leaps).toBe(false);
    expect(states.at(-1)).toMatchObject({ jumps: 1, chapter: 3 });
  });
});

describe('the learner’s own turn', () => {
  const orders: TryOrders = {
    kind: 'try',
    run: 2,
    plays: true,
    look: 'ahead',
    signals: false,
    names,
  };

  /** The learner looks there for a second from each of these seconds on, and puts the arrow on then. */
  function drives(looks: Readonly<Record<number, LookTarget>>, signals = Infinity) {
    const states: TryState[] = [];
    const director = new Try(orders, (state) => states.push(state));
    let picture = director.next(0);
    for (let now = 0; now < 40; now += each) {
      const look = Object.entries(looks).find(
        ([from]) => now >= Number(from) && now < Number(from) + 1,
      )?.[1];
      director.follow({ ...orders, look: look ?? 'ahead', signals: now >= signals });
      picture = director.next(each);
    }
    return { state: states.at(-1), picture };
  }

  it('lets the cyclist pass and brings the day when the learner looked everywhere before the arrow', () => {
    const { state, picture } = drives({ 2: 'mirror', 4: 'sideRight', 6: 'blindRight' }, 8);
    expect(state).toMatchObject({
      ended: 'turned',
      chain: ['done', 'done', 'done', 'done'],
      over: true,
    });
    expect(picture.gaze.dark).toBeCloseTo(0, 3);
  });

  it('goes back to where the learner should have looked, and lights what they missed', () => {
    const { state, picture } = drives({ 2: 'mirror' }, 5);
    expect(state).toMatchObject({
      ended: 'stopped',
      chain: ['done', 'missed', 'missed', 'done'],
      over: true,
    });
    expect(picture.gaze.missed).toEqual(['sideRight', 'blindRight']);
    expect(picture.gaze.says).toBeCloseTo(1, 3);
    expect(picture.gaze.dark).toBe(1);
    expect(picture.labels.map(({ text }) => text)).toEqual(['S', 'B']);
  });

  it('keeps the dark when the arrow came before the looks', () => {
    const { state, picture } = drives({ 4: 'mirror', 6: 'sideRight', 8: 'blindRight' }, 2);
    // The car waits for the cyclist, because the learner saw them, but one looks first and signals then.
    expect(state).toMatchObject({
      ended: 'turned',
      chain: ['missed', 'missed', 'missed', 'done'],
    });
    expect(picture.gaze.dark).toBe(1);
  });

  it('waits for the learner to begin, and shows the light of a look meanwhile', () => {
    const director = new Try({ ...orders, plays: false }, () => undefined);
    const [first] = director.next(1).moments;
    director.follow({ ...orders, plays: false, look: 'sideRight' });
    const { moments, gaze } = director.next(1);
    expect(moments[0]?.at).toBe(first?.at);
    expect(gaze.look).toBe('sideRight');
  });
});
