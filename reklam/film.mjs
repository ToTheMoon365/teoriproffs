// Makes the promo film of the simulator. The app's development server must run: see README.md.
//   node reklam/film.mjs                         films all of it, makes the music and joins them
//   node reklam/film.mjs part tour:14-18 …       films some parts again, and joins them with the rest
//   node reklam/film.mjs join                    only makes the music, and joins
//   node reklam/film.mjs look tour 12,14.5,26.3  pictures at these times, on one sheet
//   node reklam/film.mjs flow tour 10-38         a small quick film of a stretch, on one sheet
//   node reklam/film.mjs page                    the copy of the film for the page, and its cover
// What comes out lies in reklam/out, which git ignores.
import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { findFfmpeg, here } from './paths.mjs';

/** The parts that are filmed by themselves. The fade into the phone needs its part whole. */
const parts = [
  ['hook', 0, 3],
  ['hook', 3, 6],
  ['tour', 6, 10],
  ['tour', 10, 14],
  ['tour', 14, 18],
  ['tour', 18, 22],
  ['tour', 22, 26],
  ['tour', 26, 30],
  ['tour', 30, 34],
  ['tour', 34, 38],
  ['phone', 38, 42],
  ['phone', 42, 46],
];
const master = 'out/simulator.mp4';
const colours =
  '-pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv'.split(
    ' ',
  );

const run = (command, args, env = {}) =>
  new Promise((done, fail) => {
    const child = spawn(command, args, {
      cwd: here,
      stdio: 'inherit',
      env: { ...process.env, NODE_NO_WARNINGS: '1', ...env },
    });
    child.once('error', fail);
    child.once('close', (code) =>
      code === 0 ? done() : fail(new Error(`${args.join(' ')} ended with ${code}`)),
    );
  });
const node = (args, env) => run(process.execPath, args.map(String), env);
const ffmpeg = (...args) =>
  run(findFfmpeg(), ['-y', '-loglevel', 'error', ...args.flat(Infinity).map(String)]);
/** Four at a time, which one graphics card can take. */
const four = async (jobs) => {
  const left = [...jobs];
  const work = async () => {
    for (let job = left.shift(); job; job = left.shift()) await job();
  };
  await Promise.all(Array.from({ length: 4 }, work));
};
const film = (some) =>
  four(
    some.map(
      ([shot, from, to]) =>
        () =>
          node(['render.mjs', shot, 'film', from, to]),
    ),
  );
const join = async () => {
  await node(['music.mjs']);
  writeFileSync(
    `${here}out/parts.txt`,
    parts.map(([shot, from]) => `file '${shot}-${from}.mp4'\n`).join(''),
  );
  await ffmpeg(
    [
      '-f',
      'concat',
      '-safe',
      0,
      '-i',
      'out/parts.txt',
      '-i',
      'out/music.wav',
      '-map',
      '0:v',
      '-map',
      '1:a',
    ],
    [
      '-c:v',
      'libx264',
      '-preset',
      'slow',
      '-crf',
      19,
      '-maxrate',
      '9M',
      '-bufsize',
      '18M',
      colours,
    ],
    ['-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', master],
  );
  console.log(`reklam/${master}`);
};
const sheet = async (from, to, columns, count, width) =>
  ffmpeg(
    from,
    '-vf',
    `scale=${width}:-2:flags=area,tile=${columns}x${Math.ceil(count / columns)}:padding=3:color=white`,
    '-frames:v',
    1,
    to,
  );
const stretch = (text) => text.split('-').map(Number);

mkdirSync(`${here}out`, { recursive: true });
const [what, ...more] = process.argv.slice(2);
if (what === undefined) {
  await film(parts);
  await join();
} else if (what === 'part') {
  await film(more.map((each) => [each.split(':')[0], ...stretch(each.split(':')[1])]));
  await join();
} else if (what === 'join') await join();
else if (what === 'look') {
  const [shot, list, scale = '1.5'] = more;
  const times = list.split(',').map(Number);
  const each = Math.ceil(times.length / 4);
  await four(
    [0, 1, 2, 3]
      .map((k) => times.slice(k * each, (k + 1) * each))
      .filter(({ length }) => length > 0)
      .map((some) => () => node(['render.mjs', shot, 'still', some.join(','), scale])),
  );
  rmSync(`${here}out/sheet`, { recursive: true, force: true });
  mkdirSync(`${here}out/sheet`);
  times.forEach((t, k) =>
    cpSync(
      `${here}out/${shot}-${t.toFixed(2)}.png`,
      `${here}out/sheet/${String(k).padStart(3, '0')}.png`,
    ),
  );
  await sheet(
    ['-framerate', 1, '-i', 'out/sheet/%03d.png'],
    'out/look.png',
    Math.min(8, times.length),
    times.length,
    250,
  );
  console.log('reklam/out/look.png');
} else if (what === 'flow') {
  const [shot, range] = more;
  const [from, to] = stretch(range);
  const each = Math.ceil((to - from) / 4);
  const some = [0, 1, 2, 3]
    .map((k) => [from + k * each, Math.min(to, from + (k + 1) * each)])
    .filter(([a, b]) => a < b);
  await four(
    some.map(
      ([a, b]) =>
        () =>
          node(['render.mjs', shot, 'film', a, b], {
            QUICK: 'quick-',
            RATE: '10',
            SCALE: '1',
            MANY: '3',
          }),
    ),
  );
  writeFileSync(
    `${here}out/quick.txt`,
    some.map(([a]) => `file 'quick-${shot}-${a}.mp4'\n`).join(''),
  );
  await sheet(
    ['-f', 'concat', '-safe', 0, '-i', 'out/quick.txt'],
    'out/flow.png',
    20,
    (to - from) * 10,
    100,
  );
  console.log('reklam/out/flow.png');
} else if (what === 'page') {
  await four([
    () =>
      ffmpeg(
        [
          '-i',
          master,
          '-c:v',
          'libx264',
          '-preset',
          'slower',
          '-crf',
          25,
          '-maxrate',
          '4M',
          '-bufsize',
          '10M',
          colours,
        ],
        [
          '-c:a',
          'aac',
          '-b:a',
          '160k',
          '-movflags',
          '+faststart',
          'page/teoriproffs-simulator.mp4',
        ],
      ),
    () => ffmpeg('-ss', 35.95, '-i', master, '-frames:v', 1, '-q:v', 3, 'page/cover.jpg'),
  ]);
  console.log('reklam/page');
} else throw new Error(`What is "${what}"? See the top of film.mjs.`);
