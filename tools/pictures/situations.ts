// The situations whose places the app shows as pictures, and which picture
// belongs to which scene.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import type { ContentRelease } from '@teoriproffs/content-schema';
import { inPlaceOrder } from '@teoriproffs/core';

import { faceOf } from '../../apps/learner/src/simulator/face.ts';
import { readDevelopmentRelease } from '../content/development.ts';
import { previewReleaseFile } from '../content/preview.ts';

const learner = path.join(import.meta.dirname, '../../apps/learner');

/** The folder with a picture for each situation, named after its ID. */
export const picturesFolder = path.join(learner, 'assets/situations');

/** The folder with a larger picture of the situation that stands for each exercise, which fills the page of Simulator (S34). */
export const worldsFolder = path.join(learner, 'assets/worlds');
/** How much larger than the others they are, in points. */
export const worldGrown = 1.75;

/** The small world on the sign of Simulator on Home, and what it shows (IslandLook): a bit of a road with a large car, because it is as small as a fingertip there. */
export const onSign = {
  file: path.join(learner, 'assets/signpost/things/sim.webp'),
  situation: 'se-b-situation-animals-1',
  shows: { look: 3, ahead: 0.6, round: { middle: [0, 0], radius: 10.5 }, cars: 2.5, grown: 0.3 },
} as const;

/** The files that give the app the picture of a situation, and the larger one of an exercise. */
const mapFile = path.join(learner, 'src/simulator/situationPictures.ts');
const worldsFile = path.join(learner, 'src/simulator/worldPictures.ts');

/** What each picture shows: the ID of its situation with the print of the scene that it was taken of. */
const takenFile = path.join(import.meta.dirname, 'taken.json');

export type Pictured = ContentRelease['situations'][number];

/** Every situation of car B, also those that still wait for their check (preview.ts). */
export function situationsOfCarB(): readonly Pictured[] {
  return readDevelopmentRelease(previewReleaseFile)?.situations ?? [];
}

/** The situations that stand for the exercises of car B, as the app chooses them (face.ts). */
export function facesOfCarB(): readonly Pictured[] {
  const release = readDevelopmentRelease(previewReleaseFile);
  if (release === undefined) return [];
  const { simulatorPlaces } = release.package;
  const all = inPlaceOrder(release.situations, simulatorPlaces);
  return simulatorPlaces
    .flatMap(({ exercises }) => exercises)
    .flatMap(({ id }) => faceOf(all.filter(({ exercise }) => exercise === id)) ?? []);
}

/** What makes the picture of a situation what it is. */
function shownIn(situation: Pictured): readonly unknown[] {
  switch (situation.task) {
    case 'order':
      return [situation.place, situation.roadUsers];
    case 'drive':
      return [
        situation.place,
        situation.to,
        situation.traffic,
        ...(situation.walks === undefined ? [] : [situation.walks]),
      ];
    case 'road':
      return [situation.place, situation.event];
  }
}

/** A short print of what one sees in a situation, which changes when the place or somebody in it does. */
export function printOf(situation: Pictured): string {
  return createHash('sha256')
    .update(JSON.stringify(shownIn(situation)))
    .digest('hex')
    .slice(0, 12);
}

/** Which house and trees its small world has, always the same for the same situation. */
export const lookOf = ({ id }: Pictured): number =>
  createHash('sha256').update(id).digest().readUInt16BE(0) % 60;

export const fileOf = (id: string): string => path.join(picturesFolder, `${id}.webp`);
export const worldFileOf = (id: string): string => path.join(worldsFolder, `${id}.webp`);

/** The IDs of the pictures in a folder. */
export function pictures(folder = picturesFolder): string[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder).map((name) => path.basename(name, '.webp'));
}

/** The print of the scene that each picture was taken of. */
export function taken(): Readonly<Record<string, string>> {
  if (!existsSync(takenFile)) return {};
  return JSON.parse(readFileSync(takenFile, 'utf8')) as Record<string, string>;
}

/** The files that say what each picture shows, and that give the app its picture. */
export function lists(
  situations: readonly Pictured[],
  faces: readonly Pictured[],
): { file: string; text: string }[] {
  const prints = Object.fromEntries(situations.map((it) => [it.id, printOf(it)]));
  const nameOf = (id: string) =>
    id.replaceAll(/-(.)/g, (_, letter: string) => letter.toUpperCase());
  const map = (shown: readonly Pictured[], folder: string, about: string, name: string) => {
    const ids = shown.map(({ id }) => id).sort();
    return `// Written by \`pnpm world:pictures\`. Change the situations instead.
${ids.map((id) => `import ${nameOf(id)} from '../../assets/${folder}/${id}.webp';`).join('\n')}

/** ${about} */
export const ${name}: Readonly<Partial<Record<string, number>>> = {
${ids.map((id) => `  '${id}': ${nameOf(id)},`).join('\n')}
};
`;
  };
  return [
    { file: takenFile, text: `${JSON.stringify(prints, null, 2)}\n` },
    {
      file: mapFile,
      text: map(
        situations,
        'situations',
        'The picture of each situation, by its ID (SWR-APP-389, SWR-APP-391).',
        'situationPictures',
      ),
    },
    {
      file: worldsFile,
      text: map(
        faces,
        'worlds',
        'The larger picture of each situation that stands for an exercise, by its ID.',
        'worldPictures',
      ),
    },
  ];
}
