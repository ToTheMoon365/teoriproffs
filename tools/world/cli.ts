// The tools for the simulator's 3D world: `pnpm world`. See apps/learner/src/simulator/README.md.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { parseArgs } from 'node:util';

import { compare } from './compare.ts';
import { costOf, type Picture } from './meter.ts';
import { makeModels } from './models.ts';
import { situations, views, World, type Driven, type Opening, type Situation } from './world.ts';

const help = `pnpm world <command>, while the app's development server runs (pnpm demo)

  look <folder> [1,3,10]             Saves pictures of the test situations, the same each time.
  compare <before> <after> [folder]  Says how much two such folders differ, and draws where.
  cost [1,3,8]                       Measures what a picture costs in each view.
  models                             Makes the models again from the kit, without the server.

  --port 8081   The port of the development server.
  --slow 4      How many times slower the processor is, for cost.
  --scale 3     How many points each dp has.
  --free        Draws without waiting for the screen, for cost on a strong graphics chip.
  --soft        Lets the processor draw in place of the graphics chip, for cost. The time under
                graphics then follows from how much each point works out, as on a weak chip.`;

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    port: { type: 'string', default: '8081' },
    slow: { type: 'string', default: '4' },
    scale: { type: 'string' },
    free: { type: 'boolean', default: false },
    soft: { type: 'boolean', default: false },
  },
});
const [command, ...rest] = positionals;
const port = Number(values.port);
const say = (line: string): void => {
  console.log(line);
};

const chosen = (list: string | undefined): Situation[] => {
  const found = situations(list?.split(',').map(Number));
  if (found.length === 0) throw new Error(`No situation has the number ${list ?? ''}`);
  return found;
};

/** What Chrome says when the processor draws, which is no fault of the world. */
const softly = 'KHR_parallel_shader_compile';

/** A situation in the world, and how many milliseconds it took to stand there. */
interface Shown {
  readonly situation: Situation;
  readonly world: World;
  readonly took: number;
}

/**
 * Opens the world with the first situation, and puts one after the other in
 * it. The errors of the page are errors of the tool, so that nobody trusts a
 * picture that is not whole.
 */
async function* show(
  list: string | undefined,
  { soft = false, ...opening }: Omit<Opening, 'port'>,
): AsyncGenerator<Shown> {
  let world: World | undefined;
  for (const situation of chosen(list)) {
    const from = performance.now();
    if (world === undefined) world = await World.open(situation, { port, soft, ...opening });
    else await world.become(situation);
    yield { situation, world, took: performance.now() - from };
  }
  const faults = world?.faults.filter((fault) => !soft || !fault.includes(softly)) ?? [];
  await world?.close();
  if (faults.length === 0) return;
  say(['Errors in the page:', ...new Set(faults)].join('\n'));
  process.exitCode = 1;
}

type Save = (name: string) => Promise<void>;

/** An order that is wrong and one that is right, with the ring where two meet. */
async function lookAtOrder(world: World, { right, wrong }: Situation, save: Save): Promise<void> {
  await world.drive(wrong);
  await world.tell({ phase: 'mistake' });
  await save('seat-mistake');
  await world.tell({ view: 'above' });
  await save('above-mistake');
  await world.tell({ phase: 'solved', order: right });
  await save('above-solved');
}

/** A drive where the learner has to decide, and then so many seconds after its start. */
async function lookAtDrive(world: World, task: Driven['task'], save: Save): Promise<void> {
  await world.toTheLine();
  for (const view of views) {
    await world.tell({ view });
    await save(`${view}-line`);
  }
  await world.drivesRight();
  const times = 'event' in task ? [2, 5, 8, 12, 16] : [9, 11, 13, 15];
  for (const [run, at] of times.entries()) {
    await world.say({ again: { run, at } });
    for (const view of ['above', 'seat'] as const) {
      await world.tell({ view });
      await save(`${view}-${String(at)}s`);
    }
  }
}

async function look(folder: string, list?: string): Promise<void> {
  mkdirSync(folder, { recursive: true });
  const scale = Number(values.scale ?? 2);
  for await (const { situation, world } of show(list, { scale, still: true })) {
    const number = String(situation.number);
    const save = async (name: string): Promise<void> => {
      // The world draws a still picture twice, at the pace of the screen.
      await pause(400);
      await world.picture(path.join(folder, `${number}-${name}.png`));
    };
    for (const view of views) {
      await world.tell({ view });
      await save(`${view}-ask`);
    }
    if (situation.drive === undefined) await lookAtOrder(world, situation, save);
    else await lookAtDrive(world, situation.drive.task, save);
    say(`Situation ${number}`);
  }
}

const nameOf = ({ number, scene }: Situation): string =>
  `Situation ${String(number)}, ${scene.light}, ${scene.weather}`;
const row = (view: string, does: string, pictures: readonly Picture[]): void => {
  say(`${view.padEnd(7)} ${does.padEnd(6)}  ${costOf(pictures)}`);
};

async function cost(list?: string): Promise<void> {
  const [scale, slow, { free }] = [Number(values.scale ?? 3), Number(values.slow), values];
  // Many times as many pictures come in a second when none of them waits.
  const long = free ? { rests: 300, drives: 1200 } : { rests: 700, drives: 3000 };
  const opening = { scale, slow, free, steady: true, still: false };
  for await (const { situation, world, took } of show(list, opening)) {
    say(`\n${nameOf(situation)}: ready after ${(took / 1000).toFixed(1)} s`);
    for (const view of views) {
      if (situation.drive !== undefined) await world.become(situation);
      await world.tell({ view, phase: 'ask', order: [] });
      // The camera is on its way for a while.
      await pause(1700);
      row(view, 'rests', await world.measure(() => pause(long.rests)));
      if (situation.drive === undefined) await world.drive(situation.right);
      else await world.say({ pressed: true });
      await pause(300);
      row(view, 'drives', await world.measure(() => pause(long.drives)));
    }
  }
}

/** The processor takes long for a picture, so it draws the same still one a few times. */
async function softCost(list?: string): Promise<void> {
  const scale = Number(values.scale ?? 1);
  const opening = { scale, soft: true, steady: true, still: true };
  for await (const { situation, world } of show(list, opening)) {
    say(`\n${nameOf(situation)}`);
    for (const view of views) {
      const pictures = await world.measure(async () => {
        // The world draws a still picture twice each time that the app says something.
        for (const counted of [2, 4, 6, 8]) {
          await world.tell({ view });
          await world.counted(counted);
        }
      });
      // The first two also wait for what was drawn before them.
      row(view, 'stands', pictures.slice(2));
    }
  }
}

const [first, second, third] = rest;
if (command === 'look' && first !== undefined) await look(first, second);
else if (command === 'cost') {
  say('The times are those that 10, 50 and 95 % of the pictures keep to.');
  await (values.soft ? softCost(first) : cost(first));
} else if (command === 'compare' && first !== undefined && second !== undefined) {
  for (const { name, share } of await compare(first, second, third)) {
    say(`${share.toFixed(2).padStart(6)} %  ${name}`);
  }
} else if (command === 'models') {
  const changed = await makeModels(say);
  say(changed.length === 0 ? 'The app has the same models already.' : `New: ${changed.join(', ')}`);
} else say(help);
