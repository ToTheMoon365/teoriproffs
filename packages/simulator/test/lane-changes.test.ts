// Where a drive changed lanes (EP-024), on a motorway drawn by hand, with a phone
// that is as wrong as a real one.
import { describe, expect, it } from 'vitest';

import { followDrive, judgeDrive, laneWide, type Fix } from '../src/route/index.ts';
import { must } from './must.ts';
import { feltOn, townOf, tripOf } from './town.ts';

/** A motorway that winds softly to the east for five kilometres. */
const bends = Array.from({ length: 101 }, (_, i): [number, number] => [
  i * 50,
  60 * Math.sin((i * 50) / 700),
]);
const names = bends.map((_, i) => `m${String(i)}`);
const spots = Object.fromEntries(bends.map((spot, i) => [must(names[i]), spot]));
const two = { count: 2, right: 0, left: 0, halves: 2 } as const;
const motorway = {
  name: 'Motorvägen',
  through: names,
  kind: 'motorway',
  limit: 110,
  is: ['oneWay'],
  lanes: [two],
} as const;
const roads = townOf({ spots, streets: [motorway] });

/** Softly from one place beside the line to another, in five seconds. */
const over = (at: number, start: number, from: number, to: number) => {
  const part = Math.min(Math.max((at - start) / 5, 0), 1);
  return from + (to - from) * (part - Math.sin(2 * Math.PI * part) / (2 * Math.PI));
};
/** The middle of the right lane, and of the left one. */
const [right, left] = [-laneWide / 2, laneWide / 2];
/** Over to the left lane after a minute, and back again after another half. */
const overtakes = (at: number) => (at < 80 ? over(at, 60, right, left) : over(at, 90, left, right));
/** A phone whose error walks a metre to and fro in a minute and a half, and shakes a little. */
const wrong = (at: number): [number, number] => [
  0.8 * Math.sin(at / 9),
  1.1 * Math.sin(at / 15) + 0.2 * Math.sin(at * 2.3),
];
const pace = { kmh: 100 };
const first = ({ changes }: ReturnType<typeof followDrive>) => must(changes?.[0]);
const phone = { zero: 0.02, late: 0.4 };

describe('TC-APP-456 the lanes of a drive', () => {
  it('finds where a car went over to the left lane and back, and how long it took', () => {
    const trip = { ...pace, left: overtakes };
    const { changes } = followDrive(
      roads,
      tripOf(bends, { ...trip, wrong }),
      feltOn(bends, trip, phone),
    );
    expect(changes).toMatchObject([
      { way: 0, side: 'left', left: 1, took: 2, lanes: two },
      { way: 0, side: 'right', left: 2, took: 1, lanes: two },
    ]);
    const [out, back] = [must(changes?.[0]), must(changes?.[1])];
    expect(Math.abs(out.at + out.lasted / 2 - 62.5)).toBeLessThan(1.5);
    expect(Math.abs(back.at + back.lasted / 2 - 92.5)).toBeLessThan(1.5);
    expect(out.to - out.from).toBeGreaterThan(70);
    expect(out.to - out.from).toBeLessThan(250);
  });

  it('is a place of the drive, with its road and its speed, that nobody is judged for', () => {
    const trip = { ...pace, left: overtakes };
    const followed = followDrive(
      roads,
      tripOf(bends, { ...trip, wrong }),
      feltOn(bends, trip, phone),
    );
    const { places, notices, areas } = judgeDrive(roads, followed);
    const [out, back] = places.filter(({ kind }) => kind === 'changesLane');
    expect(out).toMatchObject({ ...first(followed), side: 'left', name: 'Motorvägen', speed: 100 });
    expect(back).toMatchObject({ side: 'right' });
    expect(must(out).x).toBeGreaterThan(1600);
    expect(must(out).x).toBeLessThan(1850);
    expect(notices).toEqual([]);
    expect(areas.map(({ area }) => area)).not.toContain('joins');
  });

  it('finds it just as well when the places of the phone come two seconds late', () => {
    const trip = { ...pace, left: overtakes };
    const fixes = tripOf(bends, { ...trip, wrong });
    const { changes } = followDrive(roads, fixes, feltOn(bends, trip, { zero: -0.01, late: 2 }));
    expect(changes?.map(({ side }) => side)).toEqual(['left', 'right']);
    expect(Math.abs(must(changes?.[0]).at - 60)).toBeLessThan(2.5);
  });

  it('finds none where the car kept its lane while the error of the phone walked', () => {
    const trip = { ...pace, left: () => right };
    const { changes } = followDrive(
      roads,
      tripOf(bends, { ...trip, wrong }),
      feltOn(bends, trip, phone),
    );
    expect(changes).toEqual([]);
  });

  it('goes by the headings of the places when the phone lay loosely, or did not feel how the car turned', () => {
    const trip = { ...pace, left: overtakes };
    const fixes = tripOf(bends, { ...trip, wrong });
    const loose = feltOn(bends, trip).map(({ at }) => ({ at, turned: 0.2 * Math.sin(at / 3) }));
    for (const felt of [loose, []]) {
      const { changes } = followDrive(roads, fixes, felt);
      expect(changes?.map(({ side }) => side)).toEqual(['left', 'right']);
      expect(Math.abs(must(changes?.[0]).at - 60)).toBeLessThan(2.5);
    }
  });

  /** What a phone says between high houses, where its headings are some degrees wrong to and fro. */
  const poorly = (fixes: readonly Fix[]) =>
    fixes.map((fix) => ({ ...fix, heading: must(fix.heading) + 5 * Math.sin(fix.at * 1.1) }));

  it('says that it cannot tell when the headings are poor too', () => {
    const fixes = poorly(tripOf(bends, { ...pace, left: overtakes, wrong }));
    expect(followDrive(roads, fixes).changes).toBeUndefined();
  });

  it('believes a phone that lay still although its headings are poor, for the road goes as it felt', () => {
    const trip = { ...pace, left: overtakes };
    const fixes = poorly(tripOf(bends, { ...trip, wrong }));
    const { changes } = followDrive(roads, fixes, feltOn(bends, trip, phone));
    expect(changes?.map(({ side }) => side)).toEqual(['left', 'right']);
    expect(Math.abs(must(changes?.[0]).at - 60)).toBeLessThan(2.5);
  });

  it('keeps the car on its road where the places go astray, as under a bridge', () => {
    const trip = { ...pace, left: overtakes };
    // Out to 45 metres beside the road and back, in fifteen seconds.
    const astray = (at: number): [number, number] => {
      const [east, north] = wrong(at);
      const part = Math.min(Math.max((at - 32) / 15, 0), 1);
      return [east, north + 45 * Math.sin(Math.PI * part)];
    };
    const { changes } = followDrive(
      roads,
      tripOf(bends, { ...trip, wrong: astray }),
      feltOn(bends, trip, phone),
    );
    expect(changes?.map(({ side }) => side)).toEqual(['left', 'right']);
  });

  it('cannot tell from a phone whose places wander as far as a lane is wide', () => {
    const trip = { ...pace, left: overtakes };
    const wanders = (at: number): [number, number] => [0, 4 * Math.sin(at / 3)];
    const { changes } = followDrive(
      roads,
      tripOf(bends, { ...trip, wrong: wanders }),
      feltOn(bends, trip, phone),
    );
    expect(changes).toBeUndefined();
  });

  it('says nothing where the road itself gets a lane more, for there its line moves too', () => {
    // A lane to join by comes in after 1 600 metres, where the car goes over to the left.
    const [before, joins, after] = [names.slice(0, 33), names.slice(32, 40), names.slice(39)];
    const three = { count: 3, right: 1, left: 0, halves: 3 };
    const town = townOf({
      spots,
      streets: [
        { ...motorway, through: before },
        { ...motorway, through: joins, lanes: [three] },
        { ...motorway, through: after },
      ],
    });
    const trip = { ...pace, left: overtakes };
    const { changes } = followDrive(
      town,
      tripOf(bends, { ...trip, wrong }),
      feltOn(bends, trip, phone),
    );
    expect(changes).toMatchObject([{ side: 'right' }]);
  });

  it('has nothing to tell on a road with one lane for each way', () => {
    const country = townOf({
      spots,
      streets: [{ name: 'Landsvägen', through: names, kind: 'primary', limit: 90 }],
    });
    const fixes: readonly Fix[] = tripOf(bends, { kmh: 80, wrong });
    expect(followDrive(country, fixes).changes).toEqual([]);
  });
});

describe('TC-APP-456 the lanes of the map', () => {
  it('knows them for each way along a road', () => {
    const town = townOf({
      spots: { a: [0, 0], b: [100, 0], c: [200, 0] },
      streets: [
        { name: 'Smalgatan', through: ['a', 'b'] },
        {
          name: 'Bredgatan',
          through: ['b', 'c'],
          lanes: [{ count: 3, right: 0, left: 1, halves: 5 }, two],
        },
      ],
    });
    const lanes = town.steps.map((_, step) => town.lanesOf(step)?.count);
    expect(lanes).toEqual([undefined, undefined, 3, 2]);
  });
});
