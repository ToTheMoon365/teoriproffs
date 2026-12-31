// A slip road from near by (EP-024): the great road with its lanes, the lane
// beside it, and where the car goes over from the one to the other.
import { describe, expect, test } from '@jest/globals';
import { isSlip, laneWide, signalsOf } from '@teoriproffs/simulator/route';

import { Track as Film } from '../../simulator/world/round/track';
import { must } from '../../test/must';
import { noAnswers } from '../record/answers';
import { follow, judged } from '../route/round';

import { rightAtSlip, slippedOn } from './slips';
import { calmIn, movesOn, shownOn, wayIn } from './way';

const { roads, ways, places, changes } = judged(follow(undefined), noAnswers);
const way = must(ways[0]);
const all = slippedOn(roads, ways, places);

describe('TC-APP-475 a slip road from near by', () => {
  test('is a piece of the way around the lane beside the great road', () => {
    expect(all.map(({ slip }) => slip)).toEqual(places.filter(isSlip));
    for (const { from, to, within, lane } of all) {
      expect(from).toBeLessThan(within.from);
      expect(to).toBeGreaterThan(within.to);
      if (lane.over === undefined) continue;
      expect(lane.over.from).toBeGreaterThanOrEqual(within.from);
      expect(lane.over.to).toBeLessThanOrEqual(within.to);
    }
  });

  test('never lies over another piece on which one sees the lanes', () => {
    const { laned, ringed, slipped } = shownOn(roads, ways, places, changes);
    expect(slipped).toHaveLength(all.length);
    const pieces = [...laned, ...ringed, ...slipped].sort((one, other) => one.from - other.from);
    for (const [i, piece] of pieces.slice(1).entries()) {
      expect(piece.from).toBeGreaterThanOrEqual(must(pieces[i]).to);
    }
    // What each of them is about stays on it.
    for (const { from, to, within } of slipped) {
      expect(from).toBeLessThanOrEqual(within.from);
      expect(to).toBeGreaterThanOrEqual(within.to);
    }
  });

  test('has the car in the lane beside the great road until it goes over, and then in the right one of its own', () => {
    const over = all.filter(({ lane }) => lane.over !== undefined);
    expect(over.length).toBeGreaterThan(1);
    for (const one of over) {
      const { from, to } = must(one.lane.over);
      const { apartAt } = one.meeting;
      const beside = [from, to].map((at) => apartAt(at) + must(rightAtSlip(one, at)));
      const [lane, road] = one.slip.kind === 'joins' ? beside : beside.reverse();
      expect(must(lane) - must(road)).toBeCloseTo(laneWide, 0);
    }
  });

  test('has a way for the car without a leap, on to the great road and off it', () => {
    const { slipped } = shownOn(roads, ways, places, changes);
    const soft = { reach: 4, times: 4 };
    const film = new Film([wayIn(roads, way, slipped, soft)], soft);
    const spot = (at: number) => film.beside(at, film.aside(at));
    const turnAt = (at: number) => {
      const [one, two, three] = [spot(at - 4), spot(at), spot(at + 4)];
      const [before, after] = [
        Math.atan2(two.y - one.y, two.x - one.x),
        Math.atan2(three.y - two.y, three.x - two.x),
      ];
      return Math.abs(Math.atan2(Math.sin(after - before), Math.cos(after - before)));
    };
    for (const { within, lane } of slipped) {
      const { from, to } = lane.over ?? within;
      for (let at = film.on(0, from); at < film.on(0, to); at += 2) {
        // The great road is nearly straight, so over some metres the car hardly turns.
        expect((turnAt(at) * 180) / Math.PI).toBeLessThan(3);
      }
    }
  });

  test('has one turn signal to the right side each time that the car goes over', () => {
    const { laned, ringed, slipped } = shownOn(roads, ways, places, changes);
    const calm = calmIn(roads, way, [...laned, ...ringed, ...slipped]);
    const signals = signalsOf(roads, ways, places, movesOn([calm]));
    for (const { lane, slip } of slipped) {
      const { over } = lane;
      if (over === undefined) continue;
      const during = signals.filter(({ from, to }) => from < over.to && to > over.from);
      expect(during.map(({ side }) => side)).toEqual([slip.kind === 'joins' ? 'left' : 'right']);
    }
  });
});
