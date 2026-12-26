// Renders a shot of the promo film from the app's own 3D world, which the development server gives.
// film.mjs calls it for all of the film. By itself:
//   node render.mjs <shot> still <seconds,seconds,…> [scale]     pictures in out/<shot>-<seconds>.png
//   node render.mjs <shot> film [from] [to]                      out/<shot>[-<from>].mp4, 60 pictures a second
// These variables change it: PORT is the port of the development server, RATE the pictures a second, SCALE their
// size, MANY how many moments make one picture, QUICK what stands before the name of the file, and ASK something
// to work out in the page after each still, such as ASK='studio.J.car(studio.t).s'.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { Page } from '../tools/world/chrome.ts';
import { World } from '../tools/world/world.ts';
import { findFfmpeg, font, here, root } from './paths.mjs';
import { shots } from './shots.mjs';
const [name, mode, first, second] = process.argv.slice(2);
const shot = shots[name];
const rate = Number(process.env.RATE ?? 60);
const scale = mode === 'still' ? Number(second ?? 1.5) : Number(process.env.SCALE ?? 3);
mkdirSync(`${here}out`, { recursive: true });
const read = (file) => readFileSync(here + file, 'utf8');
const open = Page.open;
let page;
Page.open = async (url, screen) =>
  (page = await open.call(Page, url, {
    ...screen,
    width: 360,
    height: 640,
    scale,
    before: read('studio.js') + screen.before,
  }));
const world = await World.open(
  { number: 0, scene: shot.scene },
  { port: Number(process.env.PORT ?? 8081), scale, slow: 1, still: false, free: true },
);
// The browser is closed also when something goes wrong.
try {
  const face = readFileSync(font).toString('base64');
  await page.run(
    `(async () => { const face = new FontFace('Readex Pro', 'url(data:font/ttf;base64,${face})', { weight: '700' }); document.fonts.add(await face.load()); studio.install(); })()`,
  );
  await page.until('studio.stage !== null', 5000);
  // The logo and the wave of the brand, from the code of the app.
  const app = `${root}apps/learner/src/`;
  const code = (file) =>
    stripTypeScriptTypes(readFileSync(app + file, 'utf8'))
      .replace(/^export /gm, '')
      .replace(/^import .*$/gm, '');
  await page.run(`studio.brand = (() => {
${code('design/logo.ts')}
${code('launch/launchMotion.ts')}
${code('design/contours.ts')}
const inks = { teori: ['#0f2340', '#10b07c'], proffs: ['#10b07c', '#8fe0c3'] };
const letter = (at, { word, outline, strokes }, index) => {
  const [ink, wet] = inks[word], all = strokes.reduce((sum, { length }) => sum + length, 0);
  if (paintedAt(at, index) >= 1) return '<path d="' + outline + '" fill="' + ink + '" fill-rule="evenodd"/>';
  let before = 0;
  const painted = strokes.map(({ d, width, length }) => {
    const way = { index, before, length, all, width };
    before += length;
    return [true, false].map((isWet) => { const on = brushAt(at, way, isWet); return on <= 0 ? '' : '<path d="' + d + '" fill="none" stroke="' + (isWet ? wet : ink) + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="' + length + ' ' + 2 * length + '" stroke-dashoffset="' + (length - on) + '"/>'; }).join('');
  }).join('');
  return '<clipPath id="l' + index + '"><path d="' + outline + '" clip-rule="evenodd"/></clipPath><g clip-path="url(#l' + index + ')">' + painted + '</g>';
};
return {
  contours,
  wave: 'M0 0 H390 V226 C352 248 318 210 264 210 C196 210 166 298 96 298 C52 298 22 274 0 258 Z',
  draw: (at) => '<svg viewBox="-4 -4 599.92 410.25"><path fill="#10b07c" d="' + roadUpTo(roadAt(at)) + '"/><path fill="#fff" d="' + laneUpTo(roadAt(at), linesAheadAt(at)) + '"/><path fill="#0f2340" d="' + checkUpTo(wingAt(at), roadAt(at)) + '"/><path fill="#0f2340" d="' + rightEdgeUpTo(rightEdgeAt(at)) + '"/>' + logoLetters.map((each, index) => letter(at, each, index)).join('') + '</svg>',
};
})(); 0`);
  if (shot.journey) {
    // The long way of the film: the roundabout, the people of the app, the signs and the moose.
    const plain = (file) =>
      stripTypeScriptTypes(readFileSync(file, 'utf8'))
        .replace(/^import [^;]*;$/gm, '')
        .replace(/^export /gm, '');
    const signs = Object.fromEntries(
      Object.entries({
        B1: 'b1-1',
        B3: 'b3-1',
        D3: 'd3-1',
        X1: 'x1',
        A19: 'a19-1',
        E1: 'e1-1',
      }).map(([code, name]) => [
        code,
        readFileSync(`${root}content/se-b/media/sign-${name}.svg`, 'utf8'),
      ]),
    );
    await page.run(read('journey-world.js'));
    await page.run(read('roundabout.js'));
    await page.run(`studio.J.people = ({ THREE, throwsShadow, drawing, Pile, looks, solidMesh }) => { ${plain(app + 'simulator/world/people.ts')}
return (colours) => { for (const [name, colour] of Object.entries(colours)) own[name] = { ...own[name], colour }; return person; }; };
studio.J.signPictures = ${JSON.stringify(signs)};
studio.J.mooseFile = '${readFileSync(`${here}moose/moose.bin`).toString('base64')}'; 0`);
    await page.run(read('journey.js'));
  }
  await page.run(read('shots.mjs').replace('export const shots =', 'studio.shots ='));
  const begins = mode === 'still' ? Number(first.split(',')[0]) : Number(first ?? shot.from ?? 0);
  await page.run(
    `studio.ratio = ${scale}; studio.begins = ${begins}; studio.begin(${JSON.stringify(name)})`,
  );
  const [from, to] = [shot.from ?? 0, shot.to];
  /** Lets everything move on to a time without a picture. */
  const go = async (since, until) => {
    // Everything in the journey goes by the time alone.
    if (shot.free) return;
    for (let t = since; t < until - 1 / 60; t += 1 / 30) await page.run(`studio.go(${t})`);
  };
  if (mode === 'still') {
    let done = from;
    for (const at of first.split(',').map(Number)) {
      await go(done, at);
      done = at;
      await page.run(`studio.picture(${at}, 1 / 60)`);
      await page.run('studio.shown()');
      await world.picture(`${here}out/${name}-${at.toFixed(2)}.png`);
      if (process.env.ASK) console.log(at, await page.run(process.env.ASK));
    }
  } else {
    const [begin, end] = [Number(first ?? from), Number(second ?? to)];
    await go(from, begin);
    const file = `out/${process.env.QUICK ?? ''}${name}${first === undefined ? '' : `-${begin}`}.mp4`;
    const encoder = spawn(
      findFfmpeg(),
      `-y -loglevel error -f image2pipe -framerate ${rate} -c:v mjpeg -i - -vf scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv -c:v libx264 -preset veryfast -crf 12 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -r ${rate} ${file}`.split(
        ' ',
      ),
      { stdio: ['pipe', 'inherit', 'inherit'], cwd: here },
    );
    const count = Math.round((end - begin) * rate);
    const started = performance.now();
    for (let i = 0; i < count; i += 1) {
      await page.run(
        `studio.picture(${begin + i / rate}, 1 / 60${process.env.MANY ? `, ${process.env.MANY}` : ''})`,
      );
      await page.run('studio.shown()');
      const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 96 });
      if (!encoder.stdin.write(Buffer.from(data, 'base64'))) {
        await new Promise((next) => encoder.stdin.once('drain', next));
      }
    }
    encoder.stdin.end();
    await new Promise((next) => encoder.once('close', next));
    console.log(
      `${file}: ${count} pictures, ${Math.round((performance.now() - started) / count)} ms each`,
    );
  }
  if (world.faults.length > 0) console.log([...new Set(world.faults)].slice(0, 6).join('\n'));
} finally {
  await world.close();
}
