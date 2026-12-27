// The pictures of the traffic situations on the pages of Simulator (S34, S53
// and S44, D-218): each place from above with everyone at the line, in
// daylight and dry weather, taken in the app's own 3D world. In a drive the
// learner has come to the line of a roundabout or to where something happens on
// a road (moments.ts), and the others drive. See
// apps/learner/src/simulator/README.md.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { parseArgs } from 'node:util';

import pictureFrame from '../../apps/learner/src/simulator/pictureFrame.json' with { type: 'json' };
import { driveIn, World, type Situation } from '../world/world.ts';

import { pictured } from './moments.ts';
import {
  fileOf,
  lists,
  pictures,
  picturesFolder,
  printOf,
  situationsOfCarB,
  taken,
  type Pictured,
} from './situations.ts';

const help = `pnpm world:pictures, while the app's development server runs (pnpm demo)

  Takes a picture of each situation that is new or that changed.

  --all         Takes all of them again, as after a change of the world.
  --port 8081   The port of the development server.`;

/** How many points each dp of the phone has, and how wide a picture is, in points. */
const scale = 3;
const wide = 1080;
/** How much of the picture its file keeps, of 1. */
const quality = 0.8;

const { values } = parseArgs({
  options: {
    all: { type: 'boolean', default: false },
    port: { type: 'string', default: '8081' },
    help: { type: 'boolean', default: false },
  },
});

/** Runs something in the page of the world. */
function run(world: World, expression: string): Promise<unknown> {
  // eslint-disable-next-line @typescript-eslint/dot-notation -- the world has no words for what a picture needs, so the tool reaches its page
  return world['page'].run(expression);
}

/** Cuts the part that the app shows out of a picture of the whole screen, and gives it as WebP. */
async function cut(
  world: World,
  screen: string,
  { place }: Pictured,
  back: number,
): Promise<Buffer> {
  const { screen: phone, height } = pictureFrame;
  const top = pictureFrame.top[place.kind ?? 'crossing'] + back;
  const address = `data:image/png;base64,${readFileSync(screen).toString('base64')}`;
  const picture = await run(
    world,
    `(async () => {
      const image = new Image();
      image.src = '${address}';
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = ${String(wide)};
      canvas.height = ${String(Math.round((wide * height) / phone.width))};
      const pen = canvas.getContext('2d');
      pen.imageSmoothingQuality = 'high';
      pen.drawImage(image, 0, ${String(top * scale)}, image.width, ${String(height * scale)}, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/webp', ${String(quality)});
    })()`,
  );
  return Buffer.from(String(picture).split(',')[1] ?? '', 'base64');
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
async function take(situations: readonly Pictured[]): Promise<readonly string[]> {
  const folder = mkdtempSync(path.join(tmpdir(), 'pictures-'));
  const screen = path.join(folder, 'screen.png');
  let world: World | undefined;
  for (const situation of situations) {
    const scene = asSituation(situation);
    if (world === undefined) {
      const port = Number(values.port);
      world = await World.open(scene, { port, scale, slow: 1, still: true });
    } else await world.become(scene);
    const { at, back } = scene.drive === undefined ? { back: 0 } : pictured(scene.drive);
    if (at !== undefined) await world.drivesTo(at);
    // The names over the scene belong to the question, and a picture asks nothing.
    await run(
      world,
      "document.querySelectorAll('.labels').forEach((label) => { label.style.visibility = 'hidden'; })",
    );
    // The world draws a still picture twice, at the pace of the screen.
    await pause(400);
    await world.picture(screen);
    writeFileSync(fileOf(situation.id), await cut(world, screen, situation, back));
    console.log(situation.id);
  }
  await world?.close();
  rmSync(folder, { recursive: true });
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
const halves = [0, 1].map((half) => missing.filter((_, index) => index % 2 === half));
const faults = (await Promise.all(halves.map(take))).flat();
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
