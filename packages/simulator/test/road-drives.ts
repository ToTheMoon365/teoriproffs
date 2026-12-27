// Drives on the motorway for the tests, by the stand-in or by a learner's hands.
import {
  poseOf,
  RoadDrive,
  roadChoicesIn,
  type Help,
  type MotorwayEvent,
  type RoadChoice,
  type RoadDriver,
  type RoadJudged,
  type RoadLine,
  type RoadManner,
} from '../src/index.ts';
import { must } from './must.ts';

/** What the learner does with the pedals and the arrows. */
export type Act = 'gas' | 'brake' | 'roll' | 'left' | 'right';
/** What the learner does so many seconds into the drive. */
export type Acts = readonly (readonly [seconds: number, act: Act])[];

export interface OnRoad {
  readonly drive: RoadDrive;
  readonly said: readonly (RoadLine & { readonly at: number })[];
  readonly horns: readonly number[];
  readonly remarks: readonly RoadJudged[];
}

/** Nobody drives longer than so, in seconds. */
const longest = 120;

/** Takes a drive to its end. `each` is called before every step, 60 times a second. */
export function finish(
  drive: RoadDrive,
  each: () => void,
  look?: (drive: RoadDrive) => void,
): OnRoad {
  const said: (RoadLine & { at: number })[] = [{ ...drive.line, at: 0 }];
  const horns: number[] = [];
  while (drive.ended === undefined && drive.seconds < longest) {
    each();
    drive.step(1 / 60);
    const { line, seconds } = drive;
    const last = must(said.at(-1));
    if (line.says !== last.says || line.who !== last.who) said.push({ ...line, at: seconds });
    horns.push(...drive.horns().map(() => seconds));
    look?.(drive);
  }
  return { drive, said, horns, remarks: drive.judge() };
}

/** Somebody drives by the rules, or from where one has to decide something in another manner. */
export function takeRoad(
  event: MotorwayEvent,
  { seed, help = 1, manner = {} }: { seed: number; help?: Help; manner?: RoadManner },
  look?: (drive: RoadDrive) => void,
): OnRoad {
  const drive = new RoadDrive(event, { seed, help });
  drive.letDrive({});
  let decided = false;
  const decide = (): void => {
    if (decided || !drive.decides) return;
    decided = true;
    drive.letDrive(manner);
  };
  return finish(drive, decide, look);
}

/** The learner drives with their own hands. */
export function handle(
  event: MotorwayEvent,
  { seed, help = 1, acts }: { seed: number; help?: Help; acts: Acts },
  look?: (drive: RoadDrive) => void,
): OnRoad {
  const drive = new RoadDrive(event, { seed, help });
  const left = [...acts];
  const act = (): void => {
    for (let next = left[0]; next !== undefined && next[0] <= drive.seconds; next = left[0]) {
      left.shift();
      does(drive, next[1]);
    }
  };
  return finish(drive, act, look);
}

/** Moves the learner's hand or foot. */
export function does(drive: RoadDrive, act: Act): void {
  if (act === 'left' || act === 'right') {
    drive.tap(act);
    return;
  }
  drive.press(act === 'gas');
  drive.brake(act === 'brake');
}

/** The manner behind a choice from the list. */
export const mannerOf = (event: MotorwayEvent, choice: RoadChoice): RoadManner =>
  must(roadChoicesIn(event).find((one) => one.choice === choice)).manner;

/** What the teacher remarks on, as texts: the subject, why and how bad it is. */
export const remarksOnRoad = ({ remarks }: Pick<OnRoad, 'remarks'>): string[] =>
  remarks
    .filter(({ grade }) => grade !== 'good')
    .map(({ subject, why, grade }) => `${subject}: ${why}, ${grade}`);

export const saysOnRoad = ({ said }: OnRoad, line: string): boolean =>
  said.some(({ says }) => says === line);

/** The learner's car in a drive. */
export const mine = ({ movers }: RoadDrive): RoadDriver => must(movers[0]);

type Corner = readonly [x: number, y: number];

function cornersOf(mover: RoadDriver): Corner[] {
  const { size, at, d, slant, lane } = mover;
  const { x, y, angle } = poseOf(mover, at, { aside: lane.towards === true ? -d : d, slant });
  const [ahead, aside] = [Math.cos(angle), Math.sin(angle)];
  const corner = (front: number, left: number): Corner => [
    x + ahead * front - aside * left,
    y + aside * front + ahead * left,
  ];
  const { front, rear, half } = size;
  return [corner(front, half), corner(front, -half), corner(-rear, -half), corner(-rear, half)];
}

/** Whether there is a line along a side of one of them with each on its own side. */
function isApart(one: readonly Corner[], other: readonly Corner[]): boolean {
  return one.some((corner, index) => {
    const next = must(one[(index + 1) % one.length]);
    const [nx, ny] = [next[1] - corner[1], corner[0] - next[0]];
    const along = (corners: readonly Corner[]): number[] =>
      corners.map(([x, y]) => x * nx + y * ny);
    const [mine, theirs] = [along(one), along(other)];
    return Math.max(...mine) < Math.min(...theirs) || Math.max(...theirs) < Math.min(...mine);
  });
}

/** Two who touch in a drive now, or undefined when nobody does. */
export function whoTouch({ movers }: RoadDrive): string | undefined {
  const along = movers.filter(({ lane }) => lane.towards !== true);
  for (const [index, one] of along.entries()) {
    for (const other of along.slice(index + 1)) {
      if (Math.abs(one.s - other.s) > 14) continue;
      const [corners, others] = [cornersOf(one), cornersOf(other)];
      if (!isApart(corners, others) && !isApart(others, corners)) return `${one.id}, ${other.id}`;
    }
  }
  return undefined;
}
