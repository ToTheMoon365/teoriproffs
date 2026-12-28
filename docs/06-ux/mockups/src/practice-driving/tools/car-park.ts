// A car park as a small world, for Manövrering: the garden, the earth and the cars are the app's own, and the ground is drawn here.
import { writeFileSync } from 'node:fs';
import { setTimeout as pause } from 'node:timers/promises';
import { World } from './world2.ts';
const [out, light = 'day'] = process.argv.slice(2) as string[];
const scene = { place: { kind: 'crossing', turned: 0 }, light, weather: 'dry', roadUsers: [
  { id: 'you', kind: 'car', from: 'south', to: 'north' }, { id: 'taxi', kind: 'taxi', from: 'east', to: 'west' }, { id: 'car', kind: 'car', from: 'north', to: 'south' }] };
import { loadTestPackage } from '../../../../../../packages/test-package/src/index.ts';
const order = loadTestPackage().situations.filter((it: any) => it.task === 'order').map((it: any) => ({ place: it.place, roadUsers: it.roadUsers }));
const best = order.find(({ roadUsers }: any) => roadUsers.filter(({ kind }: any) => kind === 'car' || kind === 'taxi').length >= 2 && roadUsers.length >= 2) ?? order[0];
console.log(JSON.stringify(best).slice(0, 400));
const world = await World.open({ number: 0, scene: { ...best, light, weather: 'dry' }, right: [], wrong: [] } as never, { port: 8081, scale: 1, still: true } as never);
await pause(500);
const page = (world as any).page;
const made = await page.run(`(async () => {
  const it = window.islands, stage = it.stage, scene = stage.scene;
  let Mesh, Std, Tex, Attr, Geo;
  scene.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh) Mesh ??= o.constructor;
    for (const m of [].concat(o.material ?? [])) { if (m.type === 'MeshStandardMaterial') Std ??= m.constructor; if (m.map) Tex ??= m.map.constructor; }
    if (o.geometry) { let g = o.geometry.constructor; while (Object.getPrototypeOf(g).prototype?.isBufferGeometry) g = Object.getPrototypeOf(g); Geo ??= g; Attr ??= o.geometry.attributes.position?.constructor; }
  });
  while (Tex && Object.getPrototypeOf(Tex).prototype?.isTexture) Tex = Object.getPrototypeOf(Tex);
  const R = 15.94, N = 2048, k = N / (2 * R);
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  // The canvas looks from above: x to the east, y to the south.
  let seed = 7; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const X = (x) => (x + R) * k, Y = (y) => (R - y) * k;
  g.fillStyle = '#6fa043'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 9000; i++) { g.fillStyle = chance() < 0.5 ? 'rgba(96,146,54,.25)' : 'rgba(140,186,86,.22)'; const s = 6 + chance() * 26; g.beginPath(); g.ellipse(chance() * N, chance() * N, s, s * .6, chance() * 3, 0, 7); g.fill(); }
  const lot = (grow) => { g.beginPath(); g.roundRect(X(-9.6 - grow), Y(8.2 + grow), (19.2 + 2 * grow) * k, (16.4 + 2 * grow) * k, (2.4 + grow) * k); g.rect(X(-3.4 - grow), Y(-7), (6.8 + 2 * grow) * k, 12 * k); };
  g.fillStyle = '#c9c9c6'; lot(.95); g.fill();
  g.fillStyle = '#a9a9a7'; lot(.16); g.fill();
  g.fillStyle = '#626362'; lot(0); g.fill();
  g.save(); lot(0); g.clip();
  for (let i = 0; i < 26000; i++) { const v = 78 + chance() * 44 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 3) + ',.35)'; g.fillRect(chance() * N, chance() * N, 1.6 + chance() * 3, 1.6 + chance() * 3); }
  g.strokeStyle = 'rgba(246,246,242,.95)'; g.lineWidth = .16 * k; g.lineCap = 'butt';
  const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(X(x1), Y(y1)); g.lineTo(X(x2), Y(y2)); g.stroke(); };
  for (let i = 0; i <= 6; i++) line(-9 + i * 3, 8.2, -9 + i * 3, 2.9);
  // The way in, backwards, in the colour that the learner's way has in the app.
  const way = [[-1.0, 1.7], [-1.42, 2.9], [-1.5, 4.2], [-1.5, 7.3]];
  g.lineWidth = 1.75 * k; g.lineCap = 'butt';
  const fade = g.createLinearGradient(0, Y(1.7), 0, Y(7.3)); fade.addColorStop(0, 'rgba(63,151,255,.95)'); fade.addColorStop(.55, 'rgba(63,151,255,.8)'); fade.addColorStop(1, 'rgba(63,151,255,.12)');
  g.strokeStyle = fade; g.beginPath(); g.moveTo(X(way[0][0]), Y(way[0][1])); g.bezierCurveTo(X(way[1][0]), Y(way[1][1]), X(way[2][0]), Y(way[2][1]), X(way[3][0]), Y(way[3][1])); g.stroke();
  g.restore();
  const tex = new Tex(c); tex.colorSpace = 'srgb'; tex.anisotropy = 8; tex.needsUpdate = true;
  const steps = 96, at = [0, 0, 0], uv = [.5, .5], to = [0, 0, 1], index = [];
  for (let i = 0; i < steps; i++) { const a = i / steps * 2 * Math.PI, x = Math.cos(a), y = Math.sin(a); at.push(x * R, y * R, 0); uv.push(.5 + x / 2, .5 + y / 2); to.push(0, 0, 1); index.push(0, i + 1, (i + 1) % steps + 1); }
  const shape = new Geo(); shape.setAttribute('position', new Attr(new Float32Array(at), 3)); shape.setAttribute('normal', new Attr(new Float32Array(to), 3)); shape.setAttribute('uv', new Attr(new Float32Array(uv), 2)); shape.setIndex(index);
  const ground = new Mesh(shape, new Std({ map: tex, roughness: 1, metalness: 0 })); ground.position.z = .06; ground.receiveShadow = true;
  it.wayOf = () => ground;
  const before = Object.getPrototypeOf(it).leaveOut;
  
  it.leaveOut = function (...given) {
    before.apply(this, given);
    for (const part of stage.place.object.children) part.visible = false;
    let n = 0;
    for (const { figure, mover } of stage.byId.values()) {
      const poses = window.lotPoses; const pose = mover === it.you.mover ? poses.you : poses.others[n++];
      if (!pose) { figure.object.visible = false; continue; }
      figure.object.visible = true; figure.object.position.set(pose[0], pose[1], .06); figure.object.rotation.set(0, 0, pose[2]);
    }
    stage.renderer.shadowMap.needsUpdate = true;
  };
  return [Mesh, Std, Tex, Geo, Attr].map((x) => x?.name).join(',') + ' ' + [...stage.byId.values()].map(({ mover, figure }) => [mover.id, figure.object.rotation.z.toFixed(2), figure.object.position.x.toFixed(1), figure.object.position.y.toFixed(1)].join('/')).join(' ');
})()`);
console.log(made);
for (const [name, look, you, others] of [
  ['lot-1', 9, [0.45, -0.75, -1.12], [[-7.5, 5.4, Math.PI / 2]]],
  ['lot-2', 21, [0.45, -0.75, -1.12], [[4.5, 5.4, Math.PI / 2]]],
  ['lot-3', 33, [0.45, -0.75, -1.12], [[-7.5, 5.4, -Math.PI / 2]]],
] as const) {
  await page.run(`window.lotPoses = ${JSON.stringify({ you, others })}`);
  // The poses are read from the page each time.
  await page.run(`(() => { const it = window.islands; const own = it.leaveOut; it.leaveOut = function (...given) { return own.apply(this, given); }; })()`);
  const address = await page.run(`(async () => { const p = window.lotPoses; window.lotNow = p; return window.islands.island({ look: ${look} }); })()`);
  writeFileSync(`${out}/${name}.webp`, Buffer.from(String(address).split(',')[1] ?? '', 'base64'));
  console.log(name);
}
await world.close();
console.log([...new Set(world.faults)].join('\n').slice(0, 700));
process.exit();
