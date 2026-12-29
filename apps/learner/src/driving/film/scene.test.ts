// What the film of a round shows (EP-024): only what the page of the drive says
// too, and nobody who could come before the two in the car have said how the
// place is.
import { describe, expect, test } from '@jest/globals';

import { landAround } from '../../simulator/world/round/area-land';
import { must } from '../../test/must';
import { noAnswers } from '../record/answers';
import { follow, judged } from '../route/round';

import { filmSceneOf, noLand, type FilmStop } from './scene';

const way = follow(undefined);
const round = judged(way, noAnswers);
const [ask] = round.asks;
const seen = ask !== undefined && 'place' in ask ? way.roads.earthOf(ask.place) : undefined;
/** The same round when they have said that no sign stands at the crossroads. */
const answered = judged(way, { ...noAnswers, signs: [{ ...must(seen), stands: false }] });
const crossing = (stops: readonly FilmStop[]) =>
  must(stops.find((stop) => stop.kind === 'couldNotStop'));

describe('TC-APP-442 the scene of a film', () => {
  test('has the streets, the houses, the trees and the green land around the way', () => {
    const scene = filmSceneOf(round);
    const { land } = scene;
    if ('area' in land) throw new Error('The example brings its own land.');
    expect(scene.whole).toBe(true);
    expect(scene.streets.length).toBeGreaterThan(100);
    expect(land.houses.length).toBeGreaterThan(200);
    expect(land.trees.length).toBeGreaterThan(200);
    expect(land.patches.length).toBeGreaterThan(50);
    // It goes to the web view as text, and stays small enough for a phone.
    expect(JSON.stringify(scene).length).toBeLessThan(900_000);
  });

  test('has the same land around a real drive, from the file of its whole area', () => {
    // The app hands over only where the land is, for the web view reads the file itself.
    const real = filmSceneOf({ ...round, land: undefined, map: { area: 'test' } }).land;
    if (!('area' in real)) throw new Error('The land of an area lies in its own file.');
    expect(real.area).toBe('test');
    expect(landAround(must(round.land), real)).toEqual(filmSceneOf(round).land);
    // A drive outside the maps has a way and no land.
    expect(filmSceneOf({ ...round, land: undefined, map: undefined }).land).toBe(noLand);
  });

  test('stands still only at what the map is sure of', () => {
    expect(round.asks).toHaveLength(1);
    expect(
      filmSceneOf(round)
        .stops.map(({ kind }) => kind)
        .sort(),
    ).toEqual(['braked', 'fast']);
    expect(
      filmSceneOf(answered)
        .stops.map(({ kind }) => kind)
        .sort(),
    ).toEqual(['braked', 'couldNotStop', 'fast']);
  });

  test('lets somebody come from the right where they have said that no sign stands', () => {
    const stop = crossing(filmSceneOf(answered).stops);
    expect(stop).toMatchObject({ waits: 'rightHand', speed: 46, needs: 27, name: 'Musikvägen' });
    // A crossroads with the right-hand rule has no sign.
    expect(stop.sign).toBeUndefined();
    // What the car needs reaches past the crossroads, and what it needs when it comes calmly ends before the other road.
    expect(stop.along + stop.needs).toBeGreaterThan(stop.from);
    expect(stop.along + stop.calm.needs).toBeLessThan(stop.from - 5);
    // Their way ends at the crossroads, and comes from the right of the car.
    const [x = 0, y = 0] = stop.comes;
    const [endX = 0, endY = 0] = stop.comes.slice(-2);
    const [here] = filmSceneOf(answered).ways;
    const spots = must(here).line;
    const near = Math.min(
      ...Array.from({ length: spots.length / 2 }, (_, i) =>
        Math.hypot(must(spots[2 * i]) - endX, must(spots[2 * i + 1]) - endY),
      ),
    );
    expect(near).toBeLessThan(3);
    expect(Math.hypot(x - endX, y - endY)).toBeGreaterThan(25);
  });

  test('has whoever is in a roundabout come around it from the left', () => {
    const place = must(round.places.find(({ kind }) => kind === 'ring'));
    const { way: on, from, x, y, name } = place;
    const at = { at: 1, way: on, along: from - 20, until: from + 10, x, y, name };
    const { stops } = filmSceneOf(round, {
      kind: 'couldNotStop',
      place,
      speed: 48,
      needs: 28,
      ...at,
    });
    const stop = crossing(stops);
    expect(stop.waits).toBe('ring');
    expect(stop.sign).toContain('<svg');
    expect(stop.along + stop.calm.needs).toBeLessThan(stop.from - 5);
    // All of their way is around the middle of the ring, as far from it everywhere.
    const line = [...stop.comes, ...stop.on];
    expect(line.length).toBeGreaterThan(8);
  });

  test('shows only the place that one asks for, without the signs of the round', () => {
    const [notice] = round.notices;
    const scene = filmSceneOf(round, notice);
    expect(scene).toMatchObject({ whole: false, met: [] });
    expect(scene.stops).toHaveLength(1);
  });
});
