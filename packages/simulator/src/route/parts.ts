// Where a drive went: through a town, on country roads, on a motorway, or
// about in a car park (EP-024). A round is never about one thing, so the app
// says how much of it was what. The map has no borders of the towns, so the
// limit and the houses along the road say it.
import { stepAt, type Stay, type Way } from './match.ts';
import type { Road, Roads } from './pack.ts';

export type Ground = 'town' | 'country' | 'motorway' | 'yard';

export interface Part {
  readonly ground: Ground;
  /** When it began and for how long it lasted, in seconds. */
  readonly at: number;
  readonly lasted: number;
  /** How far they drove in it, in metres. */
  readonly length: number;
  /** Which of the ways it is on, and where it begins and ends there, in metres from its start. A car that drives about in a car park is on none. */
  readonly on: { readonly way: number; readonly from: number; readonly to: number } | undefined;
}

/** A part that is on a way. */
interface Piece extends Part {
  readonly on: NonNullable<Part['on']>;
}

const least = {
  /** A shorter piece than this, in metres, belongs to what is around it. */
  length: 350,
  /** In a car park it is the time that counts, in seconds. */
  stay: 45,
  /** A road in a town may have no houses along it for so long, in metres. */
  bare: 1_600,
};

export function partsOf(
  roads: Roads,
  ways: readonly Way[],
  stays: readonly Stay[] = [],
): readonly Part[] {
  const pieces = ways.flatMap((way, index): readonly Part[] => {
    const { moments } = way;
    const each = moments.slice(1).map((other, i): Piece => {
      const one = moments[i]!;
      return {
        ground: groundOf(roads, roads.roadOf(stepAt(way, other.along))),
        at: one.at,
        lasted: other.at - one.at,
        length: other.along - one.along,
        on: { way: index, from: one.along, to: other.along },
      };
    });
    return joined(roads, way, merged(each));
  });
  const about = stays.map(({ at, until, length }): Part => ({
    ground: 'yard',
    at,
    lasted: until - at,
    length,
    on: undefined,
  }));
  return [...pieces, ...about].sort((one, other) => one.at - other.at);
}

/**
 * What a road is by itself. A country road is one outside a built-up area, and a
 * local traffic regulation says where that is (SFS 2001:651, 2 §). Neither its
 * limit nor that it is a main road makes it one.
 */
function groundOf({ knowsTowns }: Roads, { kind, limit, town }: Road): Ground {
  if (kind === 'motorway' || kind === 'motorwayLink') return 'motorway';
  if (kind === 'service' || kind === 'aisle') return 'yard';
  if (knowsTowns || limit === undefined) return town ? 'town' : 'country';
  return limit <= 50 || (town && limit <= 70) ? 'town' : 'country';
}

/** Lets each piece that is too short belong to the longest beside it, the shortest first. */
function joined(roads: Roads, way: Way, all: readonly Piece[]): readonly Piece[] {
  let parts = all.map((part) => real(roads, way, part));
  parts = parts.map((part, i) => {
    const beside = [parts[i - 1]?.ground, parts[i + 1]?.ground];
    const isStreet =
      !roads.knowsTowns &&
      part.ground === 'country' &&
      part.length < least.bare &&
      beside.includes('town') &&
      isSlow(roads, way, part);
    return isStreet ? { ...part, ground: 'town' } : part;
  });
  for (;;) {
    parts = merged(parts);
    const short = parts.filter(isShort).sort((one, other) => one.length - other.length)[0];
    if (short === undefined || parts.length === 1) return parts;
    const i = parts.indexOf(short);
    const beside = [parts[i - 1], parts[i + 1]]
      .filter((part) => part !== undefined)
      .sort((one, other) => other.length - one.length)[0]!;
    parts = parts.map((part) => (part === short ? { ...part, ground: beside.ground } : part));
  }
}

/** A slip road without a motorway belongs to the road that it leads to. */
function real(roads: Roads, way: Way, part: Piece): Piece {
  if (part.ground !== 'motorway') return part;
  const under = roadsUnder(roads, way, part);
  if (under.some(({ kind }) => kind === 'motorway')) return part;
  return { ...part, ground: under.some(({ town }) => town) ? 'town' : 'country' };
}

/** Whether nobody may drive faster than 60 on a part, as on the great streets of a town. */
function isSlow(roads: Roads, way: Way, part: Piece): boolean {
  return roadsUnder(roads, way, part).every(({ limit }) => (limit ?? 0) <= 60);
}

function roadsUnder(roads: Roads, way: Way, { on: { from, to } }: Piece): readonly Road[] {
  return way.steps
    .filter((_, i) => way.starts[i + 1]! > from && way.starts[i]! < to)
    .map((step) => roads.roadOf(step));
}

const isShort = ({ ground, lasted, length }: Part) =>
  length < least.length && (ground !== 'yard' || lasted < least.stay);

/** The parts, with those beside each other that are alike as one. */
function merged(parts: readonly Piece[]): Piece[] {
  const all: Piece[] = [];
  for (const part of parts) {
    const last = all.at(-1);
    if (last?.ground !== part.ground) all.push(part);
    else {
      all[all.length - 1] = {
        ...last,
        lasted: last.lasted + part.lasted,
        length: last.length + part.length,
        on: { ...last.on, to: part.on.to },
      };
    }
  }
  return all;
}
