import type { QuestionMedia } from '@teoriproffs/content-schema';
import type { StoredQuestion } from '@teoriproffs/local-store';

import { exampleAspect, examplePictures } from './examplePictures';

export type ImageMedia = Extract<QuestionMedia, { type: 'image' }>;

/** The SVG text of each image of a release, by its path in the package folder, such as `media/sign-z1.svg`. */
export type ReleaseImages = Readonly<Record<string, string>>;

/** A file that `pnpm content:dev-release` writes next to a release (ADR-011). */
interface ImagesFile {
  package: string;
  images: Record<string, string>;
}

/**
 * The images of the releases that this build carries, by package ID
 * (ADR-011). In the pilot, every image is an SVG, which the app draws from
 * its text. As with the releases themselves (`bundledReleases`), a
 * production build carries none yet, and the development build carries the
 * images of the preview of the car B drafts and of the test package. Metro
 * removes the branch from a production build.
 */
export function bundledImages(): Readonly<Record<string, ReleaseImages>> {
  if (__DEV__) {
    /* eslint-disable @typescript-eslint/no-require-imports -- an import would put the images into every build, while Metro drops a require in a __DEV__ branch from a production build */
    const files = [
      require('../dev/preview-images.json'),
      require('../dev/test-images.json'),
    ] as ImagesFile[];
    /* eslint-enable @typescript-eslint/no-require-imports */
    return Object.fromEntries(files.map((file) => [file.package, file.images]));
  }
  return {};
}

/** The SVG text of an image of a package, or undefined when the build does not carry it. */
export function imageXml(packageId: string, file: string): string | undefined {
  return bundledImages()[packageId]?.[file];
}

/** The picture of a question, its own or an example of one, or undefined when it has none yet (WP-147). */
export function pictureOf({ id, media }: StoredQuestion): ImageMedia | undefined {
  if (media?.type === 'image') return media;
  return id in examplePictures ? { type: 'image', file: id, neededToAnswer: false } : undefined;
}

/** The width divided by the height of an image of a package, or undefined when the build does not carry it. */
export function aspectOf(packageId: string, file: string): number | undefined {
  if (file in examplePictures) return exampleAspect;
  const xml = imageXml(packageId, file);
  return xml === undefined ? undefined : aspectRatioOf(xml);
}

/**
 * The width divided by the height of an SVG, from its `viewBox`, so that the
 * app gives the image the right height for the width it has. A square when
 * the SVG has no usable `viewBox`; the content build refuses such an SVG.
 */
export function aspectRatioOf(svg: string): number {
  const [width, height] = boxOf(svg);
  return width > 0 && height > 0 ? width / height : 1;
}

function boxOf(svg: string): [width: number, height: number] {
  const match =
    /<svg[^>]*\sviewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(svg);
  return [Number(match?.[1]), Number(match?.[2])];
}

/**
 * The share of its shorter side that the white frame of a plate rounds its
 * corners with. Most official pictures of a plate paint its ground with
 * straight corners under the frame, which then show outside it. Undefined for
 * every other picture.
 */
export function frameCorner(svg: string): number | undefined {
  // The ground is only straight lines, and the frame begins with one of its sides.
  const match =
    /<path d="M[\d.\s\-hvz]+"[^>]*>\s*<path d="M([\d.]+) ([\d.]+)([hv])(-?[\d.]+)c/.exec(svg);
  if (match === null) return undefined;
  const [width, height] = boxOf(svg);
  const lies = match[3] === 'h';
  const side = lies ? width : height;
  const from = Number(match[lies ? 1 : 2]);
  const line = Number(match[4]);
  const corner = (side - Math.abs(line)) / 2;
  // The frame goes round the whole picture when that side runs from corner to corner.
  const whole = Math.abs((line > 0 ? from : side - from) - corner) < 1;
  return whole ? corner / Math.min(width, height) : undefined;
}
