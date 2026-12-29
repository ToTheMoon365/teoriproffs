// Makes the pictures and the takes of the places of a practice drive for the learner app:
//   node docs/06-ux/mockups/src/places/make.mjs takes ring,right      or: takes all
//   node docs/06-ux/mockups/src/places/make.mjs pictures ring,right   or: pictures all
//   node docs/06-ux/mockups/src/places/make.mjs when ring             says where everybody is each half second
//   node docs/06-ux/mockups/src/places/make.mjs look ring 6,12.5 to   saves moments of a take in the folder "to"
// CHROME=<path> names another Chrome. A take is written in films.js, and its scene in pictures.js.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [what, which = 'all', more = '', to = '.'] = process.argv.slice(2);
const here = fileURLToPath(new URL('.', import.meta.url));
const root = fileURLToPath(new URL('../../../../../', import.meta.url));
const signs = join(root, 'content/se-b/media');
const assets = join(root, 'apps/learner/assets/places');
const data = join(root, 'apps/learner/src/driving/places');

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
/** The signs come from the content, by their codes. */
const fileOf = (path) => {
  const sign = /^\/signs\/([a-z0-9]+)\.svg$/u.exec(path);
  return sign ? join(signs, `sign-${sign[1]}-1.svg`) : join(here, path.replaceAll('..', ''));
};
const server = createServer(async ({ url }, answer) => {
  const { pathname } = new URL(url, 'http://localhost');
  try {
    const bytes = await readFile(fileOf(pathname));
    answer.writeHead(200, { 'content-type': types[extname(pathname)] ?? 'application/octet-stream' });
    answer.end(bytes);
  } catch {
    answer.writeHead(404).end();
  }
});
await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
const home = `http://127.0.0.1:${server.address().port}`;

const browser =
  process.env.CHROME ??
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
  ].find(existsSync);
const profile = mkdtempSync(join(tmpdir(), 'places-'));
const chrome = spawn(
  browser,
  ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run'],
  { stdio: ['ignore', 'ignore', 'pipe'] },
);
const address = await new Promise((found) => {
  let said = '';
  chrome.stderr.on('data', (more) => {
    said += more;
    const match = /ws:\/\/\S+/u.exec(said);
    if (match) found(match[0]);
  });
});
const socket = new WebSocket(address);
await new Promise((open) => (socket.onopen = open));
const waits = new Map();
socket.onmessage = ({ data: message }) => {
  const { id, result, error } = JSON.parse(message);
  waits.get(id)?.({ result, error });
  waits.delete(id);
};
let sent = 0;
const send = async (method, params, sessionId) => {
  sent += 1;
  const id = sent;
  const answer = new Promise((done) => waits.set(id, done));
  socket.send(JSON.stringify({ id, method, params, sessionId }));
  const { result, error } = await answer;
  if (error) throw new Error(`${method}: ${error.message}`);
  return result;
};

/** A page of its own, with the size that its pictures get. */
async function open(page, [width, height], scale) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const on = (method, params = {}) => send(method, params, sessionId);
  await on('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: scale,
    mobile: true,
  });
  await on('Page.navigate', { url: `${home}/${page}` });
  const js = async (expression) => {
    const { result, exceptionDetails } = await on('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description);
    return result.value;
  };
  while (!(await js('document.readyState === "complete"'))) await new Promise((on) => setTimeout(on, 50));
  const shot = async (format, quality) =>
    Buffer.from((await on('Page.captureScreenshot', { format, quality })).data, 'base64');
  const close = () => send('Target.closeTarget', { targetId });
  return { js, shot, close };
}

const page = await open(what === 'look' || what === 'when' ? 'try.html' : 'gen.html', [480, 480], 2);
const names = async (of) => (which === 'all' ? JSON.parse(await page.js(`JSON.stringify(Object.keys(${of}))`)) : which.split(','));

if (what === 'takes') {
  const file = join(data, 'films.json');
  const films = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  for (const id of await names('films.films')) {
    const made = JSON.parse(await page.js(`make('${id}', 4, 4000)`));
    films[id] = made.data;
    writeFileSync(join(assets, `${id}-ground.webp`), Buffer.from(made.ground.split(',')[1], 'base64'));
    console.log(id, `${JSON.stringify(made.data).length} bytes, ${made.data.time} ms`);
  }
  writeFileSync(file, `${JSON.stringify(films)}\n`);
  writeFileSync(join(data, 'sprites.json'), `${await page.js('sprites()')}\n`);
} else if (what === 'pictures') {
  for (const id of await names('kit.scenes')) {
    for (const [name, query, size, scale] of [[id, id, [180, 180], 3], [`${id}-wide`, `${id}&wide`, [393, 396], 2]]) {
      const picture = await open(`one.html?${query}`, size, scale);
      await picture.js('window.ready');
      writeFileSync(join(assets, `${name}.webp`), await picture.shot('webp', 82));
      await picture.close();
    }
    console.log(id);
  }
} else if (what === 'when') {
  for (const id of await names('films.films')) console.log(await page.js(`when('${id}')`));
} else {
  mkdirSync(to, { recursive: true });
  for (const moment of more.split(',')) {
    await page.js(`show('${which}', ${moment})`);
    writeFileSync(join(to, `${which}-${moment}.png`), await page.shot('png'));
  }
}
socket.close();
chrome.kill();
process.exit(0);
