// The app's own film of an introduction, picture by picture: node film.ts <introduction> <kind> <out> <fps> [last second]
import { mkdirSync, writeFileSync } from 'node:fs';
import { World } from './world2.ts';
import { lastsOf } from '../../../../../../apps/learner/src/simulator/introduction.ts';
import { stepsOf } from '../../../../../../packages/simulator/src/index.ts';
import words from '../../../../../../apps/learner/src/i18n/texts/sv.json' with { type: 'json' };
const [shows, kind, out, fps, until = '99'] = process.argv.slice(2) as string[];
mkdirSync(out!, { recursive: true });
const place = kind === 'ring' ? { kind: 'roundabout', turned: 0 } : { kind };
const scene = { place, roadUsers: [], light: 'day', weather: 'dry' };
const s = (words as any).simulator;
const said = stepsOf(shows as never).map((id: string) => ({ id, ...s.introduction[shows!].steps[id] }));
const marks = { ...s.introduction.marks, ...s.signs, first: s.marks.first, cyclist: s.names.bike };
const lasts = lastsOf(shows as never, said, 1);
const film = { shows, lasts, jumps: 0, step: 0, plays: true, marks };
const drive = { run: 1, film, list: false, sounds: false };
const world = await World.open({ number: 0, scene, right: [], wrong: [], drive } as never, { port: 8081, scale: 2, still: false } as never);
const page = (world as any).page;
await page.run('new Promise((done) => setTimeout(done, 1800))');
await page.run('window.hold()');
await world.tell({ drive: { ...drive, run: 2 } } as never);
for (let i = 0; i < 8; i++) await page.run('window.step(1)');
const each = 1000 / Number(fps);
const steps: { at: number; step: number }[] = [];
let [n, over, last] = [0, 0, -1];
const [from, to] = (process.env.PART ?? '0-999999').split('-').map(Number) as [number, number];
const began = Date.now();
while (n / Number(fps) < Number(until) && over < 0.6) {
  await page.run(`window.step(${String(each)})`);
  const state = (await page.run(`(() => { const last = (window.states ?? []).findLast(({ actionId }) => actionId === 'onDrive'); return JSON.stringify(last ?? null); })()`)) as string;
  const { step, over: ended } = /"film":\{[^}]*"step":(\d+)[^}]*"over":(true|false)/.exec(state.replaceAll('\\"', '"'))?.slice(1).reduce<any>((all, it, i) => ({ ...all, [i === 0 ? 'step' : 'over']: i === 0 ? Number(it) : it === 'true' }), {}) ?? {};
  if (step !== undefined && step !== last) { steps.push({ at: n / Number(fps), step }); last = step; }
  if (ended) over += 1 / Number(fps);
  n += 1;
  if (n > to) break;
  if (n > from) {
    const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 93 });
    writeFileSync(`${out}/${String(n).padStart(4, '0')}.jpg`, Buffer.from(data, 'base64'));
  }
}
if (to > 99999) writeFileSync(`${out}/steps.json`, JSON.stringify({ fps: Number(fps), frames: n, lasts, steps, said }, null, 1));
console.log(JSON.stringify({ frames: n, lasts, steps, took: (Date.now() - began) / 1000 }));
await world.close();
console.log([...new Set(world.faults)].join('\n').slice(0, 900));
process.exit();
