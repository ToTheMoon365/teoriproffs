// Builds the page of the sketch "Övningskörning" with the real 3D world of the
// app in it: node docs/06-ux/mockups/src/driving/build.mjs <folder> [--face] [--serve <port>] [--watch]
// It bundles page.ts and scene.ts with esbuild, which the workspace already has,
// and copies the page and what it shows. The folder is no part of the repository.
//
// --face fetches what finds the learner's face, so that one can drive with one's
// own head before the camera: MediaPipe's Face Landmarker of Google, under
// Apache 2.0, in a version of its own. Without it the page has only buttons.
// --serve shows the page at http://localhost:<port>, where a browser lets a page
// use the camera.
import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../../..');
const [to, ...flags] = process.argv.slice(2);
if (to === undefined) throw new Error('Say which folder the page goes to.');

const stores = await readdir(join(root, 'node_modules/.pnpm'));
const store = stores.filter((name) => name.startsWith('esbuild@')).sort().at(-1);
const esbuild = createRequire(pathToFileURL(join(root, 'node_modules/.pnpm', store, 'node_modules/')))('esbuild');

await mkdir(to, { recursive: true });
const copies = async () => {
  for (const name of await readdir(here)) {
    if (/\.(html|css|js)$/.test(name) || name === 'media') await cp(join(here, name), join(to, name), { recursive: true });
  }
};
const options = {
  entryPoints: [join(here, 'scene.ts'), join(here, 'page.ts')],
  splitting: true,
  chunkNames: 'shared',
  outdir: to,
  bundle: true,
  format: 'esm',
  minify: true,
  target: 'es2022',
  loader: { '.bin': 'file', '.webp': 'file', '.ttf': 'file', '.png': 'file' },
  assetNames: 'world/[name]',
  define: { __DEV__: 'false', 'process.env.NODE_ENV': '"production"' },
  nodePaths: [join(root, 'apps/learner/node_modules'), join(root, 'node_modules')],
  logLevel: 'info',
  plugins: [{ name: 'copies', setup: (build) => { build.onEnd(copies); } }],
};
if (flags.includes('--watch')) await (await esbuild.context(options)).watch();
else await esbuild.build(options);

const library = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0';
/** Where each file of the face comes from, and the SHA-256 that it must have. */
const face = {
  'vision_bundle.mjs': [
    `${library}/vision_bundle.mjs`,
    '17897aaa970254b67480e15e574a07eefff881b837e64e686e0b09ccd1db80e6',
  ],
  'vision_wasm_internal.js': [
    `${library}/wasm/vision_wasm_internal.js`,
    '6923fb81cd329cc178bf6431810b075a5318ed82d4727ed0c14b99b4657159bb',
  ],
  'vision_wasm_internal.wasm': [
    `${library}/wasm/vision_wasm_internal.wasm`,
    'f576c8eb51efd419e700b13c5802cfb9df1d150e1ada442a73eb1194bb2683e3',
  ],
  'face_landmarker.task': [
    'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
    '64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff',
  ],
};
const isRight = (bytes, sum) => createHash('sha256').update(bytes).digest('hex') === sum;
if (flags.includes('--face')) {
  await mkdir(join(to, 'face'), { recursive: true });
  for (const [name, [from, sum]] of Object.entries(face)) {
    const file = join(to, 'face', name);
    const kept = await readFile(file).catch(() => undefined);
    if (kept !== undefined && isRight(kept, sum)) continue;
    const bytes = Buffer.from(await (await fetch(from)).arrayBuffer());
    if (!isRight(bytes, sum)) throw new Error(`${name} is not the file that this page was made with.`);
    await writeFile(file, bytes);
  }
}

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.wasm': 'application/wasm',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
};
if (flags.includes('--serve')) {
  const port = Number(flags[flags.indexOf('--serve') + 1] ?? 8091);
  // Only this computer reaches it.
  createServer(async (request, response) => {
    const asked = decodeURIComponent(new URL(request.url ?? '/', 'http://x').pathname);
    const name = normalize(asked).replace(/^([\\/]|\.\.)+/, '') || 'index.html';
    try {
      const bytes = await readFile(join(to, name));
      response.writeHead(200, {
        'content-type': types[extname(name)] ?? 'application/octet-stream',
        'cache-control': 'no-cache',
      });
      response.end(bytes);
    } catch {
      response.writeHead(404).end();
    }
  }).listen(port, '127.0.0.1', () => {
    console.log(`http://localhost:${String(port)}`);
  });
}
