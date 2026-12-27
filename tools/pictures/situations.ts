// The situations whose places the app shows as pictures, and which picture
// belongs to which scene.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import type { ContentRelease } from '@teoriproffs/content-schema';

import { readDevelopmentRelease } from '../content/development.ts';
import { previewReleaseFile } from '../content/preview.ts';

const learner = path.join(import.meta.dirname, '../../apps/learner');

/** The folder with a picture for each situation, named after its ID. */
export const picturesFolder = path.join(learner, 'assets/situations');

/** What the road between the situations has: the learner's car from every side, and a cloud. */
export const roadPictures = {
  car: path.join(learner, 'assets/simulator/car-round.webp'),
  cloud: path.join(learner, 'assets/simulator/cloud.webp'),
} as const;

/** The file that gives the app the picture of a situation. */
const mapFile = path.join(learner, 'src/simulator/situationPictures.ts');

/** What each picture shows: the ID of its situation with the print of the scene that it was taken of. */
const takenFile = path.join(import.meta.dirname, 'taken.json');

export type Pictured = ContentRelease['situations'][number];

/** Every situation of car B, also those that still wait for their check (preview.ts). */
export function situationsOfCarB(): readonly Pictured[] {
  return readDevelopmentRelease(previewReleaseFile)?.situations ?? [];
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

/** The IDs of the pictures in the folder. */
export function pictures(): string[] {
  if (!existsSync(picturesFolder)) return [];
  return readdirSync(picturesFolder).map((name) => path.basename(name, '.webp'));
}

/** The print of the scene that each picture was taken of. */
export function taken(): Readonly<Record<string, string>> {
  if (!existsSync(takenFile)) return {};
  return JSON.parse(readFileSync(takenFile, 'utf8')) as Record<string, string>;
}

/** The files that say what each picture shows, and that give the app its picture. */
export function lists(situations: readonly Pictured[]): { file: string; text: string }[] {
  const prints = Object.fromEntries(situations.map((it) => [it.id, printOf(it)]));
  const nameOf = (id: string) =>
    id.replaceAll(/-(.)/g, (_, letter: string) => letter.toUpperCase());
  const ids = situations.map(({ id }) => id).sort();
  const map = `// Written by \`pnpm world:pictures\`. Change the situations instead.
${ids.map((id) => `import ${nameOf(id)} from '../../assets/situations/${id}.webp';`).join('\n')}

/** The picture of each situation, by its ID (SWR-APP-389, SWR-APP-391). */
export const situationPictures: Readonly<Partial<Record<string, number>>> = {
${ids.map((id) => `  '${id}': ${nameOf(id)},`).join('\n')}
};
`;
  return [
    { file: takenFile, text: `${JSON.stringify(prints, null, 2)}\n` },
    { file: mapFile, text: map },
  ];
}
