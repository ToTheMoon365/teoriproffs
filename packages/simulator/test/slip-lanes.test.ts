// By which lane a car came on to a motorway and left it, and where it went over
// between that lane and the road (EP-024), on roads drawn by hand.
import { describe, expect, it } from 'vitest';

import {
  followDrive,
  isSlip,
  judgeDrive,
  laneWide,
  signalsOf,
  type Lanes,
  type Slip,
} from '../src/route/index.ts';
import { must } from './must.ts';
import { feltOn, townOf, tripOf } from './town.ts';

type Spot = readonly [x: number, y: number];

/** The line of a motorway that winds softly to the east, and a place so many metres to the left of it. */
const beside = (x: number, left = 0): Spot => {
  const slope = (60 / 700) * Math.cos(x / 700);
  const long = Math.hypot(1, slope);
  return [x - (left * slope) / long, 60 * Math.sin(x / 700) + left / long];
};
const every = (from: number, to: number, by = 50) =>
  Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by);
/** Softly from one place beside the line to another. */
const glide = (part: number) => {
  const held = Math.min(Math.max(part, 0), 1);
  return held - Math.sin(2 * Math.PI * held) / (2 * Math.PI);
};

/** The slip roads meet the motorway here, in metres to the east. */
const [on, off] = [1000, 3000];
const two: Lanes = { count: 2, right: 0, left: 0, halves: 2 };
const three: Lanes = { count: 3, right: 1, left: 0, halves: 4 };
/** The middles of the right lane of the motorway and of the lane beside it. */
const [own, lane] = [-laneWide / 2, -1.5 * laneWide];

/** A motorway with a slip road on to it and one off it, and the lanes beside it as long as the map has them. */
function motorway({
  joins = 0,
  leaves = 0,
  begins = false,
}: {
  /** How long the lanes beside the road are, in metres, and nothing where the map has none. */
  readonly joins?: number;
  readonly leaves?: number;
  /** Whether the motorway begins with the slip road. */
  readonly begins?: boolean;
}) {
  const at = (x: number) => `m${String(x)}`;
  const xs = every(begins ? on : 0, 4000);
  const slip = {
    on1: beside(400, -140),
    on2: beside(750, -45),
    on3: beside(900, -12),
    on4: beside(950, -5),
    off1: beside(3040, -5),
    off2: beside(3090, -14),
    off3: beside(3250, -55),
    off4: beside(3600, -170),
  };
  const spots = { ...Object.fromEntries(xs.map((x) => [at(x), beside(x)])), ...slip };
  const between = (from: number, to: number) => xs.filter((x) => x >= from && x <= to).map(at);
  const road = { name: 'Motorvägen', kind: 'motorway', limit: 110, is: ['oneWay'] } as const;
  const great = (from: number, to: number, lanes: Lanes) =>
    from < to ? [{ ...road, through: between(from, to), lanes: [lanes] as const }] : [];
  const link = { name: '', kind: 'motorwayLink', limit: 70, is: ['oneWay'] } as const;
  return townOf({
    spots,
    streets: [
      ...great(begins ? on : 0, on, two),
      ...great(on, on + joins, three),
      ...great(on + joins, off - leaves, two),
      ...great(off - leaves, off, three),
      ...great(off, 4000, two),
      { ...link, through: ['on1', 'on2', 'on3', 'on4', at(on)] },
      { ...link, through: [at(off), 'off1', 'off2', 'off3', 'off4'] },
    ],
  });
}

/** The way of a car that comes on and leaves again, and goes over from where to where. */
function drivenBy(goes: { readonly on: Spot; readonly off: Spot }): readonly Spot[] {
  const over = ([from, to]: Spot, x: number) => glide((x - from) / (to - from));
  return [
    beside(400, -140),
    beside(600, -83),
    beside(750, -45),
    beside(840, -23),
    beside(900, -12),
    beside(925, -8),
    ...every(950, off + 30, 5).map((x) =>
      beside(x, lane + (over(goes.on, x) - over(goes.off, x)) * (own - lane)),
    ),
    beside(3060, -8),
    beside(3090, -14),
    beside(3160, -30),
    beside(3250, -55),
    beside(3600, -170),
  ];
}

/** A phone whose error walks a metre to and fro in a minute and a half, and shakes a little. */
const wrong = (at: number): Spot => [
  0.8 * Math.sin(at / 9),
  1.1 * Math.sin(at / 15) + 0.2 * Math.sin(at * 2.3),
];
const wanders = (at: number): Spot => [0, 5 * Math.sin(at / 3)];
const kmh = 90;

function slipsOf(
  roads: ReturnType<typeof motorway>,
  goes: Parameters<typeof drivenBy>[0],
  phone: { readonly feels?: boolean; readonly wrong?: (at: number) => Spot } = {},
) {
  const path = drivenBy(goes);
  const felt = phone.feels === false ? [] : feltOn(path, { kmh }, { zero: 0.02, late: 0.4 });
  const followed = followDrive(roads, tripOf(path, { kmh, wrong: phone.wrong ?? wrong }), felt);
  const { places } = judgeDrive(roads, followed);
  const [joins, leaves] = places.filter(isSlip);
  return { joins: must(joins), leaves: must(leaves), places, ways: followed.ways };
}
const usual = { on: [1060, 1160], off: [2830, 2930] } as const;
/** Where something is by the place where the slip road meets the motorway, in metres. */
const seen = ({ from, lane: there }: Slip) => {
  const { from: begins, to: ends, over } = must(there);
  return {
    lane: [begins - from, ends - from],
    over: over && [over.from - from, over.to - from],
    ...{ by: over?.by, speed: over?.speed },
  };
};
const near = (goal: number, apart = 20) => ({
  asymmetricMatch: (value: unknown) => typeof value === 'number' && Math.abs(value - goal) < apart,
  toString: () => `about ${String(goal)}`,
});

describe('TC-APP-474 the lane beside a great road', () => {
  const roads = motorway({ joins: 250, leaves: 250 });

  it.each([
    ['at once', [990, 1080]],
    ['in the middle', [1060, 1160]],
    ['at its end', [1140, 1240]],
  ] as const)('finds where they went over from the lane that leads on, %s', (_, goes) => {
    const { joins } = slipsOf(roads, { ...usual, on: goes });
    expect(seen(joins)).toEqual({
      lane: [near(-58), near(250, 1)],
      over: [near(goes[0] - on, 25), near(goes[1] - on, 25)],
      ...{ by: 'phone', speed: kmh },
    });
  });

  it.each([
    ['at once', [2760, 2850]],
    ['late', [2900, 2990]],
  ] as const)('finds where they went over into the lane that leads off, %s', (_, goes) => {
    const { leaves } = slipsOf(roads, { ...usual, off: goes });
    expect(seen(leaves)).toEqual({
      lane: [near(-250, 1), near(44)],
      over: [near(goes[0] - off, 25), near(goes[1] - off, 25)],
      ...{ by: 'phone', speed: kmh },
    });
  });

  it('finds it also by the headings of a phone that feels no turns', () => {
    const { joins, leaves } = slipsOf(roads, usual, { feels: false });
    expect(seen(joins)).toMatchObject({ by: 'phone', over: [near(60, 30), near(160, 30)] });
    expect(seen(leaves)).toMatchObject({ by: 'phone', over: [near(-170, 30), near(-70, 30)] });
  });

  it('knows a lane that the map lacks, because the car was in it', () => {
    const { joins, leaves } = slipsOf(motorway({}), usual);
    expect(seen(joins)).toMatchObject({ by: 'phone', over: [near(60, 25), near(160, 25)] });
    expect(must(joins.lane).to).toBeGreaterThan(must(joins.lane?.over).to);
    expect(seen(leaves)).toMatchObject({ by: 'phone', over: [near(-170, 25), near(-70, 25)] });
    expect(must(leaves.lane).from).toBeLessThan(must(leaves.lane?.over).from);
  });

  it('guesses as a calm driver drives where the phone cannot tell, and only in a lane of the map', () => {
    const { joins, leaves } = slipsOf(roads, usual, { wrong: wanders });
    for (const slip of [joins, leaves]) {
      const { lane: there } = slip;
      expect(there?.over?.by).toBe('habit');
      expect(must(there?.over).from).toBeGreaterThan(must(there).from);
      expect(must(there?.over).to).toBeLessThan(must(there).to);
    }
    // One speeds up in the one, and drives into the other as soon as one can.
    expect(must(joins.lane?.over).from - joins.from).toBeGreaterThan(20);
    expect(must(leaves.lane?.over).from - leaves.from).toBeLessThan(-200);
    const without = slipsOf(motorway({}), usual, { wrong: wanders });
    expect([without.joins.lane, without.leaves.lane]).toEqual([undefined, undefined]);
  });

  it('lets a car stay in a lane that goes on with the road', () => {
    const goesOn = motorway({ joins: 1500 });
    const stays = slipsOf(goesOn, { ...usual, on: [3900, 3950], off: [2000, 2010] });
    expect(must(stays.joins.lane).over).toBeUndefined();
    const { joins } = slipsOf(goesOn, usual);
    expect(seen(joins)).toMatchObject({ by: 'phone', over: [near(60, 25), near(160, 25)] });
  });

  it('has nobody go over where the motorway begins with the slip road', () => {
    const { joins } = slipsOf(motorway({ begins: true }), { ...usual, on: [940, 1000] });
    expect(joins.lane).toBeUndefined();
  });

  it('signals until the car is over, and not in a lane that goes on', () => {
    const { joins, leaves, places, ways } = slipsOf(roads, usual);
    const signals = signalsOf(roads, ways, places);
    const [out, back] = [must(joins.lane?.over), must(leaves.lane?.over)];
    expect(signals).toEqual([
      { way: 0, side: 'left', from: out.from - 70, to: out.to },
      { way: 0, side: 'right', from: back.from - 70, to: back.to },
    ]);
    const { from, to } = must(joins.lane);
    expect(signalsOf(roads, ways, [{ ...joins, lane: { from, to } }])).toEqual([]);
  });
});
