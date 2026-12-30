// A slip road on the way of a drive (EP-024), as one sees it from near by: the
// great road with its lanes, also where the car was not on it, the lane beside it
// (accelerationsfält, retardationsfält), and where the car goes over between the
// two. That is where the phone saw it, or else where a calm driver does so.
import {
  isSlip,
  leftAtSlip,
  meetingOf,
  type Meeting,
  type Place,
  type Roads,
  type Slip,
  type SlipLane,
  type Way,
} from '@teoriproffs/simulator/route';

import type { Known } from './calm';

/** One slip road, on which one sees the lanes. */
export interface Slipped {
  /** Which way it is on, and where it begins and ends there, in metres from its start. */
  readonly way: number;
  readonly from: number;
  readonly to: number;
  readonly slip: Slip;
  readonly lane: SlipLane;
  readonly meeting: Meeting;
  /** From where to where the car comes on to the great road and goes over, or goes over and leaves it. */
  readonly within: { readonly from: number; readonly to: number };
}

/** How far one sees the lanes on the slip road, and on the great road past where the car went over, and how long it stays in the lane that it came to, in metres. */
const shows = { slip: 75, road: 180, stays: 50 };
/** Where nobody goes over, one sees so much of the lane, in metres. */
const lanes = { least: 60 };

/** The slip roads of the ways where one knows of a lane beside the great road. */
export function slippedOn(
  roads: Roads,
  ways: readonly Way[],
  places: readonly Place[],
): readonly Slipped[] {
  return places.flatMap((slip) => {
    if (!isSlip(slip) || slip.lane === undefined) return [];
    const { lane, way: index } = slip;
    const way = ways[index];
    const meeting = way && meetingOf(roads, way, slip);
    if (way === undefined || meeting === undefined) return [];
    const isOn = slip.kind === 'joins';
    const { over = { from: slip.from - lanes.least, to: slip.from + lanes.least } } = lane;
    const within = isOn
      ? { from: meeting.parts, to: Math.max(over.to, slip.from) }
      : { from: Math.min(over.from, slip.from), to: meeting.parts };
    const [before, after] = isOn ? [shows.slip, shows.road] : [shows.road, shows.slip];
    return [
      {
        ...{ way: index, slip, lane, meeting, within },
        from: Math.max(within.from - before, way.moments[0]?.along ?? 0),
        to: Math.min(within.to + after, way.moments.at(-1)?.along ?? Infinity),
      },
    ];
  });
}

/** How far to the right of the line of its way the car drives while it comes on to the great road or leaves it, or nothing before that and after it. */
export function rightAtSlip({ slip, lane, meeting, within }: Slipped, along: number) {
  if (along < within.from || along > within.to) return undefined;
  return -leftAtSlip(slip, lane, meeting, along);
}

/** In which lanes of the great road the car is, for whoever drives on from there. The lane beside the road is number 0 where the map does not have it. */
export function knownAtSlip(roads: Roads, way: Way, slipped: Slipped): readonly Known[] {
  const { slip, lane, meeting } = slipped;
  const isOn = slip.kind === 'joins';
  const meets = way.starts.findIndex((start) => start > slip.from - 0.01);
  const step = way.steps[isOn ? meets : meets - 1];
  const right = step === undefined ? 0 : (roads.lanesOf(step)?.right ?? 0);
  const beside = meeting.mapped === undefined ? 0 : Math.max(right, 1);
  const { over } = lane;
  const known: readonly Known[] = isOn
    ? [
        { lane: beside, from: slip.from, to: over?.from ?? lane.to },
        ...(over === undefined
          ? []
          : [{ lane: beside + 1, from: over.to, to: over.to + shows.stays, goes: over }]),
      ]
    : [
        ...(over === undefined
          ? []
          : [{ lane: beside + 1, from: over.from - shows.stays, to: over.from }]),
        { lane: beside, from: over?.to ?? lane.from, to: slip.from, ...(over && { goes: over }) },
      ];
  return known.filter(({ from, to, goes }) => to > (goes?.from ?? from));
}
