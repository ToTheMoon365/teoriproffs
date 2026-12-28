// Drives on the long roads for the tests, by the stand-in or by a learner's hands.
import {
  poseOf,
  railways,
  RoadDrive,
  roadChoicesIn,
  train,
  type AnimalNow,
  type CountryEvent,
  type Help,
  type OnFootNow,
  type RoadChoice,
  type RoadDriver,
  type RoadEvent,
  type RoadJudged,
  type RoadLine,
  type RoadManner,
} from '../src/index.ts';
import { random } from '../src/random.ts';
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
/** For how long the learner looks round before each arrow in their own drives in the app, in seconds (D-225). */
export const looksRound = 2.6;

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
  event: RoadEvent,
  {
    seed,
    help = 1,
    manner = {},
    looksFor = 0,
  }: { seed: number; help?: Help; manner?: RoadManner; looksFor?: number },
  look?: (drive: RoadDrive) => void,
): OnRoad {
  const drive = new RoadDrive(event, { seed, help, looksFor });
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
  event: RoadEvent,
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
export const mannerOf = (event: RoadEvent, choice: RoadChoice): RoadManner =>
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

const touch = (one: readonly Corner[], other: readonly Corner[]): boolean =>
  !isApart(one, other) && !isApart(other, one);

/** Two who touch in a drive now, or undefined when nobody does. */
export function whoTouch({ movers }: RoadDrive): string | undefined {
  // Round a corner one drives farther than one comes away from the road.
  const near = 24;
  // Nobody sees who is gone.
  const there = movers.filter(({ gone }) => !gone);
  for (const [index, one] of there.entries()) {
    for (const other of there.slice(index + 1)) {
      if (Math.abs(one.s - other.s) > near) continue;
      if (touch(cornersOf(one), cornersOf(other))) return `${one.id}, ${other.id}`;
    }
  }
  return undefined;
}

/** How much of a road an animal takes up that runs over it, in metres. */
const beast = { long: 1.6, half: 0.5 };

function cornersOfAnimal({ road }: RoadDrive, { s, d }: AnimalNow): Corner[] {
  const { line } = road;
  const [to, beside] = [beast.long, beast.half];
  return [
    [beside, to],
    [beside, -to],
    [-beside, -to],
    [-beside, to],
  ].map(([along = 0, aside = 0]): Corner => {
    const { x, y } = line.at(s + along, d + aside);
    return [x, y];
  });
}

/** Half of how much of the road somebody on foot takes up, in metres. */
const body = 0.28;

function cornersOnFoot({ road }: RoadDrive, { s, d }: OnFootNow): Corner[] {
  return [
    [body, body],
    [body, -body],
    [-body, -body],
    [-body, body],
  ].map(([along = 0, aside = 0]): Corner => {
    const { x, y } = road.line.at(s + along, d + aside);
    return [x, y];
  });
}

/** Whoever a train or an animal hits in a drive now, or who hits somebody on foot, or undefined when nobody is hit. */
export function whoIsHit(drive: RoadDrive): string | undefined {
  const { rails, animals = [], onFoot } = drive.shotAt(drive.seconds);
  const { barriers, open } = railways;
  const { at } = drive.event === 'openRails' || drive.event === 'redLight' ? open : barriers;
  const { train: nose } = rails ?? {};
  const isThere = nose !== undefined && nose > -6 && nose - train.long < 8;
  for (const one of drive.movers) {
    const { id, s, size, lane, gone } = one;
    if (gone) continue;
    const [ahead, back] = lane.towards === true ? [size.rear, size.front] : [size.front, size.rear];
    if (isThere && s + ahead > at - 1.7 && s - back < at + 1.7) return `${id} by the train`;
    const near = animals.filter((animal) => Math.abs(animal.s - s) < 14);
    if (near.some((animal) => touch(cornersOfAnimal(drive, animal), cornersOf(one)))) {
      return `${id} by a deer`;
    }
    if (onFoot !== undefined && touch(cornersOnFoot(drive, onFoot), cornersOf(one))) {
      return `who walks by ${id}`;
    }
  }
  return undefined;
}

/** What a learner does who presses and taps without a thought: something new every now and then. */
export function wild(seed: number): Acts {
  const chance = random(seed * 31 + 7);
  const brakes = seed % 2 === 0 ? 0.3 : 0.15;
  const acts: (readonly [number, Act])[] = [];
  for (let at = 0; at < 90; at += 0.2 + chance() * 3.5) {
    const what = chance();
    acts.push([at, what < 0.6 ? 'gas' : what < 1 - brakes ? 'roll' : 'brake']);
    if (chance() < 0.45) acts.push([at, chance() < 0.55 ? 'left' : 'right']);
  }
  return acts;
}

// ------------------------------------------------- with a foot that looks at the road

/** The learner drives on the country road with their own hands. */
export const by = (event: CountryEvent, help: Help, acts: Acts, seed = 1): OnRoad =>
  handle(event, { seed, help, acts });
/** When the teacher first said something, in seconds. */
export const when = ({ said }: OnRoad, line: string): number =>
  said.find(({ says }) => says === line)?.at ?? Infinity;
/** Drives with a foot that looks at the road: what one does is worked out before each step. */
export const watching = (
  event: CountryEvent,
  foot: (you: RoadDriver, drive: RoadDrive) => Act | undefined,
  { seed = 1, help = 1 }: { seed?: number; help?: Help } = {},
): OnRoad => {
  const drive = new RoadDrive(event, { seed, help });
  return finish(drive, () => {
    const act = foot(mine(drive), drive);
    if (act !== undefined) does(drive, act);
  });
};
/** Whoever holds the gas and does nothing else. */
export const gas: Acts = [[0.1, 'gas']];
/** The foot of somebody who wants to drive so fast, in km/h. */
export const keeps = ({ speed }: RoadDriver, kmh: number): Act => {
  if (speed * 3.6 > kmh + 2) return 'brake';
  return speed * 3.6 < kmh - 0.5 ? 'gas' : 'roll';
};
/** How far it is to somebody ahead, in metres. */
export const gapTo = (you: RoadDriver, ahead: RoadDriver): number =>
  ahead.s - ahead.size.rear - you.s - you.size.front;
/** The speed with which one stays so many seconds behind somebody, in km/h. */
export const stays = (you: RoadDriver, ahead: RoadDriver, seconds: number): number =>
  (ahead.speed + (gapTo(you, ahead) - 3 - you.speed * seconds) * 0.3) * 3.6;
