// The film of a drive on the map (EP-024), without drawing it: where the car is
// and how one sees it at each picture, on the way of the example.
import { describe, expect, test } from '@jest/globals';
import { isSlip } from '@teoriproffs/simulator/route';

import { Track as Way } from '../../../simulator/world/round/track';
import { must } from '../../../test/must';
import { noAnswers } from '../../record/answers';
import { follow, judged } from '../round';
import { stopsOf } from '../stops';

import { ringScenesOn, scenesOn, shortest, slipScenesOn, Tour, wideBends } from './tour';
import { trackOf } from './trackOf';

const round = judged(follow(undefined), noAnswers);
const track = trackOf(round, 'example');
const way = new Way(track.ways, wideBends);
const calm = stopsOf(round)
  .filter((stop) => stop.calm)
  .map((stop) => way.on(stop.way, stop.along));
const scenes = {
  lanes: scenesOn(track.lanes, way),
  slips: slipScenesOn(track.slips, way),
  rings: ringScenesOn(track.rings, way),
};
const tour = new Tour(way, calm, 57.65, {
  lanes: [...scenes.lanes, ...scenes.slips],
  rings: scenes.rings,
});
/** Every picture of the film, as many a second as a phone draws. */
const rate = 60;
const shots = Array.from({ length: Math.floor(tour.lasts * rate) }, (_, i) => tour.at(i / rate));
/** How much a figure changes from one picture to the next. */
const changes = (of: (shot: (typeof shots)[number]) => number) =>
  shots.slice(1).map((shot, i) => of(shot) - of(must(shots[i])));
const most = (numbers: readonly number[]) => Math.max(...numbers.map(Math.abs));

describe('TC-APP-441 the film of a drive on the map', () => {
  test('takes less than three minutes for a drive of 19 minutes, and shows all of it', () => {
    expect(round.lasted / 60).toBeGreaterThan(18);
    expect(tour.lasts).toBeGreaterThan(60);
    expect(tour.lasts).toBeLessThan(170);
    expect(tour.at(0).along).toBe(0);
    expect(tour.at(tour.lasts).along).toBeCloseTo(way.long, 0);
  });

  test('never lets the car go back, on its way or in time', () => {
    expect(Math.min(...changes(({ along }) => along))).toBeGreaterThanOrEqual(0);
    expect(Math.min(...changes(({ second }) => second))).toBeGreaterThanOrEqual(0);
  });

  test('turns, comes near and goes away so softly that nobody sees a jerk', () => {
    const turns = changes(({ bearing }) => bearing);
    const nears = changes(({ zoom }) => zoom);
    // In degrees and in steps of the zoom from one picture to the next.
    expect(most(turns)).toBeLessThan(1.35);
    expect(most(nears)).toBeLessThan(0.0125);
    // What the change itself changes is what one sees as a jerk.
    expect(most(turns.slice(1).map((turn, i) => turn - must(turns[i])))).toBeLessThan(0.025);
    expect(most(nears.slice(1).map((near, i) => near - must(nears[i])))).toBeLessThan(0.0002);
  });

  test('lets the car itself go round every bend as softly', () => {
    const turns = changes(({ heading }) => heading).map((turn) => turn * rate);
    const jerks = turns.slice(1).map((turn, i) => (turn - must(turns[i])) * rate);
    // In degrees a second, and in how much that changes in a second. Before, a corner took 1962 and 44 712.
    expect(most(turns)).toBeLessThan(300);
    expect(most(jerks)).toBeLessThan(1000);
    // And it still points where its way goes.
    const beside = shots
      .map(({ heading, along }) => shortest(heading - 90 + (way.angle(along, 5) * 180) / Math.PI))
      .map(Math.abs)
      .sort((one, other) => one - other);
    expect(beside[Math.floor(beside.length * 0.95)]).toBeLessThan(6);
    expect(beside.at(-1)).toBeLessThan(15);
  });

  test('goes calmly past each place, and quickly in between', () => {
    const speedAt = (along: number) => {
      const time = tour.timeOf(along);
      return tour.at(time + 0.25).along - tour.at(time - 0.25).along;
    };
    // In metres of the way in half a second.
    for (const at of calm) expect(speedAt(at)).toBeLessThan(32);
    expect(most(changes(({ along }) => along)) * (rate / 2)).toBeGreaterThan(55);
  });

  test('TC-APP-460 comes down to the lanes where the car goes over to another one, and the road lies still', () => {
    const [scene, ...others] = scenes.lanes;
    expect(others).toEqual([]);
    const { changes: both, middle } = must(scene);
    // Two lanes lie on both sides of the line of the map. They overtake, and so they go over twice.
    expect([both.length, middle]).toEqual([2, 0]);
    for (const [i, { from, to }] of both.entries()) {
      const during = shots.filter(({ along }) => along >= from && along <= to);
      // It takes some seconds, about as many as on the road.
      expect(during.length / rate).toBeGreaterThan(1.8);
      expect(during.length / rate).toBeLessThan(6);
      for (const { zoom } of during) expect(zoom).toBeGreaterThan(17.9);
      // The middle of the picture stays in the middle of the road, and the car goes from one side of it to the other.
      const besideRoad = during.map(({ along, x, y }) => {
        const road = way.beside(along, 0);
        return Math.hypot(x - road.x, y - road.y);
      });
      expect(most(besideRoad)).toBeLessThan(0.35);
      const side = i === 0 ? 1 : -1;
      expect(way.aside(from) * side).toBeCloseTo(1.75, 1);
      expect(way.aside(to) * side).toBeCloseTo(-1.75, 1);
    }
    // Before it and after it one is as far away as before, where there is no roundabout to look at.
    const [first, last] = [must(both[0]).from, must(both.at(-1)).to];
    const only = new Tour(way, calm, 57.65, { lanes: scenes.lanes, rings: [] });
    for (const along of [first - 900, last + 900]) {
      expect(only.at(only.timeOf(along)).zoom).toBeLessThan(17);
    }
  });

  test('TC-APP-460 comes down where they changed lanes most often, or at every change for whoever looks for them', () => {
    const piece = must(track.lanes[0]);
    const drives = Array.from({ length: 9 }, (_, i) => {
      const [from, times] = [200 + 900 * i, i === 0 ? 1 : 2];
      const changes = Array.from({ length: times }, (__, k) => from + 200 * k);
      return {
        ...piece,
        from: from - 100,
        to: from + 400,
        changes: changes.map((at) => ({ from: at, to: at + 100 })),
      };
    });
    const comesTo = (most?: number) =>
      scenesOn(drives, way, most).map(({ changes: [first] }) =>
        drives.findIndex(({ changes: [one] }) => way.on(0, must(one).from) === must(first).from),
      );
    expect(comesTo()).toEqual([1, 2, 3, 4, 5, 6]);
    expect(comesTo(drives.length)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(comesTo(0)).toEqual([]);
  });

  test('TC-APP-475 comes down to each slip road, where the car goes over between the lane and the road', () => {
    const { slips } = scenes;
    expect(slips).toHaveLength(round.places.filter(isSlip).length);
    for (const [i, { changes: all, middle }] of slips.entries()) {
      const [{ from, to }] = [must(all[0])];
      const during = shots.filter(({ along }) => along >= from && along <= to);
      expect(during.length / rate).toBeGreaterThan(1.5);
      for (const { zoom } of during) expect(zoom).toBeGreaterThan(17.9);
      // The great road lies still in the picture, with its middle and that of the lane beside it in the middle.
      const { over } = must(track.slips[i]);
      if (over === undefined) continue;
      const [first, last] = [must(during[0]), must(during.at(-1))];
      const right = ({ along, x, y }: (typeof shots)[number]) => {
        const [line, one] = [way.beside(along, 0), way.beside(along, 1)];
        return (x - line.x) * (one.x - line.x) + (y - line.y) * (one.y - line.y);
      };
      expect(right(first)).toBeCloseTo(middle, 0);
      expect(right(last)).toBeCloseTo(middle, 0);
    }
    expect(slipScenesOn(track.slips, way, 1)).toEqual(slips.slice(0, 1));
    expect(slipScenesOn(track.slips, way, 0)).toEqual([]);
  });

  test('TC-APP-468 comes down to each roundabout, which lies still in the picture while the car goes around it', () => {
    const { rings } = scenes;
    // The small one is only a point on the map, and has nothing to come down to.
    expect(rings).toHaveLength(round.places.filter(({ kind }) => kind === 'ring').length);
    for (const { from, to, x, y, reach } of rings) {
      const during = shots.filter(({ along }) => along >= from && along <= to);
      // Whoever takes the first road out goes only past a quarter of it.
      expect(during.length / rate).toBeGreaterThan(0.2);
      expect(during.length / rate).toBeLessThan(8);
      const [first, last] = [must(during[0]), must(during.at(-1))];
      expect(Math.abs(shortest(last.bearing - first.bearing))).toBeLessThan(60);
      const middle = must(during[Math.floor(during.length / 2)]);
      expect(Math.hypot(middle.x - x, middle.y - y)).toBeLessThan(reach / 2);
      expect(middle.zoom).toBeGreaterThan(17);
    }
  });

  test('TC-APP-468 comes down to those with two lanes first when a drive has too many roundabouts', () => {
    const [ring] = track.rings;
    const drives = Array.from({ length: 13 }, (_, i) => ({
      ...must(ring),
      ...{ begins: 100 + 300 * i, ends: 140 + 300 * i, lanes: i > 10 ? 2 : 1 },
    }));
    const all = ringScenesOn(drives, way);
    expect(all.map(({ from }) => Math.round(from / 300))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 11, 12]);
    expect(all.filter(({ choice }) => choice)).toHaveLength(2);
    expect(ringScenesOn(drives, way, 0)).toEqual([]);
  });

  test('finds the picture of a second of the drive, for the finger on the speed', () => {
    for (const second of [0, 60, 400, 900, 1100]) {
      expect(tour.at(tour.time(second)).second).toBeCloseTo(second, 0);
    }
    // Before the first and after the last there is nothing more.
    expect(tour.time(-5)).toBe(0);
    expect(tour.time(99_999)).toBeCloseTo(tour.lasts, 1);
  });

  test('turns the short way round', () => {
    expect(shortest(350)).toBe(-10);
    expect(shortest(-190)).toBe(170);
    expect(shortest(725)).toBe(5);
  });
});
