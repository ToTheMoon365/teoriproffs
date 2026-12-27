import { describe, expect, it } from 'vitest';

import {
  RightOfWay,
  everyRoadWaits,
  playMistake,
  turnOf,
  variantsOf,
  type Duty,
  type RoadUser,
  type RoadUserKind,
  type Road,
} from '../src/index.ts';
import { crossings } from './crossings.ts';
import { roundabouts } from './roundabouts.ts';

const examples = Object.entries(crossings);

const comes = (kind: RoadUserKind, from: Road, to: Road): RoadUser => ({
  id: kind === 'car' ? 'you' : kind,
  kind,
  from,
  to,
});

const kindsOf = (users: readonly RoadUser[]): string => users.map(({ kind }) => kind).join(' ');

describe('TC-APP-310 variants of a situation (SWR-APP-397, SYS-187)', () => {
  it.each(examples)('keep the ways and the rules of %s', (_, { duties, right, ...scene }) => {
    const variants = variantsOf(scene);
    expect(variants.length).toBeGreaterThan(0);
    const roads = (users: readonly RoadUser[]) => users.map(({ from, to }) => [from, to]);
    for (const variant of variants) {
      expect(roads(variant.roadUsers)).toEqual(roads(scene.roadUsers));
      expect(variant.place.signs).toEqual(scene.place.signs);
      // Whoever yields on a road still yields to the same road, by the same rule.
      const byRoad = (users: readonly RoadUser[], all: readonly Duty[]): string[] => {
        const road = (id: string) => users.find((user) => user.id === id)?.from ?? '';
        return all.map(({ who, to, by }) => `${road(who)} ${road(to)} ${by}`).sort();
      };
      const task = new RightOfWay(variant);
      expect(byRoad(variant.roadUsers, task.duties)).toEqual(byRoad(scene.roadUsers, duties));
      expect(task.order).toBeDefined();
    }
    expect(right.length).toBeGreaterThan(0);
  });

  it.each(examples)('look different from %s and from each other', (_, scene) => {
    const variants = variantsOf(scene);
    const all = [scene, ...variants].map(({ roadUsers }) => kindsOf(roadUsers));
    expect(new Set(all).size).toBe(all.length);
    for (const { place, roadUsers } of variants) {
      expect(place.turned).not.toBe(scene.place.turned);
      expect(new Set(roadUsers.map(({ kind }) => kind)).size).toBe(roadUsers.length);
      for (const user of roadUsers) {
        expect(user.id).toBe(user.kind === 'car' ? 'you' : user.kind);
        // The crossing is too tight for a bus that turns.
        if (user.kind === 'bus') expect(turnOf(user)).toBe('straight');
      }
    }
    // The first one changes everyone that it can.
    const changed = variants.map(
      ({ roadUsers }) =>
        roadUsers.filter(({ kind }, index) => kind !== scene.roadUsers[index]?.kind).length,
    );
    expect(changed).toEqual([...changed].sort((one, other) => other - one));
  });

  it('keep a cyclist, because the situation is about one', () => {
    const [you, bike] = [comes('car', 'south', 'west'), comes('bike', 'north', 'south')];
    const alone = { place: { signs: {}, turned: 3 }, roadUsers: [you, bike] };
    expect(variantsOf(alone)).toEqual([
      { place: { signs: {}, turned: 0 }, roadUsers: [you, bike] },
    ]);
    const withBus = {
      place: { signs: {}, turned: 0 },
      roadUsers: [comes('car', 'south', 'north'), comes('bike', 'east', 'west')],
    };
    const others = variantsOf({
      ...withBus,
      roadUsers: [...withBus.roadUsers, comes('bus', 'west', 'east')],
    });
    expect(others.map(({ roadUsers }) => kindsOf(roadUsers))).toEqual([
      'car bike taxi',
      'car bike truck',
    ]);
  });

  it.each(Object.entries(roundabouts))('keep who is in the roundabout: %s', (_, scene) => {
    for (const variant of variantsOf(scene)) {
      expect(variant.place).toMatchObject({ kind: 'roundabout' });
      expect(variant.place.turned).not.toBe(scene.place.turned);
      const inRing = (users: readonly RoadUser[]) => users.map((user) => user.inRing === true);
      expect(inRing(variant.roadUsers)).toEqual(inRing(scene.roadUsers));
      expect(new RightOfWay(variant).duties).toHaveLength(scene.duties.length);
    }
  });

  it('let a bus turn in a roundabout, but not out by the first road', () => {
    const buses = (to: Road): boolean => {
      const taxi = { ...comes('taxi', 'west', to), inRing: true };
      const roadUsers = [comes('car', 'south', 'north'), taxi];
      return variantsOf({ place: { kind: 'roundabout', turned: 0 }, roadUsers }).some((variant) =>
        variant.roadUsers.some(({ kind }) => kind === 'bus'),
      );
    };
    expect([buses('south'), buses('east'), buses('north'), buses('west')]).toEqual([
      false,
      true,
      true,
      true,
    ]);
  });

  it('keep everything else that the content says of a situation', () => {
    const situation = {
      id: 'situation-1',
      place: { signs: {}, turned: 0 },
      roadUsers: [comes('car', 'south', 'north'), comes('taxi', 'east', 'south')],
    };
    // The taxi turns, so only the truck can take its place.
    expect(variantsOf(situation)).toEqual([
      {
        id: 'situation-1',
        place: { signs: {}, turned: 1 },
        roadUsers: [comes('car', 'south', 'north'), comes('truck', 'east', 'south')],
      },
    ]);
  });
});

describe('a crossing where every road has to wait (SWR-CMS-079)', () => {
  it('is one with a give-way or a stop sign on all four roads', () => {
    expect(everyRoadWaits({ south: 'B2', east: 'B2', north: 'B2', west: 'B2' })).toBe(true);
    expect(everyRoadWaits({ south: 'B1', east: 'B2', north: 'B1', west: 'B2' })).toBe(true);
    expect(everyRoadWaits({})).toBe(false);
    expect(everyRoadWaits({ south: 'B2', east: 'B2', north: 'B2' })).toBe(false);
    for (const { place } of Object.values(crossings)) {
      expect(everyRoadWaits(place.signs)).toBe(false);
    }
  });
});

describe('TC-APP-287 a mistake of two who set off far apart (SWR-APP-363)', () => {
  it('shows a slow truck that turns in front of a car on its way to the same road', () => {
    const task = new RightOfWay({
      place: { signs: {}, turned: 0 },
      roadUsers: [comes('car', 'south', 'east'), comes('truck', 'north', 'east')],
    });
    const [duty] = task.duties;
    expect(task.duties).toEqual([{ who: 'truck', to: 'you', by: 'leftTurn' }]);
    if (duty === undefined) throw new Error('Nobody yields.');
    const play = playMistake(task, duty);
    // The truck sets off first, and the car waits a little longer than usual.
    const [you, truck] = [0, 1].map((who) =>
      play?.frames.findIndex((moments) => (moments[who]?.speed ?? 0) > 0),
    );
    expect(truck).toBeLessThan(you ?? 0);
    expect(play?.touched).toBe(true);
  });
});
