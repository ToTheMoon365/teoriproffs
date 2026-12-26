// How much two folders of pictures differ, point by point, so that a change
// that should not be seen can be shown not to be.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { Page } from './chrome.ts';

export interface Difference {
  readonly name: string;
  /** How many of the points differ so much that one sees it, in per cent. */
  readonly share: number;
}

/** Runs in a page: compares two pictures and draws where they differ, white where it is most. */
async function difference(page: Page, before: string, after: string) {
  const [one, other] = [before, after].map(
    (file) => `data:image/png;base64,${readFileSync(file).toString('base64')}`,
  );
  return (await page.run(`(async () => {
    const pointsOf = async (address) => {
      const image = new Image();
      image.src = address;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const pen = canvas.getContext('2d', { willReadFrequently: true });
      pen.drawImage(image, 0, 0);
      return { canvas, pen, points: pen.getImageData(0, 0, image.width, image.height) };
    };
    const [one, other] = [await pointsOf('${one ?? ''}'), await pointsOf('${other ?? ''}')];
    if (one.points.data.length !== other.points.data.length) return { share: 100, picture: '' };
    const drawn = one.pen.createImageData(one.points);
    let clear = 0;
    for (let at = 0; at < drawn.data.length; at += 4) {
      const most = Math.max(
        ...[0, 1, 2].map((part) => Math.abs(one.points.data[at + part] - other.points.data[at + part])),
      );
      if (most > 16) clear += 1;
      const grey = Math.min(255, most * 6);
      drawn.data.set([grey, grey, grey, 255], at);
    }
    one.pen.putImageData(drawn, 0, 0);
    return { share: (400 * clear) / drawn.data.length, picture: one.canvas.toDataURL('image/png') };
  })()`)) as { share: number; picture: string };
}

/** Compares the pictures that both folders have, and saves where they differ when a folder for that is named. */
export async function compare(
  before: string,
  after: string,
  into: string | undefined,
): Promise<Difference[]> {
  const names = readdirSync(before).filter(
    (name) => name.endsWith('.png') && existsSync(path.join(after, name)),
  );
  if (into !== undefined) mkdirSync(into, { recursive: true });
  const page = await Page.open('about:blank');
  const found: Difference[] = [];
  for (const name of names) {
    const { share, picture } = await difference(
      page,
      path.join(before, name),
      path.join(after, name),
    );
    found.push({ name, share });
    if (into !== undefined && picture !== '') {
      writeFileSync(path.join(into, name), Buffer.from(picture.split(',')[1] ?? '', 'base64'));
    }
  }
  await page.close();
  return found;
}
