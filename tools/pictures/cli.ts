// The pictures of the traffic situations on the pages of Simulator (S34, S53
// and S44, D-224): each as a small round world with everyone at the line, in
// daylight and dry weather, taken in the app's own 3D world, whose development
// build makes them (island.ts). In a drive the learner has come to the line of
// a roundabout or to where something happens on a road (moments.ts), and the
// others drive. The situation that stands for an exercise has a larger picture
// too, for the page on which its world is the one thing to look at, and the
// sign of Simulator on Home has a small one. See apps/learner/src/simulator/README.md.
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { parseArgs } from 'node:util';

import { driveIn, World, type Situation } from '../world/world.ts';

import { pictured } from './moments.ts';
import {
  facesOfCarB,
  fileOf,
  lists,
  lookOf,
  onSign,
  pictures,
  picturesFolder,
  printOf,
  situationsOfCarB,
  taken,
  worldFileOf,
  worldGrown,
  worldsFolder,
  type Pictured,
} from './situations.ts';

const help = `pnpm world:pictures, while the app's development server runs (pnpm demo)

  Takes a picture of each situation that is new or that changed.

  --all         Takes all of them again, as after a change of the world, with
                the small one on the sign of Simulator.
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

/** A situation with the pictures that it needs: its own, the larger one of its exercise, and the one on the sign. */
interface Job {
  situation: Pictured;
  own: boolean;
  large: boolean;
  small: boolean;
}

/** Takes the pictures in a world of their own, and gives the errors of its page. */
async function take(jobs: readonly Job[]): Promise<readonly string[]> {
  let world: World | undefined;
  for (const { situation, own, large, small } of jobs) {
    const scene = asSituation(situation);
    if (world === undefined) {
      const port = Number(values.port);
      world = await World.open(scene, { port, scale: 1, slow: 1, still: true });
    } else await world.become(scene);
    const { at, ...shows } = scene.drive === undefined ? {} : pictured(scene.drive);
    if (at !== undefined) await world.drivesTo(at);
    // The world draws a still picture twice, at the pace of the screen.
    await pause(200);
    const island = (more: object) =>
      `island(${JSON.stringify({ look: lookOf(situation), ...shows, ...more })})`;
    if (own) await write(world, island({}), fileOf(situation.id));
    if (large) await write(world, island({ grown: worldGrown }), worldFileOf(situation.id));
    if (small) await write(world, island(onSign.shows), onSign.file);
    console.log(situation.id);
  }
  await world?.close();
  return world?.faults ?? [];
}

if (values.help) {
  console.log(help);
  process.exit();
}
const [situations, faces] = [situationsOfCarB(), facesOfCarB()];
const [before, there, worlds] = [taken(), pictures(), pictures(worldsFolder)];
const isFace = new Set(faces.map(({ id }) => id));
const missing = situations
  .map((situation): Job => {
    const { id } = situation;
    const changed = values.all || before[id] !== printOf(situation);
    return {
      situation,
      own: changed || !there.includes(id),
      large: isFace.has(id) && (changed || !worlds.includes(id)),
      small: id === onSign.situation && (changed || !existsSync(onSign.file)),
    };
  })
  .filter(({ own, large, small }) => own || large || small);
for (const folder of [picturesFolder, worldsFolder]) mkdirSync(folder, { recursive: true });
const parts = [0, 1, 2].map((part) => missing.filter((_, index) => index % 3 === part));
const faults = (await Promise.all(parts.map((part) => take(part)))).flat();
for (const id of there) if (!situations.some((it) => it.id === id)) rmSync(fileOf(id));
for (const id of worlds) if (!isFace.has(id)) rmSync(worldFileOf(id));
for (const { file, text } of lists(situations, faces)) writeFileSync(file, text);
console.log(
  `New pictures of ${String(missing.length)} of ${String(situations.length)} situations in ${path.relative(process.cwd(), picturesFolder)}.`,
);
// The errors of the page are errors of the tool, so that nobody trusts a picture that is not whole.
if (faults.length > 0) {
  console.error(['Errors in the page:', ...new Set(faults)].join('\n'));
  process.exitCode = 1;
}
process.exit();
