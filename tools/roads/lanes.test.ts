// How many lanes a road has for each way, and how they lie around the line of the
// open map (EP-024).
import { describe, expect, it } from 'vitest';

import { lanesOf } from './lanes.ts';

const oneWay = { oneWay: true, back: false };
const bothWays = { oneWay: false, back: false };
const none = [0, 0, 0, 0];

describe('TC-CMS-061 the lanes of a road with a roadway for each way', () => {
  it('has the line of the map in the middle of them', () => {
    expect(lanesOf({ lanes: '2' }, oneWay)).toEqual([2, 0, 0, 2, ...none]);
  });

  it('has the line where the map says that it lies', () => {
    const three = { lanes: '3' };
    expect(lanesOf({ ...three, placement: 'middle_of:1' }, oneWay)).toEqual([3, 0, 0, 5, ...none]);
    expect(lanesOf({ ...three, placement: 'right_of:2' }, oneWay)).toEqual([3, 0, 0, 2, ...none]);
    expect(lanesOf({ ...three, placement: 'transition' }, oneWay)).toEqual([3, 0, 0, 3, ...none]);
  });

  it('knows which lanes only lead off the road, or on to it', () => {
    const lanes = (turns: string) =>
      lanesOf({ lanes: '3', 'turn:lanes': turns }, oneWay)?.slice(0, 3);
    expect(lanes('through|through|slight_right')).toEqual([3, 1, 0]);
    expect(lanes('none|none|merge_to_left')).toEqual([3, 1, 0]);
    expect(lanes('left|through|through;right')).toEqual([3, 0, 1]);
    // The lane for those who overtake ends at the left, and one drives in it until then.
    expect(lanes('merge_to_right|none|none')).toEqual([3, 0, 0]);
    expect(lanes('left|left|right')).toEqual([3, 0, 0]);
    // The map contradicts itself, so nothing is said of them.
    expect(lanes('through|right')).toEqual([3, 0, 0]);
  });

  it('says nothing where there is one lane, or where the map does not know', () => {
    expect(lanesOf({ lanes: '1' }, oneWay)).toBeUndefined();
    expect(lanesOf({}, oneWay)).toBeUndefined();
    expect(lanesOf({ lanes: '2;3' }, oneWay)).toBeUndefined();
  });
});

describe('TC-CMS-061 the lanes of a road for both ways', () => {
  it('has as many for each when the map only says how many they are', () => {
    expect(lanesOf({ lanes: '4' }, bothWays)).toEqual([2, 0, 0, 4, 2, 0, 0, 4]);
  });

  it('has more for one way where the map says so', () => {
    const two = [2, 0, 0, 3];
    expect(lanesOf({ lanes: '3', 'lanes:forward': '2' }, bothWays)).toEqual([...two, ...none]);
    expect(lanesOf({ lanes: '3', 'lanes:backward': '2' }, bothWays)).toEqual([...none, ...two]);
  });

  it('knows a lane to turn left from', () => {
    const tags = {
      'lanes:forward': '2',
      'lanes:backward': '1',
      'turn:lanes:forward': 'left|through;right',
    };
    expect(lanesOf(tags, bothWays)).toEqual([2, 0, 1, 3, ...none]);
  });

  it('says nothing of a road with one lane for each way, or with an odd one that the map does not explain', () => {
    expect(lanesOf({ lanes: '2' }, bothWays)).toBeUndefined();
    expect(lanesOf({ lanes: '3' }, bothWays)).toBeUndefined();
  });
});
