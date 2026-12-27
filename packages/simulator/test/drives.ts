// Drives for the tests, in which somebody takes the learner's place.
import {
  Drive,
  roads,
  type Line,
  type Road,
  type TrafficKind,
  type WalkedWay,
} from '../src/index.ts';
import type { Manner } from '../src/stand-in.ts';
import type { Help, Judged } from '../src/teacher.ts';
import { must } from './must.ts';

export interface Taken {
  readonly drive: Drive;
  /** What the teacher said, with when it said it, in seconds. */
  readonly said: readonly (Line & { readonly at: number })[];
  /** When somebody used the horn. */
  readonly horns: readonly number[];
  /** The longest that the car stood still, and when it first did in the ring. */
  readonly longest: number;
  readonly remarks: readonly Judged[];
}

/** Many drives in one test take longer than a test usually may, above all where the checks run. */
export const timeout = 60_000;

/** Three amounts of help by turns, so that each of them comes. */
export const helpOf = (index: number): Help => must(([0, 1, 2] as const)[index % 3]);

/** The roads out of a roundabout, from the first that comes to the learner's own. */
export const exits: readonly Road[] = ['east', 'north', 'west', 'south'];

export interface Setting {
  readonly traffic: TrafficKind;
  readonly to: Road;
  readonly seed: number;
  readonly help?: Help;
  readonly walks?: WalkedWay;
}

/** Lets somebody take a drive to its end. `look` sees it 60 times a second. */
export function take(
  { traffic, to, seed, help = 1, walks }: Setting,
  manner: Manner = {},
  look?: (drive: Drive) => void,
): Taken {
  const drive = new Drive({ place: { turned: 0 }, to, traffic, walks }, { seed, help });
  drive.letDrive(manner);
  const said: (Line & { at: number })[] = [{ ...drive.line, at: 0 }];
  const horns: number[] = [];
  let [stands, longest] = [0, 0];
  while (drive.ended === undefined && drive.seconds < 90) {
    drive.step(1 / 60);
    const { line, seconds } = drive;
    const last = said.at(-1);
    if (line.says !== last?.says || line.who !== last.who) said.push({ ...line, at: seconds });
    horns.push(...drive.horns().map(() => seconds));
    stands = must(drive.movers[0]).speed < 0.3 ? stands + 1 / 60 : 0;
    longest = Math.max(longest, stands);
    look?.(drive);
  }
  return { drive, said, horns, longest, remarks: drive.judge() };
}

/** What the teacher remarks on, as texts: the subject, why and how bad it is. */
export const remarksOf = ({ remarks }: Pick<Taken, 'remarks'>): string[] =>
  remarks
    .filter(({ grade }) => grade !== 'good')
    .map(({ subject, why, grade }) => `${subject}: ${why}, ${grade}`);

/** A road out for each of some drives, so that all of them come. */
export const exitOf = (index: number): Road => must(exits[index % roads.length]);
