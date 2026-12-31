// The road signs of car B as finished pictures (WP-258): a large one for the
// stage of Vägmärken (S18), and a small one for everywhere else. A sign is a
// plate in the light of day, as on the road: a little lighter at its upper
// edge than at its lower, and as thick as a sheet of metal. A phone draws
// an official SVG on the thread that also moves the page, and so a sign that
// comes in would halt whatever moves. It reads a finished picture in the
// background instead (apps/learner/src/signs/face.ts).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import type { ContentRelease } from '@teoriproffs/content-schema';

import { aspectRatioOf, frameCorner } from '../../apps/learner/src/content/images.ts';
import { printOf } from '../../apps/learner/src/signs/print.ts';
import { plateOf } from '../../apps/learner/src/signs/stage/standing.ts';
import { readDevelopmentRelease } from '../content/development.ts';
import { previewReleaseFile } from '../content/preview.ts';

const learner = path.join(import.meta.dirname, '../../apps/learner');

/** The folder of each size, with a picture for each sign that is named after its ID. */
const folders = {
  large: path.join(learner, 'assets/signs/large'),
  small: path.join(learner, 'assets/signs/small'),
} as const;
type Size = keyof typeof folders;
export const sizes: readonly Size[] = ['large', 'small'];

/** The file that gives the app the pictures of a sign, with the print of the SVG that they were drawn from. */
export const mapFile = path.join(learner, 'src/signs/faces.ts');
const imagesFile = path.join(learner, 'src/dev/preview-images.json');

/** How many points a dp of the stage has, for a large phone with a sharp screen, and the most that a large picture is wide or high. */
const points = 2.6;
const mostLarge = 800;
/** How wide or high a small picture is. */
const smallSide = 180;
/** The share of its shorter side that a sign without a frame rounds its corners with, and the air round every picture, so that its edges stay soft as it turns. */
const corner = 0.05;
export const air = 0.01;

type Sign = ContentRelease['roadSigns'][number];

/** What a picture of a sign needs. */
export interface Face {
  id: string;
  size: Size;
  svg: string;
  /** The size of the sign in points, how wide the air round it is, and how round its corners are. */
  width: number;
  height: number;
  air: number;
  corner: number;
  /** Whether it is a plate on a post, and not paint on the road or a police officer. */
  plate: boolean;
}

/** The pictures of every road sign of car B, also of those that still wait for their check (preview.ts). */
export function facesOfCarB(): readonly Face[] {
  const signs: readonly Sign[] = readDevelopmentRelease(previewReleaseFile)?.roadSigns ?? [];
  const { images } = JSON.parse(readFileSync(imagesFile, 'utf8')) as {
    images: Readonly<Record<string, string>>;
  };
  return signs.flatMap((sign): Face[] => {
    const svg = images[sign.image];
    if (svg === undefined) return [];
    const aspect = aspectRatioOf(svg);
    const plate = plateOf(sign, aspect);
    return sizes.map((size) => {
      const longest =
        size === 'small'
          ? smallSide
          : Math.min(mostLarge, points * Math.max(plate.width, plate.height));
      const width = Math.round(aspect > 1 ? longest : longest * aspect);
      const height = Math.round(aspect > 1 ? longest / aspect : longest);
      return {
        id: sign.id,
        size,
        svg,
        width,
        height,
        air: Math.max(1, Math.round(air * longest)),
        corner: (frameCorner(svg) ?? corner) * Math.min(width, height),
        plate: plate.kind === 'post',
      };
    });
  });
}

export const fileOf = ({ id, size }: Pick<Face, 'id' | 'size'>): string =>
  path.join(folders[size], `${id}.webp`);

/** The IDs of the pictures in the folder of a size. */
export function drawnIn(size: Size): string[] {
  if (!existsSync(folders[size])) return [];
  return readdirSync(folders[size]).map((name) => path.basename(name, '.webp'));
}

/** The file that gives the app its pictures. */
export function mapOf(all: readonly Face[]): string {
  const svgs = new Map(all.map(({ id, svg }) => [id, svg]));
  const ids = [...svgs.keys()].sort();
  const nameOf = (id: string, size: Size) =>
    `${id.replaceAll(/-(.)/g, (_, letter: string) => letter.toUpperCase())}${size === 'large' ? 'Large' : 'Small'}`;
  const imports = ids.flatMap((id) =>
    sizes.map((size) => `import ${nameOf(id, size)} from '../../assets/signs/${size}/${id}.webp';`),
  );
  const entries = ids.map(
    (id) =>
      `  '${id}': [${String(printOf(svgs.get(id) ?? ''))}, ${nameOf(id, 'large')}, ${nameOf(id, 'small')}],`,
  );
  return `// Written by \`pnpm signs:pictures\`. Change the signs of the content instead.
${imports.join('\n')}

/** The finished pictures of each road sign, by its ID: the print of the SVG that they were drawn from, the large one and the small one. */
export const drawnFaces: Readonly<
  Partial<Record<string, readonly [print: number, large: number, small: number]>>
> = {
${entries.join('\n')}
};
`;
}

/** The print of the SVG that the pictures of each sign were drawn from. */
export function drawnFrom(): ReadonlyMap<string, number> {
  if (!existsSync(mapFile)) return new Map();
  const lines = readFileSync(mapFile, 'utf8').matchAll(/^ {2}'([^']+)': \[(\d+),/gmu);
  return new Map([...lines].map(([, id = '', print]) => [id, Number(print)]));
}
