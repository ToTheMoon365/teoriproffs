// A recorded drive becomes a list of places and of things to practise (EP-024).
// The town is drawn by hand, so that the right answer is known.
import { describe, expect, it } from 'vitest';

import {
  noticesOf,
  placesOf,
  readDrive,
  stepAt,
  stoppingDistance,
  wayOf,
  type Fix,
  type Mark,
  type Notice,
  type Place,
  type RoadKind,
  type Roads,
  type Way,
} from '../src/route/index.ts';

import { must } from './must.ts';
import { townOf, tripOf } from './town.ts';

/** The streets of a way in their order, each once in a row. */
const streetsOf = (roads: Roads, { steps }: Way): readonly string[] =>
  steps.map((step) => roads.roadOf(step).name).filter((name, i, all) => name !== all[i - 1]);

function read(roads: Roads, fixes: readonly Fix[]) {
  const ways = wayOf(roads, fixes);
  const places = placesOf(roads, ways);
  return { ways, places, notices: noticesOf(roads, ways, places) };
}

const only = <Kind extends Place['kind']>(places: readonly Place[], kind: Kind) =>
  places.filter((place): place is Extract<Place, { kind: Kind }> => place.kind === kind);
const kindsOf = (notices: readonly Notice[]) => notices.map(({ kind }) => kind);

/** A crossing of two streets, with the learner's own from below. */
const spots = {
  below: [0, -300],
  sign: [0, -15],
  cross: [0, 0],
  above: [0, 300],
  left: [-300, 0],
  signLeft: [-15, 0],
  signRight: [15, 0],
  right: [300, 0],
} as const;
interface Crossing {
  readonly marks?: Readonly<Record<string, readonly Mark[]>>;
  readonly own?: Partial<Parameters<typeof townOf>[0]['streets'][number]>;
}
const crossing = ({ marks = {}, own = {} }: Crossing = {}) =>
  townOf({
    spots,
    streets: [
      { name: 'Storgatan', through: ['below', 'sign', 'cross', 'above'], ...own },
      { name: 'Skolgatan', through: ['left', 'signLeft', 'cross', 'signRight', 'right'] },
    ],
    marks,
  });
const straight = [spots.below, spots.above];

/** Slows down calmly to a speed at a place of the way, and keeps it for a while. */
const slows = (kmh: number, to: number, at: number) => (along: number) => {
  if (along < at - 70 || along > at + 40) return kmh;
  return Math.max(to, kmh - ((along - at + 70) / 70) * (kmh - to));
};

describe('TC-APP-448 the way of a drive', () => {
  it('is the one that the car took, also where the phone stands nearer to another street', () => {
    const roads = townOf({
      spots: {
        start: [0, 0],
        turn: [400, 0],
        end: [400, 300],
        besideStart: [60, 14],
        besideEnd: [340, 14],
        away: [340, 200],
      },
      streets: [
        { name: 'Storgatan', through: ['start', 'turn'] },
        { name: 'Skolgatan', through: ['turn', 'end'] },
        { name: 'Bakgatan', through: ['besideStart', 'besideEnd', 'away'] },
      ],
    });
    // Nine metres wrong, so that the other street is only five metres away.
    const fixes = tripOf(
      [
        [0, 0],
        [400, 0],
        [400, 300],
      ],
      { wrong: () => [0, 9] },
    );
    const ways = wayOf(roads, fixes);
    expect(ways).toHaveLength(1);
    expect(streetsOf(roads, must(ways[0]))).toEqual(['Storgatan', 'Skolgatan']);
  });

  it('stands still while the car waits, although the place of the phone wanders', () => {
    const roads = crossing();
    const wanders = (at: number) => [Math.sin(at / 3) * 6, Math.cos(at / 4) * 6] as const;
    const fixes = tripOf(straight, { waits: { 290: 40 }, wrong: wanders });
    const [way] = wayOf(roads, fixes);
    const waits = must(way).moments.filter(({ speed }) => speed === 0);
    expect(waits.length).toBeGreaterThanOrEqual(40);
    const [first, last] = [must(waits[0]), must(waits.at(-1))];
    expect(last.along - first.along).toBeLessThan(1);
    expect(must(way).moments.map(({ along }) => along)).toEqual(
      must(way)
        .moments.map(({ along }) => along)
        .sort((one, other) => one - other),
    );
  });

  it('has a speed between its neighbours where the phone missed one, although its places leap', () => {
    const roads = crossing();
    const fixes = tripOf(straight, { kmh: 40 }).map((fix, i, all) =>
      i === 20
        ? { ...fix, speed: undefined }
        : i > 20 && i < 24
          ? { ...must(all[20]), at: fix.at, speed: (3 * (i - 21)) / 3.6 }
          : fix,
    );
    const [way] = wayOf(roads, fixes);
    const { moments } = must(way);
    expect(Math.max(...moments.map(({ speed }) => speed * 3.6))).toBeCloseTo(40);
    const missed = must(moments.find(({ guessed }) => guessed));
    expect(missed.speed * 3.6).toBeCloseTo(20);
  });

  it('has two parts when the phone lost the car in between', () => {
    const roads = townOf({
      spots: { a: [0, 0], b: [300, 0], c: [1500, 0], d: [1800, 0] },
      streets: [
        { name: 'Storgatan', through: ['a', 'b'] },
        { name: 'Skolgatan', through: ['c', 'd'] },
      ],
    });
    const fixes = [
      ...tripOf([
        [0, 0],
        [300, 0],
      ]),
      ...tripOf([
        [1500, 0],
        [1800, 0],
      ]).map((fix) => ({ ...fix, at: fix.at + 200 })),
    ];
    const ways = wayOf(roads, fixes);
    expect(ways.map((way) => streetsOf(roads, way))).toEqual([['Storgatan'], ['Skolgatan']]);
  });

  it('has two parts when the app was away for a while, and guesses nothing in between', () => {
    const roads = townOf({
      spots: { below: [0, -2000], above: [0, 2000] },
      streets: [{ name: 'Storgatan', through: ['below', 'above'], limit: 70 }],
    });
    const whole = tripOf(
      [
        [0, -1900],
        [0, 1900],
      ],
      { kmh: 65 },
    );
    const away = whole.filter(({ at }) => at < 40 || at > 140);
    const ways = wayOf(roads, away);
    expect(ways).toHaveLength(2);
    // The car stands nowhere, and brakes nowhere, only because the phone was silent.
    expect(noticesOf(roads, ways, placesOf(roads, ways))).toEqual([]);
  });

  it('is empty when the phone knew nothing', () => {
    const roads = crossing();
    expect(wayOf(roads, [])).toEqual([]);
    const lost = tripOf(straight).map((fix) => ({ ...fix, accuracy: 200 }));
    expect(read(roads, lost)).toEqual({ ways: [], places: [], notices: [] });
  });
});

describe('TC-APP-449 the rule at a crossroads', () => {
  const cases: readonly [string, Crossing, string][] = [
    // Many a sign is missing on a map, so it never says the right-hand rule by itself.
    ['no sign when the map has none', {}, 'noSign'],
    ['their own sign', { marks: { sign: ['giveWayWith'] } }, 'giveWay'],
    ['their own stop sign', { marks: { sign: ['stopWith'] } }, 'stop'],
    ['the lights', { marks: { cross: ['signals'] } }, 'signals'],
    ['the sign of the others', { marks: { signRight: ['giveWayAgainst'] } }, 'othersWait'],
    ['a main road', { own: { is: ['mainRoad'] } }, 'mainRoad'],
    // A street with much traffic seldom has the right-hand rule, so the map may lack its sign.
    ['unknown on a greater street without a sign', { own: { kind: 'tertiary' } }, 'unknown'],
    // The sign on their own street stands for those who come from above.
    ['a sign for the other way', { marks: { sign: ['giveWayAgainst'] } }, 'noSign'],
  ];
  it.each(cases)('is %s', (_, town, rule) => {
    const { places } = read(crossing(town), tripOf(straight));
    expect(only(places, 'crossroads')).toEqual([
      expect.objectContaining({ rule, turn: 'straight', name: 'Storgatan' }),
    ]);
  });

  it.each([
    // Whoever turns right never crosses the way of somebody from the right.
    ['right', 'othersWait', [spots.below, spots.cross, spots.right]],
    ['left', 'noSign', [spots.below, spots.cross, spots.left]],
  ] as const)('knows that they turned %s', (turn, rule, through) => {
    const { places } = read(crossing(), tripOf(through, { kmh: 18 }));
    expect(only(places, 'crossroads')).toEqual([
      expect.objectContaining({ rule, turn, name: 'Skolgatan' }),
    ]);
  });

  it('is that of everybody else where somebody comes out of a walking-speed street', () => {
    const roads = townOf({
      spots,
      streets: [
        { name: 'Storgatan', through: ['below', 'cross', 'above'] },
        { name: 'Skolgatan', through: ['cross', 'right'], kind: 'walkingSpeed' },
      ],
    });
    expect(only(read(roads, tripOf(straight)).places, 'crossroads')).toEqual([]);
  });

  it.each([
    ['four', ['left', 'cross', 'right'], straight],
    ['tee', ['cross', 'right'], straight],
    // Their own street ends, and the other goes on.
    ['tee', ['left', 'cross', 'right'], [spots.below, spots.cross, spots.left]],
  ] as const)('says that %s roads meet', (form, through, trip) => {
    const own =
      trip === straight ? (['below', 'cross', 'above'] as const) : (['below', 'cross'] as const);
    const roads = townOf({
      spots,
      streets: [
        { name: 'Storgatan', through: [...own] },
        { name: 'Skolgatan', through: [...through] },
      ],
    });
    const { places } = read(roads, tripOf(trip, { kmh: 18 }));
    expect(only(places, 'crossroads')).toEqual([expect.objectContaining({ form })]);
  });

  it('is to wait for everybody on the way out of a car park', () => {
    const roads = townOf({
      spots,
      streets: [
        { name: '', through: ['below', 'cross'], kind: 'aisle' },
        { name: 'Skolgatan', through: ['left', 'cross', 'right'] },
      ],
    });
    const { places } = read(roads, tripOf([spots.below, spots.cross, spots.right], { kmh: 14 }));
    expect(only(places, 'crossroads')).toEqual([
      expect.objectContaining({ rule: 'comesOut', turn: 'right', name: 'Skolgatan' }),
    ]);
  });
});

describe('TC-APP-449 a main road', () => {
  const [main, small] = [{ name: 'Stora vägen', kind: 'tertiary' }, { name: 'Skolgatan' }] as const;
  const is = ['mainRoad'] as const;
  const rulesOn = (streets: Parameters<typeof townOf>[0]['streets']) => {
    const roads = townOf({ spots: { ...spots, near: [0, -70] }, streets });
    return only(read(roads, tripOf(straight)).places, 'crossroads').map(({ rule }) => rule);
  };

  it('goes first before a smaller street that runs straight on into it', () => {
    const rules = rulesOn([
      { ...main, through: ['left', 'cross', 'above'], is },
      { ...small, through: ['below', 'cross', 'right'] },
    ]);
    expect(rules).toEqual(['giveWay']);
  });

  it('does not say who gives way where it only begins', () => {
    const rules = rulesOn([
      { ...main, through: ['cross', 'above'], is },
      { ...small, through: ['below', 'cross', 'right'] },
      { name: 'Bygatan', through: ['left', 'cross'] },
    ]);
    expect(rules).toEqual(['unknown']);
  });

  it('does not say it either where the register has a gap in their own', () => {
    // Their own road is the main road, and the map lacks its last 70 metres before a smaller one.
    const rules = rulesOn([
      { ...main, through: ['below', 'near'], is },
      { ...main, through: ['near', 'cross'] },
      { ...main, through: ['cross', 'above'], is },
      { ...small, kind: 'secondary', through: ['left', 'cross', 'right'], is },
    ]);
    expect(rules).toEqual(['unknown']);
  });
});

describe('TC-APP-467 a slip road that comes in beside a main road', () => {
  type Count = 1 | 2 | 'unsaid';
  /** What the map says of a road with so many lanes, or with lanes that it does not say. */
  const laned = (count: Count) => ({
    is: ['oneWay', 'mainRoad', ...(count === 1 ? (['oneLane'] as const) : [])] as const,
    ...(count === 2 ? { lanes: [{ count, right: 0, left: 0, halves: 2 }] as const } : {}),
  });
  /** The main road goes to the right, and a slip road comes in from below. */
  const slip = ({
    limit = 70,
    marks = {},
    before = 1,
    after = 2,
  }: Pick<Parameters<typeof townOf>[0], 'marks'> & {
    readonly limit?: number;
    readonly before?: Count;
    readonly after?: Count;
  } = {}) => {
    const main = { name: 'Stora vägen', kind: 'secondary', limit } as const;
    const through = ['start', 'bend', 'cross'];
    return townOf({
      spots: { ...spots, start: [-50, -260], bend: [-14, -16] },
      streets: [
        { ...main, through: ['left', 'cross'], ...laned(before) },
        { ...main, through: ['cross', 'right'], ...laned(after) },
        { name: '', through, kind: 'secondaryLink', is: ['oneWay'] },
      ],
      marks,
    });
  };
  const byTheSlip = [[-50, -260], [-14, -16], spots.cross, spots.right] as const;
  const drive = (roads: Roads, says?: boolean) => {
    const { places, asks, notices, areas } = readDrive(
      roads,
      tripOf(byTheSlip, { kmh: 38 }),
      () => says,
    );
    const [place, ...others] = only(places, 'crossroads');
    expect(others).toEqual([]);
    return { ...must(place), asks: asks.map(({ kind }) => kind), notices, areas };
  };

  it('has a lane of its own where the road gets one more, so nobody gives way', () => {
    expect(drive(slip())).toMatchObject({ rule: 'ownLane', beside: true, asks: [] });
  });

  it.each([
    ['the road has as many lanes before it', { before: 2 }],
    ['the map does not say its lanes before it', { before: 'unsaid' }],
    ['the map does not say its lanes after it', { after: 'unsaid' }],
    // A road in a town often gets a lane there for a turn.
    ['the road is one of a town', { limit: 40 }],
  ] as const)('is one that the app asks about where %s', (_, town) => {
    const { rule, asks, notices } = drive(slip(town));
    expect({ rule, asks, notices }).toEqual({ rule: 'unknown', asks: ['cameIn'], notices: [] });
  });

  it.each([
    [true, 'giveWay'],
    [false, 'ownLane'],
  ] as const)('is as the two in the car say, whether they gave way: %s', (gave, rule) => {
    const said = drive(slip({ limit: 40 }), gave);
    expect(said).toMatchObject({ rule, asks: [], notices: [] });
    // One looks over the shoulder and slips in, so nobody has to be able to stop there.
    expect(said.areas.map(({ area }) => area)).not.toContain('giveWay');
  });

  it('has the sign that the map has, whatever the lanes say', () => {
    const signed = slip({ marks: { bend: ['giveWayWith'] } });
    expect(drive(signed)).toMatchObject({ rule: 'giveWay', asks: [], notices: [] });
  });

  it('is nothing to those who already drive on the road', () => {
    const { places, asks } = readDrive(slip({ limit: 40 }), tripOf([spots.left, spots.right]));
    expect(only(places, 'crossroads')).toEqual([
      expect.objectContaining({ rule: 'mainRoad', beside: false }),
    ]);
    expect(asks).toEqual([]);
  });
});

describe('TC-APP-467 two one-way roads that run together', () => {
  /** One goes straight on to the north, and the other comes in from its left side. */
  const spotsHere = { ...spots, aside: [-120, -260] } as const;
  const main = { kind: 'secondary', is: ['oneWay', 'mainRoad'] } as const;
  const drive = (
    from: 'below' | 'aside',
    names: readonly [ahead: string, below: string, aside: string],
    kind: 'secondary' | 'secondaryLink' = 'secondary',
  ) => {
    const [ahead, below, aside] = names;
    const roads = townOf({
      spots: spotsHere,
      streets: [
        { ...main, name: ahead, through: ['cross', 'above'] },
        { ...main, name: below, through: ['below', 'cross'] },
        { ...main, name: aside, kind, through: ['aside', 'cross'] },
      ],
    });
    const { places, asks } = readDrive(
      roads,
      tripOf([spotsHere[from], spots.cross, spots.above], { kmh: 38 }),
    );
    const [place] = only(places, 'crossroads');
    return { beside: must(place).beside, rule: must(place).rule, asks: asks.length };
  };
  const [comesIn, goesOn] = [
    { beside: true, rule: 'unknown', asks: 0 },
    { beside: false, rule: 'mainRoad', asks: 0 },
  ];

  it.each([
    ['bends', 'aside', ['', '', ''], comesIn],
    ['goes straight on', 'below', ['', '', ''], goesOn],
    ['has another name than the road ahead', 'below', ['Ringen', 'Bygatan', 'Ringen'], comesIn],
    ['keeps its name, although it bends', 'aside', ['Ringen', 'Bygatan', 'Ringen'], goesOn],
  ] as const)('the one comes in that %s, or goes on', (_, from, names, expected) => {
    expect(drive(from, names)).toEqual(expected);
  });

  it('the slip road comes in, whatever its name is', () => {
    const names = ['Ringen', 'Bygatan', 'Ringen'] as const;
    expect(drive('below', names, 'secondaryLink')).toEqual(goesOn);
    expect(drive('aside', names, 'secondaryLink')).toEqual(comesIn);
  });
});

describe('TC-APP-449 a roundabout', () => {
  const ring = {
    south: [0, -14],
    east: [14, 0],
    north: [0, 14],
    west: [-14, 0],
  } as const;
  const roads = townOf({
    spots: {
      ...ring,
      farSouth: [0, -300],
      farEast: [300, 0],
      farNorth: [0, 300],
      farWest: [-300, 0],
    },
    streets: [
      { name: '', through: ['south', 'east', 'north', 'west', 'south'], is: ['oneWay', 'ring'] },
      { name: 'Södra vägen', through: ['farSouth', 'south'] },
      { name: 'Östra vägen', through: ['farEast', 'east'] },
      { name: 'Norra vägen', through: ['farNorth', 'north'] },
      { name: 'Västra vägen', through: ['farWest', 'west'] },
    ],
  });
  it.each([
    ['first', 1, 'right', 'Östra vägen', [ring.south, ring.east, [300, 0]]],
    ['second', 2, 'straight', 'Norra vägen', [ring.south, ring.east, ring.north, [0, 300]]],
    ['third', 3, 'left', 'Västra vägen', [ring.south, ring.east, ring.north, ring.west, [-300, 0]]],
  ] as const)('is one place, and counts to the %s exit', (_, exit, turn, name, through) => {
    const { places } = read(roads, tripOf([[0, -300], ...through], { kmh: 22 }));
    expect(places).toEqual([expect.objectContaining({ kind: 'ring', exit, turn, name })]);
  });
});

describe('TC-APP-449 the traffic lights', () => {
  const along = { a: [0, -300], b: [0, 300] } as const;
  const lightsOn = (
    {
      more,
      through,
      marks: stand,
    }: {
      readonly more: Readonly<Record<string, readonly [number, number]>>;
      readonly through: readonly string[];
      readonly marks: Readonly<Record<string, readonly Mark[]>>;
    },
    crosses: readonly (readonly string[])[] = [],
  ) => {
    const roads = townOf({
      spots: { ...along, ...more },
      streets: [
        { name: 'Storgatan', through: ['a', ...through, 'b'], kind: 'secondary' },
        ...crosses.map((street) => ({ name: 'Skolgatan', through: street })),
      ],
      marks: stand,
    });
    return read(roads, tripOf([along.a, along.b])).places;
  };

  it('are one set at a crossroads, with the lights before it, in it and at its crossings', () => {
    const places = lightsOn(
      {
        more: {
          line: [0, -24],
          walk: [0, -18],
          cross: [0, 0],
          walkOn: [0, 18],
          lineOn: [0, 24],
          left: [-200, 0],
          right: [200, 0],
        },
        through: ['line', 'walk', 'cross', 'walkOn', 'lineOn'],
        marks: {
          line: ['signals'],
          walk: ['walkersWithSignals'],
          walkOn: ['walkersWithSignals'],
          lineOn: ['signals'],
        },
      },
      [['left', 'cross', 'right']],
    );
    expect(only(places, 'lights')).toEqual([
      expect.objectContaining({ walkers: true, name: 'Storgatan' }),
    ]);
    expect(only(places, 'crossroads')).toEqual([expect.objectContaining({ rule: 'signals' })]);
    // Its crossings belong to the lights, and the rule of a crossing without lights is another.
    expect(only(places, 'walkers')).toEqual([]);
  });

  it('are one set also across a wide crossroads, whose lines are far apart', () => {
    const wide = { line: [0, -36], cross: [0, 0], lineOn: [0, 36] } as const;
    const places = lightsOn(
      {
        more: { ...wide, left: [-200, 0], right: [200, 0] },
        through: ['line', 'cross', 'lineOn'],
        marks: { line: ['signals'], lineOn: ['signals'] },
      },
      [['left', 'cross', 'right']],
    );
    expect(only(places, 'lights')).toHaveLength(1);
  });

  it('are a set of their own at a crossing between two crossroads', () => {
    const places = lightsOn({
      more: { one: [0, -100], walk: [0, 0], other: [0, 100] },
      through: ['one', 'walk', 'other'],
      marks: { one: ['signals'], walk: ['walkersWithSignals'], other: ['signals'] },
    });
    expect(only(places, 'lights').map(({ walkers }) => walkers)).toEqual([false, true, false]);
  });

  it('are theirs only, where the map says for which way a light is', () => {
    const places = lightsOn({
      more: { theirs: [0, -100], others: [0, 100] },
      through: ['theirs', 'others'],
      marks: { theirs: ['signalsWith'], others: ['signalsAgainst'] },
    });
    expect(only(places, 'lights')).toHaveLength(1);
    expect(must(only(places, 'lights')[0]).from).toBeCloseTo(200, 0);
  });

  it('know for how long the car stood before them', () => {
    const roads = townOf({
      spots: { ...along, light: [0, 0] },
      streets: [{ name: 'Storgatan', through: ['a', 'light', 'b'] }],
      marks: { light: ['signals'] },
    });
    const waitedAt = (waits: Readonly<Record<number, number>>) =>
      only(read(roads, tripOf([along.a, along.b], { waits })).places, 'lights').map(
        ({ waited }) => waited,
      );
    expect(waitedAt({})).toEqual([0]);
    const [waited = 0] = waitedAt({ 292: 24 });
    expect(waited).toBeGreaterThanOrEqual(23);
    expect(waited).toBeLessThanOrEqual(26);
  });

  it('stand before a roundabout too, which stays a roundabout', () => {
    const roads = townOf({
      spots: {
        farSouth: [0, -300],
        line: [0, -26],
        south: [0, -14],
        east: [14, 0],
        north: [0, 14],
        west: [-14, 0],
        farNorth: [0, 300],
        farEast: [300, 0],
      },
      streets: [
        { name: '', through: ['south', 'east', 'north', 'west', 'south'], is: ['oneWay', 'ring'] },
        { name: 'Södra vägen', through: ['farSouth', 'line', 'south'] },
        { name: 'Norra vägen', through: ['north', 'farNorth'] },
        { name: 'Östra vägen', through: ['east', 'farEast'] },
      ],
      marks: { line: ['signals'] },
    });
    const trip = tripOf(
      [
        [0, -300],
        [0, -14],
        [14, 0],
        [0, 14],
        [0, 300],
      ],
      { kmh: 22 },
    );
    expect(read(roads, trip).places.map(({ kind }) => kind)).toEqual(['lights', 'ring']);
  });
});

describe('TC-APP-449 the rest of the road', () => {
  it('has crossings and rails, and an island between two halves makes one crossing', () => {
    const roads = townOf({
      spots: { a: [0, 0], one: [100, 0], other: [109, 0], rails: [200, 0], b: [300, 0] },
      streets: [{ name: 'Storgatan', through: ['a', 'one', 'other', 'rails', 'b'] }],
      marks: { one: ['walkers'], other: ['walkers'], rails: ['rail'] },
    });
    const { places } = read(
      roads,
      tripOf([
        [0, 0],
        [300, 0],
      ]),
    );
    expect(places.map(({ kind }) => kind)).toEqual(['walkers', 'rail']);
  });

  it('has a car park where the car stood for long, and none where it waited in traffic', () => {
    const roads = townOf({
      spots: { a: [0, 0], door: [200, 0], back: [200, 60], b: [400, 0] },
      streets: [
        { name: 'Storgatan', through: ['a', 'door', 'b'] },
        { name: '', through: ['door', 'back'], kind: 'aisle' },
      ],
      parks: [[210, 40]],
    });
    const there = tripOf(
      [
        [0, 0],
        [200, 0],
        [200, 50],
      ],
      { kmh: 14, waits: { 240: 90 } },
    );
    expect(only(read(roads, there).places, 'park')).toHaveLength(1);
    const past = tripOf(
      [
        [0, 0],
        [400, 0],
      ],
      { waits: { 190: 90 } },
    );
    expect(only(read(roads, past).places, 'park')).toHaveLength(0);
  });

  it('has a fast road where each way has its own roadway', () => {
    const roads = townOf({
      spots: { a: [0, 0], b: [900, 0] },
      streets: [
        { name: 'Söderleden', through: ['a', 'b'], kind: 'trunk', limit: 80, is: ['oneWay'] },
      ],
    });
    const { places } = read(
      roads,
      tripOf(
        [
          [0, 0],
          [900, 0],
        ],
        { kmh: 78 },
      ),
    );
    expect(places).toEqual([
      expect.objectContaining({ kind: 'fastRoad', isMotorway: false, name: 'Söderleden' }),
    ]);
  });
});

describe('TC-APP-476 where a motorway ends', () => {
  /** A drive east from the west end, at an even speed. */
  const driveTo = (to: number) => {
    const through = [
      [0, 0],
      [to, 0],
    ] as const;
    return tripOf(through, { kmh: 86 });
  };
  /** A road in pieces, each with its kind, one after another from the west. */
  const roadOf = (
    ...pieces: readonly (readonly [kind: RoadKind, to: number, motorRoad?: true])[]
  ) =>
    townOf({
      spots: Object.fromEntries([
        ['start', [0, 0]],
        ...pieces.map(([, to]) => [String(to), [to, 0]] as const),
      ]),
      streets: pieces.map(([kind, to, motorRoad], i) => ({
        ...{ name: `Väg ${String(i)}`, kind, limit: 90 },
        through: [i === 0 ? 'start' : String(pieces[i - 1]?.[1]), String(to)],
        is: [
          ...(['motorway', 'motorwayLink', 'trunk'].includes(kind) ? (['oneWay'] as const) : []),
          ...(motorRoad === true ? (['motorRoad'] as const) : []),
        ],
      })),
    });
  const metOn = (roads: Roads, to = 2100) =>
    read(roads, driveTo(to)).places.map((place) => ({
      kind: place.kind,
      from: Math.round(place.from / 10) * 10,
      ...('isMotorway' in place ? { isMotorway: place.isMotorway } : {}),
    }));

  it('is where they drive on along the road, and there its sign stands', () => {
    expect(metOn(roadOf(['motorway', 1500], ['primary', 2100]))).toEqual([
      { kind: 'fastRoad', from: 0, isMotorway: true },
      { kind: 'motorwayEnds', from: 1500 },
    ]);
  });

  it('is there too when the road goes on as one that is built like a motorway', () => {
    expect(metOn(roadOf(['motorway', 1200], ['trunk', 2100]))).toEqual([
      { kind: 'fastRoad', from: 0, isMotorway: true },
      { kind: 'motorwayEnds', from: 1200 },
      { kind: 'fastRoad', from: 1200, isMotorway: false },
    ]);
  });

  it('is a bit before a crossroads, where its sign stands, for the map draws the motorway until there', () => {
    const roads = townOf({
      spots: { ...{ start: [0, 0], cross: [1500, 0], on: [2100, 0] }, south: [1500, -200] },
      streets: [
        { name: 'Vägen', kind: 'motorway', limit: 90, through: ['start', 'cross'], is: ['oneWay'] },
        { name: 'Vägen', kind: 'primary', limit: 60, through: ['cross', 'on'] },
        { name: 'Gatan', kind: 'tertiary', limit: 50, through: ['south', 'cross'] },
      ],
    });
    expect(metOn(roads)).toContainEqual({ kind: 'motorwayEnds', from: 1440 });
  });

  it('is where the two roadways become one road, which is no crossroads', () => {
    const roads = townOf({
      spots: { start: [0, 0], ends: [1500, 0], on: [2100, 0], back: [0, 40] },
      streets: [
        { name: 'Vägen', kind: 'motorway', limit: 90, through: ['start', 'ends'], is: ['oneWay'] },
        { name: 'Vägen', kind: 'motorway', limit: 90, through: ['ends', 'back'], is: ['oneWay'] },
        { name: 'Vägen', kind: 'primary', limit: 70, through: ['ends', 'on'] },
      ],
    });
    expect(metOn(roads)).toContainEqual({ kind: 'motorwayEnds', from: 1500 });
  });

  it('has no sign where a road for motor vehicles goes on from it, and none on a slip road or while they drive on it', () => {
    // 2 kap. 12 § vägmärkesförordningen says so of the sign.
    const goesOn = roadOf(['motorway', 1200], ['primary', 2100, true]);
    const leaves = roadOf(['motorway', 1200], ['motorwayLink', 2100]);
    const still = roadOf(['motorway', 2100]);
    for (const roads of [goesOn, leaves, still]) {
      expect(metOn(roads).map(({ kind }) => kind)).not.toContain('motorwayEnds');
    }
    expect(metOn(leaves)).toContainEqual({ kind: 'leaves', from: 1200, isMotorway: true });
  });

  it('is not where they leave it at a crossroads and it goes on', () => {
    const roads = townOf({
      spots: { ...{ start: [0, 0], cross: [1500, 0], on: [2100, 0] }, south: [1500, -400] },
      streets: [
        {
          ...{ name: 'Vägen', kind: 'motorway', limit: 90, is: ['oneWay'] },
          through: ['start', 'cross', 'on'],
        },
        { name: 'Gatan', kind: 'primary', limit: 60, through: ['cross', 'south'] },
      ],
    });
    const leaves = tripOf(
      [
        [0, 0],
        [1500, 0],
        [1500, -400],
      ],
      { kmh: 60 },
    );
    const { places } = read(roads, leaves);
    expect(places).toContainEqual(expect.objectContaining({ kind: 'fastRoad', isMotorway: true }));
    expect(places.map(({ kind }) => kind)).not.toContain('motorwayEnds');
  });

  it('is not at a short piece of the map that says something else', () => {
    const roads = roadOf(['motorway', 900], ['trunk', 1000], ['motorway', 1700], ['primary', 2100]);
    expect(metOn(roads)).toEqual([
      { kind: 'fastRoad', from: 0, isMotorway: true },
      { kind: 'motorwayEnds', from: 1700 },
    ]);
    const short = roadOf(['trunk', 700], ['motorway', 900], ['primary', 2100]);
    expect(metOn(short)).toEqual([{ kind: 'fastRoad', from: 0, isMotorway: false }]);
  });
});

describe('TC-APP-450 what to look at', () => {
  it('is that the car could not have stopped for somebody who goes first', () => {
    const gives = crossing({ own: { limit: 50 }, marks: { sign: ['giveWayWith'] } });
    expect(read(gives, tripOf(straight, { kmh: 46 })).notices).toEqual([
      expect.objectContaining({ kind: 'couldNotStop', speed: 46, needs: 27, name: 'Storgatan' }),
    ]);
    // Whoever slows down on the way there, and whoever has the sign of the others, is told nothing.
    const calm = tripOf(straight, { kmh: slows(46, 22, 280) });
    expect(read(gives, calm).notices).toEqual([]);
    const signed = crossing({ own: { limit: 50 }, marks: { signRight: ['giveWayAgainst'] } });
    expect(read(signed, tripOf(straight, { kmh: 46 })).notices).toEqual([]);
  });

  it('counts the metres to a stop as our questions do', () => {
    // A second of reaction, and the grip of a dry road (simulator-rules.md).
    expect(stoppingDistance(30)).toBeCloseTo(14.2, 1);
    expect(stoppingDistance(50)).toBeCloseTo(30.3, 1);
  });

  it('is a speed over the limit, but not what a phone may be wrong by', () => {
    const roads = townOf({
      spots: { a: [0, 0], b: [500, 0] },
      streets: [{ name: 'Storgatan', through: ['a', 'b'], limit: 40 }],
    });
    const at = (kmh: number) =>
      read(
        roads,
        tripOf(
          [
            [0, 0],
            [500, 0],
          ],
          { kmh },
        ),
      ).notices;
    expect(at(42)).toEqual([]);
    expect(at(49)).toEqual([expect.objectContaining({ kind: 'fast', limit: 40, speed: 49 })]);
  });

  it('is a stop sign at which the car never stood still', () => {
    const roads = crossing({ marks: { sign: ['stopWith'] } });
    const rolls = slows(35, 14, 275);
    expect(read(roads, tripOf(straight, { kmh: rolls })).notices).toEqual([
      expect.objectContaining({ kind: 'rolled', speed: 14 }),
    ]);
    expect(read(roads, tripOf(straight, { kmh: rolls, waits: { 292: 3 } })).notices).toEqual([]);
  });

  it('is a hard brake, but not a calm one', () => {
    const roads = townOf({
      spots: { a: [0, 0], b: [600, 0] },
      streets: [{ name: 'Storgatan', through: ['a', 'b'], limit: 60 }],
    });
    const brakes = (by: number) => {
      // From 58 km/h down to 18, so many km/h slower each second.
      let speed = 58;
      return (along: number) => (along < 300 ? 58 : (speed = Math.max(18, speed - by)));
    };
    const drive = (by: number) =>
      read(
        roads,
        tripOf(
          [
            [0, 0],
            [600, 0],
          ],
          { kmh: brakes(by) },
        ),
      );
    expect(drive(20).notices).toEqual([
      expect.objectContaining({ kind: 'braked', from: 58, to: 18 }),
    ]);
    expect(drive(6).notices).toEqual([]);
  });

  it('puts the most dangerous first', () => {
    const roads = crossing();
    expect(kindsOf(read(roads, tripOf(straight, { kmh: 46 })).notices)).toEqual([
      'couldNotStop',
      'fast',
    ]);
  });

  it('says which part of the drive it is on', () => {
    const roads = crossing();
    const [way] = wayOf(roads, tripOf(straight));
    const again = must(way);
    const [first, second] = only(placesOf(roads, [again, again]), 'crossroads');
    expect([first?.way, second?.way]).toEqual([0, 1]);
    expect(roads.roadOf(stepAt(again, must(first).from - 5)).name).toBe('Storgatan');
  });
});
