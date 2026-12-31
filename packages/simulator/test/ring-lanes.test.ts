// Which lane a car took in a roundabout with two lanes (EP-024), in one that is
// drawn by hand, so that the right answer is known.
import { describe, expect, it } from 'vitest';

import { followDrive, judgeDrive, type Fix, type Roads, type Said } from '../src/route/index.ts';
import { must } from './must.ts';
import {
  goesOver,
  noErrors,
  passOf,
  ringTown,
  ringTownWith,
  type Errors,
  type Lanes,
} from './ring-passes.ts';
import { townOf, tripOf } from './town.ts';

/** From the right lane over to the left one before it, in the inner lane, and out to the right again. */
const inner: Lanes = { far: 1, near: 2, ring: 2, out: 1 };
const outer: Lanes = { far: 1, near: 1, ring: 1, out: 1 };
const gyroscope: Errors = { ...noErrors, zero: 0.02 };
const turns = ['straight', 'left', 'back'] as const;

const ringOf = (
  { fixes, felt }: ReturnType<typeof passOf>,
  said: Said = {},
  roads: Roads = ringTown,
) => {
  const { places } = judgeDrive(roads, followDrive(roads, fixes, felt), said);
  return must(places.flatMap((place) => (place.kind === 'ring' ? [place] : []))[0]);
};

describe('TC-APP-469 the lane in a roundabout with two lanes', () => {
  it.each(turns)('knows the inner lane, and where they went over to the left lane, %s', (turn) => {
    for (const errors of [noErrors, gyroscope]) {
      const { took } = ringOf(passOf(turn, inner, errors));
      expect(took).toMatchObject({ lane: 'inner', came: 2, went: 1, by: 'phone' });
    }
    const { took, from } = ringOf(passOf(turn, inner, gyroscope));
    const over = must(took?.over);
    expect(over.lane).toBe(1);
    expect(Math.abs(from - over.from - goesOver.from)).toBeLessThan(12);
    expect(Math.abs(from - over.to - goesOver.to)).toBeLessThan(12);
  });

  it.each([...turns, 'right'] as const)('knows the outer lane, %s', (turn) => {
    for (const errors of [noErrors, gyroscope]) {
      const { took } = ringOf(passOf(turn, outer, errors));
      expect(took).toMatchObject({ lane: 'outer', came: 1, went: 1, by: 'phone' });
      expect(took?.over).toBeUndefined();
    }
  });

  it('knows it as well when they stood and waited before it', () => {
    for (const lanes of [inner, outer]) {
      const { took } = ringOf(passOf('left', lanes, gyroscope, { waits: 12 }));
      expect(took).toMatchObject({ lane: lanes === inner ? 'inner' : 'outer', by: 'phone' });
    }
  });

  it('says what most people do, and that it is a guess, when the phone is too poor', () => {
    const wanders: Errors = {
      ...noErrors,
      place: (at) => [6 * Math.sin(at), 6 * Math.cos(at / 2)],
    };
    const silent = ({ fixes }: ReturnType<typeof passOf>) => ({
      fixes: fixes.map((fix): Fix => ({ ...fix, heading: undefined })),
      felt: [],
    });
    for (const pass of [passOf('left', outer, wanders), silent(passOf('left', outer))]) {
      expect(ringOf(pass).took).toMatchObject({ lane: 'inner', by: 'habit', over: undefined });
    }
    expect(ringOf(silent(passOf('straight', inner))).took).toMatchObject({
      ...{ lane: 'outer', by: 'habit' },
    });
  });

  it('believes the two in the car before the phone', () => {
    const pass = passOf('left', inner, gyroscope);
    const says = (lane: 'inner' | 'outer') => ringOf(pass, { ringLane: () => lane }).took;
    expect(says('outer')).toMatchObject({ lane: 'outer', by: 'them' });
    expect(says('inner')).toMatchObject({ lane: 'inner', by: 'them', came: 2 });
  });
});

describe('TC-APP-478 the outer lane that leads out of a roundabout', () => {
  /** The same roundabout, where the outer lane leads out at the first road, and the map has a second lane again from one of the pieces. */
  const mixed = ringTownWith({ single: [4, 22] });
  const silent = (pass: ReturnType<typeof passOf>) => ({
    fixes: pass.fixes.map((fix): Fix => ({ ...fix, heading: undefined })),
    felt: [],
  });

  it('leaves only the inner one to whoever drives on, so that nobody has to guess', () => {
    for (const turn of turns) {
      // The phone says nothing here, and most people who drive straight on take the outer lane.
      const { took, outerEnds, size, from, to } = ringOf(silent(passOf(turn, inner)), {}, mixed);
      expect(size).toBe('twoLanes');
      expect(took).toMatchObject({ lane: 'inner', came: 2, by: 'map' });
      expect(outerEnds).toBeGreaterThan(from);
      expect(outerEnds).toBeLessThan(to);
    }
  });

  it('says nothing of whoever leaves with it', () => {
    const ring = ringOf(passOf('right', outer), {}, mixed);
    expect(ring.outerEnds).toBeUndefined();
    expect(ring.took).toMatchObject({ lane: 'outer', by: 'phone' });
  });

  it('is what the map says, and the two in the car know better', () => {
    const pass = silent(passOf('left', inner));
    const says = (said: Said) => ringOf(pass, said, mixed);
    expect(says({ ringLane: () => 'outer' }).took).toMatchObject({ lane: 'outer', by: 'them' });
    // With two lanes all the way around there is nothing that ends.
    const counted = says({ ringCount: () => 2 });
    expect(counted).toMatchObject({ knownBy: 'them', outerEnds: undefined });
    expect(ringOf(silent(passOf('left', inner))).outerEnds).toBeUndefined();
  });

  it('ends only where a road leads out', () => {
    // Here the second lane ends between two roads.
    const ends = ringTownWith({ single: [6, 22] });
    expect(ringOf(passOf('left', inner), {}, ends).outerEnds).toBeUndefined();
  });
});

describe('TC-APP-473 how many lanes a roundabout has', () => {
  const spots = {
    ...({ south: [0, -14], east: [14, 0], north: [0, 14], west: [-14, 0] } as const),
    ...({ farSouth: [0, -300], farNorth: [0, 300] } as const),
  };
  const inTwo = { count: 2, right: 0, left: 0, halves: 2 };
  const inOne = { ...inTwo, count: 1, halves: 1 };
  /** The same roundabout as the map knows it, and with so many lanes on the road from the north, to it and from it. */
  const around = (is: readonly ('oneLane' | 'twoLanes')[], to = inOne, from = inOne): Roads =>
    townOf({
      spots,
      streets: [
        {
          ...{ name: '', through: ['south', 'east', 'north', 'west', 'south'] },
          is: ['oneWay', 'ring', ...is],
        },
        { name: 'Södra vägen', through: ['farSouth', 'south'] },
        { name: 'Norra vägen', through: ['farNorth', 'north'], lanes: [to, from] },
      ],
    });
  const [two, one, unknown] = [around(['twoLanes']), around(['oneLane']), around([])];
  const { south, east, north, west, farSouth, farNorth } = spots;
  const there = { fixes: tripOf([farSouth, south, east, north, farNorth], { kmh: 22 }), felt: [] };
  const back = { fixes: tripOf([farNorth, north, west, south, farSouth], { kmh: 22 }), felt: [] };
  const lane: Said = { ringLane: () => 'inner' };

  it('comes from the map', () => {
    expect(ringOf(there, {}, two)).toMatchObject({ size: 'twoLanes', knownBy: 'map' });
    expect(ringOf(there, lane, one)).toMatchObject({ size: 'oneLane', knownBy: 'map' });
    expect(ringOf(there, lane, one).took).toBeUndefined();
    // The streets change nothing of what the map says.
    expect(ringOf(there, {}, around(['oneLane'], inTwo))).toMatchObject({ size: 'oneLane' });
  });

  it('is a guess where the map does not say it: two when a street with two leads in, or else one', () => {
    const guessed = ringOf(there, {}, around([], inTwo));
    expect(guessed).toMatchObject({ size: 'twoLanes', knownBy: undefined });
    expect(guessed.took).toMatchObject({ lane: 'outer' });
    for (const roads of [unknown, around([], inOne, inTwo)]) {
      const ring = ringOf(there, lane, roads);
      expect(ring).toMatchObject({ size: 'oneLane', knownBy: undefined });
      expect(ring.took).toBeUndefined();
    }
  });

  it('is what the two in the car say, before the map, and then it has a lane that they took', () => {
    const [guessedOne, guessedTwo] = [unknown, around([], inTwo)];
    for (const roads of [one, guessedOne, guessedTwo]) {
      const ring = ringOf(there, { ringCount: () => 2 }, roads);
      expect(ring).toMatchObject({ size: 'twoLanes', knownBy: 'them' });
      expect(ring.took).toMatchObject({ lane: 'outer', came: undefined });
      expect(ringOf(there, { ringCount: () => 2, ...lane }, roads).took).toMatchObject({
        ...{ lane: 'inner', by: 'them' },
      });
    }
    for (const roads of [two, guessedOne, guessedTwo]) {
      const ring = ringOf(there, { ringCount: () => 1, ...lane }, roads);
      expect(ring).toMatchObject({ size: 'oneLane', knownBy: 'them' });
      expect(ring.took).toBeUndefined();
    }
  });

  it('is asked by the middle of the roundabout, which is the same from every side', () => {
    for (const drive of [there, back]) {
      const { middle } = ringOf(drive, {}, two);
      // The places of an area count from its first point, which is the south one.
      expect([middle.x, middle.y].map(Math.round)).toEqual([0, 14]);
      const asked: (typeof middle)[] = [];
      const ringCount = (at: typeof middle) => {
        asked.push(at);
        return undefined;
      };
      ringOf(drive, { ringCount }, two);
      expect(asked).toEqual([middle]);
    }
  });
});
