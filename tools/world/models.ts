// Makes the models of the world again from their source, the kit of the
// mock-ups, and puts them in the app. The kit describes every shape with
// distance functions, so there is no bought or downloaded model (ADR-013).
import { execFile } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from 'node:fs';
import { availableParallelism, tmpdir, totalmem } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const root = path.join(import.meta.dirname, '../..');
const kit = path.join(root, 'docs/06-ux/mockups/src/simulator/kit');
const assets = path.join(root, 'apps/learner/assets/simulator');

/** What makes the models, in two rounds: the second makes the simpler ones out of the first. */
const rounds: readonly (readonly (readonly [script: string, ...of: string[]])[])[] = [
  [
    ['car'],
    ['people'],
    ['bodies'],
    ['heavy', 'bus'],
    ['heavy', 'truck'],
    ['tractor'],
    ['deer'],
    ['cockpit'],
    ['driver'],
  ],
  [
    ['far', 'car'],
    ['far', 'bus'],
    ['far', 'truck'],
    ['far', 'tractor'],
    ['far', 'driver'],
  ],
];

/** One model takes about 2 GB of memory while it is made. */
const together = Math.max(1, Math.min(availableParallelism() - 1, Math.floor(totalmem() / 4e9)));

/** The file of the kit that a file of the app comes from. */
const sourceOf = (asset: string): string => (asset === 'car-seams.bin' ? 'car-seams.raw' : asset);

/** Makes every model that the app has, and gives the names of those that are new or other than before. */
export async function makeModels(say: (line: string) => void): Promise<string[]> {
  const out = mkdtempSync(path.join(tmpdir(), 'models-'));
  mkdirSync(path.join(out, 'vendor'));
  const simplifier = fileURLToPath(import.meta.resolve('meshoptimizer/simplifier'));
  copyFileSync(simplifier, path.join(out, 'vendor', 'meshopt_simplifier.js'));
  const run = promisify(execFile);
  for (const round of rounds) {
    const left = [...round];
    const work = async (): Promise<void> => {
      for (let next = left.shift(); next !== undefined; next = left.shift()) {
        const [script, ...of] = next;
        const from = performance.now();
        await run(process.execPath, [path.join(kit, `build-${script}.mjs`), ...of], {
          env: { ...process.env, OUT: out },
          maxBuffer: 1e8,
        });
        const seconds = Math.round((performance.now() - from) / 1000);
        say(`${next.join(' ')}: ${String(seconds)} s`);
      }
    };
    await Promise.all(Array.from({ length: together }, work));
  }
  // The pictures among them, such as the round car, have tools of their own.
  const models = readdirSync(assets).filter((asset) => asset.endsWith('.bin'));
  const changed = models.filter((asset) => {
    const made = path.join(out, 'models', sourceOf(asset));
    const here = path.join(assets, asset);
    if (!existsSync(made)) throw new Error(`The kit makes no ${sourceOf(asset)}`);
    if (readFileSync(made).equals(readFileSync(here))) return false;
    copyFileSync(made, here);
    return true;
  });
  rmSync(out, { recursive: true });
  return changed;
}
