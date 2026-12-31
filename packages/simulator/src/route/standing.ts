// The signs beside the roads that somebody has photographed (EP-024, D-244), and
// which of them a drive went past. Trafikverket's register says where a rule
// holds, and not where its sign stands. A photograph does, but it may be old, and
// it is a witness only of what stands there: nobody drives with a camera
// everywhere, so no sign on a photograph never means that there is no sign.
import type { Way } from './match.ts';
import { numbersIn, turnBetween, type Roads, type Spot } from './pack.ts';

/** The file of an area. Its numbers are whole, with a space between them, like those of the roads. */
export interface SignPack {
  readonly area: string;
  /** From which day it is, and who found the signs. The app names them where it shows the signs. */
  readonly day: string;
  readonly credit: string;
  /** The codes of vägmärkesförordningen that it has, such as b1, and c31-50 for a limit of 50. */
  readonly codes: readonly string[];
  /**
   * Each sign: its code, its place as a step north and east from the one before in millionths of a degree, which way it
   * faces in degrees with the clock from the north, and the year and the month when somebody last saw it, as 2508.
   */
  readonly signs: string;
}

/** A sign beside a road. */
export interface Standing extends Spot {
  readonly code: string;
  /** Which way it faces, in radians against the clock from the east. */
  readonly faces: number;
  readonly seen: number;
}

/** A sign that the learner drove past, and that was for them. */
export interface Passed {
  readonly code: string;
  /** On which way, how far along it in metres, and when, in seconds from the start of the drive. */
  readonly way: number;
  readonly along: number;
  readonly at: number;
  readonly seen: number;
}

/** In metres: how far from the line of a road a sign for it may stand, for the line lies in the middle and a photograph is some metres wrong, and how much nearer to it another road may be. */
const beside = { reach: 25, other: 4 };
/** How much a sign may turn away from whoever it is for, in radians. */
const turned = 1;
/** The two signs on the two sides of a road, and one sign on two photographs, are no farther apart along it, in metres. */
const pair = 45;

/** The signs near the roads that the phone has read, which are those near a drive. */
export function standingIn({ codes, signs }: SignPack, roads: Roads): readonly Standing[] {
  const numbers = numbersIn(signs);
  const found: Standing[] = [];
  let [north, east] = [0, 0];
  for (let i = 0; i + 4 < numbers.length; i += 5) {
    const [code, up, right, faces, seen] = numbers.slice(i, i + 5) as [
      ...[number, number, number],
      ...[number, number],
    ];
    north += up;
    east += right;
    const spot = roads.placeOf(north / 1e6, east / 1e6);
    if (roads.near(spot.x, spot.y, beside.reach).length === 0) continue;
    found.push({ code: codes[code]!, ...spot, faces: ((90 - faces) * Math.PI) / 180, seen });
  }
  return found;
}

/** The steps of the map that a sign is for, the nearest first: those that somebody drives with the sign's face before them. */
export function facedBy(roads: Roads, { x, y, faces }: Standing) {
  const near = roads
    .near(x, y, beside.reach)
    .filter(({ step }) => Math.PI - Math.abs(turnBetween(faces, roads.step(step).bearing)) < turned)
    .sort((one, other) => one.away - other.away);
  // Of two roads beside each other it is for the one that it stands at, or for both where it stands between them.
  return near.filter(({ away }) => away <= near[0]!.away + beside.other);
}

/** The signs for the learner on the ways of a drive, each once, in the order of the ways. */
export function passedOn(
  roads: Roads,
  ways: readonly Way[],
  standing: readonly Standing[],
): readonly Passed[] {
  const faced = standing.flatMap((sign) =>
    facedBy(roads, sign).map(({ step, along, away }) => ({ sign, step, along, away })),
  );
  const at = new Map<number, typeof faced>();
  for (const one of faced) at.set(one.step, [...(at.get(one.step) ?? []), one]);
  return ways.flatMap((way, index) => {
    const all = way.steps
      .flatMap((step, i) =>
        (at.get(step) ?? []).map(({ sign, along, away }) => ({
          ...{ sign, away, along: way.starts[i]! + along },
        })),
      )
      .sort((one, other) => one.along - other.along);
    const once: { sign: Standing; away: number; along: number }[] = [];
    /** Where in the list the last sign of each code is. */
    const lasts = new Map<string, number>();
    for (const one of all) {
      // A sign is near more than one step of the map, and there it is at the nearest.
      const before = lasts.get(one.sign.code) ?? -1;
      const last = once[before];
      if (last === undefined || one.along - last.along >= pair) {
        lasts.set(one.sign.code, once.length);
        once.push(one);
      } else if (isTruer(one, last)) once[before] = one;
    }
    return once.map(({ sign: { code, seen }, along }) => ({
      ...{ code, way: index, along, seen },
      at: way.moments.find((moment) => moment.along >= along)?.at ?? way.moments.at(-1)?.at ?? 0,
    }));
  });
}

interface At {
  readonly sign: Standing;
  readonly away: number;
}
/** The newest photograph tells best where a sign stands, and of the same one the nearest step. */
const isTruer = (one: At, other: At): boolean =>
  one.sign === other.sign ? one.away < other.away : one.sign.seen > other.sign.seen;
