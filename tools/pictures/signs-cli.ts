// Draws the road signs of car B as finished pictures (signs.ts), with the
// browser that also takes the pictures of the situations.
/// <reference lib="dom" />
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { printOf } from '../../apps/learner/src/signs/print.ts';
import { Page } from '../world/chrome.ts';

import {
  drawnFrom,
  drawnIn,
  facesOfCarB,
  fileOf,
  mapFile,
  mapOf,
  sizes,
  type Face,
} from './signs.ts';

const help = `pnpm signs:pictures

  Draws the pictures of each road sign that is new or that changed.

  --all   Draws all of them again.`;

const { values } = parseArgs({
  options: { all: { type: 'boolean', default: false }, help: { type: 'boolean', default: false } },
});

/** Draws a sign in the browser, with the corners of its own frame, as a WebP. */
const draw = async ({ svg, width, height, air, corner, plate }: Face): Promise<string> => {
  const picture = new Image();
  const sized = svg.replace(/<svg/u, `<svg width="${String(width)}" height="${String(height)}"`);
  picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sized)}`;
  await picture.decode();
  const sheet = (): [HTMLCanvasElement, CanvasRenderingContext2D] => {
    const canvas = document.createElement('canvas');
    canvas.width = width + 2 * air;
    canvas.height = height + 2 * air;
    const pen = canvas.getContext('2d');
    if (pen === null) throw new Error('The browser gives no canvas.');
    return [canvas, pen];
  };
  const [canvas, pen] = sheet();
  pen.save();
  pen.beginPath();
  pen.roundRect(air, air, width, height, corner);
  pen.clip();
  pen.drawImage(picture, air, air, width, height);
  pen.restore();
  if (plate) {
    const [edge, under] = sheet();
    under.drawImage(canvas, 0, 0);
    under.globalCompositeOperation = 'source-in';
    under.fillStyle = '#6f7a88';
    under.fillRect(0, 0, edge.width, edge.height);
    const light = pen.createLinearGradient(air, air, air + 0.3 * width, air + height);
    light.addColorStop(0, 'rgba(255, 255, 255, 0.17)');
    light.addColorStop(0.5, 'rgba(255, 255, 255, 0.02)');
    light.addColorStop(1, 'rgba(12, 22, 44, 0.09)');
    pen.globalCompositeOperation = 'source-atop';
    pen.fillStyle = light;
    pen.fillRect(0, 0, canvas.width, canvas.height);
    // The edge of the plate shows under it, within the air of the picture.
    pen.globalCompositeOperation = 'destination-over';
    for (let down = 1; down <= air; down += 1) pen.drawImage(edge, 0, down);
  }
  // Without loss, the pictures of all signs would be twice as heavy, and nobody would see it.
  return canvas.toDataURL('image/webp', 0.95);
};

async function main(): Promise<void> {
  if (values.help) {
    console.log(help);
    return;
  }
  const all = facesOfCarB();
  const ids = new Set(all.map(({ id }) => id));
  const before = drawnFrom();
  const there = Object.fromEntries(sizes.map((size) => [size, new Set(drawnIn(size))]));
  const wanted = all.filter(
    ({ id, size, svg }) =>
      values.all || there[size]?.has(id) !== true || before.get(id) !== printOf(svg),
  );
  for (const size of sizes) {
    mkdirSync(path.dirname(fileOf({ id: '', size })), { recursive: true });
    for (const id of there[size] ?? []) if (!ids.has(id)) rmSync(fileOf({ id, size }));
  }
  if (wanted.length > 0) {
    const page = await Page.open('about:blank');
    const drawn: [string, Buffer][] = [];
    for (const face of wanted) {
      const address = await page.run(`(${draw.toString()})(${JSON.stringify(face)})`);
      drawn.push([fileOf(face), Buffer.from(String(address).split(',')[1] ?? '', 'base64')]);
    }
    await page.close();
    // All at once, so that an app that runs from this folder takes them in one step.
    for (const [file, bytes] of drawn) writeFileSync(file, bytes);
  }
  writeFileSync(mapFile, mapOf(all));
  console.log(`${String(wanted.length)} pictures drawn of ${String(ids.size)} signs`);
}

await main();
