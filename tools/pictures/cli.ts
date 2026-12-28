// The pictures of the traffic situations on the pages of Simulator (S34, S53
// and S44, D-224): each as a small round world with everyone at the line, in
// daylight and dry weather, taken in the app's own 3D world, whose development
// build makes them (island.ts). In a drive the learner has come to the line of
// a roundabout or to where something happens on a road (moments.ts), and the
// others drive. See apps/learner/src/simulator/README.md.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { parseArgs } from 'node:util';

import { driveIn, World, type Situation } from '../world/world.ts';

import { pictured } from './moments.ts';
import {
  fileOf,
  lists,
  lookOf,
  pictures,
  picturesFolder,
  printOf,
  roadPictures,
  situationsOfCarB,
  taken,
  type Pictured,
} from './situations.ts';

const help = `pnpm world:pictures, while the app's development server runs (pnpm demo)

  Takes a picture of each situation that is new or that changed.

  --all         Takes all of them again, as after a change of the world, with
                the car and the cloud of the road between them.
  --port 8081   The port of the development server.`;

const { values } = parseArgs({
  options: {
    all: { type: 'boolean', default: false },
    port: { type: 'string', default: '8081' },
    help: { type: 'boolean', default: false },
  },
});

/** Asks the development build for a picture (Islands in island.ts), and writes it to a file. */
async function write(world: World, asked: string, file: string): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/dot-notation -- the world has no words for what a picture needs, so the tool reaches its page
  const address = await world['page'].run(`window.islands.${asked}`);
  writeFileSync(file, Buffer.from(String(address).split(',')[1] ?? '', 'base64'));
}

/** The situation in daylight and dry weather, whatever the learner chooses in the app. */
function asSituation(situation: Pictured): Situation {
  const { place } = situation;
  const air = { light: 'day', weather: 'dry' } as const;
  if (situation.task === 'order') {
    const scene = { place, roadUsers: situation.roadUsers, ...air };
    return { number: 0, scene, right: [], wrong: [] };
  }
  const scene = { place, roadUsers: [], ...air };
  // Each drive has traffic of its own, so that no two pictures of a place are the same.
  const number = Number(/\d+$/u.exec(situation.id)?.[0] ?? 0);
  return { number: 0, scene, right: [], wrong: [], drive: driveIn(situation, number) };
}

/** Takes the pictures in a world of their own, and gives the errors of its page. */
async function take(
  situations: readonly Pictured[],
  withRoad: boolean,
): Promise<readonly string[]> {
  let world: World | undefined;
  for (const situation of situations) {
    const scene = asSituation(situation);
    if (world === undefined) {
      const port = Number(values.port);
      world = await World.open(scene, { port, scale: 1, slow: 1, still: true });
    } else await world.become(scene);
    const { at, ...shows } = scene.drive === undefined ? {} : pictured(scene.drive);
    if (at !== undefined) await world.drivesTo(at);
    // The world draws a still picture twice, at the pace of the screen.
    await pause(200);
    const look = JSON.stringify({ look: lookOf(situation), ...shows });
    await write(world, `island(${look})`, fileOf(situation.id));
    console.log(situation.id);
  }
  if (withRoad && world !== undefined) {
    for (const [name, file] of Object.entries(roadPictures)) await write(world, `${name}()`, file);
  }
  await world?.close();
  return world?.faults ?? [];
}

if (values.help) {
  console.log(help);
  process.exit();
}
const situations = situationsOfCarB();
const [before, there] = [taken(), pictures()];
const missing = situations.filter(
  (it) => values.all || !there.includes(it.id) || before[it.id] !== printOf(it),
);
mkdirSync(picturesFolder, { recursive: true });
const parts = [0, 1, 2].map((part) => missing.filter((_, index) => index % 3 === part));
const faults = (
  await Promise.all(parts.map((part, index) => take(part, values.all && index === 0)))
).flat();
for (const id of there) if (!situations.some((it) => it.id === id)) rmSync(fileOf(id));
for (const { file, text } of lists(situations)) writeFileSync(file, text);
console.log(
  `${String(missing.length)} new pictures of ${String(situations.length)} situations in ${path.relative(process.cwd(), picturesFolder)}.`,
);
// The errors of the page are errors of the tool, so that nobody trusts a picture that is not whole.
if (faults.length > 0) {
  console.error(['Errors in the page:', ...new Set(faults)].join('\n'));
  process.exitCode = 1;
}
process.exit();
