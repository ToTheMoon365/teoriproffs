// Builds the page of the sketch "Övningskörning" with the real 3D world of the
// app in it: node docs/06-ux/mockups/src/driving/build.mjs <folder> [--watch]
// It bundles scene.ts with esbuild, which the workspace already has, and copies
// the page and what it shows. The folder is no part of the repository.
import { cp, mkdir, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../../..');
const [to, watch] = process.argv.slice(2);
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
  entryPoints: [join(here, 'scene.ts')],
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
if (watch === '--watch') await (await esbuild.context(options)).watch();
else await esbuild.build(options);
