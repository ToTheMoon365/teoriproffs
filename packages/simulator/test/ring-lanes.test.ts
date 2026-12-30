// Which lane a car took in a roundabout with two lanes (EP-024), in one that is
// drawn by hand, so that the right answer is known.
import { describe, expect, it } from 'vitest';

import { followDrive, judgeDrive, type Fix, type Roads } from '../src/route/index.ts';
import { must } from './must.ts';
import { goesOver, noErrors, passOf, ringTown, type Errors, type Lanes } from './ring-passes.ts';
import { townOf, tripOf } from './town.ts';

/** From the right lane over to the left one before it, in the inner lane, and out to the right again. */
const inner: Lanes = { far: 1, near: 2, ring: 2, out: 1 };
const outer: Lanes = { far: 1, near: 1, ring: 1, out: 1 };
const gyroscope: Errors = { ...noErrors, zero: 0.02 };
const turns = ['straight', 'left', 'back'] as const;

const ringOf = (
  { fixes, felt }: ReturnType<typeof passOf>,
  said?: 'inner' | 'outer',
  roads: Roads = ringTown,
) => {
  const { places } = judgeDrive(roads, followDrive(roads, fixes, felt), undefined, () => said);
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
    expect(ringOf(pass, 'outer').took).toMatchObject({ lane: 'outer', by: 'them' });
    expect(ringOf(pass, 'inner').took).toMatchObject({ lane: 'inner', by: 'them', came: 2 });
  });

  it('has no lane to tell of where there is one, or where the map does not say how many', () => {
    const spots = {
      ...({ south: [0, -14], east: [14, 0], north: [0, 14], west: [-14, 0] } as const),
      ...({ farSouth: [0, -300], farNorth: [0, 300] } as const),
    };
    const through = [spots.farSouth, spots.south, spots.east, spots.north, spots.farNorth];
    for (const flag of [['oneLane'], []] as const) {
      const roads = townOf({
        spots,
        streets: [
          {
            ...{ name: '', through: ['south', 'east', 'north', 'west', 'south'] },
            is: ['oneWay', 'ring', ...flag],
          },
          { name: 'Södra vägen', through: ['farSouth', 'south'] },
          { name: 'Norra vägen', through: ['farNorth', 'north'] },
        ],
      });
      const ring = ringOf({ fixes: tripOf(through, { kmh: 22 }), felt: [] }, 'inner', roads);
      expect(ring.size).toBe('oneLane');
      expect(ring.took).toBeUndefined();
    }
  });
});
