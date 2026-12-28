// Small worlds in other light and weather than the tool of the app takes them: node worlds.ts <out>
import { writeFileSync, mkdirSync } from 'node:fs';
import { setTimeout as pause } from 'node:timers/promises';
import { World, driveIn } from './world2.ts';
import { pictured } from '../../../../../../tools/pictures/moments.ts';
const [out] = process.argv.slice(2) as string[];
mkdirSync(out!, { recursive: true });
const wanted = [
  { name: 'night-meet', event: 'leftMeets', number: 1, light: 'night', weather: 'dry', look: 12 },
  { name: 'night-deer', event: 'deer', number: 1, light: 'night', weather: 'dry', look: 12 },
  { name: 'dusk-deer', event: 'deer', number: 1, light: 'dusk', weather: 'dry', look: 12 },
  { name: 'snow-bend', event: 'bend', number: 1, light: 'day', weather: 'snow', look: 7 },
  { name: 'snow-tractor', event: 'tractor', number: 1, light: 'day', weather: 'snow', look: 7 },
];
let world: World | undefined;
for (const { name, event, number, light, weather, look } of wanted) {
  try {
    const place = { kind: 'countryRoad' } as const;
    const drive = driveIn({ task: 'road', place, event } as never, number);
    const scene = { place, roadUsers: [], light, weather };
    const situation = { number: 0, scene, right: [], wrong: [], drive } as never;
    if (world === undefined) world = await World.open(situation, { port: 8081, scale: 1, slow: 1, still: true } as never);
    else await world.become(situation);
    const { at, ...shows } = pictured(drive as never) as any;
    if (at !== undefined) await world.drivesTo(at);
    await pause(300);
    const address = await (world as any).page.run(`window.islands.island(${JSON.stringify({ look, ...shows })})`);
    writeFileSync(`${out}/${name}.webp`, Buffer.from(String(address).split(',')[1] ?? '', 'base64'));
    console.log(name, at);
  } catch (error) { console.log(name, 'FEL', String(error).slice(0, 300)); }
}
await world?.close();
console.log([...new Set(world?.faults ?? [])].join('\n').slice(0, 500));
process.exit();
