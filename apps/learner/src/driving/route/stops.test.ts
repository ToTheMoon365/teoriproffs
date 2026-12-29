// The places that the film on the map goes past (EP-024): each place once, with
// the sign that tells most about it, and those of one main kind by themselves.
import { describe, expect, test } from '@jest/globals';

import { must } from '../../test/must';
import { noAnswers } from '../record/answers';

import { grouped, groups } from './groups';
import { allMoments, metsOf, type MomentKind } from './lessons';
import { follow, judged } from './round';
import { stopsIn, stopsOf } from './stops';

const round = judged(follow(undefined), noAnswers);
const stops = stopsOf(round);
/** A road that goes on for long is no place of its own. */
const isLong = (kinds: readonly MomentKind[]) =>
  kinds.includes('mainRoad') || kinds.includes('motorway');

describe('TC-APP-441 the places of a film', () => {
  test('has a crossroads once, also with lights, a zebra crossing and a turn', () => {
    expect(stops.length).toBeLessThan(round.places.length);
    const both = must(stops.find(({ kinds }) => kinds.includes('signals') && kinds.length > 2));
    expect(both.kinds.some((kind) => kind === 'left' || kind === 'right')).toBe(true);
    const places = stops.filter(({ kinds, places: all }) => all.length > 0 && !isLong(kinds));
    places.slice(1).forEach((place, i) => {
      const before = must(places[i]);
      if (before.way === place.way) expect(place.along - before.along).toBeGreaterThan(10);
    });
    // Nothing that the page of the drive tells of is left out.
    expect(new Set(stops.flatMap(({ places: all }) => all.map(({ place }) => place)))).toEqual(
      new Set(round.places.filter((place) => metsOf(place).length > 0)),
    );
  });

  test('comes in the order of the drive, with a number of its own', () => {
    stops.slice(1).forEach(({ second }, i) => {
      expect(second).toBeGreaterThanOrEqual(must(stops[i]).second);
    });
    expect(stops.map(({ id }) => id)).toEqual(stops.map((_, i) => i));
  });

  test('tells always of what there is to practise, and drives past what says little', () => {
    const practise = stops.filter((stop) => stop.practise);
    expect(practise.map(({ picture }) => picture)).toEqual(['limit-30', 'braking']);
    expect(practise.every(({ calm, tells }) => calm && tells)).toBe(true);
    // A film that stands still at everything shows nothing.
    expect(stops.filter(({ calm }) => calm).length).toBeLessThanOrEqual(24);
    const stop = must(stops.find(({ kinds }) => kinds.length === 1 && kinds[0] === 'busStop'));
    expect(stop).toMatchObject({ calm: false, tells: false });
  });

  test('shows the roundabouts by themselves, each with its own sign', () => {
    const rings = stopsIn(stops, 'rings');
    expect(rings).toHaveLength(6);
    expect(rings.map(({ picture }) => picture).filter((one) => one === 'ringTwo')).toHaveLength(1);
    expect(rings.every(({ calm, tells }) => calm && tells)).toBe(true);
    // A crossing for walkers beside one of them is none of them.
    expect(rings.flatMap(({ kinds }) => kinds)).not.toContain('walkers');
  });

  test('points to the side where the car changed lanes', () => {
    const changed = ['changesLane', 'changesLaneRight'];
    expect(stopsIn(stops, 'lanes').map(({ picture }) => picture)).toEqual(changed);
    const all = stops.filter(({ kinds: [kind] }) => kind === 'changesLane');
    expect(all.map(({ picture, tells }) => [picture, tells])).toEqual(
      changed.map((picture) => [picture, true]),
    );
  });
});

describe('TC-APP-441 the main kinds', () => {
  test('has every moment under one of them', () => {
    expect(groups.flatMap(({ types }) => types).sort()).toEqual([...allMoments].sort());
  });

  test('has the types of a drive in the order of the page', () => {
    const met = (['left', 'ringTwo', 'speed', 'ring'] as const).map((kind) => ({ kind }));
    expect(grouped(met).map(({ id, moments }) => [id, moments.map(({ kind }) => kind)])).toEqual([
      ['speed', ['speed']],
      ['rings', ['ringTwo', 'ring']],
      ['turns', ['left']],
    ]);
  });
});
